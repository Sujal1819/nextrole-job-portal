/**
 * Jobs REST API Routes
 * Base URL: /api/jobs
 */
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const jobStore = require('../services/jobStore');

router.get('/', async (req, res, next) => {
  try {
    const jobs = await jobStore.listJobs(req.query);
    res.json({ count: jobs.length, jobs });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const job = await jobStore.getJobById(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found.' });
    }
    res.json({ job });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { title, company, location, workMode, summary, salaryMinLPA, salaryMaxLPA } = req.body || {};

    if (!title?.trim() || !company?.trim() || !location?.trim() || !summary?.trim()) {
      return res.status(400).json({
        error: 'Please fill in title, company, location, and job summary.',
      });
    }

    if (title.trim().length < 4) {
      return res.status(400).json({ error: 'Job title must be at least 4 characters.' });
    }

    if (summary.trim().length < 25) {
      return res.status(400).json({
        error: 'Please provide a clear job summary (at least 25 characters).',
      });
    }

    if (workMode === 'Hybrid' && location.trim().toLowerCase() === 'remote') {
      return res.status(400).json({
        error: 'Location cannot be only "Remote" for a Hybrid role. Specify a city or select Remote work mode.',
      });
    }

    const minSal = Number(salaryMinLPA) || 0;
    const maxSal = Number(salaryMaxLPA) || 0;
    if (minSal > 0 && maxSal > 0 && minSal > maxSal) {
      return res.status(400).json({ error: 'Minimum salary cannot exceed maximum salary.' });
    }

    const job = await jobStore.createJob(req.body, req.user);
    const isPending = job.approvalStatus === 'pending';

    res.status(201).json({
      message: isPending
        ? 'Job submitted! It will go live once approved by the admin.'
        : 'Job published successfully!',
      job,
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await jobStore.deleteJob(req.params.id, req.user);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ message: 'Job deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
