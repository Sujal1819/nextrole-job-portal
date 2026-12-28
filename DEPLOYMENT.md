# Deployment

The backend requires a Firebase service account. For a hosted service, use the platform's secret
environment-variable settings instead of uploading `serviceAccountKey.json`.

Set `NODE_ENV=production`, `CLIENT_URL` to the exact frontend URL, and configure one of:

- `FIREBASE_SERVICE_ACCOUNT_PATH` pointing to a securely mounted service-account file, or
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`.

For the frontend, set `VITE_API_URL` to the backend origin and define the six
`VITE_FIREBASE_*` values from the Firebase Web App configuration. Add the deployed frontend
domain to Firebase Authentication's authorized domains.
