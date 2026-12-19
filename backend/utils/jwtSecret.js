'use strict';

/**
 * Single source of truth for the JWT signing secret, so token signing
 * (authController) and verification (middlewares/auth) can never drift.
 */
let warned = false;

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  if (!warned) {
    warned = true;
    console.warn(
      '[auth] JWT_SECRET is not set; using an insecure development fallback. ' +
        'Set JWT_SECRET in production.'
    );
  }
  return 'dev-only-insecure-jwt-secret';
}

module.exports = { getJwtSecret };
