import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

async function listReflections(userId: string) {
  return db.query.reflections.findMany({
    where: eq(schema.reflections.userId, userId),
    orderBy: [desc(schema.reflections.createdAt)],
    limit: 50,
  });
}

// GET /api/reflections
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    res.json({ reflections: await listReflections(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/reflections — replace all reflections for the user
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { reflections, dateGenerated } = req.body as {
      reflections: Array<{
        title: string;
        description: string;
        confidence: 'high' | 'medium' | 'low';
        trend: 'improving' | 'stable' | 'declining';
      }>;
      dateGenerated?: string;
    };

    if (!Array.isArray(reflections)) {
      return res.status(400).json({ error: "reflections array is required" });
    }

    const date =
      dateGenerated ?? new Date().toISOString().split('T')[0];

    await db.delete(schema.reflections).where(eq(schema.reflections.userId, userId));

    if (reflections.length > 0) {
      await db.insert(schema.reflections).values(
        reflections.map((r) => ({
          userId,
          dateGenerated: date,
          title: r.title,
          description: r.description,
          confidence: r.confidence,
          trend: r.trend,
        }))
      );
    }

    res.json({ reflections: await listReflections(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PATCH /api/reflections/:id/feedback
router.patch("/:id/feedback", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { feedback } = req.body as { feedback: 'helpful' | 'not_helpful' };

    await db
      .update(schema.reflections)
      .set({ feedback })
      .where(eq(schema.reflections.id, req.params.id));

    res.json({ reflections: await listReflections(userId) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
