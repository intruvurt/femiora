// server/services/api.server.ts
import { db } from "../../lib/db.ts";
import { createClient } from "@supabase/supabase-js";
import { getUserId } from "../auth/getUserId.ts";
import * as schema from "../../db/schema.ts";
import { and, eq, desc } from "drizzle-orm";
import { getDateString } from "../../utils/dates.ts";

// Server-side Supabase client
const getSupabase = () => {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
  return createClient(supabaseUrl, supabaseAnonKey);
};

/**
 * Server-only service layer (DB + auth).
 * Your Express routes should call these functions.
 * Do NOT import this from any Vite/front-end code.
 */

export type ISODate = string; // YYYY-MM-DD

type ApiErrorPayload =
  | { error?: string; message?: string; code?: string; details?: unknown }
  | undefined;

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(status: number, message: string, code?: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  toJSON() {
    return { message: this.message, code: this.code, details: this.details };
  }
}

function requireISODate(date: string, label = "date"): ISODate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new ApiError(400, `Invalid ${label}. Expected YYYY-MM-DD`, "bad_date", { date });
  }
  return date as ISODate;
}

async function requireUserId(): Promise<string> {
  try {
    const uid = await getUserId();
    if (!uid) throw new ApiError(401, "Not authenticated", "auth_missing");
    return uid;
  } catch (e: any) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(401, "Not authenticated", "auth_failed", e?.message || e);
  }
}

/* ----------------------------- USERS ----------------------------- */

export type UserProfile = typeof schema.users.$inferSelect;
export type UserProfilePatch = Partial<Omit<typeof schema.users.$inferInsert, "id" | "createdAt">>;

export async function getMyProfile(): Promise<UserProfile> {
  const userId = await requireUserId();

  const row = await db.query.users.findFirst({
    where: eq(schema.users.id, userId),
  });

  if (!row) throw new ApiError(404, "User profile not found", "user_not_found");
  return row;
}

export async function updateMyProfile(patch: UserProfilePatch): Promise<UserProfile> {
  const userId = await requireUserId();

  // allow only known fields
  const safe: any = {};
  if (patch.tier !== undefined) safe.tier = patch.tier;
  if (patch.appState !== undefined) safe.appState = patch.appState;
  if (patch.settings !== undefined) safe.settings = patch.settings;
  if (patch.partnerAccess !== undefined) safe.partnerAccess = patch.partnerAccess;
  if (patch.currentStreak !== undefined) safe.currentStreak = patch.currentStreak;
  if (patch.lastLogDate !== undefined) safe.lastLogDate = patch.lastLogDate;

  const updated = await db
    .update(schema.users)
    .set(safe)
    .where(eq(schema.users.id, userId))
    .returning();

  if (!updated?.[0]) throw new ApiError(404, "User profile not found", "user_not_found");
  return updated[0];
}

/* ------------------------------ LOGS ------------------------------ */

export type LogRow = typeof schema.logs.$inferSelect;
export type SaveLogInput = {
  date?: string; // defaults today
  mood?: (typeof schema.moodEnum.enumValues)[number] | null;
  sleep?: number | null;
  note?: string | null;
  sensations?: string[] | null;
};

export async function getLogByDate(date: string): Promise<LogRow | null> {
  const userId = await requireUserId();
  const d = requireISODate(date);

  const row = await db.query.logs.findFirst({
    where: and(eq(schema.logs.userId, userId), eq(schema.logs.date, d)),
  });

  return row ?? null;
}

export async function listRecentLogs(limit = 60): Promise<LogRow[]> {
  const userId = await requireUserId();
  const n = Number.isFinite(limit) ? Math.max(1, Math.min(365, Math.floor(limit))) : 60;

  return db.query.logs.findMany({
    where: eq(schema.logs.userId, userId),
    orderBy: desc(schema.logs.date),
    limit: n,
  });
}

/**
 * Contract from your schema comments:
 * - "Each user has at most one log entry per calendar day"
 * - Upsert daily via saveLog
 */
export async function saveLog(input: SaveLogInput): Promise<LogRow> {
  const userId = await requireUserId();
  const d = requireISODate(input.date ?? getDateString(new Date()), "date");

  const existing = await db.query.logs.findFirst({
    where: and(eq(schema.logs.userId, userId), eq(schema.logs.date, d)),
  });

  const payload: any = {
    userId,
    date: d,
    mood: input.mood ?? null,
    sleep: input.sleep ?? null,
    note: input.note ?? null,
    sensations: input.sensations ?? null,
    updatedAt: new Date(),
  };

  if (existing) {
    const updated = await db
      .update(schema.logs)
      .set(payload)
      .where(eq(schema.logs.id, existing.id))
      .returning();

    if (!updated?.[0]) throw new ApiError(500, "Failed to update log", "log_update_failed");
    await syncUserStreakAfterLog(userId, d);
    return updated[0];
  }

  const inserted = await db
    .insert(schema.logs)
    .values({ ...payload, createdAt: new Date() })
    .returning();

  if (!inserted?.[0]) throw new ApiError(500, "Failed to create log", "log_insert_failed");
  await syncUserStreakAfterLog(userId, d);
  return inserted[0];
}

export async function deleteLog(id: string): Promise<{ ok: true }> {
  const userId = await requireUserId();

  const deleted = await db
    .delete(schema.logs)
    .where(and(eq(schema.logs.id, id), eq(schema.logs.userId, userId)))
    .returning({ id: schema.logs.id });

  if (!deleted?.[0]) throw new ApiError(404, "Log not found", "log_not_found");
  return { ok: true };
}

/**
 * Minimal streak sync:
 * - Updates users.lastLogDate to the provided date
 * - If previous lastLogDate was yesterday, increment streak; else reset to 1
 * This matches your schema fields without overengineering.
 */
async function syncUserStreakAfterLog(userId: string, loggedDate: ISODate) {
  const profile = await db.query.users.findFirst({ where: eq(schema.users.id, userId) });
  if (!profile) return;

  const prev = (profile.lastLogDate || "") as string;

  const logged = new Date(`${loggedDate}T00:00:00Z`);
  const prevDate = prev && /^\d{4}-\d{2}-\d{2}$/.test(prev) ? new Date(`${prev}T00:00:00Z`) : null;

  const oneDay = 24 * 60 * 60 * 1000;

  let nextStreak = 1;
  if (prevDate) {
    const diffDays = Math.round((logged.getTime() - prevDate.getTime()) / oneDay);
    if (diffDays === 1) nextStreak = (profile.currentStreak ?? 0) + 1;
    else if (diffDays === 0) nextStreak = profile.currentStreak ?? 1; // same day overwrite
    else nextStreak = 1;
  }

  await db
    .update(schema.users)
    .set({
      lastLogDate: loggedDate,
      currentStreak: nextStreak,
    })
    .where(eq(schema.users.id, userId));
}

/* --------------------------- REFLECTIONS --------------------------- */

export type ReflectionRow = typeof schema.reflections.$inferSelect;
export type NewReflection = Omit<typeof schema.reflections.$inferInsert, "id" | "userId" | "createdAt">;

export async function listReflections(limit = 50): Promise<ReflectionRow[]> {
  const userId = await requireUserId();
  const n = Number.isFinite(limit) ? Math.max(1, Math.min(200, Math.floor(limit))) : 50;

  return db.query.reflections.findMany({
    where: eq(schema.reflections.userId, userId),
    orderBy: desc(schema.reflections.createdAt),
    limit: n,
  });
}

/**
 * Contract from your schema comments:
 * - saveReflections clears previous reflections and inserts new set
 */
export async function saveReflections(input: {
  dateGenerated?: string;
  reflections: Array<{
    title: string;
    description: string;
    confidence: (typeof schema.confidenceEnum.enumValues)[number];
    trend: (typeof schema.trendEnum.enumValues)[number];
  }>;
}): Promise<{ ok: true; count: number }> {
  const userId = await requireUserId();
  const dateGenerated = requireISODate(
    input.dateGenerated ?? getDateString(new Date()),
    "dateGenerated"
  );

  // wipe old
  await db.delete(schema.reflections).where(eq(schema.reflections.userId, userId));

  if (!input.reflections?.length) return { ok: true, count: 0 };

  const rows = input.reflections.map((r) => ({
    userId,
    dateGenerated,
    title: r.title,
    description: r.description,
    confidence: r.confidence,
    trend: r.trend,
    createdAt: new Date(),
  }));

  await db.insert(schema.reflections).values(rows as any);
  return { ok: true, count: rows.length };
}

export async function setReflectionFeedback(id: string, feedback: (typeof schema.feedbackEnum.enumValues)[number] | null) {
  const userId = await requireUserId();

  const updated = await db
    .update(schema.reflections)
    .set({ feedback: feedback ?? null })
    .where(and(eq(schema.reflections.id, id), eq(schema.reflections.userId, userId)))
    .returning({ id: schema.reflections.id, feedback: schema.reflections.feedback });

  if (!updated?.[0]) throw new ApiError(404, "Reflection not found", "reflection_not_found");
  return updated[0];
}

/* --------------------------- MILESTONES --------------------------- */

export type MilestoneRow = typeof schema.milestones.$inferSelect;

export async function listMilestones(): Promise<MilestoneRow[]> {
  const userId = await requireUserId();
  return db.query.milestones.findMany({
    where: eq(schema.milestones.userId, userId),
    orderBy: desc(schema.milestones.createdAt),
  });
}

export async function createMilestone(input: { days: number; dateAchieved: string }): Promise<MilestoneRow> {
  const userId = await requireUserId();
  const dateAchieved = requireISODate(input.dateAchieved, "dateAchieved");

  const inserted = await db
    .insert(schema.milestones)
    .values({
      userId,
      days: input.days,
      dateAchieved,
      celebrated: false,
      createdAt: new Date(),
    })
    .returning();

  if (!inserted?.[0]) throw new ApiError(500, "Failed to create milestone", "milestone_insert_failed");
  return inserted[0];
}

export async function setMilestoneCelebrated(id: string, celebrated: boolean): Promise<MilestoneRow> {
  const userId = await requireUserId();

  const updated = await db
    .update(schema.milestones)
    .set({ celebrated })
    .where(and(eq(schema.milestones.id, id), eq(schema.milestones.userId, userId)))
    .returning();

  if (!updated?.[0]) throw new ApiError(404, "Milestone not found", "milestone_not_found");
  return updated[0];
}

/* ----------------------------- CYCLES ----------------------------- */

export type CycleRow = typeof schema.cycles.$inferSelect;

/**
 * Contract from your schema comments:
 * - Managed via logPeriodDay/removePeriodDay
 * - A new cycle is automatically created if a period day is logged more than 20 days after
 *   the start of the previous cycle.
 */
export async function listCycles(limit = 50): Promise<CycleRow[]> {
  const userId = await requireUserId();
  const n = Number.isFinite(limit) ? Math.max(1, Math.min(200, Math.floor(limit))) : 50;

  return db.query.cycles.findMany({
    where: eq(schema.cycles.userId, userId),
    orderBy: desc(schema.cycles.startDate),
    limit: n,
  });
}

function daysBetween(a: ISODate, b: ISODate): number {
  const da = new Date(`${a}T00:00:00Z`).getTime();
  const dbt = new Date(`${b}T00:00:00Z`).getTime();
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.round((dbt - da) / oneDay);
}

export async function logPeriodDay(date: string): Promise<CycleRow> {
  const userId = await requireUserId();
  const d = requireISODate(date, "date");

  // get latest cycle (by startDate desc)
  const latest = await db.query.cycles.findFirst({
    where: eq(schema.cycles.userId, userId),
    orderBy: desc(schema.cycles.startDate),
  });

  // if no cycle, create one starting today with this day included
  if (!latest) {
    const inserted = await db
      .insert(schema.cycles)
      .values({
        userId,
        startDate: d,
        periodDays: [d],
        createdAt: new Date(),
      })
      .returning();

    if (!inserted?.[0]) throw new ApiError(500, "Failed to create cycle", "cycle_insert_failed");
    return inserted[0];
  }

  // if the logged day is > 20 days after latest.startDate, create a new cycle
  const diff = daysBetween(latest.startDate as ISODate, d);
  if (diff > 20) {
    const inserted = await db
      .insert(schema.cycles)
      .values({
        userId,
        startDate: d,
        periodDays: [d],
        createdAt: new Date(),
      })
      .returning();

    if (!inserted?.[0]) throw new ApiError(500, "Failed to create cycle", "cycle_insert_failed");
    return inserted[0];
  }

  // else update existing cycle's periodDays
  const currentDays = Array.isArray(latest.periodDays) ? (latest.periodDays as string[]) : [];
  const nextDays = currentDays.includes(d) ? currentDays : [...currentDays, d].sort();

  const updated = await db
    .update(schema.cycles)
    .set({ periodDays: nextDays })
    .where(and(eq(schema.cycles.id, latest.id), eq(schema.cycles.userId, userId)))
    .returning();

  if (!updated?.[0]) throw new ApiError(500, "Failed to update cycle", "cycle_update_failed");
  return updated[0];
}

export async function removePeriodDay(date: string): Promise<CycleRow | null> {
  const userId = await requireUserId();
  const d = requireISODate(date, "date");

  // find the most recent cycle that contains this day (simple scan on recent cycles)
  const cycles = await db.query.cycles.findMany({
    where: eq(schema.cycles.userId, userId),
    orderBy: desc(schema.cycles.startDate),
    limit: 25,
  });

  const hit = cycles.find((c) => Array.isArray(c.periodDays) && (c.periodDays as string[]).includes(d));
  if (!hit) return null;

  const nextDays = (hit.periodDays as string[]).filter((x) => x !== d);

  const updated = await db
    .update(schema.cycles)
    .set({ periodDays: nextDays })
    .where(and(eq(schema.cycles.id, hit.id), eq(schema.cycles.userId, userId)))
    .returning();

  if (!updated?.[0]) throw new ApiError(500, "Failed to update cycle", "cycle_update_failed");
  return updated[0];
}

/* --------------------- OPTIONAL: SESSION ACCESS --------------------- */

export async function getSession() {
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw new ApiError(401, error.message, "session_error");
  return data.session;
}
