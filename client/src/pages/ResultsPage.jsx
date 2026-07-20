import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Radar,
  RadarChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import GlassPanel from "../components/GlassPanel.jsx";
import ScoreRing from "../components/ScoreRing.jsx";
import { useToast } from "../components/Toast.jsx";
import { getInterviewReviewState, saveInterviewReviewState } from "../data/reviewStore.js";
import { useInterview } from "../context/InterviewContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { fetchPublicInterview, overrideAnswerScore, askInterviewDoubt } from "../services/interviewService.js";

export default function ResultsPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentInterview, loadInterview } = useInterview();
  const { user } = useAuth();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [reviewState, setReviewState] = useState({
    notes: "",
    bookmarks: [],
  });
  const [publicInterview, setPublicInterview] = useState(null);
  const canOverride = user?.role === "recruiter" || user?.role === "admin";
  const [overrideDrafts, setOverrideDrafts] = useState({});
  const [overrideSubmittingIndex, setOverrideSubmittingIndex] = useState(null);
  const [doubtChat, setDoubtChat] = useState([]);
  const [doubtInput, setDoubtInput] = useState("");
  const [doubtSending, setDoubtSending] = useState(false);

  const getOverrideDraft = (index, question) => {
    if (overrideDrafts[index]) return overrideDrafts[index];
    const override = question.evaluation?.humanOverride;
    const source = override?.overridden ? override : question.evaluation;
    return {
      score: source?.score ?? 5,
      accuracy: source?.rubric?.accuracy ?? 5,
      structure: source?.rubric?.structure ?? 5,
      communication: source?.rubric?.communication ?? 5,
      impact: source?.rubric?.impact ?? 5,
      verdict: source?.verdict || "Leaning hire",
      reason: "",
    };
  };

  const handleOverrideChange = (index, question, field, value) => {
    setOverrideDrafts((prev) => ({
      ...prev,
      [index]: { ...getOverrideDraft(index, question), ...prev[index], [field]: value },
    }));
  };

  const handleOverrideSubmit = async (index, question) => {
    const draft = getOverrideDraft(index, question);
    if (!draft.reason || draft.reason.trim().length < 5) {
      addToast("Add a short reason (5+ characters) for the audit trail.", "error", 3500);
      return;
    }

    setOverrideSubmittingIndex(index);
    try {
      await overrideAnswerScore(id, index, {
        score: Number(draft.score),
        rubric: {
          accuracy: Number(draft.accuracy),
          structure: Number(draft.structure),
          communication: Number(draft.communication),
          impact: Number(draft.impact),
        },
        verdict: draft.verdict,
        reason: draft.reason,
      });
      addToast("Score override saved.", "info", 3000);
      setOverrideDrafts((prev) => ({ ...prev, [index]: undefined }));
      await loadInterview(id);
    } catch (error) {
      addToast(
        error.response?.data?.message || "Failed to save the override. Please try again.",
        "error",
        4000,
      );
    } finally {
      setOverrideSubmittingIndex(null);
    }
  };

  useEffect(() => {
    let active = true;

    if (currentInterview?.id === id && currentInterview.status === "completed") {
      setLoading(false);
      return;
    }

    loadInterview(id)
      .catch(async () => {
        try {
          const data = await fetchPublicInterview(id);
          if (active) {
            setPublicInterview(data.interview);
          }
        } catch (_publicError) {
          // Not found or private
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [currentInterview?.id, currentInterview?.status, id, loadInterview]);

  const interview = (currentInterview?.id === id ? currentInterview : null) || publicInterview;

  useEffect(() => {
    if (!id) {
      return;
    }

    setReviewState(getInterviewReviewState(id));
  }, [id]);

  useEffect(() => {
    setDoubtChat(interview?.doubtChat || []);
  }, [interview?.id, interview?.doubtChat]);

  const isOwnCompletedInterview =
    !canOverride && currentInterview?.id === id && interview?.status === "completed";

  const handleAskDoubt = async () => {
    const message = doubtInput.trim();
    if (!message || doubtSending) return;

    setDoubtSending(true);
    setDoubtChat((prev) => [...prev, { role: "user", text: message, createdAt: new Date().toISOString() }]);
    setDoubtInput("");

    try {
      const data = await askInterviewDoubt(id, message);
      setDoubtChat(data.doubtChat || []);
    } catch (error) {
      addToast(error.response?.data?.message || "Couldn't get an answer right now. Please try again.", "error", 4000);
      // Roll back the optimistic user message on failure so the input can be retried
      setDoubtChat((prev) => prev.slice(0, -1));
      setDoubtInput(message);
    } finally {
      setDoubtSending(false);
    }
  };

  const questionData = useMemo(
    () =>
      (interview?.questions || []).map((question, index) => ({
        name: `Q${index + 1}`,
        score: question.evaluation?.isTimeout ? null : (question.evaluation?.score || 0),
        skill: question.targetSkill,
        isTimeout: Boolean(question.evaluation?.isTimeout),
      })),
    [interview],
  );
  const overallRubric = interview?.overallFeedback?.rubricAverages || [];
  const strongestScore = Math.max(...overallRubric.map((entry) => entry.score), 10);
  const strengthsSnapshot = [
    ...(interview?.overallFeedback?.strongestAreas || []),
    ...((interview?.questions || []).flatMap((question) => question.evaluation?.strengths || []).slice(0, 2)),
  ].filter(Boolean);
  const missesSnapshot = [
    ...(interview?.overallFeedback?.improvementAreas || []),
    ...((interview?.questions || []).flatMap((question) => question.evaluation?.missingSignals || []).slice(0, 2)),
  ].filter(Boolean);

  if (loading) {
    return (
      <div className="screen-center">
        <div className="loading-orb" />
        <p>Compiling interview report...</p>
      </div>
    );
  }

  if (!interview?.overallFeedback) {
    return (
      <GlassPanel>
        <div className="empty-state">
          <strong>Results are not ready yet.</strong>
          <p>Complete the interview session before opening the analytics report.</p>
          <button className="primary-button" type="button" onClick={() => navigate(`/interview/${id}`)}>
            Return to interview
          </button>
        </div>
      </GlassPanel>
    );
  }

  const toggleBookmark = (questionIndex) => {
    const nextBookmarks = reviewState.bookmarks.includes(questionIndex)
      ? reviewState.bookmarks.filter((item) => item !== questionIndex)
      : [...reviewState.bookmarks, questionIndex].sort((left, right) => left - right);

    const nextState = saveInterviewReviewState(id, {
      ...reviewState,
      bookmarks: nextBookmarks,
    });

    setReviewState(nextState);
    addToast("Review bookmarks saved.", "success", 2000);
  };

  const saveNotes = () => {
    const nextState = saveInterviewReviewState(id, reviewState);
    setReviewState(nextState);
    addToast("Review notes saved.", "success", 2000);
  };

  const handleExportPDF = () => {
    window.print();
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/results/${id}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        addToast("Link copied to clipboard.", "success", 2000);
      });
    } else {
      // Fallback for non-secure contexts or older browsers
      window.prompt("Copy this link to share your results:", url);
    }
  };

  return (
    <div className="page-grid">
      <section className="split-grid results-hero">
        <GlassPanel>
            <div className="panel-header">
              <div>
                <span className="section-kicker">Final assessment</span>
                <h2>
                  {interview.role} | {interview.level}
                </h2>
              </div>
              <button
                type="button"
                className="ghost-button back-btn"
                onClick={() => navigate("/history")}
              >
                ← Back to history
              </button>
            </div>

          <div className="results-summary">
            <ScoreRing score={interview.overallFeedback.averageScore} />
            <div className="results-copy">
              <strong>{interview.overallFeedback.hiringSignal}</strong>
              <p>{interview.overallFeedback.summary}</p>
              <p className="muted-copy">
                {interview.interviewType || "Mixed"} interview | {interview.companyStyle} style |{" "}
                {interview.interviewerStyle || "Balanced"} interviewer |{" "}
                {interview.jobDescription?.trim()
                  ? "JD-guided"
                  : interview.resumeHighlights?.trim()
                    ? "Resume-guided"
                    : "General simulation"}
              </p>
              <p className="muted-copy">
                Saved drills: {reviewState.bookmarks.length} | Notes length: {reviewState.notes.length}
              </p>
              <div className="hero-actions">
                <button className="primary-button" type="button" onClick={() => navigate("/setup")}>
                  Start another run
                </button>
                <button
                  className="ghost-button"
                  type="button"
                  onClick={() => {
                    const drillFocusArea =
                      interview.overallFeedback.recommendedFocusAreas?.[0] ||
                      interview.focusAreas?.[0] ||
                      "Behavioral";

                    navigate("/quick-practice", {
                      state: {
                        role: interview.role,
                        level: interview.level,
                        mode: interview.mode,
                        focusArea: drillFocusArea,
                      },
                    });
                  }}
                >
                  Run weakness drill
                </button>
                <button
                  className="ghost-button"
                  type="button"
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
                  Repeat this setup
                </button>
                <button className="ghost-button" type="button" onClick={handleExportPDF}>
                  Export as PDF
                </button>
                <button className="ghost-button" type="button" onClick={handleCopyLink}>
                  Copy share link
                </button>
              </div>
            </div>
          </div>
        </GlassPanel>

        <GlassPanel>
          <div className="panel-header">
            <div>
              <span className="section-kicker">Review mode</span>
              <h3>Notes and saved drills</h3>
            </div>
          </div>
          {overallRubric.length ? (
            <div className="report-score-grid">
              {overallRubric.map((entry) => (
                <article className="report-score-row" key={entry.key}>
                  <div className="report-score-copy">
                    <strong>{entry.label}</strong>
                    <span>{entry.score}/10</span>
                  </div>
                  <div className="report-score-track">
                    <span
                      style={{
                        width: `${(entry.score / strongestScore) * 100}%`,
                      }}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : null}
          <div className="detail-card">
            <span>Improvement plan</span>
            <ul>
              {(interview.overallFeedback.recommendedPlan || []).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          {interview.overallFeedback.weakestQuestions?.length ? (
            <div className="detail-card">
              <span>Reattempt targets</span>
              <ul>
                {(interview.overallFeedback.weakestQuestions || []).map((item) => (
                  <li key={`${item.prompt}-${item.targetSkill}`}>
                    {item.targetSkill}: {item.reason}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="focus-stack">
            <div className="report-highlight-grid">
              <article className="focus-card report-highlight-card success">
                <span>What you did well</span>
                <strong>
                  {strengthsSnapshot.slice(0, 3).join(", ") || "Clear communication and structured responses."}
                </strong>
                <p>
                  These are the signals the interviewer saw consistently enough to strengthen your hiring case.
                </p>
              </article>
              <article className="focus-card report-highlight-card risk">
                <span>What you missed</span>
                <strong>
                  {missesSnapshot.slice(0, 3).join(", ") || "Depth, tradeoffs, and measurable impact."}
                </strong>
                <p>
                  These are the gaps that most reduced confidence in the round and should guide the next drill.
                </p>
              </article>
            </div>
            <article className="focus-card">
              <span>Strongest areas</span>
              <strong>{interview.overallFeedback.strongestAreas.join(", ")}</strong>
            </article>
            <article className="focus-card">
              <span>Improvement areas</span>
              <strong>{interview.overallFeedback.improvementAreas.join(", ")}</strong>
            </article>
            {overallRubric.length ? (
              <div className="rubric-pill-row">
                {overallRubric.map((entry) => (
                  <span className="micro-pill rubric-pill" key={entry.key}>
                    {entry.label}: {entry.score}/10
                  </span>
                ))}
              </div>
            ) : null}
            {interview.overallFeedback.overallVerdict ? (
              <article className="detail-card">
                <span>Final verdict</span>
                <p>{interview.overallFeedback.overallVerdict}</p>
              </article>
            ) : null}
            {interview.overallFeedback.benchmark ? (
              <article className="detail-card">
                <span>Benchmark</span>
                <p>
                  {interview.overallFeedback.benchmark?.readinessBand} |{" "}
                  {interview.overallFeedback.benchmark?.trendLabel}
                </p>
                <p className="muted-copy">
                  {interview.overallFeedback.benchmark?.priorAverage !== null && interview.overallFeedback.benchmark?.priorAverage !== undefined
                    ? `Prior average: ${interview.overallFeedback.benchmark.priorAverage}/10 | Delta: ${interview.overallFeedback.benchmark.delta >= 0 ? "+" : ""}${interview.overallFeedback.benchmark.delta}`
                    : "No prior baseline available yet."}
                </p>
                <p className="muted-copy">
                  {interview.overallFeedback.benchmark?.calibrationNote}
                </p>
              </article>
            ) : null}
            {interview.overallFeedback.learningLoop ? (
              <article className="detail-card">
                <span>Learning loop</span>
                <p>Next focus: {interview.overallFeedback.learningLoop.nextFocus}</p>
                <ul>
                  {(interview.overallFeedback.learningLoop.studyPrompts || []).map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ) : null}
            {interview.overallFeedback.transparency ? (
              <article className="detail-card">
                <span>Transparency</span>
                <ul>
                  <li>{interview.overallFeedback.transparency.questionSelection}</li>
                  <li>{interview.overallFeedback.transparency.scoring}</li>
                  <li>{interview.overallFeedback.transparency.fallbackBehavior}</li>
                </ul>
              </article>
            ) : null}
            <label>
              Session notes
              <textarea
                rows="6"
                value={reviewState.notes}
                onChange={(event) =>
                  setReviewState((previous) => ({
                    ...previous,
                    notes: event.target.value,
                  }))
                }
                placeholder="Capture what to rehearse next: weak explanations, memorable follow-ups, or answer structures to repeat."
              />
            </label>
            <button type="button" className="ghost-button" onClick={saveNotes}>
              Save notes
            </button>
          </div>
        </GlassPanel>
      </section>

      <section className="split-grid charts-grid">
        <GlassPanel>
          <div className="panel-header">
            <div>
              <span className="section-kicker">Per-question scoring</span>
              <h3>Consistency across the round</h3>
            </div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={questionData}>
                <CartesianGrid stroke="var(--chart-grid-color)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--chart-axis-color)" />
                <YAxis domain={[0, 10]} stroke="var(--chart-axis-color)" />
                <Tooltip />
                <Bar dataKey="score" radius={[10, 10, 0, 0]}>
                  {questionData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={entry.isTimeout ? "rgba(153, 175, 212, 0.45)" : "var(--accent)"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>

        <GlassPanel>
          <div className="panel-header">
            <div>
              <span className="section-kicker">Skill coverage</span>
              <h3>Strength map</h3>
            </div>
          </div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={interview.overallFeedback.radar || []}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis dataKey="skill" tick={{ fill: "#d3def7", fontSize: 12 }} />
                <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} />
                <Radar
                  dataKey="score"
                  stroke="var(--accent-warm)"
                  fill="var(--accent-warm)"
                  fillOpacity={0.28}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </GlassPanel>
      </section>

      <GlassPanel>
        <div className="panel-header">
          <div>
            <span className="section-kicker">Question breakdown</span>
            <h3>What happened inside the round</h3>
          </div>
        </div>

        <div className="stack-list">
          {(interview.questions || []).map((question, index) => (
            <article
              className={`question-review-card ${
                reviewState.bookmarks.includes(index) ? "bookmarked" : ""
              }`.trim()}
              key={`${question.prompt}-${index}`}
            >
              <div className="question-review-head">
                <div>
                  <strong>
                    Q{index + 1}. {question.prompt}
                  </strong>
                  <p>
                    {question.category} | {question.targetSkill}
                  </p>
                </div>
                <div className="review-head-actions">
                  <button
                    type="button"
                    className={`pill-button ${
                      reviewState.bookmarks.includes(index) ? "active" : ""
                    }`.trim()}
                    onClick={() => toggleBookmark(index)}
                  >
                    {reviewState.bookmarks.includes(index) ? "Saved" : "Save drill"}
                  </button>
                  <span className="score-chip">
                    {question.evaluation?.isTimeout
                      ? "Timed out - no answer captured"
                      : question.evaluation?.humanOverride?.overridden
                        ? `${question.evaluation.humanOverride.score}/10 (reviewed)`
                        : `${question.evaluation?.score || 0}/10`}
                  </span>
                </div>
              </div>
              <p className="review-answer">
                {question.answerText || "No answer text was captured for this response."}
              </p>
              {question.followUpResponse && (
                <div className="detail-card subtle-card">
                  <span>Follow-up answer</span>
                  <p className="review-answer">{question.followUpResponse}</p>
                </div>
              )}
              {question.selectionReason ? (
                <div className="detail-card subtle-card">
                  <span>Why this question appeared</span>
                  <p>{question.selectionReason}</p>
                  {question.personalizationSignals?.length ? (
                    <div className="rubric-pill-row">
                      {(question.personalizationSignals || []).map((signal) => (
                        <span className="micro-pill rubric-pill" key={signal}>
                          {signal}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {question.evaluation?.rubric ? (
                <div className="rubric-pill-row">
                  <span className="micro-pill rubric-pill">
                    Accuracy: {question.evaluation.rubric.accuracy}/10
                  </span>
                  <span className="micro-pill rubric-pill">
                    Structure: {question.evaluation.rubric.structure}/10
                  </span>
                  <span className="micro-pill rubric-pill">
                    Communication: {question.evaluation.rubric.communication}/10
                  </span>
                  <span className="micro-pill rubric-pill">
                    Impact: {question.evaluation.rubric.impact}/10
                  </span>
                </div>
              ) : null}
              {question.evaluation?.verdict ? (
                <div className="detail-card subtle-card">
                  <span>Interviewer verdict</span>
                  <p>{question.evaluation.verdict}</p>
                </div>
              ) : null}
              {question.evaluation?.breakdown?.length ? (
                <div className="review-grid">
                  {(question.evaluation.breakdown || []).map((item) => (
                    <div key={`${item.label}-${item.score}`}>
                      <span>{item.label}</span>
                      <p>
                        {item.score}/10 | {item.reason}
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
              {question.evaluation?.scoreSummary ? (
                <div className="detail-card subtle-card">
                  <span>How the score was formed</span>
                  <p>
                    {question.evaluation.scoreSummary} Confidence:{" "}
                    {question.evaluation.confidence || question.evaluation.score}/10.
                  </p>
                </div>
              ) : null}
              <div className="evaluation-details-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px", marginTop: "16px", borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <h4 style={{ color: "var(--accent-danger, #ef4444)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", marginBottom: "8px" }}>
                      ⚠️ Mistakes / Gaps in Answer
                    </h4>
                    {question.evaluation?.weaknesses?.length ? (
                      <ul style={{ paddingLeft: "16px", margin: 0, fontSize: "13px", lineHeight: "1.6", color: "var(--text-primary)" }}>
                        {question.evaluation.weaknesses.map((item) => (
                          <li key={item}><strong>{item}</strong></li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>No critical mistakes identified.</p>
                    )}
                  </div>

                  <div>
                    <h4 style={{ color: "var(--accent, #0284c7)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", marginBottom: "8px" }}>
                      💡 Actionable Improvement Steps
                    </h4>
                    {question.evaluation?.improvements?.length ? (
                      <ul style={{ paddingLeft: "16px", margin: 0, fontSize: "13px", lineHeight: "1.6", color: "var(--text-primary)" }}>
                        {question.evaluation.improvements.map((item) => (
                          <li key={item}><strong>{item}</strong></li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>No explicit improvements suggestions.</p>
                    )}
                  </div>

                  <div>
                    <h4 style={{ color: "var(--accent-success, #22c55e)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", marginBottom: "8px" }}>
                      ✓ Strengths (What You Did Well)
                    </h4>
                    {question.evaluation?.strengths?.length ? (
                      <ul style={{ paddingLeft: "16px", margin: 0, fontSize: "13px", lineHeight: "1.6", color: "var(--text-primary)" }}>
                        {question.evaluation.strengths.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>No explicit strengths recorded.</p>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <h4 style={{ color: "var(--text-primary)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", marginBottom: "8px" }}>
                      📖 Correct Model Answer
                    </h4>
                    <div style={{ background: "var(--bg-surface-alt)", borderLeft: "4px solid var(--accent)", padding: "12px", borderRadius: "4px", fontSize: "13px", lineHeight: "1.6", fontFamily: "var(--font-mono)", color: "var(--text-primary)" }}>
                      {question.evaluation?.idealAnswerSnippet || "No model answer was generated for this question."}
                    </div>
                  </div>

                  {question.evaluation?.missingSignals?.length ? (
                    <div>
                      <h4 style={{ color: "var(--text-secondary)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", marginBottom: "8px" }}>
                        Missing Required Signals
                      </h4>
                      <ul style={{ paddingLeft: "16px", margin: 0, fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                        {question.evaluation.missingSignals.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  {question.evaluation?.evidenceUsed?.length ? (
                    <div>
                      <h4 style={{ color: "var(--text-secondary)", fontWeight: "700", display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", marginBottom: "8px" }}>
                        Evidence Checked
                      </h4>
                      <ul style={{ paddingLeft: "16px", margin: 0, fontSize: "12px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
                        {question.evaluation.evidenceUsed.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
              {question.followUpResponse || question.followUpEvaluation ? (
                <div className="detail-card subtle-card">
                  <span>Follow-up exchange</span>
                  <p>
                    Prompt: {question.followUp || "No follow-up prompt was stored."}
                  </p>
                  <p>
                    Follow-up answer: {question.followUpResponse || "No follow-up response captured."}
                  </p>
                  {question.followUpEvaluation ? (
                    <p>
                      Follow-up verdict: {question.followUpEvaluation.verdict || "Scored"} | Score:{" "}
                      {question.followUpEvaluation.score || 0}/10
                    </p>
                  ) : null}
                </div>
              ) : null}

              {question.integrity ? (
                <div className="detail-card subtle-card">
                  <span>Integrity &amp; authenticity signals</span>
                  <p>
                    Integrity score: {question.integrity.integrityScore}/100
                    {" · "}
                    Scripted/AI-text likelihood: {question.integrity.aiLikelihood}/100
                  </p>
                  <p className="muted-copy">{question.integrity.aiLikelihoodReason}</p>
                  {question.integrity.flags?.length ? (
                    <ul>
                      {question.integrity.flags.map((flag) => (
                        <li key={flag}>{flag}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted-copy">No integrity flags were raised on this answer.</p>
                  )}
                </div>
              ) : null}

              {question.evaluation?.humanOverride?.overridden ? (
                <div className="detail-card subtle-card">
                  <span>Human review applied</span>
                  <p>
                    AI score was {question.evaluation.humanOverride.originalScore}/10
                    {" ("}
                    {question.evaluation.humanOverride.originalVerdict}
                    {") — overridden to "}
                    {question.evaluation.humanOverride.score}/10
                    {" ("}
                    {question.evaluation.humanOverride.verdict}
                    {") by "}
                    {question.evaluation.humanOverride.overriddenBy?.name || "a reviewer"}
                    {" on "}
                    {new Date(question.evaluation.humanOverride.overriddenAt).toLocaleString()}.
                  </p>
                  <p className="muted-copy">Reason: {question.evaluation.humanOverride.reason}</p>
                </div>
              ) : null}

              {canOverride && question.evaluation ? (
                <div className="detail-card subtle-card">
                  <span>Recruiter review — override this score</span>
                  <p className="muted-copy">
                    Adjusting a score keeps the AI's original evaluation on record and logs your
                    name, the time, and your reason alongside it.
                  </p>
                  <div className="review-grid">
                    <label>
                      Overall score (0-10)
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={getOverrideDraft(index, question).score}
                        onChange={(event) =>
                          handleOverrideChange(index, question, "score", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Verdict
                      <select
                        value={getOverrideDraft(index, question).verdict}
                        onChange={(event) =>
                          handleOverrideChange(index, question, "verdict", event.target.value)
                        }
                      >
                        {["Strong hire", "Hire", "Leaning hire", "Leaning no hire", "No hire"].map(
                          (option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ),
                        )}
                      </select>
                    </label>
                    {["accuracy", "structure", "communication", "impact"].map((key) => (
                      <label key={key} style={{ textTransform: "capitalize" }}>
                        {key} (0-10)
                        <input
                          type="number"
                          min="0"
                          max="10"
                          step="0.5"
                          value={getOverrideDraft(index, question)[key]}
                          onChange={(event) =>
                            handleOverrideChange(index, question, key, event.target.value)
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <label style={{ display: "block", marginTop: "8px" }}>
                    Reason for override (required)
                    <textarea
                      rows="2"
                      value={getOverrideDraft(index, question).reason}
                      onChange={(event) =>
                        handleOverrideChange(index, question, "reason", event.target.value)
                      }
                      placeholder="e.g. Candidate's answer demonstrated stronger system design depth than the AI evaluation reflected."
                    />
                  </label>
                  <button
                    type="button"
                    className="primary-button"
                    style={{ marginTop: "8px" }}
                    disabled={overrideSubmittingIndex === index}
                    onClick={() => handleOverrideSubmit(index, question)}
                  >
                    {overrideSubmittingIndex === index ? "Saving..." : "Save override"}
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      </GlassPanel>

      {isOwnCompletedInterview && (
        <GlassPanel className="doubt-chat-panel">
          <h3>Still have questions about your results?</h3>
          <p className="muted-copy">
            Ask about any question's score, what a stronger answer would have looked like, or how
            to improve — the AI coach can see your full transcript and feedback above.
          </p>

          {doubtChat.length > 0 && (
            <div className="doubt-chat-thread" role="log" aria-live="polite">
              {doubtChat.map((turn, i) => (
                <div key={i} className={`doubt-chat-bubble doubt-chat-bubble--${turn.role}`}>
                  <span className="doubt-chat-bubble__label">
                    {turn.role === "user" ? "You" : "Coach"}
                  </span>
                  <p>{turn.text}</p>
                </div>
              ))}
            </div>
          )}

          <div className="doubt-chat-input-row">
            <textarea
              rows="2"
              value={doubtInput}
              onChange={(event) => setDoubtInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  handleAskDoubt();
                }
              }}
              placeholder="e.g. Why did I lose points on question 2?"
              disabled={doubtSending}
            />
            <button
              type="button"
              className="primary-button"
              disabled={doubtSending || !doubtInput.trim()}
              onClick={handleAskDoubt}
            >
              {doubtSending ? "Thinking..." : "Ask"}
            </button>
          </div>
        </GlassPanel>
      )}
    </div>
  );
}
