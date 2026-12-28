require('dotenv').config();
const { initFirebase } = require('./config/firebase');
const seedJobs = require('./data/seedJobs');

async function runSeed() {
  const db = initFirebase();
  const batch = db.batch();
  for (const job of seedJobs) {
    batch.set(db.collection('jobs').doc(job.id), job, { merge: true });
  }
  await batch.commit();
  console.log(`Uploaded ${seedJobs.length} starter jobs to Firestore.`);
}

runSeed().catch((err) => {
  console.error('Firestore seeding failed:', err.message);
  process.exitCode = 1;
});
