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
    const { title, company, location, summary } = req.body || {};
    if (!title?.trim() || !company?.trim() || !location?.trim() || !summary?.trim()) {
      return res.status(400).json({
        error: 'Please fill in title, company, location, and job summary.',
      });
    }

    const job = await jobStore.createJob(req.body, req.user);
    res.status(201).json({
      message: 'Job published successfully!',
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
