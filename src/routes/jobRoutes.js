const express = require('express');
const jobController = require('../controllers/jobController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// Requisitions (Employer raises -> HR/Admin reviews & posts)
router.get('/requisitions', authorizeRoles('admin', 'hr', 'employer'), jobController.listRequisitions);
router.post('/requisitions', authorizeRoles('admin', 'employer'), jobController.createRequisition);
router.patch('/requisitions/:id/review', authorizeRoles('admin', 'hr'), jobController.reviewRequisition);
router.delete('/requisitions/:id', authorizeRoles('admin', 'employer'), jobController.deleteRequisition);

// HR / Admin Job Posts & Application Management
router.get('/posts', authorizeRoles('admin', 'hr', 'employer'), jobController.listJobPosts);
router.post('/posts', authorizeRoles('admin', 'hr'), jobController.createJobPost);
router.patch('/posts/:id/status', authorizeRoles('admin', 'hr'), jobController.updateJobPostStatus);
router.delete('/posts/:id', authorizeRoles('admin', 'hr'), jobController.deleteJobPost);
router.patch('/applications/:appId/status', authorizeRoles('admin', 'hr'), jobController.updateApplicationStatus);

// Candidate India Map Search & Apply
router.get('/cities', jobController.getIndiaCities);
router.get('/map-search', authorizeRoles('admin', 'hr', 'candidate'), jobController.searchJobsOnMap);
router.post('/posts/:id/apply', authorizeRoles('candidate'), jobController.applyToJob);
router.get('/my-applications', authorizeRoles('candidate'), jobController.getMyApplications);

module.exports = router;
