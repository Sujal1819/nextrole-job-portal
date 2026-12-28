const fs = require('fs');
const path = require('path');
const { cert, getApps, initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

let db = null;

function initFirebase() {
  if (db) return db;

  const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  let credential;
  let projectId;

  if (keyPath) {
    const resolvedKeyPath = path.resolve(process.cwd(), keyPath);
    if (!fs.existsSync(resolvedKeyPath)) {
      throw new Error(`Firebase service account file not found: ${resolvedKeyPath}`);
    }

    const serviceAccount = JSON.parse(fs.readFileSync(resolvedKeyPath, 'utf8'));
    if (!serviceAccount.project_id || !serviceAccount.client_email || !serviceAccount.private_key) {
      throw new Error('Firebase service account file is missing required credentials.');
    }
    credential = cert(serviceAccount);
    projectId = serviceAccount.project_id;
  } else if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    credential = cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    });
    projectId = process.env.FIREBASE_PROJECT_ID;
  } else {
    throw new Error(
      'Set FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY.'
    );
  }

  if (!getApps().length) {
    initializeApp({ credential });
  }

  db = getFirestore();
  console.log(`Connected to Firebase Firestore (project: ${projectId})`);
  return db;
}

function getDb() {
  if (!db) return initFirebase();
  return db;
}

module.exports = { initFirebase, getDb };
