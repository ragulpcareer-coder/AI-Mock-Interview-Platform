import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import GlassPanel from "../components/GlassPanel.jsx";
import StatCard from "../components/StatCard.jsx";
import { normalizeRoleName, roleOptions } from "../data/roles.js";
import { getInterviewBookmarkCount, getInterviewReviewState } from "../data/reviewStore.js";
import { useInterview } from "../context/InterviewContext.jsx";

function formatDate(value) {
  if (!value) {
    return "Date unknown";
  }

  const d = new Date(value);

  if (Number.isNaN(d.getTime())) {
    return "Date unknown";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

function passesDateFilter(dateValue, filter) {
  if (filter === "all") {
    return true;
  }

  const days = filter === "7d" ? 7 : 30;
  const threshold = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(dateValue).getTime() >= threshold;
}

export default function HistoryPage() {
  const navigate = useNavigate();
  const { history, loadingHistory } = useInterview();
  const [filters, setFilters] = useState(() => {
    try {
      return (
        JSON.parse(sessionStorage.getItem("sh_history_filters")) || {
          role: "all",
          score: "all",
          date: "all",
          review: "all",
        }
      );
    } catch {
      return { role: "all", score: "all", date: "all", review: "all" };
    }
  });

  const filteredHistory = useMemo(() => {
    return [...history]
      .filter((interview) => {
        const averageScore = interview.overallFeedback?.averageScore || 0;
        const reviewState = getInterviewReviewState(interview.id);

        if (filters.role !== "all" && normalizeRoleName(interview.role) !== filters.role) {
          return false;
        }

        if (filters.score === "8+" && averageScore < 8) {
          return false;
        }

        if (filters.score === "6+" && averageScore < 6) {
          return false;
        }

        if (filters.review === "bookmarked" && reviewState.bookmarks.length === 0) {
          return false;
        }

        return passesDateFilter(interview.createdAt || interview.startedAt, filters.date);
      })
      .sort(
        (left, right) =>
          new Date(right.createdAt || right.startedAt || 0).getTime() -
          new Date(left.createdAt || left.startedAt || 0).getTime(),
      );
  }, [filters.date, filters.review, filters.role, filters.score, history]);

  const completed = filteredHistory.filter((item) => item.status === "completed");
  const averageScore = completed.length
    ? (
        completed.reduce((sum, item) => sum + (item.overallFeedback?.averageScore || 0), 0) /
        completed.length
      ).toFixed(1)
    : "0.0";
  const bestScore = completed.length
    ? Math.max(...completed.map((item) => item.overallFeedback?.averageScore || 0)).toFixed(1)
    : "0.0";

  return (
    <div className="page-grid">
      <GlassPanel className="history-filters-panel">
        <div className="panel-header">
          <div>
            <span className="section-kicker">Interview archive</span>
            <h2>Filter your previous runs</h2>
          </div>
          <button
            type="button"
            className="ghost-button"
            onClick={() => {
              const base = { role: "all", score: "all", date: "all", review: "all" };
              setFilters(base);
              sessionStorage.setItem("sh_history_filters", JSON.stringify(base));
            }}
          >
            Reset filters
          </button>
        </div>

        <div className="history-filter-grid">
          <label>
            Role
            <select
              value={filters.role}
              onChange={(event) =>
                setFilters((previous) => {
                  const next = { ...previous, role: event.target.value };
                  sessionStorage.setItem("sh_history_filters", JSON.stringify(next));
                  return next;
                })
              }
            >
              <option value="all">All roles</option>
              {roleOptions.map((role) => (
                <option key={role.name} value={role.name}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Score
            <select
              value={filters.score}
              onChange={(event) =>
                setFilters((previous) => {
                  const next = { ...previous, score: event.target.value };
                  sessionStorage.setItem("sh_history_filters", JSON.stringify(next));
                  return next;
                })
              }
            >
              <option value="all">All scores</option>
              <option value="6+">6 and above</option>
              <option value="8+">8 and above</option>
            </select>
          </label>

          <label>
            Date
            <select
              value={filters.date}
              onChange={(event) =>
                setFilters((previous) => {
                  const next = { ...previous, date: event.target.value };
                  sessionStorage.setItem("sh_history_filters", JSON.stringify(next));
                  return next;
                })
              }
            >
              <option value="all">All time</option>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
            </select>
          </label>

          <label>
            Review state
            <select
              value={filters.review}
              onChange={(event) =>
                setFilters((previous) => {
                  const next = { ...previous, review: event.target.value };
                  sessionStorage.setItem("sh_history_filters", JSON.stringify(next));
                  return next;
                })
              }
            >
              <option value="all">All sessions</option>
              <option value="bookmarked">Bookmarked only</option>
            </select>
          </label>
        </div>
      </GlassPanel>

      <section className="stats-grid">
        <StatCard label="Matching interviews" value={filteredHistory.length} helper="Runs visible under the current filters." />
        <StatCard label="Completed" value={completed.length} helper="Finished sessions with final feedback." tone="accent" />
        <StatCard label="Average score" value={averageScore} helper="Average of filtered completed runs." />
        <StatCard label="Best score" value={bestScore} helper="Highest result in this filtered set." />
      </section>

      <GlassPanel>
        <div className="panel-header">
          <div>
            <span className="section-kicker">Saved sessions</span>
            <h3>Interview history</h3>
          </div>
        </div>

        <div className="stack-list">
          {loadingHistory ? <p className="muted-copy">Loading interview history...</p> : null}

          {!loadingHistory && filteredHistory.length === 0 ? (
            <div className="empty-state">
              <strong>No interviews match these filters.</strong>
              <p>Change the filters or start a new interview to build more history.</p>
              <button className="primary-button" type="button" onClick={() => navigate("/setup")}>
                Start interview
              </button>
            </div>
          ) : null}

          {filteredHistory.map((interview) => (
            <article className="history-card expanded" key={interview.id}>
              <div className="history-card-main">
                <div>
                  <strong>
                    {interview.role} | {interview.level}
                  </strong>
                  <p>
                    {formatDate(interview.createdAt || interview.startedAt)} | {interview.mode} mode |{" "}
                    {interview.interviewType || "Mixed"} | {interview.companyStyle || "Product"}
                  </p>
                </div>

                <div className="history-card-meta">
                  <span className={`status-pill ${interview.status}`}>
                    {interview.status.replace("_", " ")}
                  </span>
                  <span className="micro-pill">
                    {getInterviewBookmarkCount(interview.id)} saved
                  </span>
                  {interview.status === "completed" &&
                  interview.overallFeedback?.averageScore != null ? (
                    <span className="score-chip">
                      {interview.overallFeedback.averageScore.toFixed(1)}/10
                    </span>
                  ) : null}
                </div>
              </div>

              <p className="muted-copy">
                {interview.overallFeedback?.summary ||
                  `Focus areas: ${(interview.focusAreas || []).join(", ") || "General interview practice"}.`}
              </p>
              {getInterviewReviewState(interview.id).notes ? (
                <p className="history-support-note">
                  Notes: {getInterviewReviewState(interview.id).notes.slice(0, 140)}
                </p>
              ) : null}

              <div className="history-actions">
                {interview.status === "completed" && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => navigate(`/results/${interview.id}`)}
                  >
                    Open feedback
                  </button>
                )}
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() =>
                    navigate("/setup", {
                      state: {
                        role: interview.role,
                        level: interview.level,
                        mode: interview.mode,
                        interviewType: interview.interviewType,
                        companyStyle: interview.companyStyle,
                        interviewerStyle: interview.interviewerStyle,
                        focusAreas: interview.focusAreas,
                        resumeHighlights: interview.resumeHighlights,
                        jobDescription: interview.jobDescription,
                      },
                    })
                  }
                >
                  Reuse setup
                </button>
              </div>
            </article>
          ))}
        </div>
      </GlassPanel>
    </div>
  );
}
