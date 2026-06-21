import express from "express";
import {
  getLogByDate,
  listRecentLogs,
  saveLog,
  deleteLog,
  getMyProfile,
  ApiError,
} from "../services/api.server.ts";

const router = express.Router();

// Get log by date
router.get("/:date", async (req, res) => {
  try {
    const log = await getLogByDate(req.params.date);
    res.json(log);
  } catch (err) {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message, code: err.code, details: err.details });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

// List recent logs
router.get("/", async (req, res) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const logs = await listRecentLogs(limit);
    res.json(logs);
  } catch (err) {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message, code: err.code, details: err.details });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

// Save (upsert) log — returns { log, user } so streak is reflected immediately
router.post("/", async (req, res) => {
  try {
    const log = await saveLog(req.body);
    const user = await getMyProfile();
    res.json({ log, user });
  } catch (err) {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message, code: err.code, details: err.details });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

// Delete log by ID
router.delete("/:id", async (req, res) => {
  try {
    const result = await deleteLog(req.params.id);
    res.json(result);
  } catch (err) {
    if (err instanceof ApiError) {
      res.status(err.status).json({ error: err.message, code: err.code, details: err.details });
    } else {
      res.status(500).json({ error: "Internal server error" });
    }
  }
});

export default router;