/**
 * Scheduled Live Job Sync Route
 * Base URL: /api/sync
 * Triggered securely by either:
 *   - GitHub Actions cron with header `x-sync-secret: <SYNC_SECRET>` (100% free!)
 *   - Authenticated Admin (`mranimator1819@gmail.com`) Bearer token
 */
const express = require('express');
const crypto = require('crypto');
const { getAuth } = require('firebase-admin/auth');
const { isAdminEmail } = require('../middleware/auth');
const { syncExternalJobs, getSyncMeta } = require('../services/jobSync');

const router = express.Router();

function safeCompare(a, b) {
  if (!a || !b) return false;
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function authorizeSync(req, res, next) {
  const configuredSecret = process.env.SYNC_SECRET;
  const headerSecret = req.headers['x-sync-secret'];

  if (configuredSecret && headerSecret && safeCompare(headerSecret, configuredSecret)) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    try {
      const decoded = await getAuth().verifyIdToken(authHeader.slice(7).trim());
      if (decoded.email_verified && isAdminEmail(decoded.email)) {
        return next();
      }
      return res.status(403).json({ error: 'Admin privileges required.' });
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session.' });
    }
  }

  return res.status(401).json({ error: 'Unauthorized sync request.' });
}

router.get('/status', async (_req, res, next) => {
  try {
    const meta = await getSyncMeta();
    res.json({ sync: meta || { lastSyncedAt: null, lastSyncedCount: 0, sources: {} } });
  } catch (err) {
    next(err);
  }
});

router.post('/', authorizeSync, async (req, res, next) => {
  try {
    const remotiveLimit = Math.min(40, Math.max(5, Number(req.body?.remotiveLimit) || 20));
    const arbeitnowLimit = Math.min(30, Math.max(5, Number(req.body?.arbeitnowLimit) || 15));
    const result = await syncExternalJobs({ remotiveLimit, arbeitnowLimit });
    res.json({
      ok: true,
      message: `Synced ${result.lastSyncedCount} live jobs from real companies.`,
      sync: result,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
