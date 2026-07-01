const express = require('express');
const rateLimit = require('express-rate-limit');

const auth = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  loginRules, forgotPasswordRules, resetPasswordRules, changePasswordRules,
} = require('../validators/authValidators');

const router = express.Router();

// Throttle brute-force attempts on the login endpoint.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please try again later' },
});

router.post('/login', loginLimiter, loginRules, validate, auth.login);
router.post('/refresh', auth.refresh);
router.post('/forgot-password', forgotPasswordRules, validate, auth.forgotPassword);
router.post('/reset-password', resetPasswordRules, validate, auth.resetPassword);

router.get('/me', authenticate, auth.me);
router.post('/change-password', authenticate, changePasswordRules, validate, auth.changePassword);

module.exports = router;
