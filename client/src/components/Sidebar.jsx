import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { normalizeRoleName } from "../data/roles.js";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  {
    label: "Dashboard",
    to: "/dashboard",
    description: "Overview and quick actions",
    icon: "dashboard",
    activePrefixes: ["/dashboard"],
  },
  {
    label: "Start Interview",
    to: "/setup",
    description: "Role, difficulty, launch",
    icon: "spark",
    activePrefixes: ["/setup", "/interview/"],
  },
  {
    label: "Quick Practice",
    to: "/quick-practice",
    description: "One question, full feedback",
    icon: "drill",
    activePrefixes: ["/quick-practice"],
  },
  {
    label: "Interview History",
    to: "/history",
    description: "Past runs and filters",
    icon: "history",
    activePrefixes: ["/history"],
  },
  {
    label: "Analytics",
    to: "/analytics",
    description: "Results and skill trends",
    icon: "chart",
    activePrefixes: ["/analytics"],
  },
  {
    label: "Profile and Settings",
    to: "/profile",
    description: "User info and preferences",
    icon: "profile",
    activePrefixes: ["/profile"],
  },
];

const recruiterLink = {
  label: "Recruiter Console",
  to: "/recruiter",
  description: "Org-scoped candidate review",
  icon: "recruiter",
  activePrefixes: ["/recruiter"],
};

function SidebarIcon({ icon }) {
  const paths = {
    dashboard: (
      <path
        d="M4 4h7v7H4V4Zm9 0h7v4h-7V4Zm0 6h7v10h-7V10ZM4 13h7v7H4v-7Z"
        fill="currentColor"
      />
    ),
    spark: (
      <path
        d="m12 3 2.2 4.8L19 10l-4.8 2.2L12 17l-2.2-4.8L5 10l4.8-2.2L12 3Zm-6 11 1.2 2.8L10 18l-2.8 1.2L6 22l-1.2-2.8L2 18l2.8-1.2L6 14Zm12 1 1 2.1 2.1 1-2.1 1L18 21l-1-2.1-2.1-1 2.1-1L18 15Z"
        fill="currentColor"
      />
    ),
    history: (
      <path
        d="M12 5a7 7 0 1 1-6.7 9H2l3.8 3.8L9.7 14H7.3A5 5 0 1 0 12 7v3l4-4-4-4v3Zm-1 4h2v4h3v2h-5V9Z"
        fill="currentColor"
      />
    ),
    chart: (
      <path
        d="M4 20V9h3v11H4Zm6 0V4h3v16h-3Zm6 0v-7h3v7h-3Z"
        fill="currentColor"
      />
    ),
    profile: (
      <path
        d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4Zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5Z"
        fill="currentColor"
      />
    ),
    drill: (
      <path
        d="M12 2L8 6H5a1 1 0 00-1 1v10a1 1 0 001 1h14a1 1 0 001-1V7a1 1 0 00-1-1h-3L12 2zm0 2.5L14.5 7h-5L12 4.5zM6 9h12v8H6V9zm6 1a3 3 0 100 6 3 3 0 000-6zm0 1.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z"
        fill="currentColor"
      />
    ),
    recruiter: (
      <path
        d="M12 2l7 3v6c0 5-3.4 8.6-7 10-3.6-1.4-7-5-7-10V5l7-3Zm-1.2 12.6L8 11.8l1.4-1.4 1.4 1.4 3.8-3.8 1.4 1.4-5.2 5.2Z"
        fill="currentColor"
      />
    ),
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {paths[icon]}
    </svg>
  );
}

export default function Sidebar({ isOpen = false, onClose = () => {} }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <aside className={`sidebar ${isOpen ? "mobile-open" : ""}`.trim()} id="app-sidebar">
      <div className="sidebar-head" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className="brand-mark">
            <div className="brand-token">SH</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <strong style={{ fontSize: "15px", fontWeight: "600", color: "var(--text-primary)", lineHeight: "1.2" }}>SignalHire</strong>
            <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0, lineHeight: "1.2", marginTop: "2px" }}>Adaptive interview studio</p>
          </div>
        </div>
        <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close navigation">
          <span />
          <span />
        </button>
      </div>

      <nav className="sidebar-nav">
        {(user?.role && user.role !== "candidate" ? [...links, recruiterLink] : links).map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={() =>
              `nav-link ${
                link.activePrefixes.some((prefix) => location.pathname.startsWith(prefix))
                  ? "active"
                  : ""
              }`.trim()
            }
            onClick={onClose}
          >
            <span className="nav-icon">
              <SidebarIcon icon={link.icon} />
            </span>
            <span className="nav-copy">
              <strong>{link.label}</strong>
              <small>{link.description}</small>
            </span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="user-chip">
          <div className="user-chip-avatar">{user?.name?.slice(0, 1) || "D"}</div>
          <div>
            <strong>{user?.name}</strong>
            <p>{normalizeRoleName(user?.preferredRole || "Software Engineer")}</p>
          </div>
        </div>
        <button
          type="button"
          className="ghost-button full-width"
          onClick={() => {
            logout();
            onClose();
            navigate("/auth");
          }}
        >
          Log out
        </button>
      </div>
    </aside>
  );
}
