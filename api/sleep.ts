import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, and, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/sleep - Get all sleep logs for the current user
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const sleeps = await db.query.logs.findMany({
      where: eq(schema.logs.userId, userId),
      orderBy: [desc(schema.logs.date)],
    });
    res.json({ sleeps });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/sleep - Create a new sleep log
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { date, sleep } = req.body;
    const [log] = await db
      .insert(schema.logs)
      .values({ userId, date, sleep })
      .returning();
    res.status(201).json({ log });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/sleep/:id - Update a sleep log by ID
router.put("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const { sleep } = req.body;
    const [updated] = await db
      .update(schema.logs)
      .set({ sleep })
      .where(and(eq(schema.logs.id, id), eq(schema.logs.userId, userId)))
      .returning();
    if (!updated) return res.status(404).json({ error: "Sleep log not found" });
    res.json({ log: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/sleep/:id - Delete a sleep log by ID
router.delete("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const [deleted] = await db
      .delete(schema.logs)
      .where(and(eq(schema.logs.id, id), eq(schema.logs.userId, userId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: "Sleep log not found" });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;