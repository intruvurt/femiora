import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, and, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

async function getUserCycles(userId: string) {
  return db.query.cycles.findMany({
    where: eq(schema.cycles.userId, userId),
    orderBy: [desc(schema.cycles.startDate)],
  });
}

// GET /api/cycle
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    res.json({ cycles: await getUserCycles(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/cycle/period — log a period day
router.post("/period", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { date } = req.body as { date: string };

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ error: "date (YYYY-MM-DD) is required" });
    }

    const cycles = await getUserCycles(userId);

    // Find a cycle whose startDate is within 35 days before this date
    const dateMs = new Date(date).getTime();
    const existing = cycles.find((c) => {
      const startMs = new Date(c.startDate).getTime();
      const diff = (dateMs - startMs) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 35;
    });

    if (existing) {
      const periodDays = Array.from(new Set([...existing.periodDays, date])).sort();
      await db
        .update(schema.cycles)
        .set({ periodDays })
        .where(eq(schema.cycles.id, existing.id));
    } else {
      await db.insert(schema.cycles).values({ userId, startDate: date, periodDays: [date] });
    }

    res.json({ cycles: await getUserCycles(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/cycle/period/:date — remove a period day
router.delete("/period/:date", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { date } = req.params;

    const cycles = await getUserCycles(userId);
    const containing = cycles.find((c) => c.periodDays.includes(date));

    if (containing) {
      const periodDays = containing.periodDays.filter((d) => d !== date);
      if (periodDays.length === 0) {
        await db.delete(schema.cycles).where(eq(schema.cycles.id, containing.id));
      } else {
        await db.update(schema.cycles).set({ periodDays }).where(eq(schema.cycles.id, containing.id));
      }
    }

    res.json({ cycles: await getUserCycles(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/cycle — create a cycle directly
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { startDate, periodDays } = req.body;
    const [cycle] = await db.insert(schema.cycles).values({ userId, startDate, periodDays }).returning();
    res.status(201).json({ cycle, cycles: await getUserCycles(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/cycle/:id
router.delete("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    await db
      .delete(schema.cycles)
      .where(and(eq(schema.cycles.id, req.params.id), eq(schema.cycles.userId, userId)));
    res.json({ cycles: await getUserCycles(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
