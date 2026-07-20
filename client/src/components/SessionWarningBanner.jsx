import { useAuth } from "../context/AuthContext.jsx";

export default function SessionWarningBanner() {
  const { sessionWarning, resetSessionTimer, logout } = useAuth();

  if (!sessionWarning) {
    return null;
  }

  return (
    <div className="session-warning-banner">
      <span>⚠️ Your session will expire in 5 minutes due to inactivity.</span>
      <div className="session-warning-actions">
        <button type="button" className="session-keep-btn" onClick={resetSessionTimer}>
          Stay signed in
        </button>
        <button
          type="button"
          className="session-logout-btn"
          onClick={() => {
            logout();
            window.location.href = "/auth";
          }}
        >
          Sign out now
        </button>
      </div>
    </div>
  );
}
