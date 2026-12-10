const express = require('express');
const dashboardController = require('../controllers/dashboardController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/overview', dashboardController.getDashboardOverview);
router.get('/notifications', dashboardController.getNotifications);
router.patch('/notifications/read-all', dashboardController.markAllNotificationsRead);
router.patch('/notifications/:id/read', dashboardController.markNotificationRead);
router.get('/reports', authorizeRoles('admin', 'hr', 'employer', 'sales'), dashboardController.getReportData);

module.exports = router;
