/**
 * User Profile Routes
 * Base URL: /api/profile
 * Every signed-in user (Job Seeker or Enrolled Company) gets their own profile.
 */
const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const jobStore = require('../services/jobStore');

// GET /api/profile -> fetch or auto-create the signed-in user's profile
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const profile = await jobStore.getUserProfile(req.user.uid, req.user);
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

// PUT /api/profile -> update profile or enroll as a Company/Recruiter
router.put('/', requireAuth, async (req, res, next) => {
  try {
    const { role, companyName } = req.body || {};
    if (role === 'company' && !String(companyName || '').trim()) {
      return res.status(400).json({
        error: 'Please enter your Company Name to enroll as an employer.',
      });
    }

    const profile = await jobStore.updateUserProfile(req.user.uid, req.body || {}, req.user);
    res.json({
      message:
        profile.role === 'company'
          ? 'Company profile saved & enrolled!'
          : 'Profile updated successfully!',
      profile,
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
