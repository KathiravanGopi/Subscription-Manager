'use strict';

/**
 * Lightweight in-memory rate limiter (no extra dependency).
 * Fixed window per IP + bucket key. Suitable for a single-instance
 * deployment; state resets on restart.
 */
function rateLimit({ windowMs = 15 * 60 * 1000, max = 30, keyPrefix = 'rl' } = {}) {
  const hits = new Map(); // key -> { count, resetAt }

  // Opportunistic cleanup so the map cannot grow unbounded.
  const sweep = () => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  };

  return function rateLimitMiddleware(req, res, next) {
    const now = Date.now();
    if (hits.size > 10000) sweep();

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${ip}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    const remaining = Math.max(0, max - entry.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

    if (entry.count > max) {
      const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      return res.status(429).json({
        message: 'Too many requests. Please try again later.',
        code: 'RATE_LIMITED',
      });
    }
    return next();
  };
}

module.exports = { rateLimit };
