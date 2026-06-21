import bcrypt from 'bcrypt';

// Reduced for development on Windows (bcrypt is slow without proper compilation)
// TODO: Use 10+ in production or rebuild bcrypt: npm rebuild bcrypt
const SALT_ROUNDS = 4;

/**
 * Hash a plain text password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  // DEV MODE: Skip slow bcrypt for development on Windows
  // Remove this in production!
  if (process.env.SKIP_BCRYPT === 'true') {
    console.log('⚠️  DEV MODE: Skipping bcrypt hashing (using fake hash)');
    return Promise.resolve('dev-mode-fake-hash');
  }

  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Compare a plain text password with a hashed password
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  // DEV MODE: Skip slow bcrypt for development on Windows
  // Remove this in production!
  if (process.env.SKIP_BCRYPT === 'true') {
    console.log('⚠️  DEV MODE: Skipping bcrypt verification (accepting Test123456)');
    return Promise.resolve(password === 'Test123456'); // Allow any user with this password
  }

  return bcrypt.compare(password, hash);
}

/**
 * Validate password strength
 * Requirements: At least 8 characters, 1 uppercase, 1 lowercase, 1 number
 */
export function validatePasswordStrength(password: string): { valid: boolean; message?: string } {
  if (password.length < 8) {
    return { valid: false, message: 'Password must be at least 8 characters long' };
  }

  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }

  if (!/[a-z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one lowercase letter' };
  }

  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }

  return { valid: true };
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
