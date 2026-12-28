/**
 * Enrolled Company Dashboard Routes
 * Base URL: /api/company
 * Strictly scoped to jobs owned by the authenticated employer account.
 */
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const jobStore = require('../services/jobStore');

router.get('/dashboard', requireAuth, async (req, res, next) => {
  try {
    const profile = await jobStore.getUserProfile(req.user.uid, req.user);
    const companyName = (profile?.companyName || '').trim();

    const allJobs = await jobStore.listJobs({});
    const companyJobs = allJobs.filter((job) => job.ownerUid === req.user.uid);
    const applications = await jobStore.listApplicationsForCompany(req.user);

    res.json({
      profile,
      isEnrolled: profile?.role === 'company' && Boolean(companyName),
      jobs: companyJobs,
      applications,
      stats: {
        totalJobs: companyJobs.length,
        totalApplicants: applications.length,
        shortlisted: applications.filter((a) => a.status === 'Shortlisted').length,
        interviews: applications.filter((a) => a.status === 'Interview').length,
        hired: applications.filter((a) => a.status === 'Hired').length,
      },
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
