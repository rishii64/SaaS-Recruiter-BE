const express = require('express');
const { getPublicSettings } = require('../services/settingsService');
const authRoutes = require('./authRoutes');
const adminRoutes = require('./adminRoutes');
const invitationRoutes = require('./invitationRoutes');
const candidateRoutes = require('./candidateRoutes');
const employerRoutes = require('./employerRoutes');
const salesRoutes = require('./salesRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const jobRoutes = require('./jobRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ success: true, status: 'ok', timestamp: new Date().toISOString() });
});

router.get('/settings/public', async (req, res, next) => {
  try {
    const data = await getPublicSettings();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/invitations', invitationRoutes);
router.use('/candidates', candidateRoutes);
router.use('/employers', employerRoutes);
router.use('/sales', salesRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/jobs', jobRoutes);

module.exports = router;
