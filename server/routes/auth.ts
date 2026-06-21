import { Router } from 'express';
import type { Request, Response } from 'express';
import { signup, login, requestPasswordReset, resetPassword, getUserFromToken } from '../services/auth.service.ts';
import { blockToken, } from '../auth/tokenBlocklist.ts';
import { decodeTokenExpiry } from '../auth/jwt.ts';

const router = Router();

/**
 * POST /api/auth/signup
 * Register a new user
 */
router.post('/signup', async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await signup({ email, password, name });

    // Set HTTP-only cookie with JWT token
    res.cookie('auth_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.status(201).json({
      message: 'User created successfully',
      user: result.user,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Failed to create user',
    });
  }
});

/**
 * POST /api/auth/login
 * Login with email and password
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await login({ email, password });

    // Set HTTP-only cookie with JWT token
    console.log('🍪 Setting auth_token cookie for:', email);
    console.log('🍪 Token length:', result.token.length);
    res.cookie('auth_token', result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax', // Changed from 'strict' to 'lax' for localhost
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    res.json({
      message: 'Login successful',
      user: result.user,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(401).json({
      error: error instanceof Error ? error.message : 'Invalid credentials',
    });
  }
});

/**
 * POST /api/auth/logout
 * Logout user (clear cookie)
 */
router.post('/logout', (req: Request, res: Response) => {
  const token = req.cookies?.auth_token;
  if (token) {
    blockToken(token, decodeTokenExpiry(token));
  }
  res.clearCookie('auth_token');
  res.json({ message: 'Logged out successfully' });
});

/**
 * GET /api/auth/me
 * Get current user from token
 */
router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.cookies.auth_token;
    console.log('🔍 /me endpoint - cookies:', Object.keys(req.cookies));
    console.log('🔍 auth_token present:', !!token);

    if (!token) {
      console.log('❌ No auth_token cookie found');
      return res.status(401).json({ error: 'Not authenticated' });
    }

    console.log('✅ Token found, verifying...');
    const user = await getUserFromToken(token);
    console.log('✅ User verified:', user.email);

    res.json({ user });
  } catch (error) {
    console.error('❌ Get user error:', error);
    res.status(401).json({
      error: 'Invalid or expired session',
    });
  }
});

/**
 * POST /api/auth/request-reset
 * Request password reset
 */
router.post('/request-reset', async (req: Request, res: Response) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const result = await requestPasswordReset(email);

    res.json(result);
  } catch (error) {
    console.error('Request reset error:', error);
    res.status(500).json({
      error: 'Failed to process password reset request',
    });
  }
});

/**
 * POST /api/auth/reset-password
 * Reset password with token
 */
router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token and new password are required' });
    }

    const result = await resetPassword({ token, newPassword });

    res.json(result);
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Failed to reset password',
    });
  }
});

export default router;
