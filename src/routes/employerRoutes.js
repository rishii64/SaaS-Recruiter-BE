const express = require('express');
const employerController = require('../controllers/employerController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles('admin', 'hr', 'sales'), employerController.listEmployers);
router.post('/', authorizeRoles('admin', 'hr', 'sales'), employerController.createEmployer);
router.get('/me', authorizeRoles('employer'), employerController.getMyEmployerProfile);
router.put('/:id', authorizeRoles('admin', 'hr', 'employer'), employerController.updateEmployer);

router.post('/shares', authorizeRoles('admin', 'hr'), employerController.shareCandidate);
router.get('/shares/list', authorizeRoles('admin', 'hr', 'employer'), employerController.listSharedCandidates);
router.patch('/shares/:shareId', authorizeRoles('admin', 'hr', 'employer'), employerController.updateShareDecision);

router.get('/interviews/list', authorizeRoles('admin', 'hr', 'employer'), employerController.listInterviews);
router.post('/interviews', authorizeRoles('admin', 'hr', 'employer'), employerController.scheduleInterview);
router.post('/interviews/:id/feedback', authorizeRoles('admin', 'hr', 'employer'), employerController.submitInterviewFeedback);

module.exports = router;
