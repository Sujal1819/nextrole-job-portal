const express = require('express');
const { syncExternalJobs } = require('../services/jobSync');

const router = express.Router();

async function handleSync(req, res, next) {
  try {
    const secret = req.headers['x-sync-secret'] || req.query.secret;
    if (process.env.SYNC_SECRET && secret !== process.env.SYNC_SECRET) {
      return res.status(401).json({ error: 'Invalid sync secret.' });
    }
    const result = await syncExternalJobs();
    res.json({
      ok: true,
      message: `Synced ${result.lastSyncedCount} live jobs (IndianAPI: ${result.sources.indianapi}, JSearch: ${result.sources.jsearch}).`,
      sync: result,
    });
  } catch (err) {
    next(err);
  }
}

router.get('/', handleSync);
router.post('/', handleSync);

module.exports = router;
