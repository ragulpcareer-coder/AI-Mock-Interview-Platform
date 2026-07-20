import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import GlassPanel from "../components/GlassPanel.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { listOrgInterviews } from "../services/interviewService.js";
import { promoteUserRole } from "../services/authService.js";
import { useToast } from "../components/Toast.jsx";

function formatDate(value) {
  if (!value) return "Unknown date";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(d);
}

export default function RecruiterConsolePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [promoteUserId, setPromoteUserId] = useState("");
  const [promoteRole, setPromoteRole] = useState("recruiter");
  const [promoting, setPromoting] = useState(false);

  useEffect(() => {
    let active = true;
    listOrgInterviews()
      .then((data) => {
        if (active) setInterviews(data.interviews || []);
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Couldn't load interviews. This view requires a database connection.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePromote = async (event) => {
    event.preventDefault();
    if (!promoteUserId.trim()) {
      addToast("Enter the user's ID to change their role.", "error", 3000);
      return;
    }
    setPromoting(true);
    try {
      await promoteUserRole(promoteUserId.trim(), promoteRole);
      addToast(`Role updated to ${promoteRole}.`, "info", 3000);
      setPromoteUserId("");
    } catch (err) {
      addToast(err.response?.data?.message || "Failed to update role.", "error", 4000);
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="page-grid">
      <GlassPanel className="interview-main">
        <div className="panel-header">
          <div>
            <span className="section-kicker">Recruiter console</span>
            <h2>Candidates to review</h2>
          </div>
        </div>

        <p className="muted-copy" style={{ marginBottom: "16px" }}>
          {user?.role === "admin"
            ? "As an admin, this shows completed interviews across all candidates."
            : `Showing completed interviews from candidates sharing your organization (${user?.organization || "unknown"}).`}
        </p>

        {loading ? (
          <p className="muted-copy">Loading...</p>
        ) : error ? (
          <p className="muted-copy">{error}</p>
        ) : interviews.length === 0 ? (
          <p className="muted-copy">No completed interviews found yet for your organization.</p>
        ) : (
          <div className="stack-list">
            {interviews.map((item) => (
              <article key={item.id} className="question-review-card">
                <div className="question-review-head">
                  <div>
                    <strong>{item.candidateName}</strong>
                    <p>
                      {item.candidateEmail} · {item.role} · {item.level}
                    </p>
                  </div>
                  <div className="review-head-actions">
                    {item.overridden ? <span className="pill-button active">Reviewed</span> : null}
                    <span className="score-chip">
                      {item.averageScore != null ? `${item.averageScore}/10` : "No score"}
                    </span>
                  </div>
                </div>
                <p className="muted-copy">Completed {formatDate(item.completedAt)}</p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => navigate(`/results/${item.id}`)}
                >
                  Review →
                </button>
              </article>
            ))}
          </div>
        )}
      </GlassPanel>

      {user?.role === "admin" ? (
        <GlassPanel className="interview-main">
          <div className="panel-header">
            <div>
              <span className="section-kicker">Admin</span>
              <h2>Grant recruiter access</h2>
            </div>
          </div>
          <p className="muted-copy" style={{ marginBottom: "16px" }}>
            Roles are never self-selected at signup. Paste a user's ID (visible in your database
            or returned from their registration) to change their role.
          </p>
          <form onSubmit={handlePromote} className="form-grid" style={{ alignItems: "end" }}>
            <label htmlFor="promote-user-id">
              User ID
              <input
                id="promote-user-id"
                value={promoteUserId}
                onChange={(event) => setPromoteUserId(event.target.value)}
                placeholder="Mongo _id of the account"
              />
            </label>
            <label htmlFor="promote-role">
              New role
              <select
                id="promote-role"
                value={promoteRole}
                onChange={(event) => setPromoteRole(event.target.value)}
              >
                <option value="candidate">Candidate</option>
                <option value="recruiter">Recruiter</option>
                <option value="admin">Admin</option>
              </select>
            </label>
            <button type="submit" className="primary-button" disabled={promoting}>
              {promoting ? "Saving..." : "Update role"}
            </button>
          </form>
        </GlassPanel>
      ) : null}
    </div>
  );
}
