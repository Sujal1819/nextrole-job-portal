# NextRole Job Portal

Full-stack job portal built with React, Vite, Express, Firebase Authentication, and Cloud Firestore.

## Configure Firebase

1. Create a Firestore database and enable the Google and Phone sign-in providers in Firebase Authentication.
2. Copy `frontend/.env.example` to `frontend/.env` and fill in the Firebase Web App settings.
3. Place the Firebase Admin service-account JSON at `backend/serviceAccountKey.json`.
   The key is ignored by Git; never commit or share it.
4. Copy `backend/.env.example` to `backend/.env` if you need to set local server options.

## Run locally

Use two PowerShell terminals from the project folder.

Terminal 1:

```powershell
cd backend
npm install
npm run seed
npm run dev
```

Terminal 2:

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The Firebase project must have the Web App configuration,
Firestore, and the sign-in providers enabled for the corresponding features.
