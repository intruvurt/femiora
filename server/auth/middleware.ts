import type { Request, Response, NextFunction } from 'express';
import { verifyToken, type JWTPayload } from './jwt.ts';
import { isTokenBlocked } from './tokenBlocklist.ts';

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
      userId?: string;
    }
  }
}

export function authenticateUser(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.auth_token;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (isTokenBlocked(token)) {
    return res.status(401).json({ error: 'Session has been revoked. Please log in again.' });
  }

  try {
    const payload = verifyToken(token);
    req.user = payload;
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

export function optionalAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.auth_token;
  if (token && !isTokenBlocked(token)) {
    try {
      const payload = verifyToken(token);
      req.user = payload;
      req.userId = payload.userId;
    } catch {
      // silently ignore
    }
  }
  next();
}
