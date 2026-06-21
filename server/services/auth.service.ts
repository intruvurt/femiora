import { eq } from 'drizzle-orm';
import { db } from '../../lib/db.ts';
import { users } from '../../db/schema.ts';
import { hashPassword, verifyPassword, validatePasswordStrength, validateEmail } from '../auth/password.ts';
import { generateToken, generateResetToken, getResetTokenExpiry, verifyToken, type JWTPayload } from '../auth/jwt.ts';

export interface SignupData {
  email: string;
  password: string;
  name?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ResetPasswordData {
  token: string;
  newPassword: string;
}

/**
 * Register a new user
 */
export async function signup(data: SignupData) {
  const { email, password, name } = data;

  // Validate email
  if (!validateEmail(email)) {
    throw new Error('Invalid email address');
  }

  // Validate password strength
  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    throw new Error(passwordValidation.message || 'Invalid password');
  }

  // Check if user already exists
  const existingUser = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  });

  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create user with default settings
  const [newUser] = await db.insert(users).values({
    email: email.toLowerCase(),
    passwordHash,
    emailVerified: false,
    settings: {
      name: name || 'User',
      theme: 'light',
      remindersEnabled: true,
      reminderTime: '08:00',
      customPrompts: [],
      focusAreas: [],
      onboardingIntent: '',
    },
  }).returning();

  // Generate JWT token
  const token = generateToken({
    userId: newUser.id,
    email: newUser.email,
  });

  return {
    user: {
      id: newUser.id,
      email: newUser.email,
      tier: newUser.tier,
      appState: newUser.appState,
      settings: newUser.settings,
    },
    token,
  };
}

/**
 * Login user with email and password
 */
export async function login(data: LoginData) {
  const { email, password } = data;

  // Find user by email
  const user = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  });

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Verify password
  const isValidPassword = await verifyPassword(password, user.passwordHash);
  if (!isValidPassword) {
    throw new Error('Invalid email or password');
  }

  // Generate JWT token
  const token = generateToken({
    userId: user.id,
    email: user.email,
  });

  return {
    user: {
      id: user.id,
      email: user.email,
      tier: user.tier,
      appState: user.appState,
      settings: user.settings,
    },
    token,
  };
}

/**
 * Request password reset - generates reset token
 */
export async function requestPasswordReset(email: string) {
  const user = await db.query.users.findFirst({
    where: eq(users.email, email.toLowerCase()),
  });

  if (!user) {
    // For security, don't reveal if email exists
    return { message: 'If the email exists, a reset link will be sent' };
  }

  // Generate reset token
  const resetToken = generateResetToken();
  const resetTokenExpiry = getResetTokenExpiry();

  // Save token to database
  await db.update(users)
    .set({
      resetToken,
      resetTokenExpiry,
    })
    .where(eq(users.id, user.id));

  // TODO: Send email with reset link
  // For now, return the token (in production, send via email)
  return {
    message: 'Password reset link sent to email',
    resetToken, // Remove this in production - only send via email
  };
}

/**
 * Reset password using reset token
 */
export async function resetPassword(data: ResetPasswordData) {
  const { token, newPassword } = data;

  // Validate new password
  const passwordValidation = validatePasswordStrength(newPassword);
  if (!passwordValidation.valid) {
    throw new Error(passwordValidation.message || 'Invalid password');
  }

  // Find user with valid reset token
  const user = await db.query.users.findFirst({
    where: eq(users.resetToken, token),
  });

  if (!user) {
    throw new Error('Invalid or expired reset token');
  }

  // Check if token is expired
  if (!user.resetTokenExpiry || user.resetTokenExpiry < new Date()) {
    throw new Error('Reset token has expired');
  }

  // Hash new password
  const passwordHash = await hashPassword(newPassword);

  // Update password and clear reset token
  await db.update(users)
    .set({
      passwordHash,
      resetToken: null,
      resetTokenExpiry: null,
    })
    .where(eq(users.id, user.id));

  return { message: 'Password reset successful' };
}

/**
 * Verify JWT token and get user
 */
export async function getUserFromToken(token: string) {
  try {
    console.log('🔍 getUserFromToken - token length:', token.length);
    const payload = verifyToken(token);
    console.log('✅ Token decoded, looking up user:', payload.userId);

    const user = await db.query.users.findFirst({
      where: eq(users.id, payload.userId),
    });

    if (!user) {
      console.log('❌ User not found in database:', payload.userId);
      throw new Error('User not found');
    }

    console.log('✅ User found:', user.email);
    return {
      id: user.id,
      email: user.email,
      tier: user.tier,
      appState: user.appState,
      settings: user.settings,
    };
  } catch (error) {
    console.error('❌ getUserFromToken error:', error);
    throw error; // Re-throw the actual error instead of a generic one
  }
}
