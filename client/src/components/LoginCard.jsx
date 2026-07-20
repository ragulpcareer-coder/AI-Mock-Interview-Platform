import LogoBrand from "./LogoBrand.jsx";
import LoginForm from "./LoginForm.jsx";

/**
 * @param {{ onSuccess: (session: { accessToken: string, expiresAt: string, rememberMe: boolean, user: object }) => void }} props
 */
export default function LoginCard({ onSuccess }) {
  return (
    <section
      className="login-card animate-fade-slide-up"
      style={{
        width: "100%",
        maxWidth: "min(440px, calc(100vw - 32px))",
        background: "var(--glass-bg)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid var(--glass-border)",
        borderRadius: "var(--radius-xl)",
        boxShadow: "var(--shadow-lg), var(--shadow-accent)",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        position: "relative",
        zIndex: 1,
      }}
    >
      <LogoBrand />
      <HeadingBlock />
      <LoginForm onSuccess={onSuccess} />
    </section>
  );
}

function HeadingBlock() {
  return (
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
        Welcome back
      </h1>
      <p
        style={{
          fontSize: 14,
          color: "var(--text-secondary)",
          marginTop: 6,
        }}
      >
        Sign in to your interview workspace
      </p>
    </div>
  );
}
