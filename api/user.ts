import { Router } from 'express';
import type { Request, Response } from 'express';
import { db } from '../lib/db.ts';
import * as schema from '../db/schema.ts';
import { eq, desc } from 'drizzle-orm';
import { getUserId } from '../server/auth/getUserId.ts';

const router = Router();

// GET /api/user/me — combined bootstrap payload
router.get('/me', async (req: Request, res: Response) => {
  try {
    const userId = await getUserId(req);

    const [user, logs, milestones, cycles, reflections] = await Promise.all([
      db.query.users.findFirst({ where: eq(schema.users.id, userId) }),
      db.query.logs.findMany({
        where: eq(schema.logs.userId, userId),
        orderBy: [desc(schema.logs.date)],
      }),
      db.query.milestones.findMany({ where: eq(schema.milestones.userId, userId) }),
      db.query.cycles.findMany({
        where: eq(schema.cycles.userId, userId),
        orderBy: [desc(schema.cycles.startDate)],
      }),
      db.query.reflections.findMany({
        where: eq(schema.reflections.userId, userId),
        orderBy: [desc(schema.reflections.createdAt)],
        limit: 50,
      }),
    ]);

    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({ user, logs, milestones, cycles, reflections });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/user/me — update profile fields
router.patch('/me', async (req: Request, res: Response) => {
  try {
    const userId = await getUserId(req);
    const { tier, appState, settings, partnerAccess, currentStreak, lastLogDate } = req.body;

    const patch: Record<string, unknown> = {};
    if (tier !== undefined) patch.tier = tier;
    if (appState !== undefined) patch.appState = appState;
    if (settings !== undefined) patch.settings = settings;
    if (partnerAccess !== undefined) patch.partnerAccess = partnerAccess;
    if (currentStreak !== undefined) patch.currentStreak = currentStreak;
    if (lastLogDate !== undefined) patch.lastLogDate = lastLogDate;

    const [updated] = await db
      .update(schema.users)
      .set(patch)
      .where(eq(schema.users.id, userId))
      .returning();

    if (!updated) return res.status(404).json({ error: 'User not found' });
    res.json({ user: updated });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/user/me/data — wipe all user data, keep account
router.delete('/me/data', async (req: Request, res: Response) => {
  try {
    const userId = await getUserId(req);

    await Promise.all([
      db.delete(schema.logs).where(eq(schema.logs.userId, userId)),
      db.delete(schema.reflections).where(eq(schema.reflections.userId, userId)),
      db.delete(schema.milestones).where(eq(schema.milestones.userId, userId)),
      db.delete(schema.cycles).where(eq(schema.cycles.userId, userId)),
    ]);

    const [user] = await db
      .update(schema.users)
      .set({ currentStreak: 0, lastLogDate: '' })
      .where(eq(schema.users.id, userId))
      .returning();

    res.json({ user });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
