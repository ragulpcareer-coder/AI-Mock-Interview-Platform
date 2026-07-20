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
        maxWidth: "min(520px, calc(100vw - 32px))",
        padding: "44px 40px",
        background: "rgba(15, 23, 42, 0.65)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        borderRadius: "28px",
        boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45), 0 0 36px rgba(56, 199, 255, 0.15)",
        display: "flex",
        flexDirection: "column",
        gap: "28px",
        position: "relative",
        zIndex: 2,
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
