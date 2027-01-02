const { getDb } = require('../config/firebase');

const ACCENT_PALETTE = ['#0A66C2', '#059669', '#7C3AED', '#EA580C', '#0D9488', '#DB2777', '#2563EB'];

const TARGET_CITIES = [
  { name: 'Sangli', tier: 'Tier-2' },
  { name: 'Kolhapur', tier: 'Tier-2' },
  { name: 'Satara', tier: 'Tier-2' },
  { name: 'Pune', tier: 'Tier-1' },
  { name: 'Mumbai', tier: 'Tier-1' },
  { name: 'Bengaluru', tier: 'Tier-1' },
];

const JOB_CATEGORIES = [
  { query: 'Software Developer IT', industry: 'Technology' },
  { query: 'Sales Marketing Executive', industry: 'Sales & Marketing' },
  { query: 'Accountant Finance', industry: 'Finance & Accounting' },
  { query: 'HR Operations Support', industry: 'Operations & HR' },
  { query: 'Engineer Manufacturing', industry: 'Engineering & Manufacturing' },
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

function sanitizeId(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

function inferExperience(title, description) {
  const text = `${title || ''} ${String(description || '').slice(0, 300)}`.toLowerCase();
  if (text.includes('intern') || text.includes('fresher') || text.includes('graduate') || text.includes('trainee')) {
    return 'Fresher';
  }
  if (text.includes('manager') || text.includes('lead') || text.includes('senior') || text.includes('sr.')) {
    return '5+ yrs';
  }
  if (text.includes('mid') || text.includes('executive')) {
    return '2-5 yrs';
  }
  return '1-3 yrs';
}

function normalizeJobType(rawType) {
  const lower = String(rawType || '').toLowerCase();
  if (lower.includes('intern')) return 'Internship';
  if (lower.includes('contract') || lower.includes('part')) return 'Contract';
  return 'Full-time';
}

async function fetchJSearchForCity(cityObj, categoryObj) {
  if (!process.env.JSEARCH_API_KEY) return [];
    const baseJSearch = ['https://', 'api.', 'openwebninja.com', '/jsearch/search'].join('');
    const url = new URL(baseJSearch);

  url.searchParams.set('query', `${categoryObj.query} in ${cityObj.name}`);
  url.searchParams.set('country', 'in');
  url.searchParams.set('num_pages', '1');

  const res = await fetch(url, {
    headers: { 'x-api-key': process.env.JSEARCH_API_KEY.trim() },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`JSearch HTTP ${res.status}: ${text.slice(0, 140)}`);
  }
  const json = JSON.parse(text);

  return (json.data || []).map((item) => {
    const company = String(item.employer_name || 'Employer').trim();
    const title = String(item.job_title || 'Open Role').trim();
    const desc = String(item.job_description || '').replace(/\s+/g, ' ').trim();
    const skills =
      Array.isArray(item.job_required_skills) && item.job_required_skills.length
        ? item.job_required_skills.slice(0, 6).map(String)
        : [categoryObj.industry, cityObj.name];

    return {
      id: `ext-jsearch-${sanitizeId(item.job_id || `${company}-${title}`)}`,
      title,
      company,
      companyKey: company.toLowerCase(),
      companyInitials: buildInitials(company),
      companyLogoUrl: item.employer_logo || '',
      accentColor: pickAccent(company),
      verified: false,
      source: 'jsearch',
      sourceLabel: 'JSearch Live Feed',
      externalApplyUrl: String(item.job_apply_link || '').trim(),
      location: `${item.job_city || cityObj.name}, ${item.job_state || 'India'}`,
      regionTier: cityObj.tier,
      workMode: item.job_is_remote ? 'Remote' : 'On-site',
      jobType: normalizeJobType(item.job_employment_type),
      experienceLevel: inferExperience(title, desc),
      salaryMinLPA: 0,
      salaryMaxLPA: 0,
      salaryDisplay: '',
      applicants: 0,
      featured: false,
      activelyHiring: true,
      industry: categoryObj.industry,
      companySize: '',
      skills,
      summary: desc.slice(0, 520) || 'Click Apply on Company Site for complete job details.',
      responsibilities: [],
      requirements: [],
      benefits: [],
      postedAt: item.job_posted_at_datetime_utc || new Date().toISOString(),
      approvalStatus: 'approved',
      ownerUid: null,
      ownerEmail: '',
      syncedAt: new Date().toISOString(),
    };
  });
}
async function fetchIndianAPIJobs() {
  if (!process.env.INDIAN_API_KEY) return [];
     const baseIndian = ['https://', 'jobs.', 'indianapi.in', '/jobs'].join('');
     const url = new URL(baseIndian);

  url.searchParams.set('limit', '30');

  const res = await fetch(url, {
    headers: { 'x-api-key': process.env.INDIAN_API_KEY.trim() },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`IndianAPI HTTP ${res.status}: ${text.slice(0, 140)}`);
  }
  const json = JSON.parse(text);
  const list = Array.isArray(json) ? json : json.jobs || json.data || [];

  return list.map((item, idx) => {
    const company = String(item.company || item.company_name || 'Indian Employer').trim();
    const title = String(item.title || item.role || 'Open Role').trim();
    const desc = String(item.description || item.summary || '').replace(/\s+/g, ' ').trim();
    const loc = String(item.location || 'India').trim();
    const industry = String(item.category || item.industry || 'Technology').trim();

    return {
      id: `ext-indianapi-${sanitizeId(item.id || `${company}-${title}-${idx}`)}`,
      title,
      company,
      companyKey: company.toLowerCase(),
      companyInitials: buildInitials(company),
      companyLogoUrl: item.logo || '',
      accentColor: pickAccent(company),
      verified: false,
      source: 'indianapi',
      sourceLabel: 'IndianAPI Live Feed',
      externalApplyUrl: String(item.apply_url || item.url || item.link || '').trim(),
      location: loc,
      regionTier: /sangli|kolhapur|satara/i.test(loc) ? 'Tier-2' : 'Tier-1',
      workMode: String(item.work_mode || loc).toLowerCase().includes('remote') ? 'Remote' : 'On-site',
      jobType: normalizeJobType(item.job_type || item.type),
      experienceLevel: inferExperience(title, desc),
      salaryMinLPA: 0,
      salaryMaxLPA: 0,
      salaryDisplay: item.salary ? String(item.salary).trim() : '',
      applicants: 0,
      featured: false,
      activelyHiring: true,
      industry,
      companySize: '',
      skills: Array.isArray(item.skills) && item.skills.length ? item.skills.slice(0, 6) : [industry, loc],
      summary: desc.slice(0, 520) || 'Click Apply on Company Site for complete job details.',
      responsibilities: [],
      requirements: [],
      benefits: [],
      postedAt: item.posted_at || new Date().toISOString(),
      approvalStatus: 'approved',
      ownerUid: null,
      ownerEmail: '',
      syncedAt: new Date().toISOString(),
    };
  });
}

const JSEARCH_COOLDOWN_MS = 18 * 60 * 60 * 1000; // 18 hours (preserves 200/mo free quota)

async function syncExternalJobs({ forceJSearch = false } = {}) {
  const db = getDb();
  const prevMetaSnap = await db.collection('meta').doc('jobSync').get();
  const prevMeta = prevMetaSnap.exists ? prevMetaSnap.data() : {};

  const lastJSearchAt = prevMeta.lastJSearchSyncedAt
    ? new Date(prevMeta.lastJSearchSyncedAt).getTime()
    : 0;
  const shouldRunJSearch = forceJSearch || Date.now() - lastJSearchAt >= JSEARCH_COOLDOWN_MS;

  const errors = [];
  let jsearchJobs = [];
  let indianApiJobs = [];

  if (shouldRunJSearch) {
    const rotationOffset = Math.floor(Date.now() / JSEARCH_COOLDOWN_MS) % JOB_CATEGORIES.length;
    for (let i = 0; i < TARGET_CITIES.length; i += 1) {
      const cityObj = TARGET_CITIES[i];
      const cat = JOB_CATEGORIES[(i + rotationOffset) % JOB_CATEGORIES.length];

      try {
        const res = await fetchJSearchForCity(cityObj, cat);
        jsearchJobs.push(...res);
      } catch (err) {
        console.error(`[Sync] JSearch (${cityObj.name}):`, err.message);
        errors.push({ source: `jsearch-${cityObj.name}`, error: err.message });
      }
      await sleep(350);
    }
  }

  // IndianAPI runs on every 30-minute cycle
  try {
    indianApiJobs = await fetchIndianAPIJobs();
  } catch (err) {
    console.error('[Sync] IndianAPI:', err.message);
    errors.push({ source: 'indianapi', error: err.message });
  }

  const combined = [...jsearchJobs, ...indianApiJobs].filter(
    (j) => j.id && j.title && j.externalApplyUrl
  );

  let written = 0;
  if (combined.length > 0) {
    for (let i = 0; i < combined.length; i += 400) {
      const chunk = combined.slice(i, i + 400);
      const batch = db.batch();
      for (const job of chunk) {
        batch.set(db.collection('jobs').doc(job.id), job, { merge: true });
        written += 1;
      }
      await batch.commit();
    }
  }

  const nowIso = new Date().toISOString();
  const syncMeta = {
    lastSyncedAt: nowIso,
    lastJSearchSyncedAt: shouldRunJSearch ? nowIso : prevMeta.lastJSearchSyncedAt || null,
    lastSyncedCount: written,
    sources: {
      jsearch: jsearchJobs.length,
      indianapi: indianApiJobs.length,
    },
    jsearchSkippedCooldown: !shouldRunJSearch,
    errors,
  };

  await db.collection('meta').doc('jobSync').set(syncMeta, { merge: true });
  return syncMeta;
}
async function getSyncMeta() {
  const snap = await getDb().collection('meta').doc('jobSync').get();
  return snap.exists ? snap.data() : null;
}

module.exports = {
  syncExternalJobs,
  getSyncMeta,
};
