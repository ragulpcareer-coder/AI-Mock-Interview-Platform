import { Router } from "express";
import { getDatabaseStatus, isDatabaseReady } from "../config/db.js";
import { getAIStatus } from "../services/ai.service.js";

const router = Router();

router.get("/", (_req, res) => {
  const databaseStatus = getDatabaseStatus();
  const ai = getAIStatus();

  return res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    database: isDatabaseReady() ? "connected" : "memory",
    databaseDetails: databaseStatus,
    aiConfigured: ai.configured,
    ai,
  });
});

export default router;
