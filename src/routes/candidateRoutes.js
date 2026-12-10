const express = require('express');
const candidateController = require('../controllers/candidateController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { upload } = require('../config/upload');

const router = express.Router();

router.use(authenticate);

router.get('/me', authorizeRoles('candidate'), candidateController.getMyProfile);
router.get('/', authorizeRoles('admin', 'hr'), candidateController.listCandidates);
router.post('/', authorizeRoles('admin', 'hr'), candidateController.createCandidate);

router.get('/:id', candidateController.getCandidateById);
router.put('/:id', candidateController.updateCandidate);
router.patch('/:id/status', authorizeRoles('admin', 'hr'), candidateController.updateCandidateStatus);
router.get('/:id/pdf', candidateController.exportCandidatePdf);

router.post('/:id/education', candidateController.addEducation);
router.delete('/:id/education/:itemId', candidateController.deleteEducation);

router.post('/:id/experience', candidateController.addExperience);
router.delete('/:id/experience/:itemId', candidateController.deleteExperience);

router.post('/:id/skills', candidateController.addSkill);
router.delete('/:id/skills/:itemId', candidateController.deleteSkill);

router.post('/:id/documents', upload.single('file'), candidateController.uploadDocument);
router.get('/:id/documents/:docId/download', candidateController.downloadDocument);
router.delete('/:id/documents/:docId', candidateController.deleteDocument);

module.exports = router;
