import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import useKeyboardShortcuts from "../hooks/useKeyboardShortcuts.js";
import Sidebar from "../components/Sidebar.jsx";
import GamificationBar from "../components/GamificationBar.jsx";
import SessionWarningBanner from "../components/SessionWarningBanner.jsx";

function getPageMeta(pathname) {
  if (pathname.startsWith("/dashboard")) {
    return {
      title: "Performance Overview",
      eyebrow: "Adaptive interview workflow",
    };
  }

  if (pathname.startsWith("/setup")) {
    return {
      title: "Interview Configuration",
      eyebrow: "Launch a new session",
    };
  }

  if (pathname.startsWith("/history")) {
    return {
      title: "Interview History",
      eyebrow: "Search your previous runs",
    };
  }

  if (pathname.startsWith("/analytics")) {
    return {
      title: "Performance Analytics",
      eyebrow: "Skill trends and score coverage",
    };
  }

  if (pathname.startsWith("/results/")) {
    return {
      title: "Interview Report",
      eyebrow: "Full performance breakdown",
    };
  }

  if (pathname.startsWith("/interview/")) {
    return {
      title: "Live Interview",
      eyebrow: "Active interview session",
    };
  }

  if (pathname.startsWith("/profile")) {
    return {
      title: "Profile and Settings",
      eyebrow: "User preferences and session control",
    };
  }

  if (pathname.startsWith("/recruiter")) {
    return {
      title: "Recruiter Console",
      eyebrow: "Org-scoped candidate review",
    };
  }

  return {
    title: "SignalHire",
    eyebrow: "Professional interview simulator",
  };
}

export default function AppShell({ children }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const page = getPageMeta(location.pathname);
  const focusMode = location.pathname.startsWith("/interview/");

  useKeyboardShortcuts({
    "ctrl+k": () => navigate("/quick-practice"),
    "ctrl+n": () => navigate("/setup"),
    "ctrl+h": () => navigate("/history"),
    "ctrl+shift+d": () => navigate("/dashboard"),
  });

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) {
      document.body.style.removeProperty("overflow");
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  return (
    <div
      className={`app-shell ${sidebarOpen ? "sidebar-open" : ""} ${focusMode ? "focus-mode" : ""}`.trim()}
    >
      <div className="background-grid" />
      <div className="background-orb orb-a" />
      <div className="background-orb orb-b" />
      {!focusMode && user ? (
        <>
          <div
            className={`sidebar-overlay ${sidebarOpen ? "visible" : ""}`.trim()}
            onClick={() => setSidebarOpen(false)}
          />
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        </>
      ) : null}

      <main className={`main-shell ${focusMode ? "focus-main-shell" : ""}`.trim()}>
        <SessionWarningBanner />
        {!focusMode ? (
          <>
            <header className="topbar">
              <div className="topbar-leading">
                {user ? (
                  <button
                    type="button"
                    className="sidebar-toggle"
                    onClick={() => setSidebarOpen((previous) => !previous)}
                    aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
                    aria-controls="app-sidebar"
                    aria-expanded={sidebarOpen}
                  >
                    <span />
                    <span />
                    <span />
                  </button>
                ) : (
                  <div style={{ width: "12px" }} />
                )}
                <div>
                  <p className="eyebrow">{page.eyebrow}</p>
                  <h1>{page.title}</h1>
                </div>
              </div>
              <div className="topbar-badge">
                <span>Realtime scoring</span>
                <strong>Interview lab</strong>
              </div>
            </header>
            {user ? <GamificationBar /> : <div style={{ height: "1px", background: "rgba(255,255,255,0.05)" }} />}
          </>
        ) : null}

        <motion.div
          className={`page-stage ${focusMode ? "focus-page-stage" : ""}`.trim()}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
