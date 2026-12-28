/**
 * NextRole Job Portal — Production Express API Server
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initFirebase } = require('./config/firebase');

const jobsRouter = require('./routes/jobs');
const applicationsRouter = require('./routes/applications');
const companiesRouter = require('./routes/companies');
const profileRouter = require('./routes/profile');
const companyRouter = require('./routes/company');
const adminRouter = require('./routes/admin');


initFirebase();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const isProd = process.env.NODE_ENV === 'production';

// Trust reverse proxy headers on Render/Railway/Cloud Run
app.set('trust proxy', 1);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '1mb' }));

// Lightweight security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Health check for hosting providers (Render / Railway / Cloud Run)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'NextRole Job Portal API',
    database: 'firestore',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/jobs', jobsRouter);
app.use('/api/applications', applicationsRouter);
app.use('/api/companies', companiesRouter);
app.use('/api/profile', profileRouter);
app.use('/api/company', companyRouter);
app.use('/api/admin', adminRouter);


// Unknown route handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
});

// Central error handler (never leaks internal stack traces in production)
app.use((err, _req, res, _next) => {
  const status = err.statusCode || (err.message?.includes('CORS') ? 403 : 500);
  if (!isProd || status >= 500) {
    console.error('API Error:', err.message);
  }
  res.status(status).json({
    error: status === 500 ? 'Internal server error.' : err.message,
  });
});

app.listen(PORT, () => {
  console.log(`NextRole API running on port ${PORT} (env: ${process.env.NODE_ENV || 'development'})`);
});
module.exports = app;
