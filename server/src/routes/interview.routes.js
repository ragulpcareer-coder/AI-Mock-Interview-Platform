import { Router } from "express";
import {
  createInterview,
  parseResume,
  createVoiceToken,
  getInterview,
  listInterviews,
  listOrgInterviews,
  overrideAnswerScore,
  submitAnswer,
  submitFollowUp,
  getPublicInterview,
  endInterview,
  askInterviewDoubt,
} from "../controllers/interview.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/public/:id", getPublicInterview);

router.use(requireAuth);
router.get("/", listInterviews);
router.get("/org", requireRole("recruiter", "admin"), listOrgInterviews);
router.post("/", createInterview);
router.post("/resume/parse", parseResume);
router.get("/voice/token", createVoiceToken);
router.get("/:id", getInterview);
router.post("/:id/answer", submitAnswer);
router.post("/:id/follow-up", submitFollowUp);
router.post("/:id/followup", submitFollowUp);
router.post("/:id/end", endInterview);
router.post("/:id/doubts", askInterviewDoubt);
router.patch(
  "/:id/questions/:questionIndex/override",
  requireRole("recruiter", "admin"),
  overrideAnswerScore,
);

export default router;
