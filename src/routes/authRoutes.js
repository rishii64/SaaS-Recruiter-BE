const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const validate = require('../middleware/validate');

const router = express.Router();

router.post(
  '/login',
  authLimiter,
  [body('identifier').notEmpty(), body('password').notEmpty()],
  validate,
  authController.login
);
router.post('/refresh', authLimiter, authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);
router.post('/forgot-password', authLimiter, [body('email').isEmail()], validate, authController.forgotPassword);
router.post('/reset-password', authLimiter, [body('token').notEmpty(), body('password').isLength({ min: 8 })], validate, authController.resetPassword);

module.exports = router;
