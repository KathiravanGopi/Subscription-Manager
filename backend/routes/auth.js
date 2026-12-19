const express = require('express');
const router = express.Router();
const {
  register,
  login,
  logout,
  checkAuth,
  resetPassword,
  resetUsername,
  deleteAccount,
  forgotPassword,
  resetPasswordWithToken,
} = require('../controllers/authController');
const { auth } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rateLimit');

// Credential endpoints are rate limited per IP; /check is not, so normal
// session checks / page reloads never trip the limiter.
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, keyPrefix: 'auth' });
const forgotLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, keyPrefix: 'forgot-password' });

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.get('/check', auth, checkAuth);

// Logged-out password reset via emailed token link.
router.post('/forgot-password', forgotLimiter, forgotPassword);
router.post('/reset-password-token', authLimiter, resetPasswordWithToken);

// Logged-in settings changes (current password confirmed).
router.put('/reset-password', auth, authLimiter, resetPassword);
router.put('/reset-username', auth, authLimiter, resetUsername);

router.delete('/delete-account', auth, authLimiter, deleteAccount);

module.exports = router;
