import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { uploadSingle } from "../middleware/upload.js";
import { parseResume } from "../controllers/resume.controller.js";

const router = Router();

router.post("/parse", requireAuth, uploadSingle, parseResume);

export default router;
