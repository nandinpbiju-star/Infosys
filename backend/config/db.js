const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

let db;

// 1. Try to load from Environment Variables (Vercel method)
if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // Replace stringified newline literal with actual newline
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      })
    });
    db = admin.firestore();
    console.log('✅ Firebase connected via Environment Variables (Vercel)');
  } catch (err) {
    console.error('❌ Failed to connect to Firebase via Environment Variables:', err);
    process.exit(1);
  }
}
// 2. Fallback to Local JSON (Localhost method)
else {
  const serviceAccountPath = path.resolve(
    __dirname,
    '..',
    process.env.FIREBASE_SERVICE_ACCOUNT || './config/serviceAccountKey.json'
  );

  try {
    const raw = fs.readFileSync(serviceAccountPath, 'utf-8');
    const serviceAccount = JSON.parse(raw);

    if (serviceAccount.private_key) {
      serviceAccount.private_key = serviceAccount.private_key
        .replace(/\\n/g, '\n')
        .replace(/\r/g, '');
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });

    db = admin.firestore();
    console.log('✅ Firebase Firestore connected via Local JSON');
    console.log(`   Project: ${serviceAccount.project_id}`);
  } catch (err) {
    console.error('❌ Firebase service account key not found at:', serviceAccountPath);
    process.exit(1);
  }
}

module.exports = db;
