// services/api.ts
// Client-safe types and fetch functions.
// All types are standalone — no server or DB imports.

export { sensations } from './api.shared';
export type { Sensation, DailyLog } from './api.shared';

// ─── Types ────────────────────────────────────────────────────────────────────

export type Tier = 'free' | 'core' | 'premium';
export type AppState = 'onboarding' | 'dashboard';
export type Theme = 'light' | 'dark';

export type UserSettings = {
  name: string;
  theme: Theme;
  remindersEnabled: boolean;
  reminderTime: string;
  customPrompts: string[];
  focusAreas: string[];
  onboardingIntent: string;
};

export type PartnerAccess = {
  enabled: boolean;
  partnerEmail: string | null;
};

export type UserProfile = {
  id: string;
  email: string;
  tier: Tier;
  appState: AppState;
  settings: UserSettings;
  partnerAccess: PartnerAccess;
  currentStreak: number;
  lastLogDate: string;
  createdAt: Date;
};

export type UserLog = {
  id: string;
  userId: string;
  date: string;
  mood: 'Happy' | 'Calm' | 'Energetic' | 'Tired' | 'Anxious' | 'Okay' | 'Stressed' | null;
  sleep: number | null;
  note: string | null;
  sensations: string[] | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Reflection = {
  id: string;
  userId: string;
  dateGenerated: string;
  title: string;
  description: string;
  confidence: 'high' | 'medium' | 'low';
  trend: 'improving' | 'stable' | 'declining';
  feedback: 'helpful' | 'not_helpful' | null;
  createdAt: Date;
};

export type Milestone = {
  id: string;
  userId: string;
  days: number;
  dateAchieved: string;
  celebrated: boolean;
  createdAt: Date;
};

export type Cycle = {
  id: string;
  userId: string;
  startDate: string;
  periodDays: string[];
  createdAt: Date;
};

export type View =
  | 'home'
  | 'patterns'
  | 'chat'
  | 'journal'
  | 'profile'
  | 'weeklySummary'
  | 'trendsView'
  | 'liveCoach'
  | 'clinicianSummary'
  | 'partnerView'
  | 'sitWithIt';

// ─── HTTP client ──────────────────────────────────────────────────────────────

const API = (import.meta as any).env?.VITE_API_BASE_URL ?? 'http://localhost:3001';

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as any).error ?? `API error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

export async function fetchUserData(): Promise<{
  user: UserProfile;
  logs: UserLog[];
  reflections: Reflection[];
  milestones: Milestone[];
  cycles: Cycle[];
}> {
  return apiFetch('/api/user/me');
}

// ─── User profile ─────────────────────────────────────────────────────────────

export async function updateUserProfile(
  patch: Partial<Omit<UserProfile, 'id' | 'createdAt' | 'settings' | 'partnerAccess'>> & {
    settings?: Partial<UserSettings>;
    partnerAccess?: Partial<PartnerAccess>;
  }
): Promise<UserProfile> {
  const { user } = await apiFetch<{ user: UserProfile }>('/api/user/me', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
  return user;
}

export async function resetAllData(): Promise<{ user: UserProfile }> {
  return apiFetch('/api/user/me/data', { method: 'DELETE' });
}

export async function signOut(): Promise<void> {
  await apiFetch('/api/auth/logout', { method: 'POST' });
}

// ─── Logs ─────────────────────────────────────────────────────────────────────

export async function saveLog(
  entry: import('./api.shared').DailyLog
): Promise<{ logs: UserLog[]; user: UserProfile }> {
  const { user } = await apiFetch<{ log: UserLog; user: UserProfile }>('/api/log', {
    method: 'POST',
    body: JSON.stringify(entry),
  });
  const logs = await apiFetch<UserLog[]>('/api/log');
  return { logs, user };
}

// ─── Reflections ──────────────────────────────────────────────────────────────

export async function saveReflections(
  reflections: Omit<Reflection, 'id' | 'userId' | 'createdAt' | 'feedback'>[]
): Promise<Reflection[]> {
  const { reflections: updated } = await apiFetch<{ reflections: Reflection[] }>('/api/reflections', {
    method: 'POST',
    body: JSON.stringify({ reflections }),
  });
  return updated;
}

export async function saveReflectionFeedback(
  reflectionId: string,
  feedback: 'helpful' | 'not_helpful'
): Promise<Reflection[]> {
  const { reflections } = await apiFetch<{ reflections: Reflection[] }>(
    `/api/reflections/${reflectionId}/feedback`,
    { method: 'PATCH', body: JSON.stringify({ feedback }) }
  );
  return reflections;
}

// ─── Milestones ───────────────────────────────────────────────────────────────

export async function addMilestone(data: {
  days: number;
  dateAchieved: string;
}): Promise<Milestone[]> {
  const { milestones } = await apiFetch<{ milestones: Milestone[] }>('/api/milestone', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return milestones;
}

export async function markMilestoneAsCelebrated(milestoneId: string): Promise<Milestone[]> {
  const { milestones } = await apiFetch<{ milestones: Milestone[] }>(
    `/api/milestone/${milestoneId}`,
    { method: 'PUT', body: JSON.stringify({ celebrated: true }) }
  );
  return milestones;
}

// ─── Cycles / period days ─────────────────────────────────────────────────────

export async function logPeriodDay(date: string): Promise<Cycle[]> {
  const { cycles } = await apiFetch<{ cycles: Cycle[] }>('/api/cycle/period', {
    method: 'POST',
    body: JSON.stringify({ date }),
  });
  return cycles;
}

export async function removePeriodDay(date: string): Promise<Cycle[]> {
  const { cycles } = await apiFetch<{ cycles: Cycle[] }>(`/api/cycle/period/${date}`, {
    method: 'DELETE',
  });
  return cycles;
}
