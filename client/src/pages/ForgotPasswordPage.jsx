import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, ArrowRight } from "lucide-react";
import { forgotPassword } from "../services/authService.js";
import LogoBrand from "../components/LogoBrand.jsx";
import InputField from "../components/InputField.jsx";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!emailPattern.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await forgotPassword(email.trim().toLowerCase());
      setMessage(data.message || "If this account exists, a reset link has been sent.");
    } catch (err) {
      setError(err.response?.data?.message || "Password reset failed. Please try again.");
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
          Reset your password
        </h1>
        <p style={{ fontSize: 14, color: "var(--text-secondary)", marginTop: 6, marginBottom: 24 }}>
          Enter your email and we'll send you a reset link.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <InputField
            label="Email"
            id="forgot-email"
            type="email"
            icon={Mail}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            placeholder="you@example.com"
          />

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

          {message ? (
            <div
              style={{
                padding: "10px 14px",
                borderRadius: "var(--radius-md)",
                background: "rgba(47,143,114,0.1)",
                border: "1px solid rgba(47,143,114,0.3)",
                fontSize: 13,
                color: "var(--accent-green)",
              }}
            >
              {message}
            </div>
          ) : null}

          <button type="submit" disabled={submitting} className="primary-button full-width">
            {submitting ? "Sending..." : "Send reset link"}
            <ArrowRight size={16} />
          </button>
        </form>

        <p style={{ textAlign: "center", fontSize: 13, color: "var(--text-secondary)", marginTop: 24 }}>
          <Link to="/auth" style={{ color: "var(--accent)", fontWeight: 600, textDecoration: "none" }}>
            Back to sign in
          </Link>
        </p>
      </motion.section>
    </div>
  );
}
