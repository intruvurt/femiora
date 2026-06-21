import { Router } from "express";
import { db } from "../lib/db.ts";
import * as schema from "../db/schema.ts";
import { eq } from "drizzle-orm";
import { getUserId } from "../server/auth/getUserId.ts";

const router = Router();

// GET /api/partner - Get current user's partner access info
router.get("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const user = await db.query.users.findFirst({
      where: eq(schema.users.id, userId),
    });
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ partnerAccess: user.partnerAccess });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /api/partner - Add partner access info
router.post("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { partnerEmail } = req.body;
    const updated = await db
      .update(schema.users)
      .set({ partnerAccess: { enabled: true, partnerEmail } })
      .where(eq(schema.users.id, userId));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /api/partner - Update partner access info
router.put("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const { enabled, partnerEmail } = req.body;
    const updated = await db
      .update(schema.users)
      .set({ partnerAccess: { enabled, partnerEmail } })
      .where(eq(schema.users.id, userId));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /api/partner - Remove partner access
router.delete("/", async (req, res) => {
  try {
    const userId = await getUserId(req);
    const updated = await db
      .update(schema.users)
      .set({ partnerAccess: { enabled: false, partnerEmail: null } })
      .where(eq(schema.users.id, userId));
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;