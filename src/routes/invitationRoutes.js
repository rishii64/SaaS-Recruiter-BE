const express = require('express');
const invitationController = require('../controllers/invitationController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { invitationLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

// Public candidate invitation validation & registration
router.get('/public/:token', invitationLimiter, invitationController.validateInvitationToken);
router.post('/public/:token/register', invitationLimiter, invitationController.registerViaInvitation);

// Protected HR / Admin routes
router.use(authenticate, authorizeRoles('admin', 'hr'));
router.get('/', invitationController.listInvitations);
router.post('/', invitationLimiter, invitationController.createInvitation);
router.post('/:id/resend', invitationLimiter, invitationController.resendInvitation);
router.post('/:id/revoke', invitationController.revokeInvitation);

module.exports = router;
