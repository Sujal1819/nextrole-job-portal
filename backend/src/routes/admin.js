const express = require('express');
const { getDb } = require('../config/firebase');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Protect all admin routes
router.use(requireAuth, requireAdmin);

// GET /api/admin/overview — fetches entire database snapshot
router.get('/overview', async (_req, res, next) => {
  try {
    const db = getDb();
    const [usersSnap, jobsSnap, appsSnap] = await Promise.all([
      db.collection('users').get(),
      db.collection('jobs').get(),
      db.collection('applications').get(),
    ]);

    const users = usersSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const jobs = jobsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const applications = appsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    res.json({
      stats: {
        totalUsers: users.length,
        totalCompanies: users.filter((u) => u.role === 'company').length,
        totalCandidates: users.filter((u) => u.role !== 'company').length,
        totalJobs: jobs.length,
        totalApplications: applications.length,
      },
      users,
      jobs,
      applications,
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
