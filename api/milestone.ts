import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, and, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/milestone
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const milestones = await db.query.milestones.findMany({
      where: eq(schema.milestones.userId, userId),
      orderBy: [desc(schema.milestones.createdAt)],
    });
    res.json({ milestones });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/milestone — add a new milestone by days
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { days, dateAchieved } = req.body;

    if (!days || !dateAchieved) {
      return res.status(400).json({ error: "days and dateAchieved are required" });
    }

    const [milestone] = await db
      .insert(schema.milestones)
      .values({ userId, days: Number(days), dateAchieved, celebrated: false })
      .returning();

    const milestones = await db.query.milestones.findMany({
      where: eq(schema.milestones.userId, userId),
      orderBy: [desc(schema.milestones.createdAt)],
    });

    res.status(201).json({ milestone, milestones });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/milestone/:id — mark celebrated (or any patch)
router.put("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { celebrated } = req.body;

    const [updated] = await db
      .update(schema.milestones)
      .set({ celebrated })
      .where(and(eq(schema.milestones.id, req.params.id), eq(schema.milestones.userId, userId)))
      .returning();

    if (!updated) return res.status(404).json({ error: "Milestone not found" });

    const milestones = await db.query.milestones.findMany({
      where: eq(schema.milestones.userId, userId),
      orderBy: [desc(schema.milestones.createdAt)],
    });

    res.json({ milestone: updated, milestones });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
