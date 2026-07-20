import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import GlassPanel from "../components/GlassPanel.jsx";
import HelpTip from "../components/HelpTip.jsx";
import { useToast } from "../components/Toast.jsx";
import { useInterview } from "../context/InterviewContext.jsx";
import useVoiceInput from "../hooks/useVoiceInput.js";
import CodeEditor from "../components/CodeEditor.jsx";
import useAnswerAnalysis from "../hooks/useAnswerAnalysis.js";
import useIntegritySignals from "../hooks/useIntegritySignals.js";

function formatSeconds(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function shortenText(text) {
  if (!text) return "";
  const sentences = text.match(/[^.!?]+[.!?]+/g);
  if (sentences && sentences.length > 2) {
    return sentences.slice(0, 2).join(" ");
  }
  return text;
}

export default function InterviewPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { currentInterview, loadInterview, answerQuestion, endInterview } = useInterview();
  const { addToast } = useToast();
  const [answer, setAnswer] = useState("");
  const answerRef = useRef(answer);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [timerReady, setTimerReady] = useState(false);
  const [showCompletion, setShowCompletion] = useState(false);
  const [completionSummary, setCompletionSummary] = useState(null);
  const [countdown, setCountdown] = useState(null);
  const [scratchpad, setScratchpad] = useState("");
  const [interviewerTyping, setInterviewerTyping] = useState(false);
  const completionTimerRef = useRef(null);
  const loadedIndexRef = useRef(-1);
  const {
    supported: voiceSupported,
    listening: voiceListening,
    transcript: voiceTranscript,
    startListening,
    stopListening,
    clearTranscript,
  } = useVoiceInput();

  useEffect(() => {
    answerRef.current = answer;
  }, [answer]);

  useEffect(() => {
    let active = true;
    loadedIndexRef.current = -1;

    loadInterview(id)
      .then((loadedInterview) => {
        if (!active) {
          return;
        }

        if (loadedInterview?.status === "completed") {
          navigate(`/results/${id}`, { replace: true });
          return;
        }

        setLoading(false);
      })
      .catch(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, loadInterview, navigate]);

  useEffect(() => {
    if (currentInterview?.id === id && currentInterview?.status === "completed" && !showCompletion) {
      navigate(`/results/${id}`, { replace: true });
    }
  }, [currentInterview?.id, currentInterview?.status, id, navigate, showCompletion]);

  const interview = currentInterview?.id === id ? currentInterview : null;
  const interviewerStyle = interview?.interviewerStyle || "Balanced";
  const answeredCount = interview?.questions?.filter((item) => item.answerText).length ?? 0;
  const activeQuestionIndex = interview?.questions?.findIndex((item) => !item.answerText) ?? -1;
  const activeQuestion =
    activeQuestionIndex >= 0 ? interview?.questions?.[activeQuestionIndex] : null;
  const {
    wordCount: liveWordCount,
    signals: liveSignals,
    readiness,
  } = useAnswerAnalysis(answer, activeQuestion?.category);
  const integrityTracking = useIntegritySignals({
    active: Boolean(activeQuestion) && !submitting,
  });
  const presentedQuestionIndex = activeQuestionIndex;
  const presentedQuestion =
    presentedQuestionIndex >= 0 ? interview?.questions?.[presentedQuestionIndex] : null;
  const secondsPerQuestion = useMemo(() => {
    if (!interview?.questions?.length) {
      return 180;
    }

    return Math.max(
      90,
      Math.floor(((interview.durationMinutes || 20) * 60) / (interview.questions.length || 1)),
    );
  }, [interview]);



  const progressPercentage = useMemo(() => {
    if (!interview || !interview.totalQuestions) {
      return 0;
    }

    return (answeredCount / interview.totalQuestions) * 100;
  }, [answeredCount, interview]);
  const answerGuide = useMemo(() => {
    if (!presentedQuestion) {
      return "";
    }

    if (presentedQuestion.category === "behavioral") {
      return interviewerStyle === "Strict"
        ? "Use STAR cleanly. Keep it concrete, own the action, and end with the result."
        : "Use STAR: set the situation, your task, the action you took, and the measurable result.";
    }

    return interviewerStyle === "Strict"
      ? "No coaching shortcut here: state the approach, defend one tradeoff, and close with impact."
      : "Lead with the approach, call out one tradeoff, and end with a concrete production example or impact.";
  }, [interviewerStyle, presentedQuestion]);
  const lowTimeWarning = presentedQuestion && timeLeft > 0 && timeLeft <= 30;
  const interviewerPersona = useMemo(() => {
    if (interviewerStyle === "Strict") {
      return {
        name: "Alex",
        title: "Staff Interviewer",
        reaction: "High-bar, direct, and tradeoff-driven.",
      };
    }

    if (interviewerStyle === "Friendly") {
      return {
        name: "Maya",
        title: "Senior Interviewer",
        reaction: "Warm but still expects structured answers.",
      };
    }

    return {
      name: "Jordan",
      title: "Hiring Panel Lead",
      reaction: "Balanced pressure with realistic follow-ups.",
    };
  }, [interviewerStyle]);

  const statusLabel = presentedQuestion
    ? `Question ${presentedQuestionIndex + 1} / ${interview?.totalQuestions || 0}`
    : `Completed | ${answeredCount} / ${interview?.totalQuestions || 0}`;
  const activePromptMeta = presentedQuestion
    ? `${presentedQuestion.category} | ${presentedQuestion.targetSkill}`
    : "Interview completed";

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!activeQuestion || showCompletion) {
        return;
      }

      sessionStorage.setItem(`interview_draft_${id}`, answerRef.current);
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [activeQuestion, id, showCompletion]);

  useEffect(() => {
    if (!answer.trim() || !activeQuestion) return;
    const autosave = setInterval(() => {
      sessionStorage.setItem(`interview_autosave_${id}_${activeQuestionIndex}`, answer);
    }, 15000);
    return () => clearInterval(autosave);
  }, [answer, id, activeQuestionIndex, activeQuestion]);

  // Restore autosave on load
  useEffect(() => {
    if (!activeQuestion) return;
    const saved = sessionStorage.getItem(`interview_autosave_${id}_${activeQuestionIndex}`);
    if (saved) {
      setAnswer(saved);
      addToast("Draft restored from autosave.", "info", 2000);
    }
  }, [activeQuestion, id, activeQuestionIndex, addToast]);

  // Countdown intro
  useEffect(() => {
    const hasStarted = sessionStorage.getItem(`countdown_done_${id}`);
    if (!interview || loading || hasStarted) return;
    
    if (activeQuestion && answeredCount === 0) {
      sessionStorage.setItem(`countdown_done_${id}`, "true");
      setCountdown(3);
      const timer = setInterval(() => {
        setCountdown((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            clearInterval(timer);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [interview, loading, activeQuestion, answeredCount, id]);

  useEffect(() => {
    if (activeQuestion && loadedIndexRef.current !== activeQuestionIndex) {
      loadedIndexRef.current = activeQuestionIndex;
      const savedDraft = sessionStorage.getItem(`interview_draft_${id}`);
      if (savedDraft) {
        setAnswer(savedDraft);
        sessionStorage.removeItem(`interview_draft_${id}`);
      } else if (activeQuestion.category === "technical") {
        setAnswer("// Write your solution here\nfunction solution() {\n  \n}\n");
      } else {
        setAnswer("");
      }
      setScratchpad("");
      setTimeLeft(secondsPerQuestion);
      setTimerReady(true);
      if (interview?.mode === "voice" && voiceSupported) {
        startListening();
      }
    }
  }, [activeQuestion, activeQuestionIndex, id, interview?.mode, secondsPerQuestion, voiceSupported, startListening]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        // Store when hidden
        sessionStorage.setItem(`interview_hidden_at_${id}`, Date.now().toString());
      } else {
        // Adjust time left when tab becomes visible
        const hiddenAt = sessionStorage.getItem(`interview_hidden_at_${id}`);
        if (hiddenAt) {
          const elapsed = Math.floor((Date.now() - Number(hiddenAt)) / 1000);
          setTimeLeft((prev) => Math.max(0, prev - elapsed));
          sessionStorage.removeItem(`interview_hidden_at_${id}`);
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [id]);

  useEffect(() => {
    if (interview?.mode === "voice") {
      stopListening();
    }
  }, [interview?.mode, stopListening]);



  useEffect(() => {
    if (!showCompletion) {
      if (completionTimerRef.current) {
        window.clearTimeout(completionTimerRef.current);
        completionTimerRef.current = null;
      }
      return undefined;
    }

    completionTimerRef.current = window.setTimeout(() => {
      navigate(`/results/${id}`);
    }, 3000);

    return () => {
      if (completionTimerRef.current) {
        window.clearTimeout(completionTimerRef.current);
        completionTimerRef.current = null;
      }
    };
  }, [id, navigate, showCompletion]);

  useEffect(() => {
    if (!activeQuestion) {
      setInterviewerTyping(false);
      return undefined;
    }

    setInterviewerTyping(true);
    const timer = window.setTimeout(() => {
      setInterviewerTyping(false);
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [activeQuestionIndex, activeQuestion]);

  useEffect(() => {
    if (!activeQuestion || submitting || loading || !timerReady) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeQuestion, loading, submitting, timerReady]);

  const handleEndInterview = useCallback(async () => {
    if (!window.confirm("Are you sure you want to end the interview? You will not be able to resume it.")) {
      return;
    }
    setSubmitting(true);
    try {
      const data = await endInterview(id);
      addToast("Interview ended.", "info", 2000);
      setCompletionSummary({
        role: data.interview.role,
        level: data.interview.level,
        questionCount: data.interview.questions?.length || 0,
        averageScore: data.interview.overallFeedback?.averageScore || 0,
        hiringSignal: data.interview.overallFeedback?.hiringSignal || "",
      });
      setShowCompletion(true);
    } catch (_error) {
      addToast("Failed to end interview.", "error", 3000);
    } finally {
      setSubmitting(false);
    }
  }, [endInterview, id, addToast]);

  const handleSubmit = useCallback(
    async (overrideText, options = {}) => {
      if (!activeQuestion || submitting || interview?.status === "completed") {
        return;
      }

      const finalAnswer = (overrideText || answerRef.current).trim();
      if (!finalAnswer) {
        return;
      }

      if (voiceListening) {
        stopListening();
      }

      setSubmitting(true);
      try {
        const data = await answerQuestion(id, {
          questionIndex: activeQuestionIndex,
          answer: finalAnswer,
          isTimeout: Boolean(options.isTimeout),
          clientSignals: liveSignals.map((s) => s.text),
          integritySignals: integrityTracking.getSignals(),
        });

        sessionStorage.removeItem(`interview_autosave_${id}_${activeQuestionIndex}`);
        setAnswer("");
        setScratchpad("");

        const allDone = data.interview?.status === "needs_grading" ||
                        data.interview?.status === "completed";

        if (allDone) {
          // All questions answered — call endInterview to trigger grading
          addToast("All questions answered! Generating your results...", "info", 3000);
          const endData = await endInterview(id);
          setCompletionSummary({
            role: endData.interview.role,
            level: endData.interview.level,
            questionCount: endData.interview.questions?.length || 0,
            averageScore: endData.interview.overallFeedback?.averageScore || 0,
            hiringSignal: endData.interview.overallFeedback?.hiringSignal || "",
          });
          setShowCompletion(true);
        } else {
          addToast("Answer submitted.", "info", 2000);
          setTimeLeft(secondsPerQuestion);
          setTimerReady(true);
        }
        integrityTracking.reset();
      } catch (error) {
        const msg = error?.response?.data?.message || error?.message || "Failed to submit answer.";
        addToast(`Error: ${msg}`, "error", 5000);
      } finally {
        setSubmitting(false);
      }
    },
    [activeQuestion, activeQuestionIndex, answerQuestion, endInterview, id, integrityTracking, interview?.status, liveSignals, stopListening, submitting, voiceListening, secondsPerQuestion, addToast],
  );

  useEffect(() => {
    if (timeLeft > 0 || !activeQuestion || submitting || !timerReady) {
      return;
    }

    const timeoutAnswer =
      answerRef.current.trim() || "Time expired before a complete answer was entered.";
    handleSubmit(timeoutAnswer, { isTimeout: true });
  }, [activeQuestion, handleSubmit, submitting, timeLeft, timerReady]);

  useEffect(() => {
    if (!voiceTranscript) {
      return;
    }

    setAnswer((previous) => `${previous} ${voiceTranscript}`.trim());
    clearTranscript();
  }, [clearTranscript, voiceTranscript]);

  const openCompletionReport = () => {
    if (completionTimerRef.current) {
      window.clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }

    navigate(`/results/${id}`);
  };

  if (loading) {
    return (
      <div className="screen-center">
        <div className="loading-orb" />
        <p>Preparing interview room...</p>
      </div>
    );
  }

  if (!interview) {
    return (
      <GlassPanel>
        <div className="empty-state">
          <strong>Interview session unavailable.</strong>
          <p>The session could not be loaded. Start a new one from the setup page.</p>
          <button className="primary-button" type="button" onClick={() => navigate("/setup")}>
            Go to setup
          </button>
        </div>
      </GlassPanel>
    );
  }

  return (
    <>
      {countdown !== null && (
        <div className="countdown-overlay">
          <motion.div
            key={countdown}
            initial={{ scale: 1.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            className="countdown-number"
          >
            {countdown}
          </motion.div>
          <p>Get ready — your interview starts now</p>
        </div>
      )}
      {showCompletion ? (
        <div className="completion-overlay">
          <div className="completion-card glass-panel">
            <span className="section-kicker">Interview complete</span>
            <h2>
              {completionSummary?.role || interview.role} | {completionSummary?.level || interview.level}
            </h2>
            <p>You answered all {completionSummary?.questionCount || interview.questions.length} questions.</p>
            <strong>Overall score: {completionSummary?.averageScore || interview.overallFeedback?.averageScore || 0}/10</strong>
            <p>{completionSummary?.hiringSignal || interview.overallFeedback?.hiringSignal}</p>
            <button className="primary-button" type="button" onClick={openCompletionReport}>
              View full report →
            </button>
          </div>
        </div>
      ) : null}
      <div className="interview-layout">
        <GlassPanel className="interview-main">
          {/* Main workspace header showing the active question */}
          {activeQuestion ? (
            <article className="active-question-card" style={{ marginBottom: "1.25rem" }}>
              <div className="active-question-head">
                <span className="field-label">Question {activeQuestionIndex + 1}</span>
                <span className="micro-pill rubric-pill">{activePromptMeta}</span>
              </div>
              <p style={{ fontSize: "16px", fontWeight: "500", lineHeight: "1.5", margin: "8px 0" }}>
                {activeQuestion.prompt}
              </p>
            </article>
          ) : (
            <article className="active-question-card" style={{ marginBottom: "1.25rem" }}>
              <strong>Interview completed</strong>
              <p style={{ fontSize: "15px", color: "var(--text-secondary)", marginTop: "6px" }}>
                All questions have been answered. You can view your report below.
              </p>
            </article>
          )}

          {activeQuestion && (
            <div
              className="integrity-disclosure-banner"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "12px",
                opacity: 0.75,
                padding: "6px 10px",
                margin: "0 0 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle, rgba(255,255,255,0.1))",
              }}
            >
              <ShieldCheck size={14} style={{ flexShrink: 0 }} />
              <span>
                Integrity monitoring is active for this session: tab switches, pasted text, and
                answer timing are recorded alongside your response and shown on your results.
              </span>
            </div>
          )}

          {/* Answer workspace / composer */}
          {submitting ? (
            <article className="focus-card" style={{ marginBottom: "1.25rem", textAlign: "center", padding: "2rem" }}>
              <strong>Submitting your answer...</strong>
              <div className="thinking-dots" style={{ marginTop: "8px" }}>
                <span />
                <span />
                <span />
              </div>
            </article>
          ) : activeQuestion ? (
            <article className="workspace-card" style={{ marginBottom: "1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                <span className="field-label" style={{ margin: 0, textTransform: "uppercase", fontSize: "11px", letterSpacing: "0.05em", fontWeight: "700" }}>Your Answer Workspace</span>
                <span className="micro-pill rubric-pill">{answerGuide}</span>
              </div>
              {interview.mode === "voice" ? (
                <div className="voice-transcript-card" aria-live="polite">
                  <span className="field-label">Live transcript (Editable)</span>
                  <textarea
                    rows="8"
                    value={answer}
                    onChange={(event) => {
                      integrityTracking.trackChange(event.target.value);
                      setAnswer(event.target.value);
                    }}
                    onPaste={integrityTracking.handlePaste}
                    placeholder={
                      voiceListening
                        ? "Listening... speak naturally or start typing your answer here."
                        : "Mic is ready. Start speaking or type here directly to build your response."
                    }
                    style={{ width: "100%", padding: "12px", minHeight: "150px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-primary)", fontSize: "14px" }}
                  />
                </div>
              ) : activeQuestion.category === "technical" ? (
                <div className="code-composer">
                  <p className="field-label" style={{ marginBottom: "8px" }}>
                    Code your solution — add inline comments explaining your approach and tradeoffs.
                  </p>
                  <CodeEditor
                    value={answer}
                    onChange={(val) => {
                      integrityTracking.trackChange(val);
                      setAnswer(val);
                    }}
                    onPaste={integrityTracking.handlePaste}
                    questionCategory={activeQuestion.category}
                  />
                </div>
              ) : (
                <textarea
                  rows="8"
                  value={answer}
                  onChange={(event) => {
                    integrityTracking.trackChange(event.target.value);
                    setAnswer(event.target.value);
                  }}
                  onPaste={integrityTracking.handlePaste}
                  placeholder="Answer with clarity, tradeoffs, and one production example."
                  style={{ width: "100%", padding: "12px", minHeight: "180px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-primary)", fontSize: "14px" }}
                />
              )}
              <div className="answer-metadata" style={{ marginTop: "12px" }}>
                <span>
                  {liveWordCount} words{" "}
                  <HelpTip text="Aim for 80-150 words — enough to show depth without rambling." />
                </span>
                <span
                  className={`readiness-score ${readiness >= 70 ? "good" : readiness >= 40 ? "medium" : "low"}`}
                >
                  Answer readiness: {readiness}%
                </span>
              </div>

              {liveSignals.length > 0 && (
                <div className="live-signals" style={{ marginTop: "12px" }}>
                  {liveSignals.map((signal, i) => (
                    <div key={i} className={`live-signal signal-${signal.type}`}>
                      <span className="signal-icon">
                        {signal.type === "good" ? "✓" : signal.type === "alert" ? "!" : signal.type === "warning" ? "↑" : "→"}
                      </span>
                      <span>{signal.text}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="composer-actions" style={{ marginTop: "16px" }}>
                {voiceSupported ? (
                  <button
                    className={`${interview.mode === "voice" ? "primary-button" : "ghost-button"} ${voiceListening ? "active" : ""}`.trim()}
                    type="button"
                    disabled={submitting}
                    onClick={() => (voiceListening ? stopListening() : startListening())}
                  >
                    {voiceListening ? "Stop mic" : interview.mode === "voice" ? "Start voice capture" : "Speak answer"}
                  </button>
                ) : (
                  <span className="muted-copy">Browser voice capture unavailable here.</span>
                )}
                <button
                  className="primary-button"
                  type="button"
                  disabled={submitting || !answer.trim()}
                  onClick={() => handleSubmit()}
                >
                  {submitting
                    ? "Analyzing your answer..."
                    : activeQuestion?.category === "technical"
                      ? "Submit solution"
                      : "Submit answer"}
                </button>
              </div>
            </article>
          ) : (
            <div className="empty-state compact">
              <strong>Interview complete.</strong>
              <p>Your final report is ready with per-question scoring and skill analytics.</p>
              <button className="primary-button" type="button" onClick={() => navigate(`/results/${id}`)}>
                View results
              </button>
            </div>
          )}

          {/* Technical Scratchpad */}
          {activeQuestion && activeQuestion.category === "technical" && !submitting && (
            <article className="detail-card" style={{ marginBottom: "1.25rem" }}>
              <span>
                Technical scratchpad{" "}
                <HelpTip text="Use this local workspace to sketch pseudocode, API flow, or edge cases before you answer." />
              </span>
              <textarea
                rows="8"
                value={scratchpad}
                onChange={(event) => setScratchpad(event.target.value)}
                placeholder="Use this local workspace to sketch pseudocode, API flow, or edge cases before you answer."
                style={{ width: "100%", padding: "12px", minHeight: "120px", fontFamily: "var(--font-mono)", fontSize: "13px", marginTop: "8px", borderRadius: "var(--radius-md)", border: "1px solid var(--border-default)", background: "var(--bg-surface)", color: "var(--text-primary)" }}
              />
            </article>
          )}


        </GlassPanel>

        <GlassPanel className="interview-side">
          {/* Interviewer details sidebar */}
          <div className="panel-header" style={{ display: "flex", flexDirection: "column", gap: "10px", alignItems: "stretch", marginBottom: "1rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span className="section-kicker">Interviewer room</span>
                <h3>{interviewerPersona.name}</h3>
              </div>
              <div className="workspace-badge-row" style={{ display: "flex", gap: "8px" }}>
                <span className={`micro-pill rubric-pill ${lowTimeWarning ? "warning-pill" : ""}`.trim()}>
                  {activeQuestion ? formatSeconds(timeLeft) : "Completed"}
                </span>
                <span className="micro-pill rubric-pill">{interviewerStyle}</span>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "var(--text-muted)", borderTop: "1px solid var(--border-subtle)", paddingTop: "10px" }}>
              <span>{statusLabel}</span>
              <div style={{ display: "flex", gap: "8px" }}>
                {!activeQuestion && (
                  <button
                    type="button"
                    className="ghost-button back-btn"
                    onClick={() => navigate("/dashboard")}
                    style={{ padding: "4px 8px", fontSize: "11px" }}
                  >
                    ← Back
                  </button>
                )}
                {activeQuestion && (
                  <button
                    type="button"
                    className="primary-button end-btn"
                    onClick={handleEndInterview}
                    style={{
                      padding: "4px 8px",
                      fontSize: "11px",
                      background: "var(--accent-danger, #ef4444)",
                      borderColor: "var(--accent-danger, #ef4444)",
                      color: "#ffffff",
                      fontWeight: "700"
                    }}
                  >
                    End Interview
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="progress-track" style={{ marginBottom: "1rem" }}>
            <span
              style={{
                width: `${progressPercentage}%`,
              }}
            />
          </div>

          <div className="interviewer-profile-card" style={{ marginBottom: "1rem" }}>
            <div className="interviewer-avatar">{interviewerPersona.name.slice(0, 1)}</div>
            <div className="interviewer-profile-copy">
              <strong>
                {interviewerPersona.name} | {interviewerPersona.title}
              </strong>
              <p>{interviewerPersona.reaction}</p>
            </div>
          </div>

          {activeQuestion && activeQuestion.selectionReason ? (
            <article className="detail-card" style={{ marginBottom: "1rem" }}>
              <span>Why this question</span>
              <p style={{ fontSize: "13px", lineHeight: "1.5", margin: "4px 0 0" }}>
                {shortenText(activeQuestion.selectionReason)}
              </p>
            </article>
          ) : null}

          {activeQuestion && activeQuestion.adaptationReason ? (
            <article className="detail-card adaptation-card" style={{ marginBottom: "1rem" }}>
              <span>Adaptation signal</span>
              <p style={{ fontSize: "13px", lineHeight: "1.5", margin: "4px 0 0" }}>{activeQuestion.adaptationReason}</p>
            </article>
          ) : null}

          {interviewerTyping ? (
            <div className="typing-card" aria-live="polite" style={{ marginBottom: "1rem" }}>
              <span>Interviewer is typing</span>
              <div className="typing-dots">
                <span />
                <span />
                <span />
              </div>
            </div>
          ) : null}


        </GlassPanel>
      </div>
    </>
  );
}
