const { getAuth } = require('firebase-admin/auth');

function isAdminEmail(email) {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to continue.' });
  }

  try {
    const decoded = await getAuth().verifyIdToken(header.slice(7).trim());
    req.user = {
      uid: decoded.uid,
      email: decoded.email || '',
      emailVerified: Boolean(decoded.email_verified),
      phoneNumber: decoded.phone_number || '',
      name: decoded.name || '',
      picture: decoded.picture || '',
      provider: decoded.firebase?.sign_in_provider || 'firebase',
      // Admin privilege strictly requires a verified email matching ADMIN_EMAILS
      isAdmin: Boolean(decoded.email_verified) && isAdminEmail(decoded.email),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Access denied. Verified admin privileges required.' });
  }
  return next();
}

module.exports = { requireAuth, requireAdmin, isAdminEmail };
