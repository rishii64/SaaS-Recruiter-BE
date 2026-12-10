const express = require('express');
const salesController = require('../controllers/salesController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin', 'sales'));

router.get('/leads', salesController.listLeads);
router.post('/leads', salesController.createLead);
router.put('/leads/:id', salesController.updateLead);
router.post('/leads/:id/activities', salesController.addLeadActivity);
router.post('/leads/:id/convert', salesController.convertLeadToEmployer);

module.exports = router;
