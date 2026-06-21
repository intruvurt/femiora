import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, and, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/signal - Get all signals for the current user
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const signals = await db.query.signals.findMany({
      where: eq(schema.signals.userId, userId),
      orderBy: [desc(schema.signals.createdAt)],
    });
    res.json({ signals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/signal - Create a new signal
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { type, value, date } = req.body;
    const [signal] = await db
      .insert(schema.signals)
      .values({ userId, type, value, date })
      .returning();
    res.status(201).json({ signal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/signal/:id - Update a signal by ID
router.put("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const { type, value } = req.body;
    const [updated] = await db
      .update(schema.signals)
      .set({ type, value })
      .where(and(eq(schema.signals.id, id), eq(schema.signals.userId, userId)))
      .returning();
    if (!updated) return res.status(404).json({ error: "Signal not found" });
    res.json({ signal: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/signal/:id - Delete a signal by ID
router.delete("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const [deleted] = await db
      .delete(schema.signals)
      .where(and(eq(schema.signals.id, id), eq(schema.signals.userId, userId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: "Signal not found" });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;