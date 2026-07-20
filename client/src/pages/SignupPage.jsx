import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { roleOptions } from "../data/roles.js";
import LogoBrand from "../components/LogoBrand.jsx";
import InputField from "../components/InputField.jsx";
import { SSOButton } from "../components/SSOButton.jsx";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const selectStyle = {
  width: "100%",
  height: 48,
  padding: "0 14px",
  background: "var(--bg-elevated)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-md)",
  color: "var(--text-primary)",
  fontSize: 15,
  fontFamily: "var(--font-sans)",
  outline: "none",
};

const selectLabelStyle = {
  display: "block",
  fontSize: 13,
  fontWeight: 500,
  color: "var(--text-secondary)",
  marginBottom: 6,
};

export default function SignupPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    preferredRole: "Software Engineer",
    experienceLevel: "Intermediate",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field) => (event) => {
    setError("");
    setForm((previous) => ({ ...previous, [field]: event.target.value }));
  };

  const handleOAuth = useCallback((provider) => {
    const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
    const clientOrigin = encodeURIComponent(window.location.origin);
    window.location.assign(`${apiBase}/auth/${provider}/start?clientOrigin=${clientOrigin}`);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }

    if (!emailPattern.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }

    if (
      form.password.length < 8 ||
      !/[a-z]/.test(form.password) ||
      !/[A-Z]/.test(form.password) ||
      !/\d/.test(form.password)
    ) {
      setError("Password must be 8+ characters and include uppercase, lowercase, and a number.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        preferredRole: form.preferredRole,
        experienceLevel: form.experienceLevel,
      });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundImage: "url('/login-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100vw",
        boxSizing: "border-box",
        position: "relative",
        overflow: "hidden",
        padding: "36px 16px",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(circle at 50% 50%, rgba(15, 23, 42, 0.18) 0%, rgba(15, 23, 42, 0.48) 100%)",
          backdropFilter: "blur(3px)",
          WebkitBackdropFilter: "blur(3px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      <div
        style={{
          position: "absolute",
          top: "-10%",
          left: "-5%",
          width: 500,
          height: 500,
          borderRadius: "50%",
          background: "rgba(56,199,255,0.08)",
          filter: "blur(120px)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      />

      <section
        className="login-card animate-fade-slide-up"
        style={{
          width: "100%",
          maxWidth: "min(520px, calc(100vw - 32px))",
          padding: "44px 40px",
          background: "rgba(15, 23, 42, 0.72)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: "1px solid rgba(255, 255, 255, 0.16)",
          borderRadius: "28px",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45), 0 0 36px rgba(56, 199, 255, 0.15)",
          display: "flex",
          flexDirection: "column",
          gap: 24,
          position: "relative",
          zIndex: 2,
        }}
      >
        <LogoBrand />

        <div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: 26,
              fontWeight: 700,
              color: "var(--text-primary)",
              letterSpacing: "-0.02em",
              lineHeight: 1.25,
            }}
          >
            Create your account
          </h1>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 6 }}>
            Start practicing with a personalized interview workspace.
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {error ? (
            <div
              role="alert"
              style={{
                padding: "10px 14px",
                borderRadius: "var(--radius-md)",
                background: "rgba(248,113,113,0.08)",
                border: "1px solid rgba(248,113,113,0.25)",
                fontSize: 13,
                color: "var(--accent-red)",
              }}
            >
              {error}
            </div>
          ) : null}

          <InputField
            label="Full name"
            id="signup-name"
            icon={User}
            value={form.name}
            onChange={updateField("name")}
            autoComplete="name"
            placeholder="Ada Lovelace"
          />

          <InputField
            label="Email"
            id="signup-email"
            type="email"
            icon={Mail}
            value={form.email}
            onChange={updateField("email")}
            autoComplete="email"
            placeholder="you@example.com"
          />

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <label htmlFor="signup-role">
              <span style={selectLabelStyle}>Target role</span>
              <select
                id="signup-role"
                style={selectStyle}
                value={form.preferredRole}
                onChange={updateField("preferredRole")}
              >
                {roleOptions.map((role) => (
                  <option key={role.name} value={role.name}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>

            <label htmlFor="signup-experience">
              <span style={selectLabelStyle}>Experience level</span>
              <select
                id="signup-experience"
                style={selectStyle}
                value={form.experienceLevel}
                onChange={updateField("experienceLevel")}
              >
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </label>
          </div>

          <InputField
            label="Password"
            id="signup-password"
            type="password"
            icon={Lock}
            value={form.password}
            onChange={updateField("password")}
            autoComplete="new-password"
            placeholder="8+ characters, upper, lower, number"
          />

          <InputField
            label="Confirm password"
            id="signup-confirm-password"
            type="password"
            icon={Lock}
            value={form.confirmPassword}
            onChange={updateField("confirmPassword")}
            autoComplete="new-password"
            placeholder="Re-enter your password"
          />

          <div
            style={{
              border: "1px dashed var(--border-default)",
              borderRadius: "var(--radius-md)",
              padding: "12px 14px",
            }}
          >
            <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
              Recruiter accounts (which can review and override AI interview scores) are granted
              by an admin after signup — they can&apos;t be self-selected here. If you're a
              recruiter, ask your workspace admin to upgrade your account.
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="primary-button"
            style={{
              width: "100%",
              height: 52,
              borderRadius: "var(--radius-md)",
              border: "none",
              background: "var(--accent)",
              color: "#07090f",
              fontFamily: "var(--font-sans)",
              fontWeight: 700,
              fontSize: 15,
              cursor: submitting ? "not-allowed" : "pointer",
              opacity: submitting ? 0.75 : 1,
            }}
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
            <span style={{ fontSize: 12, color: "var(--text-muted)", whiteSpace: "nowrap" }}>
              or continue with
            </span>
            <div style={{ flex: 1, height: 1, background: "var(--border-subtle)" }} />
          </div>

          <div style={{ display: "flex", gap: 12 }}>
            <SSOButton provider="google" onClick={() => handleOAuth("google")} disabled={submitting} />
            <SSOButton provider="github" onClick={() => handleOAuth("github")} disabled={submitting} />
          </div>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/auth" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Sign in
          </Link>
        </p>
      </section>
    </div>
  );
}
