/**
 * Applications REST API Routes
 * Base URL: /api/applications
 */
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const jobStore = require('../services/jobStore');

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const applications = await jobStore.listApplications(req.user.uid);
    res.json({ count: applications.length, applications });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { jobId, fullName, email } = req.body || {};
    if (!jobId || !fullName?.trim() || !email?.trim()) {
      return res.status(400).json({
        error: 'jobId, fullName, and email are required to apply.',
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const application = await jobStore.createApplication(req.body, req.user);
    res.status(201).json({
      message: `Application sent directly to ${application.company}!`,
      application,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireAuth, async (req, res, next) => {
  try {
    const { status } = req.body || {};
    const result = await jobStore.updateApplicationStatus(req.params.id, status, req.user);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({
      message: `Applicant marked as ${result.application.status}.`,
      application: result.application,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
