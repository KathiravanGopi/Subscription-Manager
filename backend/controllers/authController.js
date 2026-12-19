'use strict';

const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Subscription = require('../models/Subscription');
const { getJwtSecret } = require('../utils/jwtSecret');
const { sendPasswordResetEmail, isEmailConfigured } = require('../utils/emailService');

// Simple email/phone + password auth. No OTP.
// Future hook: phone OTP login can be added later on top of User.phone /
// phoneVerified / authProvider ('phone-otp') without changing this flow.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+[1-9]\d{7,14}$/;
// Valid-format bcrypt hash used for a dummy compare when the account does
// not exist, so login timing does not reveal whether an account exists.
const DUMMY_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function isValidEmail(email) {
  return EMAIL_RE.test(email);
}

/**
 * Normalise a phone number to international format, or return null.
 * Strips spaces/dashes/brackets; a bare 10-digit Indian number gets +91,
 * a leading 0 or 91 country code is folded in, '+' numbers pass through.
 */
function normalizePhone(phone) {
  if (phone === null || phone === undefined) return null;
  let value = String(phone).trim().replace(/[\s\-().]/g, '');
  if (!value) return null;
  if (value.startsWith('00')) value = `+${value.slice(2)}`;
  if (!value.startsWith('+')) {
    if (!/^\d+$/.test(value)) return null;
    if (/^\d{10}$/.test(value)) value = `+91${value}`;
    else if (/^0\d{10}$/.test(value)) value = `+91${value.slice(1)}`;
    else if (/^91\d{10}$/.test(value)) value = `+${value}`;
    else value = `+${value}`;
  }
  return PHONE_RE.test(value) ? value : null;
}

function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 6 && password.length <= 128;
}

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, getJwtSecret(), { expiresIn: '7d' });

const isProduction = () => process.env.NODE_ENV === 'production';

// Cross-site cookie in production (frontend and API on different domains);
// lax + non-secure locally so http://localhost works.
const getCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction(),
  sameSite: isProduction() ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/',
});

const getClearCookieOptions = () => {
  const { maxAge, ...rest } = getCookieOptions();
  return rest;
};

function publicUser(user) {
  return {
    id: user._id,
    email: user.email,
    role: user.role,
    name: user.name,
    phone: user.phone || null,
    phoneVerified: Boolean(user.phoneVerified),
    authProvider: user.authProvider || 'password',
  };
}

function handleDuplicateKey(e, res) {
  if (e && e.code === 11000) {
    const field = e.keyPattern && Object.keys(e.keyPattern)[0];
    const message =
      field === 'phone' ? 'Phone number already registered' : 'Email already registered';
    return res.status(409).json({ message });
  }
  return null;
}

exports.register = async (req, res) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : undefined;
    const email = normalizeEmail(body.email);
    const { password } = body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password required' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (!isValidPassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    let phone;
    if (body.phone !== undefined && body.phone !== null && String(body.phone).trim() !== '') {
      phone = normalizePhone(body.phone);
      if (!phone) {
        return res.status(400).json({ message: 'Please enter a valid phone number' });
      }
    }

    const or = [{ email }];
    if (phone) or.push({ phone });
    const exists = await User.findOne({ $or: or });
    if (exists) {
      return res.status(409).json({
        message:
          phone && exists.phone === phone
            ? 'Phone number already registered'
            : 'Email already registered',
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is never taken from the client: no admin self-escalation.
    const user = await User.create({
      name: name || undefined,
      email,
      passwordHash,
      role: 'user',
      phone,
      phoneVerified: false,
      authProvider: 'password',
    });
    const token = signToken(user);
    res.cookie('auth_token', token, getCookieOptions());
    return res.status(201).json({ user: publicUser(user), token });
  } catch (e) {
    const dup = handleDuplicateKey(e, res);
    if (dup) return dup;
    console.error('Registration error:', e);
    return res.status(500).json({ message: 'Registration failed' });
  }
};

exports.login = async (req, res) => {
  try {
    const body = req.body || {};
    // New contract: { identifier, password } where identifier is an email
    // or a phone number. Legacy { email, password } / { phone, password }
    // keep working.
    const identifier = body.identifier || body.email || body.phone;
    const { password } = body;
    if (!identifier || typeof password !== 'string' || !password) {
      return res.status(400).json({ message: 'Email/phone and password required' });
    }

    const idString = String(identifier).trim();
    let query = null;
    if (idString.includes('@')) {
      query = { email: normalizeEmail(idString) };
    } else {
      const phone = normalizePhone(idString);
      if (phone) query = { phone };
    }

    const user = query ? await User.findOne(query) : null;
    const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
    if (!user || !ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken(user);
    res.cookie('auth_token', token, getCookieOptions());
    return res.json({ user: publicUser(user), token });
  } catch (e) {
    console.error('Login error:', e);
    return res.status(500).json({ message: 'Login failed' });
  }
};

exports.logout = async (req, res) => {
  res.clearCookie('auth_token', getClearCookieOptions());
  return res.json({ message: 'Logged out successfully' });
};

exports.checkAuth = async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(401).json({ message: 'User not found' });
    return res.json({ user: publicUser(user) });
  } catch (e) {
    return res.status(500).json({ message: 'Authentication check failed' });
  }
};

/** Change password while logged in: current + new password. */
exports.resetPassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password required' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    const isSamePassword = await bcrypt.compare(newPassword, user.passwordHash);
    if (isSamePassword) {
      return res
        .status(400)
        .json({ message: 'New password cannot be the same as current password' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    return res.json({ message: 'Password updated successfully' });
  } catch (e) {
    console.error('Reset password error:', e);
    return res.status(500).json({ message: 'Failed to update password' });
  }
};

/**
 * Change email while logged in, confirmed with the current password.
 * PUT /auth/reset-username { newEmail, currentPassword }
 */
exports.resetUsername = async (req, res) => {
  try {
    const body = req.body || {};
    const newEmail = normalizeEmail(body.newEmail || body.email);
    const { currentPassword } = body;
    if (!newEmail) {
      return res.status(400).json({ message: 'New email is required' });
    }
    if (!isValidEmail(newEmail)) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (!currentPassword) {
      return res.status(400).json({ message: 'Current password is required' });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isMatch = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }
    if (newEmail === user.email) {
      return res.status(400).json({ message: 'New email cannot be the same as current email' });
    }

    const existingUser = await User.findOne({ email: newEmail });
    if (existingUser && existingUser._id.toString() !== req.user.id) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    user.email = newEmail;
    await user.save();

    // Clear the auth cookie to force re-login with the new email.
    res.clearCookie('auth_token', getClearCookieOptions());
    return res.json({ message: 'Email updated successfully', user: publicUser(user) });
  } catch (e) {
    const dup = handleDuplicateKey(e, res);
    if (dup) return dup;
    console.error('Reset username error:', e);
    return res.status(500).json({ message: 'Failed to update email' });
  }
};

exports.deleteAccount = async (req, res) => {
  try {
    await Subscription.deleteMany({ userId: req.user.id });
    await User.findByIdAndDelete(req.user.id);
    res.clearCookie('auth_token', getClearCookieOptions());
    return res.json({ message: 'Account deleted successfully' });
  } catch (e) {
    console.error('Delete account error:', e);
    return res.status(500).json({ message: 'Failed to delete account' });
  }
};

/**
 * Forgot password (logged out): emails a reset link.
 * Always responds 200 with the same generic message so the endpoint
 * cannot be used to probe which emails are registered. Only the SHA-256
 * hash of the token is stored; the raw token exists only in the email.
 */
exports.forgotPassword = async (req, res) => {
  const generic = {
    message: 'If an account exists for that email, a password reset link has been sent.',
  };
  try {
    const email = normalizeEmail((req.body || {}).email);
    if (email && isValidEmail(email)) {
      const user = await User.findOne({ email });
      if (user) {
        const token = crypto.randomBytes(32).toString('hex');
        user.passwordResetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
        user.passwordResetExpiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);
        await user.save();

        const frontendUrl = (process.env.FRONTEND_URL || 'http://localhost:5173').replace(/\/+$/, '');
        const resetUrl = `${frontendUrl}/reset-password?token=${token}`;
        if (!isEmailConfigured()) {
          console.warn('[forgotPassword] Email not configured; reset link not sent.');
        } else {
          const result = await sendPasswordResetEmail(user.email, resetUrl);
          if (!result.success) {
            console.error('[forgotPassword] Failed to send reset email:', result.error);
          }
        }
      }
    }
  } catch (e) {
    console.error('Forgot password error:', e);
  }
  return res.json(generic);
};

/** Complete a forgot-password reset: { token, newPassword }. */
exports.resetPasswordWithToken = async (req, res) => {
  try {
    const body = req.body || {};
    const token = typeof body.token === 'string' ? body.token.trim() : '';
    const newPassword = body.newPassword || body.password;
    if (!token || !newPassword) {
      return res.status(400).json({ message: 'Token and new password are required' });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetTokenHash: tokenHash,
      passwordResetExpiresAt: { $gt: new Date() },
    }).select('+passwordResetTokenHash +passwordResetExpiresAt');

    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired reset token', code: 'INVALID_RESET_TOKEN' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    return res.json({ message: 'Password updated successfully' });
  } catch (e) {
    console.error('Reset password with token error:', e);
    return res.status(500).json({ message: 'Failed to reset password' });
  }
};

// Exported for tests / reuse.
exports.normalizeEmail = normalizeEmail;
exports.normalizePhone = normalizePhone;
exports.isValidEmail = isValidEmail;
