# NextRole Setup Guide

This app uses Firebase Authentication for Google/Phone sign-in and Firebase Admin on the backend
to read and write Cloud Firestore. The private service-account key stays on the backend.

## 1. Firebase project setup

1. In Firebase Console, create a project and a **Cloud Firestore** database.
2. Under **Authentication → Sign-in method**, enable Google and Phone if you want both options.
3. Under **Project settings → Your apps**, register a Web App and copy its config values into
   `frontend/.env`, using `frontend/.env.example` as the template.
4. Under **Project settings → Service accounts**, generate a private key and save it as
   `backend/serviceAccountKey.json`. Do not paste or commit this file.

## 2. Start the app

In one PowerShell terminal:

```powershell
cd backend
npm install
npm run seed
npm run dev
```

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The seed command uploads the starter jobs to the Firestore `jobs`
collection. User profiles and applications are created as the app is used.

## 3. Troubleshooting

- **Firebase Admin credentials are missing:** confirm `backend/serviceAccountKey.json` exists and
  `FIREBASE_SERVICE_ACCOUNT_PATH=./serviceAccountKey.json` is set in `backend/.env`.
- **Google/phone sign-in is unavailable:** enable that provider in Firebase Authentication and
  add `localhost` under Authentication authorized domains.
- **API Offline:** keep the backend running and confirm it started on port 5001.
- **CORS error:** add the exact frontend origin to `CLIENT_URL` in `backend/.env`.

Never share the service-account JSON or its private key.
