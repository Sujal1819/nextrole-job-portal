/**
 * Companies Summary Route
 * Base URL: /api/companies
 */
const express = require('express');
const router = express.Router();
const jobStore = require('../services/jobStore');

router.get('/', async (req, res, next) => {
  try {
    const companies = await jobStore.listCompanies();
    res.json({ count: companies.length, companies });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
