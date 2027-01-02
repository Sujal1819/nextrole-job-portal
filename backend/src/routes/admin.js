const express = require('express');
const { getDb } = require('../config/firebase');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { syncExternalJobs, getSyncMeta } = require('../services/jobSync');

const router = express.Router();

router.use(requireAuth, requireAdmin);

function toMillis(val) {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') return val.toMillis();
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDb();
    const [usersSnap, jobsSnap, appsSnap, syncMeta] = await Promise.all([
      db.collection('users').get(),
      db.collection('jobs').get(),
      db.collection('applications').get(),
      getSyncMeta().catch(() => null),
    ]);

    const users = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const jobs = jobsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => toMillis(b.postedAt) - toMillis(a.postedAt));
    const applications = appsSnap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => toMillis(b.appliedAt) - toMillis(a.appliedAt));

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

router.post('/sync', async (_req, res, next) => {
  try {
    const result = await syncExternalJobs({ forceJSearch: true });
    res.json({
      ok: true,
      message: `Synced ${result.lastSyncedCount} live jobs (JSearch: ${result.sources.jsearch}, IndianAPI: ${result.sources.indianapi}).`,
      sync: result,
    });
  } catch (err) {
    next(err);
  }
});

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
