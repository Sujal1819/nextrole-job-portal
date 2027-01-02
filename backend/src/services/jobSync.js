/**
 * Live External Job Sync Service (100% Free Spark-Friendly Sources)
 * -----------------------------------------------------------------
 * Pulls real, active tech & remote openings from free public job APIs:
 *   1. Remotive (https://remotive.com/api/remote-jobs) — real remote companies + logos
 *   2. Arbeitnow (https://www.arbeitnow.com/api/job-board-api) — real global/EU/remote jobs
 *
 * Uses deterministic document IDs (`ext-remotive-<id>`, `ext-arbeitnow-<slug>`)
 * so re-running never creates duplicate listings.
 * Every synced job carries `externalApplyUrl` so candidates apply honestly
 * on the company's real official application page.
 */
const { getDb } = require('../config/firebase');

const ACCENT_PALETTE = ['#0A66C2', '#059669', '#7C3AED', '#EA580C', '#0D9488', '#DB2777', '#2563EB'];
const LEGACY_DEMO_IDS = Array.from({ length: 12 }, (_, idx) => `job-${String(idx + 1).padStart(3, '0')}`);

function stripHtml(html) {
  return String(html || '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>|<\/li>|<\/h\d>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildInitials(company) {
  const parts = String(company || 'CO').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function pickAccent(seedStr) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % ACCENT_PALETTE.length;
  }
  return ACCENT_PALETTE[Math.abs(hash)];
}

function normalizeWorkMode(rawType, rawLocation, isRemoteFlag) {
  const combined = `${rawType || ''} ${rawLocation || ''}`.toLowerCase();
  if (isRemoteFlag || combined.includes('remote') || combined.includes('anywhere') || combined.includes('worldwide')) {
    return 'Remote';
  }
  if (combined.includes('hybrid')) return 'Hybrid';
  return 'On-site';
}

function normalizeJobType(rawType) {
  const lower = String(rawType || '').toLowerCase();
  if (lower.includes('intern')) return 'Internship';
  if (lower.includes('contract') || lower.includes('freelance') || lower.includes('part_time') || lower.includes('part-time')) {
    return 'Contract';
  }
  return 'Full-time';
}

function inferExperience(title, description) {
  const text = `${title || ''} ${String(description || '').slice(0, 300)}`.toLowerCase();
  if (text.includes('intern') || text.includes('fresher') || text.includes('graduate') || text.includes('entry')) {
    return 'Fresher';
  }
  if (text.includes('staff') || text.includes('principal') || text.includes('lead') || text.includes('senior') || text.includes('sr.')) {
    return '5+ yrs';
  }
  if (text.includes('mid') || text.includes('ii')) {
    return '2-5 yrs';
  }
  return '1-3 yrs';
}

function sanitizeId(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

async function fetchJsonWithTimeout(url, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'NextRoleJobPortal/1.0',
      },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchRemotiveJobs(limit = 20) {
  const data = await fetchJsonWithTimeout(`https://remotive.com/api/remote-jobs?limit=${limit}`);
  const items = Array.isArray(data?.jobs) ? data.jobs.slice(0, limit) : [];

  return items.map((item) => {
    const plainDesc = stripHtml(item.description);
    const summary = plainDesc.length > 520 ? `${plainDesc.slice(0, 517).trim()}...` : plainDesc;
    const company = String(item.company_name || 'Company').trim();
    const location = String(item.candidate_required_location || 'Remote (Worldwide)').trim();
    const skills = Array.isArray(item.tags) ? item.tags.slice(0, 6).map(String) : [];

    return {
      id: `ext-remotive-${sanitizeId(item.id)}`,
      title: String(item.title || 'Open Role').trim(),
      company,
      companyKey: company.toLowerCase(),
      companyInitials: buildInitials(company),
      companyLogoUrl: item.company_logo || item.company_logo_url || '',
      accentColor: pickAccent(company),
      verified: false, // Admin decides verification
      source: 'remotive',
      sourceLabel: 'Remotive Live Feed',
      externalApplyUrl: String(item.url || '').trim(),
      location,
      workMode: 'Remote',
      jobType: normalizeJobType(item.job_type),
      experienceLevel: inferExperience(item.title, plainDesc),
      salaryMinLPA: 0,
      salaryMaxLPA: 0,
      salaryDisplay: item.salary ? String(item.salary).trim() : '',
      applicants: 0,
      featured: false,
      activelyHiring: true,
      industry: String(item.category || 'Technology').trim(),
      companySize: '',
      skills: skills.length ? skills : ['Remote', 'Tech'],
      summary: summary || 'Visit the official application link for the full role description.',
      responsibilities: [],
      requirements: [],
      benefits: [],
      postedAt: item.publication_date ? new Date(item.publication_date).toISOString() : new Date().toISOString(),
      approvalStatus: 'approved',
      ownerUid: null,
      ownerEmail: '',
      syncedAt: new Date().toISOString(),
    };
  });
}

async function fetchArbeitnowJobs(limit = 20) {
  const data = await fetchJsonWithTimeout('https://www.arbeitnow.com/api/job-board-api');
  const items = Array.isArray(data?.data) ? data.data.slice(0, limit) : [];

  return items.map((item) => {
    const plainDesc = stripHtml(item.description);
    const summary = plainDesc.length > 520 ? `${plainDesc.slice(0, 517).trim()}...` : plainDesc;
    const company = String(item.company_name || 'Company').trim();
    const rawLocation = String(item.location || (item.remote ? 'Remote' : 'Global')).trim();
    const skills = Array.isArray(item.tags) ? item.tags.slice(0, 6).map(String) : [];

    return {
      id: `ext-arbeitnow-${sanitizeId(item.slug)}`,
      title: String(item.title || 'Open Role').trim(),
      company,
      companyKey: company.toLowerCase(),
      companyInitials: buildInitials(company),
      companyLogoUrl: '',
      accentColor: pickAccent(company),
      verified: false,
      source: 'arbeitnow',
      sourceLabel: 'Arbeitnow Live Feed',
      externalApplyUrl: String(item.url || '').trim(),
      location: rawLocation,
      workMode: normalizeWorkMode(item.job_types?.join(' '), rawLocation, Boolean(item.remote)),
      jobType: normalizeJobType(item.job_types?.[0]),
      experienceLevel: inferExperience(item.title, plainDesc),
      salaryMinLPA: 0,
      salaryMaxLPA: 0,
      salaryDisplay: '',
      applicants: 0,
      featured: false,
      activelyHiring: true,
      industry: 'Technology',
      companySize: '',
      skills: skills.length ? skills : ['Technology'],
      summary: summary || 'Visit the official application link for the full role description.',
      responsibilities: [],
      requirements: [],
      benefits: [],
      postedAt: item.created_at
        ? new Date(Number(item.created_at) * 1000).toISOString()
        : new Date().toISOString(),
      approvalStatus: 'approved',
      ownerUid: null,
      ownerEmail: '',
      syncedAt: new Date().toISOString(),
    };
  });
}

async function syncExternalJobs({ remotiveLimit = 20, arbeitnowLimit = 15 } = {}) {
  const db = getDb();
  const errors = [];
  let remotiveJobs = [];
  let arbeitnowJobs = [];

  try {
    remotiveJobs = await fetchRemotiveJobs(remotiveLimit);
  } catch (err) {
    errors.push({ source: 'remotive', error: err.message });
  }

  try {
    arbeitnowJobs = await fetchArbeitnowJobs(arbeitnowLimit);
  } catch (err) {
    errors.push({ source: 'arbeitnow', error: err.message });
  }

  const combined = [...remotiveJobs, ...arbeitnowJobs].filter((j) => j.id && j.title && j.externalApplyUrl);

  // Batch write (up to 450 docs per batch; here ~35 docs total — super Spark-friendly!)
  let written = 0;
  if (combined.length > 0) {
    const batch = db.batch();
    for (const job of combined) {
      const ref = db.collection('jobs').doc(job.id);
      batch.set(ref, job, { merge: true });
      written += 1;
    }
    await batch.commit();
  }

  const syncMeta = {
    lastSyncedAt: new Date().toISOString(),
    lastSyncedCount: written,
    sources: {
      remotive: remotiveJobs.length,
      arbeitnow: arbeitnowJobs.length,
    },
    errors,
  };

  await db.collection('meta').doc('jobSync').set(syncMeta, { merge: true });
  return syncMeta;
}

async function getSyncMeta() {
  const snap = await getDb().collection('meta').doc('jobSync').get();
  return snap.exists ? snap.data() : null;
}

async function purgeLegacyDemoJobs() {
  const db = getDb();
  const batch = db.batch();
  let deleted = 0;

  for (const id of LEGACY_DEMO_IDS) {
    const ref = db.collection('jobs').doc(id);
    const snap = await ref.get();
    if (snap.exists) {
      batch.delete(ref);
      deleted += 1;
    }
  }

  if (deleted > 0) {
    await batch.commit();
  }

  return { deleted, checkedIds: LEGACY_DEMO_IDS.length };
}

module.exports = {
  syncExternalJobs,
  getSyncMeta,
  purgeLegacyDemoJobs,
  LEGACY_DEMO_IDS,
};
