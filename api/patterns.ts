import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/patterns - Get computed patterns for the current user
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);

    // Fetch user logs and cycles
    const logs = await db.query.logs.findMany({
      where: eq(schema.logs.userId, userId),
    });
    const cycles = await db.query.cycles.findMany({
      where: eq(schema.cycles.userId, userId),
    });

    // Example: Compute simple patterns (replace with your real logic)
    const moodCounts: Record<string, number> = {};
    logs.forEach(log => {
      if (log.mood) moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
    });

    const avgSleep =
      logs.reduce((sum, log) => sum + (log.sleep || 0), 0) /
      (logs.filter(log => log.sleep !== undefined).length || 1);

    // Return computed patterns
    res.json({
      moodCounts,
      avgSleep,
      cycleCount: cycles.length,
      // Add more pattern insights as needed
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;