const express = require('express');
const { getDb } = require('../config/firebase');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { syncExternalJobs, getSyncMeta, purgeLegacyDemoJobs } = require('../services/jobSync');

const router = express.Router();

// Protect all admin routes (verified email matching ADMIN_EMAILS)
router.use(requireAuth, requireAdmin);

// GET /api/admin/overview — full database snapshot + pending moderation queue + sync info
router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDb();
    const [usersSnap, jobsSnap, appsSnap, syncMeta] = await Promise.all([
      db.collection('users').get(),
      db.collection('jobs').get(),
      db.collection('applications').get(),
      getSyncMeta(),
    ]);

    const users = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const jobs = jobsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.postedAt || 0) - new Date(a.postedAt || 0));
    const applications = appsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));

    const pendingJobs = jobs.filter((j) => j.approvalStatus === 'pending');
    const externalJobs = jobs.filter((j) => Boolean(j.externalApplyUrl));

    res.json({
      stats: {
        totalUsers: users.length,
        totalCompanies: users.filter((u) => u.role === 'company').length,
        totalCandidates: users.filter((u) => u.role !== 'company').length,
        totalJobs: jobs.length,
        pendingJobs: pendingJobs.length,
        externalJobs: externalJobs.length,
        totalApplications: applications.length,
      },
      liveSync: syncMeta || { lastSyncedAt: null, lastSyncedCount: 0, sources: {} },
      pendingJobs,
      users,
      jobs,
      applications,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/jobs/:id/approve — approve or reject submitted jobs
router.patch('/jobs/:id/approve', async (req, res, next) => {
  try {
    const status = req.body?.status === 'rejected' ? 'rejected' : 'approved';
    await getDb().collection('jobs').doc(req.params.id).update({
      approvalStatus: status,
      reviewedAt: new Date().toISOString(),
      reviewedBy: req.user.email,
    });
    res.json({ ok: true, approvalStatus: status });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/jobs/:id/verify — toggle verified badge on a job
router.patch('/jobs/:id/verify', async (req, res, next) => {
  try {
    const verified = Boolean(req.body?.verified);
    await getDb().collection('jobs').doc(req.params.id).update({
      verified,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true, verified });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/sync — manually pull latest real jobs from Remotive + Arbeitnow
router.post('/sync', async (_req, res, next) => {
  try {
    const result = await syncExternalJobs({ remotiveLimit: 20, arbeitnowLimit: 15 });
    res.json({
      ok: true,
      message: `Synced ${result.lastSyncedCount} live jobs.`,
      sync: result,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/purge-demo — delete legacy seeded demo job docs (job-001..job-012)
router.post('/purge-demo', async (_req, res, next) => {
  try {
    const result = await purgeLegacyDemoJobs();
    res.json({
      ok: true,
      message: `Removed ${result.deleted} legacy demo job listing(s).`,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:uid/role — change user role (candidate / company)
router.patch('/users/:uid/role', async (req, res, next) => {
  try {
    const role = req.body.role === 'company' ? 'company' : 'candidate';
    await getDb().collection('users').doc(req.params.uid).update({
      role,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true, role });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:uid/verify — toggle verified company badge
router.patch('/users/:uid/verify', async (req, res, next) => {
  try {
    const companyVerified = Boolean(req.body?.companyVerified);
    await getDb().collection('users').doc(req.params.uid).update({
      companyVerified,
      updatedAt: new Date().toISOString(),
    });
    res.json({ ok: true, companyVerified });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/:collection/:id — delete any record from users, jobs, or applications
router.delete('/:collection/:id', async (req, res, next) => {
  try {
    const allowed = ['users', 'jobs', 'applications'];
    const { collection, id } = req.params;
    if (!allowed.includes(collection)) {
      return res.status(400).json({ error: 'Invalid collection name.' });
    }
    await getDb().collection(collection).doc(id).delete();
    res.json({ ok: true, message: `Deleted ${id} from ${collection}.` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
