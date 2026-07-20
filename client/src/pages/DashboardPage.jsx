import { useMemo, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Line, LineChart, ResponsiveContainer, Tooltip } from "recharts";
import GlassPanel from "../components/GlassPanel.jsx";
import StatCard from "../components/StatCard.jsx";
import OnboardingWizard from "../components/OnboardingWizard.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useInterview } from "../context/InterviewContext.jsx";
import { computeGamificationStats } from "../data/gamification.js";

function formatDate(value) {
  if (!value) {
    return "Not started";
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) {
    return "Unknown";
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { history, loadingHistory } = useInterview();

  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem("sh_onboarded") && !loadingHistory && history.length === 0) {
      setShowOnboarding(true);
    }
  }, [loadingHistory, history.length]);

  const { completedRuns, activeRuns, gamification } = useMemo(() => {
    const completed = history.filter((i) => i.status === "completed");
    const active = history.filter((i) => i.status === "in_progress");
    const stats = computeGamificationStats(history);
    return { completedRuns: completed, activeRuns: active, gamification: stats };
  }, [history]);

  const { earnedBadges, currentLevel, stats, progressToNext, xp } = gamification;
  const latestResult = completedRuns[0];

  const metrics = useMemo(() => {
    const avgScore = completedRuns.length
      ? (
          completedRuns.reduce((s, i) => s + (i.overallFeedback?.averageScore || 0), 0) /
          completedRuns.length
        ).toFixed(1)
      : "0.0";
    const bestScore = completedRuns.length
      ? Math.max(...completedRuns.map((i) => i.overallFeedback?.averageScore || 0)).toFixed(1)
      : "0.0";
    return { total: completedRuns.length, avgScore, bestScore, active: activeRuns.length };
  }, [completedRuns, activeRuns]);

  const miniTrendData = useMemo(
    () =>
      [...completedRuns]
        .reverse()
        .slice(-7)
        .map((i, idx) => ({
          n: idx + 1,
          score: i.overallFeedback?.averageScore || 0,
        })),
    [completedRuns],
  );

  const improvementAreas = latestResult?.overallFeedback?.improvementAreas || [];
  const weakestSkill = improvementAreas[0];

  return (
    <>
      {showOnboarding && <OnboardingWizard onComplete={() => setShowOnboarding(false)} />}
      <div className="page-grid">
      {/* HERO */}
      <GlassPanel className="hero-panel">
        <div className="hero-copy">
          <span className="section-kicker">Candidate cockpit</span>
          <h2>Welcome back, {user?.name?.split(" ")[0] || "Candidate"}.</h2>
          <p>
            Level {currentLevel.level} {currentLevel.label} · {xp} XP ·{" "}
            {stats.streak > 0 ? `${stats.streak}-day streak 🔥` : "Start your streak today"}
          </p>
          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={() => navigate("/setup")}>
              Start interview
            </button>
            <button
              className="ghost-button"
              type="button"
              onClick={() => navigate("/quick-practice")}
            >
              Quick drill
            </button>
            {latestResult && (
              <button
                className="ghost-button"
                type="button"
                onClick={() => navigate(`/results/${latestResult.id}`)}
              >
                Latest result
              </button>
            )}
          </div>
        </div>
        <div className="hero-pulse-card">
          <span>Readiness pulse</span>
          <strong>{metrics.avgScore}/10</strong>
          {miniTrendData.length > 1 && (
            <ResponsiveContainer width="100%" height={50}>
              <LineChart data={miniTrendData}>
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="var(--accent)"
                  strokeWidth={2}
                  dot={false}
                />
                <Tooltip formatter={(v) => [`${v}/10`, "Score"]} />
              </LineChart>
            </ResponsiveContainer>
          )}
          <p>Score trend — last {miniTrendData.length} sessions</p>
        </div>
      </GlassPanel>

      {/* STATS */}
      <section className="stats-grid">
        <StatCard label="Sessions done" value={metrics.total} helper="Completed mock interviews." />
        <StatCard
          label="Average score"
          value={metrics.avgScore}
          helper="Across all completed sessions."
          tone="accent"
        />
        <StatCard label="Best score" value={metrics.bestScore} helper="Your top performance so far." />
        <StatCard
          label="Day streak"
          value={`${stats.streak}🔥`}
          helper={stats.streak > 0 ? "Keep practicing daily!" : "Practice today to start a streak."}
        />
      </section>

      {/* LEVEL PROGRESS + NEXT DRILL */}
      <section className="split-grid">
        <GlassPanel>
          <span className="section-kicker">Progress</span>
          <h3>
            Level {currentLevel.level} — {currentLevel.label}
          </h3>
          <div className="xp-track" style={{ margin: "12px 0" }}>
            <div className="xp-fill" style={{ width: `${progressToNext}%` }} />
          </div>
          <p className="muted-copy">
            {xp} XP · {progressToNext}% to Level {currentLevel.level + 1}
          </p>
          {earnedBadges.length > 0 && (
            <div className="focus-stack" style={{ marginTop: "1rem" }}>
              <article className="focus-card">
                <span>Latest badge</span>
                <strong>
                  {earnedBadges[earnedBadges.length - 1].icon}{" "}
                  {earnedBadges[earnedBadges.length - 1].label}
                </strong>
                <p>{earnedBadges[earnedBadges.length - 1].description}</p>
              </article>
              <article className="focus-card">
                <span>Badges earned</span>
                <strong>{earnedBadges.length} / 10 unlocked</strong>
              </article>
            </div>
          )}
          <button
            className="ghost-button"
            style={{ marginTop: "1rem" }}
            type="button"
            onClick={() => navigate("/profile")}
          >
            View all badges →
          </button>
        </GlassPanel>

        <GlassPanel>
          <span className="section-kicker">Coach signal</span>
          <h3>Where to push next</h3>
          {latestResult ? (
            <div className="focus-stack">
              <article className="focus-card">
                <span>Hiring signal</span>
                <strong>{latestResult.overallFeedback?.hiringSignal}</strong>
              </article>
              {weakestSkill && (
                <article className="focus-card">
                  <span>Priority drill target</span>
                  <strong>{weakestSkill}</strong>
                  <p>Your lowest scoring skill. Drill this before your next full session.</p>
                </article>
              )}
              <article className="focus-card">
                <span>Strongest area</span>
                <strong>
                  {(latestResult.overallFeedback?.strongestAreas || []).join(", ") ||
                    "Still building"}
                </strong>
              </article>
              {weakestSkill && (
                <button
                  className="primary-button"
                  type="button"
                  onClick={() => navigate("/quick-practice")}
                >
                  Drill {weakestSkill} now →
                </button>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <strong>No coaching signal yet.</strong>
              <p>Finish your first interview to unlock your personalised improvement plan.</p>
            </div>
          )}
        </GlassPanel>
      </section>

      {/* RECENT HISTORY */}
      <GlassPanel>
        <div className="panel-header">
          <div>
            <span className="section-kicker">Recent runs</span>
            <h3>Interview history</h3>
          </div>
          <button type="button" className="ghost-button" onClick={() => navigate("/history")}>
            View all
          </button>
        </div>
        <div className="stack-list">
          {loadingHistory && <p className="muted-copy">Loading history...</p>}
          {!loadingHistory && history.length === 0 && (
            <div className="empty-state">
              <strong>No interviews yet.</strong>
              <p>Start with one focused session and use the feedback to improve fast.</p>
            </div>
          )}
          {history.slice(0, 5).map((interview) => (
            <article className="history-card" key={interview.id}>
              <div>
                <strong>
                  {interview.role} | {interview.level}
                </strong>
                <p>
                  {interview.mode === "voice" ? "Voice" : "Chat"} ·{" "}
                  {interview.interviewType || "Mixed"} ·{" "}
                  {formatDate(interview.createdAt || interview.startedAt)}
                </p>
              </div>
              <div className="history-actions">
                <span className={`status-pill ${interview.status}`}>
                  {interview.status.replace("_", " ")}
                </span>
                {interview.status === "completed" && (
                  <span className="score-chip">
                    {interview.overallFeedback?.averageScore?.toFixed(1) || "0.0"}/10
                  </span>
                )}
                {interview.status === "completed" && (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => navigate(`/results/${interview.id}`)}
                  >
                    View
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </GlassPanel>
    </div>
    </>
  );
}
