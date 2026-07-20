import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import LogoBrand from "../components/LogoBrand.jsx";

export default function TermsPage() {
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
          maxWidth: "min(640px, calc(100vw - 32px))",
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
            fontSize: 28,
            fontWeight: 700,
            color: "var(--text-primary)",
            marginTop: 20,
            marginBottom: 12,
          }}
        >
          Terms of Service
        </h1>
        <p style={{ fontSize: 14, lineHeight: 1.7, color: "var(--text-secondary)" }}>
          This is a placeholder legal page for the demo build. In production, this route would
          contain the full terms governing your use of the SignalHire workspace.
        </p>

        <div
          style={{
            marginTop: 20,
            padding: "14px 16px",
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--border-default)",
            background: "var(--bg-surface-alt)",
            fontSize: 14,
            color: "var(--text-secondary)",
          }}
        >
          We keep this route available so the login footer links stay functional and accessible.
        </div>

        <Link to="/auth" className="primary-button" style={{ marginTop: 24, display: "inline-flex" }}>
          Back to sign in
        </Link>
      </motion.section>
    </div>
  );
}
