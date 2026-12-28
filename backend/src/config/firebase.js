/**
 * Firebase Admin SDK Initialization (Production)
 * ----------------------------------------------
 * Requires valid Firebase credentials via ONE of:
 *   1. `FIREBASE_SERVICE_ACCOUNT_PATH` pointing to a JSON key file (local/self-hosted)
 *   2. `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY` env vars (Render/Railway/cloud)
 *   3. `GOOGLE_APPLICATION_CREDENTIALS` (Google Cloud Run / App Engine)
 */
const fs = require('fs');
const path = require('path');
const admin = require('firebase-admin');

let db = null;

function initFirebase() {
  if (db) return db;

  const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const resolvedKeyPath = keyPath ? path.resolve(process.cwd(), keyPath) : null;

  if (resolvedKeyPath && fs.existsSync(resolvedKeyPath)) {
    const serviceAccount = JSON.parse(fs.readFileSync(resolvedKeyPath, 'utf8'));
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
      });
    }
    db = admin.firestore();
    console.log(`Connected to Firebase Firestore (project: ${serviceAccount.project_id})`);
    return db;
  }

  const { FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY } = process.env;
  if (FIREBASE_PROJECT_ID && FIREBASE_CLIENT_EMAIL && FIREBASE_PRIVATE_KEY) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: FIREBASE_PROJECT_ID,
          clientEmail: FIREBASE_CLIENT_EMAIL,
          privateKey: FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        }),
      });
    }
    db = admin.firestore();
    console.log(`Connected to Firebase Firestore (project: ${FIREBASE_PROJECT_ID})`);
    return db;
  }

  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.applicationDefault(),
      });
    }
    db = admin.firestore();
    console.log('Connected to Firebase Firestore using Application Default Credentials.');
    return db;
  }

  console.error('\n[FATAL] Firebase Admin credentials are missing.');
  console.error('Configure one of the following in backend/.env or your hosting environment:');
  console.error('  - FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json');
  console.error('  - FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY');
  console.error('See DEPLOYMENT.md for step-by-step setup instructions.\n');
  process.exit(1);
}

function getDb() {
  if (!db) {
    return initFirebase();
  }
  return db;
}

module.exports = { initFirebase, getDb, admin };
