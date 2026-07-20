import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GlassPanel from "../components/GlassPanel.jsx";
import StatCard from "../components/StatCard.jsx";
import { useInterview } from "../context/InterviewContext.jsx";

function formatShortDate(value) {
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
  }).format(d);
}

export default function AnalyticsPage() {
  const navigate = useNavigate();
  const { history } = useInterview();

  const completed = useMemo(
    () => history.filter((item) => item.status === "completed" && item.overallFeedback),
    [history],
  );

  const trendData = useMemo(
    () =>
      [...completed]
        .reverse()
        .map((interview, index) => ({
          name: `${index + 1}`,
          label: formatShortDate(interview.completedAt || interview.createdAt),
          score: interview.overallFeedback?.averageScore || 0,
        })),
    [completed],
  );

  const roleData = useMemo(() => {
    const summary = completed.reduce((accumulator, interview) => {
      accumulator[interview.role] ??= { total: 0, count: 0 };
      accumulator[interview.role].total += interview.overallFeedback?.averageScore || 0;
      accumulator[interview.role].count += 1;
      return accumulator;
    }, {});

    return Object.entries(summary).map(([role, value]) => ({
      role,
      score: Number((value.total / value.count).toFixed(1)),
    }));
  }, [completed]);

  const radarData = useMemo(() => {
    const skillMap = completed.reduce((accumulator, interview) => {
      for (const entry of interview.overallFeedback.radar || []) {
        accumulator[entry.skill] ??= { total: 0, count: 0 };
        accumulator[entry.skill].total += entry.score;
        accumulator[entry.skill].count += 1;
      }

      return accumulator;
    }, {});

    return Object.entries(skillMap).map(([skill, value]) => ({
      skill,
      score: Number((value.total / value.count).toFixed(1)),
    }));
  }, [completed]);

  const averageScore = completed.length
    ? (
        completed.reduce((sum, item) => sum + (item.overallFeedback?.averageScore || 0), 0) /
        completed.length
      ).toFixed(1)
    : "0.0";
  const bestScore = completed.length
    ? Math.max(...completed.map((item) => item.overallFeedback?.averageScore || 0)).toFixed(1)
    : "0.0";
  const strongestSkills = [...radarData]
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map((item) => item.skill);
  const weakestSkills = [...radarData]
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map((item) => item.skill);
  const latestResult = completed[0];

  return (
    <div className="page-grid">
      <section className="stats-grid">
        <StatCard label="Completed interviews" value={completed.length} helper="Sessions included in analytics." />
        <StatCard label="Average score" value={averageScore} helper="Overall average across completed sessions." tone="accent" />
        <StatCard label="Best score" value={bestScore} helper="Top performance across your interview history." />
        <StatCard
          label="Weakest skills"
          value={weakestSkills[0] || "None yet"}
          helper={weakestSkills.join(", ") || "No skill gaps detected yet."}
        />
      </section>

      {completed.length === 0 ? (
        <GlassPanel>
          <div className="empty-state">
            <strong>No analytics yet.</strong>
            <p>Finish at least one interview to unlock trend charts, skill radar, and improvement suggestions.</p>
            <button className="primary-button" type="button" onClick={() => navigate("/setup")}>
              Start interview
            </button>
          </div>
        </GlassPanel>
      ) : (
        <>
          <section className="split-grid charts-grid">
            <GlassPanel>
              <div className="panel-header">
                <div>
                  <span className="section-kicker">Score trend</span>
                  <h3>Scores over time</h3>
                </div>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData}>
                    <CartesianGrid stroke="var(--chart-grid-color)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--chart-axis-color)" />
                    <YAxis domain={[0, 10]} stroke="var(--chart-axis-color)" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="var(--accent)"
                      strokeWidth={3}
                      dot={{ fill: "var(--accent)", r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-caption muted-copy">
                A rising line means your preparation is working. Flat or declining scores signal you need to change your practice approach before the next session.
              </p>
            </GlassPanel>

            <GlassPanel>
              <div className="panel-header">
                <div>
                  <span className="section-kicker">Skill coverage</span>
                  <h3>Average radar by skill</h3>
                </div>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="var(--chart-grid-color)" />
                    <PolarAngleAxis dataKey="skill" tick={{ fill: "var(--chart-axis-color)", fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} />
                    <Radar dataKey="score" stroke="var(--accent-warm)" fill="var(--accent-warm)" fillOpacity={0.28} />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-caption muted-copy">
                Skills at the edge of the web are your strengths. Skills close to the center are your priority drill targets — focus your next two sessions there.
              </p>
            </GlassPanel>
          </section>

          <section className="split-grid charts-grid">
            <GlassPanel>
              <div className="panel-header">
                <div>
                  <span className="section-kicker">Role breakdown</span>
                  <h3>Average score by role</h3>
                </div>
              </div>
              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={roleData}>
                    <CartesianGrid stroke="var(--chart-grid-color)" vertical={false} />
                    <XAxis dataKey="role" stroke="var(--chart-axis-color)" />
                    <YAxis domain={[0, 10]} stroke="var(--chart-axis-color)" />
                    <Tooltip />
                    <Bar dataKey="score" fill="#6ff6ff" radius={[10, 10, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="chart-caption muted-copy">
                Shows your average score for each role type you've practiced. Low scores in a role mean you need more targeted practice for that specific stack.
              </p>
            </GlassPanel>

            <GlassPanel>
              <div className="panel-header">
                <div>
                  <span className="section-kicker">Improvement engine</span>
                  <h3>Suggested next steps</h3>
                </div>
              </div>
              <div className="stack-list">
                <span className="section-kicker">Your action plan</span>
                <article className="detail-card">
                  <span>Practice target</span>
                  <p>
                    Spend your next two sessions on {weakestSkills[0] || "answer depth"} and{" "}
                    {weakestSkills[1] || "tradeoff clarity"} before expanding scope.
                  </p>
                </article>
                <article className="detail-card">
                  <span>Strongest signal</span>
                  <p>{strongestSkills.join(", ") || "No dominant strengths yet."}</p>
                </article>
                <article className="detail-card">
                  <span>Most recent report</span>
                  <p>{latestResult?.overallFeedback?.summary || "No latest result available."}</p>
                  {latestResult ? (
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => navigate(`/results/${latestResult.id}`)}
                    >
                      Open latest result
                    </button>
                  ) : null}
                </article>
              </div>
            </GlassPanel>
          </section>
        </>
      )}
    </div>
  );
}
