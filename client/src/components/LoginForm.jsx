import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  XCircle,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import InputField from "./InputField.jsx";
import SSOButton from "./SSOButton.jsx";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * @param {{
 *   onSuccess: (session: { accessToken: string, expiresAt: string, rememberMe: boolean, user: object }) => void,
 * }} props
 */
export default function LoginForm({ onSuccess }) {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState({});
  const [errorBanner, setErrorBanner] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [failCount, setFailCount] = useState(0);
  const [rateLimitSeconds, setRateLimitSeconds] = useState(0);
  const [bannerKey, setBannerKey] = useState(0);

  const validate = useCallback(() => {
    const errs = {};
    if (!email.trim()) errs.email = "Email is required";
    else if (!emailPattern.test(email.trim())) errs.email = "Enter a valid email address";
    if (!password) errs.password = "Password is required";
    else if (password.length < 8) errs.password = "Password must be at least 8 characters";
    return errs;
  }, [email, password]);

  useEffect(() => {
    if (rateLimitSeconds <= 0) return undefined;

    const interval = window.setInterval(() => {
      setRateLimitSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(interval);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [rateLimitSeconds]);

  const submitWithCredentials = useCallback(
    async (nextEmail, nextPassword, isSso = false) => {
      if (rateLimitSeconds > 0 || isLoading || isSuccess) return;

      if (!isSso) {
        const errs = validate();
        if (Object.keys(errs).length) {
          setErrors(errs);
          return;
        }
      }

      setErrors({});
      setErrorBanner("");
      setIsLoading(true);

      try {
        const normalizedEmail = nextEmail.trim().toLowerCase();
        const session = await login({ email: normalizedEmail, password: nextPassword, rememberMe: rememberMe || isSso });
        setIsSuccess(true);
        onSuccess?.(session);
        window.setTimeout(() => {
          navigate("/dashboard", { replace: true });
        }, 300);
      } catch (err) {
        const newFailCount = failCount + 1;
        setFailCount(newFailCount);
        setErrorBanner(err.response?.data?.message || err.message || "Invalid email or password. Please try again.");
        setBannerKey((key) => key + 1);
        if (newFailCount >= 3) {
          setRateLimitSeconds(30);
        }
      } finally {
        setIsLoading(false);
      }
    },
    [failCount, isLoading, isSuccess, login, navigate, onSuccess, rateLimitSeconds, rememberMe, validate],
  );

  const handleSubmit = useCallback(() => {
    submitWithCredentials(email, password);
  }, [email, password, submitWithCredentials]);

  const handleOAuth = useCallback((provider) => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
    const clientOrigin = encodeURIComponent(window.location.origin);
    window.location.assign(`${apiBase}/auth/${provider}/start?clientOrigin=${clientOrigin}`);
  }, []);

  const refreshError = useCallback(
    (field) => {
      setErrors((previous) => ({ ...previous, [field]: validate()[field] }));
    },
    [validate],
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <InputField
        label="Email"
        id="email"
        type="email"
        icon={Mail}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        onBlur={() => {
          if (errors.email) refreshError("email");
        }}
        error={errors.email}
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
      />

      <InputField
        label="Password"
        id="password"
        type={showPassword ? "text" : "password"}
        icon={Lock}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        onBlur={() => {
          if (errors.password) refreshError("password");
        }}
        error={errors.password}
        autoComplete="current-password"
        placeholder="••••••••"
        rightElement={
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              color: "var(--text-muted)",
              display: "flex",
              padding: 0,
            }}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        }
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
            marginBottom: 0,
          }}
        >
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(event) => setRememberMe(event.target.checked)}
            style={{ position: "absolute", opacity: 0, width: 1, height: 1, pointerEvents: "none" }}
          />
          <span
            aria-hidden="true"
            style={{
              width: 16,
              height: 16,
              borderRadius: 4,
              border: `1px solid ${rememberMe ? "var(--accent)" : "var(--border-default)"}`,
              background: rememberMe ? "var(--accent)" : "transparent",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              transition: "all var(--transition-fast)",
              boxShadow: rememberMe ? "0 0 8px var(--accent-glow)" : "none",
              flexShrink: 0,
            }}
          >
            {rememberMe && (
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path
                  d="M2 5l2.5 2.5L8 3"
                  stroke="#07090f"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
          <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>Remember me</span>
        </label>
        <Link
          to="/forgot-password"
          style={{
            fontSize: 13,
            color: "var(--text-secondary)",
            textDecoration: "none",
            transition: "color var(--transition-fast)",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(event) => {
            event.currentTarget.style.color = "var(--accent)";
            event.currentTarget.style.textDecoration = "underline";
          }}
          onMouseLeave={(event) => {
            event.currentTarget.style.color = "var(--text-secondary)";
            event.currentTarget.style.textDecoration = "none";
          }}
        >
          Forgot password?
        </Link>
      </div>

      {rateLimitSeconds > 0 && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            background: "rgba(255,184,77,0.08)",
            border: "1px solid rgba(255,184,77,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13,
            color: "var(--accent-warm)",
          }}
        >
          <Clock size={14} />
          Too many attempts - please wait {rateLimitSeconds}s
        </div>
      )}

      {errorBanner && (
        <div
          key={bannerKey}
          role="alert"
          aria-live="assertive"
          className="animate-shake"
          style={{
            padding: "10px 14px",
            borderRadius: "var(--radius-md)",
            background: "rgba(248,113,113,0.08)",
            border: "1px solid rgba(248,113,113,0.25)",
            display: "flex",
            alignItems: "center",
            gap: 8,
            fontSize: 13,
            color: "var(--accent-red)",
          }}
        >
          <XCircle size={14} />
          {errorBanner}
        </div>
      )}

      <button
        type="button"
        onClick={handleSubmit}
        disabled={isLoading || isSuccess || rateLimitSeconds > 0}
        aria-busy={isLoading}
        style={{
          width: "100%",
          height: 52,
          borderRadius: "var(--radius-md)",
          border: "none",
          background: isSuccess ? "var(--accent-green)" : "var(--accent)",
          color: "#07090f",
          fontFamily: "var(--font-sans)",
          fontWeight: 700,
          fontSize: 15,
          letterSpacing: "0.01em",
          cursor: isLoading || rateLimitSeconds > 0 ? "not-allowed" : "pointer",
          opacity: isLoading ? 0.75 : 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          transition: "all var(--transition-base)",
          boxShadow: "0 0 0 rgba(56,199,255,0)",
        }}
        onMouseEnter={(event) => {
          if (!isLoading && !isSuccess && rateLimitSeconds === 0) {
            event.currentTarget.style.background = "#5dd4ff";
            event.currentTarget.style.boxShadow = "0 0 24px var(--accent-glow)";
            event.currentTarget.style.transform = "scale(1.012)";
          }
        }}
        onMouseLeave={(event) => {
          event.currentTarget.style.background = isSuccess ? "var(--accent-green)" : "var(--accent)";
          event.currentTarget.style.boxShadow = "0 0 0 rgba(56,199,255,0)";
          event.currentTarget.style.transform = "scale(1)";
        }}
      >
        {isLoading && <Loader2 size={18} className="animate-spin" />}
        {isSuccess && <CheckCircle size={18} />}
        {isLoading ? "Signing in..." : isSuccess ? "Signed in!" : "Sign in"}
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
        <span style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>or continue with</span>
        <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
      </div>

      <div style={{ display: "flex", gap: 12 }}>
        <SSOButton provider="google" onClick={() => handleOAuth("google")} disabled={isLoading || isSuccess || rateLimitSeconds > 0} />
        <SSOButton provider="github" onClick={() => handleOAuth("github")} disabled={isLoading || isSuccess || rateLimitSeconds > 0} />
      </div>

      <div style={{ textAlign: "center" }}>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
          Don&apos;t have an account?{" "}
          <Link to="/signup" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Create a free account &rarr;
          </Link>
        </p>
        <p style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 10 }}>
          By signing in, you agree to our{" "}
          <Link to="/terms" style={{ color: "var(--text-muted)" }}>
            Terms
          </Link>
          {" & "}
          <Link to="/privacy" style={{ color: "var(--text-muted)" }}>
            Privacy Policy
          </Link>
        </p>
      </div>
    </div>
  );
}
