import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, CheckCircle2 } from "lucide-react";
import { resetPassword } from "../services/authService.js";
import LogoBrand from "../components/LogoBrand.jsx";
import InputField from "../components/InputField.jsx";

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setError("Password must be 8+ characters and include uppercase, lowercase, and a number.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      setSuccess(true);
      setTimeout(() => navigate("/auth"), 3000);
    } catch (err) {
      setError(err.response?.data?.message || "Reset failed. This link may have expired.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-void)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: "100vw",
        boxSizing: "border-box",
        padding: "24px 16px",
      }}
    >
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="login-card"
        style={{
          width: "100%",
          maxWidth: "min(420px, calc(100vw - 32px))",
          background: "var(--glass-bg)",
          backdropFilter: "blur(20px)",
          border: "1px solid var(--glass-border)",
          borderRadius: "var(--radius-xl)",
          boxShadow: "var(--shadow-lg)",
          padding: "32px",
        }}
      >
        <LogoBrand />

        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 24,
            fontWeight: 700,
            color: "var(--text-primary)",
            marginTop: 20,
          }}
        >
          Set a new password
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 6, marginBottom: 24 }}>
          Choose a new password for your account.
        </p>

        {success ? (
          <div
            style={{
              padding: "24px",
              textAlign: "center",
              borderRadius: "var(--radius-md)",
              background: "rgba(47,143,114,0.08)",
              border: "1px solid rgba(47,143,114,0.25)",
            }}
          >
            <CheckCircle2 size={28} style={{ color: "var(--accent-green)", margin: "0 auto 10px" }} />
            <strong style={{ color: "var(--text-primary)", display: "block", marginBottom: 4 }}>
              Password updated
            </strong>
            <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>
              Redirecting you to sign in...
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {error ? (
              <div
                role="alert"
                style={{
                  padding: "10px 14px",
                  borderRadius: "var(--radius-md)",
                  background: "rgba(196,72,59,0.08)",
                  border: "1px solid rgba(196,72,59,0.25)",
                  fontSize: 13,
                  color: "var(--accent-red)",
                }}
              >
                {error}
              </div>
            ) : null}

            <InputField
              label="New password"
              id="reset-password"
              type="password"
              icon={Lock}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="8+ characters, upper, lower, number"
            />

            <InputField
              label="Confirm new password"
              id="reset-confirm-password"
              type="password"
              icon={Lock}
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              autoComplete="new-password"
              placeholder="Re-enter your new password"
            />

            <button type="submit" disabled={submitting} className="primary-button full-width">
              {submitting ? "Updating..." : "Update password"}
            </button>
          </form>
        )}

        <p style={{ textAlign: "center", fontSize: 13, color: "var(--text-secondary)", marginTop: 24 }}>
          <Link to="/auth" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Cancel and return to sign in
          </Link>
        </p>
      </motion.section>
    </div>
  );
}
