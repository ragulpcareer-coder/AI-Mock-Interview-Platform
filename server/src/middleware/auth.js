import jwt from "jsonwebtoken";

function getJwtSecret() {
  return process.env.JWT_SECRET || "development-secret";
}

/**
 * Extracts token from either Cookies or Authorization Header
 */
function extractToken(req) {
  if (req.cookies?.accessToken) return req.cookies.accessToken;
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice(7);
  return null;
}

export function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, getJwtSecret(), { issuer: "signalhire-ai" });
    req.userId = payload.sub;
  } catch (_error) {
    req.userId = null;
  }
  return next();
}

export function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ message: "Authentication required." });
  }

  try {
    const payload = jwt.verify(token, getJwtSecret(), { issuer: "signalhire-ai" });
    req.userId = payload.sub;
    return next();
  } catch (_error) {
    // If it's a verification error, we might want to return 401 specifically
    return res.status(401).json({ message: "Session invalid or expired." });
  }
}

/**
 * Gate a route to specific user roles (e.g. recruiter/admin score override).
 * Must run after requireAuth. Looks up the user fresh so a role change
 * takes effect immediately rather than trusting a stale JWT claim.
 */
export function requireRole(...allowedRoles) {
  return async (req, res, next) => {
    try {
      const { isDatabaseReady } = await import("../config/db.js");
      const User = (await import("../models/User.js")).default;
      const { findMemoryUserById } = await import("../services/memoryStore.js");

      const user = isDatabaseReady()
        ? await User.findById(req.userId)
        : await findMemoryUserById(req.userId);

      if (!user) {
        return res.status(401).json({ message: "Session invalid or expired." });
      }

      const role = allowedRoles.includes(user.role) ? user.role : "candidate";
      if (!allowedRoles.includes(role)) {
        return res.status(403).json({ message: "This action requires recruiter or admin access." });
      }

      req.userRole = role;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
