const express = require('express');
const { syncExternalJobs } = require('../services/jobSync');

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const secret = req.headers['x-sync-secret'];
    if (process.env.SYNC_SECRET && secret !== process.env.SYNC_SECRET) {
      return res.status(401).json({ error: 'Invalid sync secret.' });
    }
    const result = await syncExternalJobs();
    res.json({
      ok: true,
      message: `Synced ${result.lastSyncedCount} live jobs across Sangli, Kolhapur, Satara, Pune, Mumbai & Bengaluru.`,
      sync: result,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
