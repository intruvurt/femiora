import rateLimit from 'express-rate-limit';

const onLimitReached = (req: any, res: any) => {
  res.status(429).json({ error: 'Too many requests. Please slow down.' });
};

// Brute force protection on auth endpoints — 10 attempts per 15 min per IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: onLimitReached,
  keyGenerator: (req) => req.ip ?? 'unknown',
});

// Per-user limiter for expensive AI endpoints (Ora chat, insights)
// 30 requests per hour — roughly one every 2 minutes
export const aiLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: onLimitReached,
  // Key by userId from JWT (set by authenticateUser middleware)
  keyGenerator: (req: any) => req.userId ?? req.ip ?? 'unknown',
});

// General API guard — 200 requests per 15 min per user
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: onLimitReached,
  keyGenerator: (req: any) => req.userId ?? req.ip ?? 'unknown',
});
