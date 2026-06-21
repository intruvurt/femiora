import jwt from 'jsonwebtoken';

function getNeonJWTSecret() {
  const secret = process.env.NEON_JWT_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('Missing NEON_JWT_SECRET or JWT_SECRET in environment variables');
  }
  return secret;
}

export async function verifyNeonToken(token: string): Promise<boolean> {
  try {
    const secret = getNeonJWTSecret();
    // You may want to return the decoded payload for more advanced checks
    const decoded = jwt.verify(token, secret);
    // Optionally, check claims here (e.g., expiration, audience, etc.)
    return !!decoded;
  } catch (err) {
    return false;
  }
}