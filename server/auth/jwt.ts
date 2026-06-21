import jwt from 'jsonwebtoken';
import crypto from 'crypto';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

export interface JWTPayload {
  userId: string;
  email: string;
  iat?: number;
  exp?: number;
}

export function generateToken(payload: Omit<JWTPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JWTPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload;
  } catch {
    throw new Error('Invalid or expired token');
  }
}

export function decodeTokenExpiry(token: string): number {
  const decoded = jwt.decode(token) as JWTPayload | null;
  // exp is in seconds, convert to ms; default 7 days from now if missing
  return decoded?.exp ? decoded.exp * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000;
}

export function generateResetToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function getResetTokenExpiry(): Date {
  return new Date(Date.now() + 60 * 60 * 1000);
}
