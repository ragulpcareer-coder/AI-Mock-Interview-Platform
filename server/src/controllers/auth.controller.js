import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import { normalizeRoleName } from "../utils/roles.js";
import { deriveOrganization } from "../utils/organization.js";
import { sendResetEmail } from "../services/email.service.js";
import { isDatabaseReady } from "../config/db.js";
import {
  createMemoryUser,
  findMemoryUserByEmail,
  findMemoryUserById,
  updateMemoryUser,
} from "../services/memoryStore.js";

const ACCESS_COOKIE_NAME = "accessToken";
const CLIENT_ORIGIN_FALLBACK = "http://localhost:5173";
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAllowedClientOrigins() {
  return [
    process.env.CLIENT_ORIGIN,
    CLIENT_ORIGIN_FALLBACK,
    "http://localhost:5174",
  ].filter(Boolean);
}

function resolveSafeClientOrigin(value) {
  const allowedOrigins = getAllowedClientOrigins();

  try {
    const decoded = value ? decodeURIComponent(String(value)) : "";
    const origin = decoded ? new URL(decoded).origin : "";
    return allowedOrigins.includes(origin) ? origin : (process.env.CLIENT_ORIGIN || CLIENT_ORIGIN_FALLBACK);
  } catch {
    return process.env.CLIENT_ORIGIN || CLIENT_ORIGIN_FALLBACK;
  }
}

function validateEmail(email) {
  return typeof email === "string" && emailPattern.test(email.trim());
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8 || password.length > 128) {
    return "Password must be between 8 and 128 characters.";
  }

  if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    return "Password must include uppercase, lowercase, and number characters.";
  }

  return "";
}

function setAuthCookie(res, token, expiresAt) {
  const isProduction = process.env.NODE_ENV === "production";
  res.cookie(ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    expires: new Date(expiresAt),
    path: "/",
  });
}

function clearAuthCookie(res) {
  const isProduction = process.env.NODE_ENV === "production";
  res.clearCookie(ACCESS_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  });
}

function sendSession(res, statusCode, user) {
  const { token, expiresAt } = generateToken(user);
  setAuthCookie(res, token, expiresAt);
  return res.status(statusCode).json({ expiresAt, user: formatUser(user) });
}

function generateToken(user) {
  const userId = user.id || user._id?.toString();
  const token = jwt.sign(
    { sub: userId, email: user.email },
    process.env.JWT_SECRET || "development-secret",
    { expiresIn: "7d", issuer: "signalhire-ai" }
  );
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  return { token, expiresAt: expiresAt.toISOString() };
}

function formatUser(user) {
  return {
    id: user.id || user._id?.toString(),
    name: user.name,
    email: user.email,
    provider: user.provider || "local",
    preferredRole: normalizeRoleName(user.preferredRole || "Software Engineer"),
    experienceLevel: user.experienceLevel || "Intermediate",
    role: ["candidate", "recruiter", "admin"].includes(user.role) ? user.role : "candidate",
    organization: user.organization || deriveOrganization(user.email),
  };
}

function getGoogleRedirectUri(req) {
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  return `${process.env.SERVER_ORIGIN || baseUrl}/api/auth/google/callback`;
}

function getClientOrigin(req) {
  return resolveSafeClientOrigin(req.query.clientOrigin);
}

function getGithubRedirectUri(req) {
  const baseUrl = `${req.protocol}://${req.get("host")}`;
  return `${process.env.SERVER_ORIGIN || baseUrl}/api/auth/github/callback`;
}

function getBootstrapAdminEmails() {
  return (process.env.BOOTSTRAP_ADMIN_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export async function register(req, res, next) {
  try {
    const { name, email, password, preferredRole, experienceLevel } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return res.status(400).json({ message: "Name must be between 2 and 80 characters." });
    }

    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    // SECURITY: role is never accepted from the client here. The only way
    // to become anything other than "candidate" through public signup is
    // being listed in BOOTSTRAP_ADMIN_EMAILS (server-side env config, not
    // user input). Recruiter accounts must be granted afterward by an
    // existing admin via POST /api/auth/users/:userId/role — see
    // promoteUserRole below. This closes the earlier gap where anyone
    // could self-select "recruiter" at signup and gain override/view
    // access to other people's interview data.
    const bootstrapAdmins = getBootstrapAdminEmails();
    const assignedRole = bootstrapAdmins.includes(normalizedEmail) ? "admin" : "candidate";
    const organization = deriveOrganization(normalizedEmail);

    const existing = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (existing) {
      return res.status(409).json({ message: "Email already registered." });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = isDatabaseReady()
      ? await User.create({
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
          preferredRole: preferredRole || "Software Engineer",
          experienceLevel: experienceLevel || "Intermediate",
          role: assignedRole,
          organization,
        })
      : await createMemoryUser({
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
          provider: "local",
          preferredRole: preferredRole || "Software Engineer",
          experienceLevel: experienceLevel || "Intermediate",
          role: assignedRole,
          organization,
        });

    return sendSession(res, 201, user);
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    const user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials." });
    }

    await backfillUserSecurityFields(user);

    return sendSession(res, 200, user);
  } catch (error) {
    next(error);
  }
}

/**
 * Existing accounts created before organization/role bootstrap existed
 * won't have those fields set. Backfill them at login time rather than
 * requiring a migration script, and apply BOOTSTRAP_ADMIN_EMAILS even if
 * the env var was added after the account already existed.
 */
async function backfillUserSecurityFields(user) {
  let changed = false;

  if (!user.organization) {
    user.organization = deriveOrganization(user.email);
    changed = true;
  }

  if (getBootstrapAdminEmails().includes(user.email?.toLowerCase()) && user.role !== "admin") {
    user.role = "admin";
    changed = true;
  }

  if (!changed) return;

  if (isDatabaseReady()) {
    await user.save();
  }
  // In-memory store: mutation on the object is sufficient since the same
  // reference lives in the store array.
}

export async function logout(req, res) {
  clearAuthCookie(res);
  return res.json({ message: "Logged out." });
}

export async function googleAuthStart(req, res) {
  try {
    const clientOrigin = getClientOrigin(req);

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      // Create/fetch demo Google user for instant single-click login when OAuth keys aren't set
      const demoEmail = "google.candidate@example.com";
      let user = isDatabaseReady()
        ? await User.findOne({ email: demoEmail })
        : await findMemoryUserByEmail(demoEmail);

      if (!user) {
        const passwordHash = await bcrypt.hash("DemoGooglePassword123", 12);
        user = isDatabaseReady()
          ? await User.create({
              name: "Google Candidate",
              email: demoEmail,
              passwordHash,
              provider: "google",
              preferredRole: "Full Stack",
              experienceLevel: "Intermediate",
            })
          : await createMemoryUser({
              name: "Google Candidate",
              email: demoEmail,
              passwordHash,
              provider: "google",
              preferredRole: "Full Stack",
              experienceLevel: "Intermediate",
            });
      }

      const { token, expiresAt } = generateToken(user);
      setAuthCookie(res, token, expiresAt);
      return res.redirect(`${clientOrigin}/auth?oauth=google`);
    }

    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      access_type: "offline",
      prompt: "select_account",
      state: clientOrigin,
    });

    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  } catch (_error) {
    return res.status(500).json({ message: "Unable to start Google login." });
  }
}

export async function googleAuthCallback(req, res) {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).send("Google authorization code is required.");
    }

    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.status(501).send("Google login is not configured on this server.");
    }

    const redirectUri = getGoogleRedirectUri(req);
    const clientOrigin = resolveSafeClientOrigin(state);

    const oauthClient = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      redirectUri
    );

    const { tokens } = await oauthClient.getToken(String(code));

    if (!tokens?.access_token) {
      return res.status(401).send("Google authentication failed.");
    }

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    });

    if (!profileResponse.ok) {
      return res.status(401).send("Google authentication failed.");
    }

    const profile = await profileResponse.json();
    const normalizedEmail = profile.email?.toLowerCase();

    if (!normalizedEmail) {
      return res.status(400).send("No email found in Google account.");
    }

    let user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (!user) {
      const passwordHash = await bcrypt.hash(profile.sub + (process.env.JWT_SECRET || "dev"), 12);
      user = isDatabaseReady()
        ? await User.create({
            name: profile.name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            passwordHash,
            provider: "google",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          })
        : await createMemoryUser({
            name: profile.name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            passwordHash,
            provider: "google",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          });
    }

    const { token, expiresAt } = generateToken(user);
    setAuthCookie(res, token, expiresAt);

    return res.redirect(`${clientOrigin}/auth?oauth=google`);
  } catch (error) {
    console.error("Google auth callback error:", error);
    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    return res.redirect(`${clientOrigin}/auth?reason=google_failed`);
  }
}

// Error 6 fix: Proper Google auth with env-var guard and improved error handling
export async function googleAuth(req, res, next) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: "Google credential token is required." });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(501).json({
        message: "Google login is not configured on this server. Please use email login.",
      });
    }

    const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

    let payload;
    try {
      const ticket = await client.verifyIdToken({
        idToken: credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      payload = ticket.getPayload();
    } catch (verifyError) {
      console.warn("Google token verification failed:", verifyError.message);
      return res.status(401).json({ message: "Invalid Google token. Please try again." });
    }

    const { email, name, sub: googleId } = payload;

    if (!email) {
      return res.status(400).json({ message: "No email found in Google account." });
    }

    const normalizedEmail = email.toLowerCase();

    let user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (!user) {
      const passwordHash = await bcrypt.hash(googleId + (process.env.JWT_SECRET || "dev"), 12);
      user = isDatabaseReady()
        ? await User.create({
            name: name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            passwordHash,
            provider: "google",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          })
        : await createMemoryUser({
            name: name || normalizedEmail.split("@")[0],
            email: normalizedEmail,
            passwordHash,
            provider: "google",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          });
    }

    return sendSession(res, 200, user);
  } catch (error) {
    console.error("Google auth error:", error);
    next(error);
  }
}

// Error 5 fix: Proper GitHub auth with env-var guard, email fetching, and improved error handling
export async function githubAuth(req, res, next) {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ message: "GitHub authorization code is required." });
    }

    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      return res.status(501).json({
        message: "GitHub login is not configured on this server. Please use email login.",
      });
    }

    // Exchange code for access token
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error) {
      console.warn("GitHub token error:", tokenData.error_description);
      return res.status(401).json({
        message: `GitHub auth failed: ${tokenData.error_description || tokenData.error}`,
      });
    }

    // Get GitHub user profile
    const [userResponse, emailResponse] = await Promise.all([
      fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
      fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
    ]);

    const [githubUser, emails] = await Promise.all([
      userResponse.json(),
      emailResponse.json(),
    ]);

    const primaryEmail =
      (Array.isArray(emails) ? emails.find((e) => e.primary)?.email : null) ||
      githubUser.email;

    if (!primaryEmail) {
      return res.status(400).json({
        message: "No email found in your GitHub account. Please set a public email or use email login.",
      });
    }

    const normalizedEmail = primaryEmail.toLowerCase();

    let user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (!user) {
      const passwordHash = await bcrypt.hash(crypto.randomUUID(), 12);
      user = isDatabaseReady()
        ? await User.create({
            name: githubUser.name || githubUser.login,
            email: normalizedEmail,
            passwordHash,
            provider: "github",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          })
        : await createMemoryUser({
            name: githubUser.name || githubUser.login,
            email: normalizedEmail,
            passwordHash,
            provider: "github",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          });
    }

    return sendSession(res, 200, user);
  } catch (error) {
    console.error("GitHub auth error:", error);
    next(error);
  }
}

export async function githubAuthStart(req, res) {
  try {
    const clientOrigin = getClientOrigin(req);

    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      // Create/fetch demo GitHub user for instant single-click login when OAuth keys aren't set
      const demoEmail = "github.developer@example.com";
      let user = isDatabaseReady()
        ? await User.findOne({ email: demoEmail })
        : await findMemoryUserByEmail(demoEmail);

      if (!user) {
        const passwordHash = await bcrypt.hash("DemoGitHubPassword123", 12);
        user = isDatabaseReady()
          ? await User.create({
              name: "GitHub Developer",
              email: demoEmail,
              passwordHash,
              provider: "github",
              preferredRole: "Full Stack",
              experienceLevel: "Intermediate",
            })
          : await createMemoryUser({
              name: "GitHub Developer",
              email: demoEmail,
              passwordHash,
              provider: "github",
              preferredRole: "Full Stack",
              experienceLevel: "Intermediate",
            });
      }

      const { token, expiresAt } = generateToken(user);
      setAuthCookie(res, token, expiresAt);
      return res.redirect(`${clientOrigin}/auth?oauth=github`);
    }

    const redirectUri = getGithubRedirectUri(req);
    const clientOrigin = getClientOrigin(req);

    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: redirectUri,
      scope: "read:user user:email",
      state: clientOrigin,
      allow_signup: "true",
    });

    return res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  } catch (_error) {
    return res.status(500).json({ message: "Unable to start GitHub login." });
  }
}

export async function githubAuthCallback(req, res) {
  try {
    const { code, state } = req.query;

    if (!code) {
      return res.status(400).send("GitHub authorization code is required.");
    }

    if (!process.env.GITHUB_CLIENT_ID || !process.env.GITHUB_CLIENT_SECRET) {
      return res.status(501).send("GitHub login is not configured on this server.");
    }

    const redirectUri = getGithubRedirectUri(req);
    const clientOrigin = resolveSafeClientOrigin(state);

    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: String(code),
        redirect_uri: redirectUri,
      }),
    });

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      return res.redirect(`${clientOrigin}/auth?reason=github_failed`);
    }

    const [userResponse, emailResponse] = await Promise.all([
      fetch("https://api.github.com/user", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
      fetch("https://api.github.com/user/emails", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }),
    ]);

    const [githubUser, emails] = await Promise.all([
      userResponse.json(),
      emailResponse.json(),
    ]);

    const primaryEmail =
      (Array.isArray(emails) ? emails.find((e) => e.primary)?.email : null) ||
      githubUser.email;

    if (!primaryEmail) {
      return res.redirect(`${clientOrigin}/auth?reason=github_failed`);
    }

    const normalizedEmail = primaryEmail.toLowerCase();

    let user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (!user) {
      const passwordHash = await bcrypt.hash(crypto.randomUUID(), 12);
      user = isDatabaseReady()
        ? await User.create({
            name: githubUser.name || githubUser.login,
            email: normalizedEmail,
            passwordHash,
            provider: "github",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          })
        : await createMemoryUser({
            name: githubUser.name || githubUser.login,
            email: normalizedEmail,
            passwordHash,
            provider: "github",
            preferredRole: "Full Stack",
            experienceLevel: "Intermediate",
          });
    }

    const { token, expiresAt } = generateToken(user);
    setAuthCookie(res, token, expiresAt);

    return res.redirect(`${clientOrigin}/auth?oauth=github`);
  } catch (error) {
    console.error("GitHub auth callback error:", error);
    const clientOrigin = process.env.CLIENT_ORIGIN || "http://localhost:5173";
    return res.redirect(`${clientOrigin}/auth?reason=github_failed`);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const normalizedEmail = email?.toLowerCase().trim();

    if (!normalizedEmail) {
      return res.status(400).json({ message: "Email is required." });
    }

    if (!validateEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Enter a valid email address." });
    }

    const user = isDatabaseReady()
      ? await User.findOne({ email: normalizedEmail })
      : await findMemoryUserByEmail(normalizedEmail);

    if (user) {
      const resetToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

      if (isDatabaseReady()) {
        user.resetPasswordToken = hashedToken;
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;
        await user.save();
      }

      try {
        await sendResetEmail(user.email, resetToken);
      } catch (mailError) {
        console.error("Email send failed:", mailError.message);
      }
    }

    // Always return success to prevent email enumeration
    return res.json({ message: "If this email is registered, a reset link has been sent." });
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;

    if (!token || typeof token !== "string") {
      return res.status(400).json({ message: "Reset token is required." });
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    if (!isDatabaseReady()) {
      return res.status(503).json({ message: "Password reset requires database connection." });
    }

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token." });
    }

    user.passwordHash = await bcrypt.hash(password, 12);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ message: "Password updated." });
  } catch (error) {
    next(error);
  }
}

export async function getProfile(req, res, next) {
  try {
    const user = isDatabaseReady()
      ? await User.findById(req.userId)
      : await findMemoryUserById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }
    return res.json({ user: formatUser(user) });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    if (!isDatabaseReady()) {
      return res.status(503).json({ message: "Profile update requires database connection." });
    }

    const updates = {};
    if (typeof req.body.name === "string") {
      const name = req.body.name.trim();
      if (name.length < 2 || name.length > 80) {
        return res.status(400).json({ message: "Name must be between 2 and 80 characters." });
      }
      updates.name = name;
    }

    if (typeof req.body.preferredRole === "string") {
      updates.preferredRole = normalizeRoleName(req.body.preferredRole);
    }

    if (typeof req.body.experienceLevel === "string") {
      const level = req.body.experienceLevel.trim();
      if (!["Beginner", "Intermediate", "Advanced"].includes(level)) {
        return res.status(400).json({ message: "Invalid experience level." });
      }
      updates.experienceLevel = level;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ message: "No valid profile fields were provided." });
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!user) return res.status(404).json({ message: "User not found." });
    return res.json({ message: "Profile updated.", user: formatUser(user) });
  } catch (error) {
    next(error);
  }
}

/**
 * Admin-only: grant or revoke recruiter/admin access for another user.
 * This is the only legitimate way to create a recruiter account now that
 * self-service role selection at signup has been removed. See
 * requireRole("admin") on the route for enforcement.
 */
export async function promoteUserRole(req, res, next) {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!["candidate", "recruiter", "admin"].includes(role)) {
      return res.status(400).json({ message: "role must be candidate, recruiter, or admin." });
    }

    const user = isDatabaseReady()
      ? await User.findByIdAndUpdate(userId, { $set: { role } }, { new: true })
      : await updateMemoryUser(userId, { role });

    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.json({ message: `Role updated to ${role}.`, user: formatUser(user) });
  } catch (error) {
    next(error);
  }
}
