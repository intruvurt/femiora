import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001';

export interface User {
  id: string;
  email: string;
  tier: 'free' | 'core' | 'premium';
  appState: 'onboarding' | 'dashboard';
  settings: {
    name: string;
    theme: 'light' | 'dark';
    remindersEnabled: boolean;
    reminderTime: string;
    customPrompts: string[];
    focusAreas: string[];
    onboardingIntent: string;
  };
}

export interface AuthResponse {
  message: string;
  user: User;
}

export interface SignupData {
  email: string;
  password: string;
  name?: string;
}

export interface LoginData {
  email: string;
  password: string;
}

/**
 * Sign up a new user
 */
export async function signup(data: SignupData): Promise<AuthResponse> {
  const response = await axios.post<AuthResponse>(`${API_BASE_URL}/api/auth/signup`, data, {
    withCredentials: true, // Include cookies
  });
  return response.data;
}

/**
 * Login user
 */
export async function login(data: LoginData): Promise<AuthResponse> {
  const response = await axios.post<AuthResponse>(`${API_BASE_URL}/api/auth/login`, data, {
    withCredentials: true,
  });
  return response.data;
}

/**
 * Logout user
 */
export async function logout(): Promise<void> {
  await axios.post(`${API_BASE_URL}/api/auth/logout`, {}, {
    withCredentials: true,
  });
}

/**
 * Get current user from session
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const response = await axios.get<{ user: User }>(`${API_BASE_URL}/api/auth/me`, {
      withCredentials: true,
    });
    return response.data.user;
  } catch (error) {
    return null;
  }
}

/**
 * Request password reset
 */
export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  const response = await axios.post<{ message: string }>(`${API_BASE_URL}/api/auth/request-reset`, {
    email,
  });
  return response.data;
}

/**
 * Reset password with token
 */
export async function resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
  const response = await axios.post<{ message: string }>(`${API_BASE_URL}/api/auth/reset-password`, {
    token,
    newPassword,
  });
  return response.data;
}
