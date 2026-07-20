import { useCallback, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import LoginCard from "./LoginCard.jsx";
import { useAuth } from "../context/AuthContext.jsx";

/**
 * Main login page for SignalHire — split layout:
 * Left: brand identity panel | Right: login form
 */
export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { completeSession, reloadUser } = useAuth();

  const handleSuccess = useCallback((session) => {
    completeSession(session);
    navigate("/dashboard", { replace: true });
  }, [completeSession, navigate]);

  useEffect(() => {
    if (searchParams.get("oauth")) {
      reloadUser().then((data) => {
        if (data?.user) {
          navigate("/dashboard", { replace: true });
        }
      });
    }
  }, [handleSuccess, navigate, reloadUser, searchParams]);

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100vw",
        display: "flex",
        backgroundImage: "url('/login-bg.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundAttachment: "fixed",
        overflow: "hidden",
        position: "relative",
      }}
    >
      {/* Medium darkness glass overlay for crisp readability & natural classroom backdrop */}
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

      {/* Ambient background blobs */}
      <div
        style={{
          position: "absolute", top: "-10%", left: "-5%",
          width: 600, height: 600, borderRadius: "50%",
          background: "rgba(56,199,255,0.08)", filter: "blur(140px)",
          animation: "floatA 25s ease-in-out infinite", pointerEvents: "none",
          zIndex: 1,
        }}
      />
      <div
        style={{
          position: "absolute", bottom: "-10%", right: "-5%",
          width: 500, height: 500, borderRadius: "50%",
          background: "rgba(139,92,246,0.08)", filter: "blur(120px)",
          animation: "floatB 30s ease-in-out infinite", pointerEvents: "none",
          zIndex: 1,
        }}
      />

      {/* LEFT — Brand panel */}
      <div
        style={{
          flex: "0 0 50%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "64px 56px",
          borderRight: "1px solid var(--glass-border)",
          background: "linear-gradient(135deg, rgba(56,199,255,0.04) 0%, rgba(139,92,246,0.04) 100%)",
          position: "relative",
          zIndex: 1,
        }}
        className="auth-brand-panel"
      >
        {/* Logo + Name */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 40 }}>
          <div
            style={{
              width: 52, height: 52,
              borderRadius: 14,
              background: "linear-gradient(135deg, var(--accent) 0%, #8b5cf6 100%)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 0 32px rgba(56,199,255,0.35)",
              flexShrink: 0,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <circle cx="14" cy="14" r="10" stroke="#07090f" strokeWidth="2.5" />
              <path d="M9 14l3.5 3.5L19 10" stroke="#07090f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div>
            <div
              style={{
                fontFamily: "var(--font-display)",
                fontSize: 26,
                fontWeight: 800,
                color: "var(--text-primary)",
                letterSpacing: "-0.03em",
                lineHeight: 1,
              }}
            >
              SignalHire
            </div>
            <div style={{ fontSize: 12, color: "var(--accent)", fontWeight: 600, letterSpacing: "0.08em", marginTop: 3 }}>
              AI MOCK INTERVIEW
            </div>
          </div>
        </div>

        {/* Headline */}
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(28px, 3.5vw, 44px)",
            fontWeight: 800,
            color: "var(--text-primary)",
            letterSpacing: "-0.03em",
            lineHeight: 1.15,
            marginBottom: 20,
          }}
        >
          Prepare smarter.<br />
          <span
            style={{
              background: "linear-gradient(90deg, var(--accent), #8b5cf6)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Land your dream role.
          </span>
        </h1>

        <p
          style={{
            fontSize: 16,
            color: "var(--text-secondary)",
            lineHeight: 1.7,
            maxWidth: 420,
            marginBottom: 48,
          }}
        >
          Practice with AI-powered mock interviews tailored to your role,
          get instant feedback, and track your growth over time.
        </p>

        {/* Feature highlights */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {[
            {
              icon: "🎯",
              title: "Role-specific questions",
              desc: "Adaptive questions based on your target role and experience level.",
            },
            {
              icon: "📊",
              title: "Detailed AI feedback",
              desc: "Score breakdowns, mistakes, ideal answers, and improvement tips.",
            },
            {
              icon: "🔥",
              title: "Track your streak",
              desc: "Daily practice habits and progress analytics to keep you sharp.",
            },
          ].map((item) => (
            <div key={item.title} style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
              <div
                style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--glass-border)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 18, flexShrink: 0,
                }}
              >
                {item.icon}
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-primary)", marginBottom: 3 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: 1.5 }}>
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* RIGHT — Login form */}
      <div
        style={{
          flex: "0 0 50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 32px",
          position: "relative",
          zIndex: 1,
        }}
        className="auth-form-panel"
      >
        <LoginCard onSuccess={handleSuccess} />
      </div>

      <style>{`
        @media (max-width: 768px) {
          .auth-brand-panel { display: none !important; }
          .auth-form-panel { flex: 1 !important; }
        }
      `}</style>
    </div>
  );
}
