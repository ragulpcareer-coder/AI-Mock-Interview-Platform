import cors from "cors";
import cookieParser from "cookie-parser";
import express from "express";
import morgan from "morgan";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.routes.js";
import healthRoutes from "./routes/health.routes.js";
import interviewRoutes from "./routes/interview.routes.js";
import resumeRoutes from "./routes/resume.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

function hasUnsafeObjectKey(value) {
  if (!value || typeof value !== "object") {
    return false;
  }

  if (Array.isArray(value)) {
    return value.some(hasUnsafeObjectKey);
  }

  return Object.entries(value).some(([key, child]) => (
    key === "__proto__" ||
    key === "constructor" ||
    key === "prototype" ||
    key.startsWith("$") ||
    key.includes(".") ||
    hasUnsafeObjectKey(child)
  ));
}

function rejectUnsafePayloadKeys(req, res, next) {
  if (hasUnsafeObjectKey(req.body)) {
    return res.status(400).json({ message: "Request payload contains unsupported field names." });
  }

  return next();
}

function getAllowedOrigins() {
  return [
    process.env.CLIENT_ORIGIN,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
  ].filter(Boolean);
}

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  // Security headers — allow Google OAuth popups (Error 7 fix)
  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            "https://accounts.google.com",
            "https://apis.google.com",
          ],
          frameSrc: ["'self'", "https://accounts.google.com"],
          connectSrc: [
            "'self'",
            "https://accounts.google.com",
            "https://oauth2.googleapis.com",
          ],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: [
            "'self'",
            "data:",
            "https:",
            "https://lh3.googleusercontent.com",
          ],
        },
      },
    })
  );

  // Global rate limiter
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: { message: "Too many requests. Please try again in 15 minutes." },
  });

  // Strict auth rate limiter (login / register)
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: { message: "Too many login attempts. Please wait 15 minutes before trying again." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Lenient rate limiter for forgot-password (Error 10 fix)
  const forgotPasswordLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour window
    max: 10,                   // 10 requests per hour per IP
    message: { message: "Too many password reset requests. Please try again in an hour." },
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.use(
    cors({
      origin(origin, callback) {
        if (
          !origin ||
          getAllowedOrigins().includes(origin) ||
          origin.endsWith(".vercel.app") ||
          origin.endsWith(".onrender.com")
        ) {
          callback(null, true);
          return;
        }
        callback(new Error("CORS origin is not allowed."));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: "2mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(morgan("dev"));
  app.use(rejectUnsafePayloadKeys);

  app.use("/api/", globalLimiter);
  app.use("/api/auth/login", authLimiter);
  app.use("/api/auth/register", authLimiter);
  app.use("/api/auth/forgot-password", forgotPasswordLimiter); // Error 10

  app.use("/api/health", healthRoutes);
  app.use("/api/auth", authRoutes);
  app.use("/api/interviews", interviewRoutes);
  app.use("/api/resume", resumeRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
