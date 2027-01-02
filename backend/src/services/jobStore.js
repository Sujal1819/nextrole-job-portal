const crypto = require('crypto');
const { FieldValue } = require('firebase-admin/firestore');
const { getDb } = require('../config/firebase');

const ALLOWED_STATUSES = ['Submitted', 'Shortlisted', 'Interview', 'Hired', 'Rejected'];
const ACCENT_PALETTE = ['#0A66C2', '#059669', '#7C3AED', '#EA580C', '#0D9488', '#DB2777', '#2563EB'];

function normalizeKey(str) {
  return String(str || '').trim().toLowerCase();
}

function normalizeSkills(skills) {
  if (Array.isArray(skills)) {
    return skills.map((skill) => String(skill).trim()).filter(Boolean);
  }
  return String(skills || '')
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean);
}

function buildInitials(company) {
  const parts = String(company || 'CO').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function buildDefaultProfile(authUser) {
  const now = new Date().toISOString();
  return {
    uid: authUser.uid,
    role: 'candidate',
    fullName: authUser.name || '',
    email: authUser.email || '',
    phone: authUser.phoneNumber || '',
    photoURL: authUser.picture || '',
    provider: authUser.provider || 'firebase',
    headline: '',
    location: '',
    experienceLevel: 'Fresher',
    skills: [],
    savedJobIds: [],
    bio: '',
    resumeUrl: '',
    linkedinUrl: '',
    githubUrl: '',
    companyName: '',
    companyIndustry: '',
    companySize: '',
    companyWebsite: '',
    companyLocation: '',
    companyDescription: '',
    companyVerified: false,
    createdAt: now,
    updatedAt: now,
  };
}

async function getUserProfile(uid, authUser = null) {
  const db = getDb();
  const ref = db.collection('users').doc(uid);
  const snap = await ref.get();

  if (snap.exists) return { uid: snap.id, ...snap.data() };
  if (!authUser) return null;

  const profile = buildDefaultProfile(authUser);
  await ref.set(profile);
  return profile;
}

async function updateUserProfile(uid, payload, authUser) {
  const existing = (await getUserProfile(uid, authUser)) || buildDefaultProfile(authUser);
  const nextRole =
    payload.role !== undefined
      ? payload.role === 'company'
        ? 'company'
        : 'candidate'
      : existing.role || 'candidate';

  const updated = {
    ...existing,
    uid,
    role: nextRole,
    fullName: String(payload.fullName ?? existing.fullName).trim(),
    email: String(payload.email ?? existing.email).trim(),
    phone: String(payload.phone ?? existing.phone).trim(),
    photoURL: String(payload.photoURL ?? existing.photoURL).trim(),
    headline: String(payload.headline ?? existing.headline).trim(),
    location: String(payload.location ?? existing.location).trim(),
    experienceLevel:
      String(payload.experienceLevel ?? existing.experienceLevel).trim() || 'Fresher',
    skills: payload.skills !== undefined ? normalizeSkills(payload.skills) : existing.skills || [],
    savedJobIds: Array.isArray(payload.savedJobIds)
      ? payload.savedJobIds.map(String)
      : existing.savedJobIds || [],
    bio: String(payload.bio ?? existing.bio).trim(),
    resumeUrl: String(payload.resumeUrl ?? existing.resumeUrl).trim(),
    linkedinUrl: String(payload.linkedinUrl ?? existing.linkedinUrl).trim(),
    githubUrl: String(payload.githubUrl ?? existing.githubUrl).trim(),
    companyName: String(payload.companyName ?? existing.companyName).trim(),
    companyIndustry: String(payload.companyIndustry ?? existing.companyIndustry).trim(),
    companySize: String(payload.companySize ?? existing.companySize).trim(),
    companyWebsite: String(payload.companyWebsite ?? existing.companyWebsite).trim(),
    companyLocation: String(payload.companyLocation ?? existing.companyLocation).trim(),
    companyDescription: String(payload.companyDescription ?? existing.companyDescription).trim(),
    companyVerified: Boolean(existing.companyVerified),
    updatedAt: new Date().toISOString(),
  };

  await getDb().collection('users').doc(uid).set(updated, { merge: true });
  return updated;
}

async function listEnrolledCompanies() {
  const snapshot = await getDb().collection('users').where('role', '==', 'company').get();
  return snapshot.docs
    .map((doc) => ({ uid: doc.id, ...doc.data() }))
    .filter((user) => user.companyName?.trim())
    .map((user) => ({
      uid: user.uid,
      name: user.companyName,
      industry: user.companyIndustry || 'Technology',
      companySize: user.companySize || 'Growing team',
      location: user.companyLocation || user.location || '',
      website: user.companyWebsite || '',
      description: user.companyDescription || '',
      verified: Boolean(user.companyVerified),
      enrolled: true,
    }));
}

function isPubliclyVisible(job) {
  return job.approvalStatus !== 'pending' && job.approvalStatus !== 'rejected';
}

function filterAndSortJobs(jobs, query = {}) {
  const {
    search = '',
    location = '',
    workMode = '',
    jobType = '',
    experience = '',
    industry = '',
    salaryMin = '',
    company = '',
    sort = 'newest',
    includeUnapproved = false,
  } = query;

  const q = normalizeKey(search);
  const loc = normalizeKey(location);
  const comp = normalizeKey(company);
  const ind = normalizeKey(industry);
  const minSalary = Number(salaryMin) || 0;

  const filtered = jobs.filter((job) => {
    if (!includeUnapproved && !isPubliclyVisible(job)) return false;

    if (q) {
      const haystack = [
        job.title,
        job.company,
        job.summary,
        job.industry,
        ...(Array.isArray(job.skills) ? job.skills : []),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    if (loc) {
      const jobLoc = normalizeKey(job.location);
      const jobMode = normalizeKey(job.workMode);
      if (!jobLoc.includes(loc) && !jobMode.includes(loc)) return false;
    }

    if (comp && normalizeKey(job.company) !== comp) return false;
    if (ind && ind !== 'all' && !normalizeKey(job.industry).includes(ind)) return false;
    if (workMode && workMode !== 'All' && job.workMode !== workMode) return false;
    if (jobType && jobType !== 'All' && job.jobType !== jobType) return false;
    if (experience && experience !== 'All' && job.experienceLevel !== experience) return false;
    if (minSalary > 0 && (Number(job.salaryMaxLPA) || 0) < minSalary) return false;
    return true;
  });

  if (sort === 'salary_desc') {
    filtered.sort((a, b) => (b.salaryMaxLPA || 0) - (a.salaryMaxLPA || 0));
  } else if (sort === 'applicants_asc') {
    filtered.sort((a, b) => (a.applicants || 0) - (b.applicants || 0));
  } else {
    filtered.sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));
  }

  return filtered;
}
async function listJobs(query = {}) {
  const snapshot = await getDb().collection('jobs').get();
  return filterAndSortJobs(
    snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })),
    query
  );
}

async function getJobById(id) {
  const doc = await getDb().collection('jobs').doc(id).get();
  return doc.exists ? { id: doc.id, ...doc.data() } : null;
}

async function createJob(payload, ownerUser) {
  const id = `job-${crypto.randomUUID().slice(0, 8)}`;
  const company = payload.company.trim();
  const skills = normalizeSkills(payload.skills);
  const isAdmin = Boolean(ownerUser?.isAdmin);

  const job = {
    id,
    title: payload.title.trim(),
    company,
    companyKey: normalizeKey(company),
    companyInitials: buildInitials(company),
    companyLogoUrl: String(payload.companyLogoUrl || '').trim(),
    accentColor: ACCENT_PALETTE[Math.floor(Math.random() * ACCENT_PALETTE.length)],
    verified: isAdmin,
    source: 'employer',
    sourceLabel: 'Direct Employer',
    externalApplyUrl: '',
    approvalStatus: isAdmin ? 'approved' : 'pending',
    location: payload.location.trim(),
    workMode: payload.workMode || 'Hybrid',
    jobType: payload.jobType || 'Full-time',
    experienceLevel: payload.experienceLevel || '1-3 yrs',
    salaryMinLPA: Math.max(0, Number(payload.salaryMinLPA) || 0),
    salaryMaxLPA: Math.max(0, Number(payload.salaryMaxLPA) || 0),
    salaryDisplay: '',
    applicants: 0,
    featured: false,
    activelyHiring: true,
    industry: (payload.industry || 'Technology').trim(),
    companySize: (payload.companySize || 'Growing Team').trim(),
    skills: skills.length ? skills : ['Communication'],
    summary: payload.summary.trim(),
    responsibilities: Array.isArray(payload.responsibilities)
      ? payload.responsibilities.map((item) => String(item).trim()).filter(Boolean)
      : [],
    requirements: Array.isArray(payload.requirements)
      ? payload.requirements.map((item) => String(item).trim()).filter(Boolean)
      : [],
    benefits: Array.isArray(payload.benefits)
      ? payload.benefits.map((item) => String(item).trim()).filter(Boolean)
      : [],
    postedAt: new Date().toISOString(),
    ownerUid: ownerUser.uid,
    ownerEmail: ownerUser.email || '',
  };

  await getDb().collection('jobs').doc(id).set(job);
  return job;
}

async function deleteJob(id, actorUser) {
  const existing = await getJobById(id);
  if (!existing) return { ok: false, status: 404, error: 'Job not found.' };
  if (!actorUser.isAdmin && (!existing.ownerUid || existing.ownerUid !== actorUser.uid)) {
    return {
      ok: false,
      status: 403,
      error: 'Only the account that posted this job can delete it.',
    };
  }

  await getDb().collection('jobs').doc(id).delete();
  return { ok: true };
}

async function listApplications(applicantUid) {
  const snapshot = await getDb()
    .collection('applications')
    .where('applicantUid', '==', applicantUid)
    .get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
}

async function listApplicationsForCompany(companyUser) {
  const snapshot = await getDb()
    .collection('applications')
    .where('ownerUid', '==', companyUser.uid)
    .get();
  return snapshot.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
}

async function createApplication(payload, authUser) {
  const job = await getJobById(payload.jobId);
  if (!job) {
    const error = new Error('Selected job listing was not found.');
    error.statusCode = 404;
    throw error;
  }

  if (job.externalApplyUrl) {
    const error = new Error('This is an external live listing. Please apply directly on the company site.');
    error.statusCode = 400;
    throw error;
  }

  const db = getDb();
  const existing = await db
    .collection('applications')
    .where('jobId', '==', job.id)
    .where('applicantUid', '==', authUser.uid)
    .limit(1)
    .get();
  if (!existing.empty) {
    const error = new Error('You have already applied to this job.');
    error.statusCode = 409;
    throw error;
  }

  const profile = await getUserProfile(authUser.uid, authUser);
  const now = new Date().toISOString();
  const application = {
    id: `app-${crypto.randomUUID().slice(0, 8)}`,
    jobId: job.id,
    jobTitle: job.title,
    company: job.company,
    companyKey: normalizeKey(job.company),
    companyInitials: job.companyInitials,
    accentColor: job.accentColor,
    location: job.location,
    ownerUid: job.ownerUid || null,
    applicantUid: authUser.uid,
    fullName: (payload.fullName || profile?.fullName || '').trim(),
    email: (payload.email || profile?.email || '').trim(),
    phone: (payload.phone || profile?.phone || '').trim(),
    headline: (payload.headline || profile?.headline || '').trim(),
    candidateLocation: (payload.candidateLocation || profile?.location || '').trim(),
    experience: (payload.experience || profile?.experienceLevel || '').trim(),
    skills: payload.skills !== undefined ? normalizeSkills(payload.skills) : profile?.skills || [],
    bio: (payload.bio || profile?.bio || '').trim(),
    resumeUrl: (payload.resumeUrl || profile?.resumeUrl || '').trim(),
    linkedinUrl: (payload.linkedinUrl || profile?.linkedinUrl || '').trim(),
    githubUrl: (payload.githubUrl || profile?.githubUrl || '').trim(),
    coverNote: (payload.coverNote || '').trim(),
    status: 'Submitted',
    appliedAt: now,
    updatedAt: now,
  };

  const batch = db.batch();
  batch.set(db.collection('applications').doc(application.id), application);
  batch.update(db.collection('jobs').doc(job.id), {
    applicants: FieldValue.increment(1),
  });
  await batch.commit();
  return application;
}

async function updateApplicationStatus(applicationId, status, actorUser) {
  if (!ALLOWED_STATUSES.includes(status)) {
    const error = new Error(`Invalid status. Use one of: ${ALLOWED_STATUSES.join(', ')}`);
    error.statusCode = 400;
    throw error;
  }

  const ref = getDb().collection('applications').doc(applicationId);
  const snapshot = await ref.get();
  if (!snapshot.exists) return { ok: false, status: 404, error: 'Application not found.' };

  const application = { id: snapshot.id, ...snapshot.data() };
  if (!actorUser.isAdmin && (!application.ownerUid || application.ownerUid !== actorUser.uid)) {
    return {
      ok: false,
      status: 403,
      error: 'Only the employer who owns this job can update applicant status.',
    };
  }

  const updatedAt = new Date().toISOString();
  await ref.update({ status, updatedAt });
  return { ok: true, application: { ...application, status, updatedAt } };
}

async function listCompanies() {
  const [jobs, enrolledCompanies] = await Promise.all([listJobs({}), listEnrolledCompanies()]);
  const companies = new Map();

  for (const enrolled of enrolledCompanies) {
    companies.set(normalizeKey(enrolled.name), {
      name: enrolled.name,
      initials: buildInitials(enrolled.name),
      logoUrl: '',
      accentColor: '#0A66C2',
      verified: Boolean(enrolled.verified),
      enrolled: true,
      industry: enrolled.industry,
      companySize: enrolled.companySize,
      website: enrolled.website,
      locations: new Set(enrolled.location ? [enrolled.location] : []),
      openRoles: 0,
      activelyHiring: true,
    });
  }

  for (const job of jobs) {
    const key = normalizeKey(job.company);
    if (!companies.has(key)) {
      companies.set(key, {
        name: job.company,
        initials: job.companyInitials,
        logoUrl: job.companyLogoUrl || '',
        accentColor: job.accentColor,
        verified: Boolean(job.verified),
        enrolled: false,
        industry: job.industry,
        companySize: job.companySize,
        website: job.externalApplyUrl || '',
        locations: new Set(),
        openRoles: 0,
        activelyHiring: true,
      });
    }
    const company = companies.get(key);
    company.openRoles += 1;
    if (!company.logoUrl && job.companyLogoUrl) company.logoUrl = job.companyLogoUrl;
    if (job.verified) company.verified = true;
    if (job.location) company.locations.add(job.location);
    if (job.activelyHiring || company.openRoles > 0) company.activelyHiring = true;
  }

  return Array.from(companies.values())
    .map((company) => ({ ...company, locations: Array.from(company.locations) }))
    .sort((a, b) => Number(b.enrolled) - Number(a.enrolled) || Number(b.verified) - Number(a.verified) || b.openRoles - a.openRoles);
}

module.exports = {
  getUserProfile,
  updateUserProfile,
  listEnrolledCompanies,
  listJobs,
  getJobById,
  createJob,
  deleteJob,
  listApplications,
  listApplicationsForCompany,
  createApplication,
  updateApplicationStatus,
  listCompanies,
  ALLOWED_STATUSES,
};
