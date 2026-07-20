import { Router } from "express";
import {
  forgotPassword,
  getProfile,
  githubAuth,
  githubAuthCallback,
  githubAuthStart,
  googleAuthCallback,
  googleAuthStart,
  googleAuth,
  login,
  logout,
  promoteUserRole,
  register,
  resetPassword,
  updateProfile,
} from "../controllers/auth.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.get("/google/start", googleAuthStart);
router.get("/google/callback", googleAuthCallback);
router.post("/google", googleAuth);
router.get("/github/start", githubAuthStart);
router.get("/github/callback", githubAuthCallback);
router.post("/github", githubAuth);
router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/me", requireAuth, getProfile);
router.patch("/profile", requireAuth, updateProfile);
router.patch("/users/:userId/role", requireAuth, requireRole("admin"), promoteUserRole);

export default router;
