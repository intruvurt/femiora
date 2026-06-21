import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq, and, desc } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/journal - Get all journal entries for the current user
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const journals = await db.query.journals.findMany({
      where: eq(schema.journals.userId, userId),
      orderBy: [desc(schema.journals.createdAt)],
    });
    res.json({ journals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/journal - Create a new journal entry
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { content, date } = req.body;
    const [journal] = await db
      .insert(schema.journals)
      .values({ userId, content, date })
      .returning();
    res.status(201).json({ journal });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/journal/:id - Update a journal entry by ID
router.put("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const { content } = req.body;
    const [updated] = await db
      .update(schema.journals)
      .set({ content })
      .where(and(eq(schema.journals.id, id), eq(schema.journals.userId, userId)))
      .returning();
    if (!updated) return res.status(404).json({ error: "Journal entry not found" });
    res.json({ journal: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/journal/:id - Delete a journal entry by ID
router.delete("/:id", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { id } = req.params;
    const [deleted] = await db
      .delete(schema.journals)
      .where(and(eq(schema.journals.id, id), eq(schema.journals.userId, userId)))
      .returning();
    if (!deleted) return res.status(404).json({ error: "Journal entry not found" });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;