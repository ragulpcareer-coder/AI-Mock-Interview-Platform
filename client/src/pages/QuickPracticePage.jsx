import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GlassPanel from "../components/GlassPanel.jsx";
import { useInterview } from "../context/InterviewContext.jsx";
import { focusAreaGroups } from "../data/focusAreas.js";
import { roleOptions } from "../data/roles.js";

const QUICK_MODES = [
  { value: "technical", label: "Technical", description: "DSA, system design, architecture" },
  { value: "behavioral", label: "Behavioral", description: "STAR stories, leadership, conflict" },
];

export default function QuickPracticePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { startInterview } = useInterview();
  const [selectedFocus, setSelectedFocus] = useState(location.state?.focusArea || "");
  const [selectedMode, setSelectedMode] = useState(
    location.state?.mode?.toLowerCase() === "behavioral" ? "behavioral" : "technical",
  );
  const [selectedRole, setSelectedRole] = useState(location.state?.role || "Full Stack");
  const [level, setLevel] = useState(location.state?.level || "Intermediate");
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (location.state?.focusArea) {
      setSelectedFocus(location.state.focusArea);
    }
  }, [location.state]);

  const handleLaunch = async () => {
    if (!selectedFocus) {
      return;
    }
    setError("");
    setLaunching(true);
    try {
      const interview = await startInterview({
        role: selectedRole,
        level,
        mode: "chat",
        interviewType: selectedMode === "technical" ? "Technical" : "Behavioral",
        companyStyle: "Product",
        focusAreas: [selectedFocus],
        questionCount: 1,
        durationMinutes: 5,
        resumeHighlights: "",
        jobDescription: "",
        quickPractice: true,
      });
      navigate(`/interview/${interview.id}`);
    } catch (err) {
      setError(err.message || "Failed to launch practice session. Please try again.");
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div className="page-grid">
      <GlassPanel className="hero-panel">
        <span className="section-kicker">Single question drill</span>
        <h2>Quick Practice</h2>
        <p>Pick a topic and get one targeted question with full AI scoring. No full setup needed.</p>
      </GlassPanel>

      <section className="split-grid">
        <GlassPanel>
          <span className="section-kicker">Configure</span>
          <h3>Choose your drill target</h3>

          <div className="config-section">
            <span className="field-label">Question type</span>
            <div className="chip-grid two-up">
              {QUICK_MODES.map((m) => (
                <button
                  key={m.value}
                  type="button"
                  className={`select-card ${selectedMode === m.value ? "selected" : ""}`}
                  onClick={() => setSelectedMode(m.value)}
                >
                  <strong>{m.label}</strong>
                  <p>{m.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Role</span>
            <div className="inline-chip-row wrap">
              {roleOptions.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  className={`pill-button ${selectedRole === r.value ? "active" : ""}`}
                  onClick={() => setSelectedRole(r.value)}
                >
                  {r.value}
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Level</span>
            <div className="inline-chip-row">
              {["Beginner", "Intermediate", "Advanced"].map((l) => (
                <button
                  key={l}
                  type="button"
                  className={`pill-button ${level === l ? "active" : ""}`}
                  onClick={() => setLevel(l)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Focus topic</span>
            {focusAreaGroups.map((group) => (
              <div className="focus-area-group" key={group.label}>
                <span className="focus-area-group-label">{group.label}</span>
                <div className="inline-chip-row wrap">
                  {group.items.map((item) => (
                    <button
                      key={item.name}
                      type="button"
                      className={`pill-button ${selectedFocus === item.name ? "active" : ""}`}
                      onClick={() => setSelectedFocus(item.name)}
                    >
                      {item.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!selectedFocus && (
              <p className="upload-note" style={{ color: "var(--accent-warm, #ffb84d)" }}>
                Select a topic to enable the drill.
              </p>
            )}
            {error && (
              <p className="upload-note" style={{ color: "var(--accent-alert, #ff7171)" }}>
                {error}
              </p>
            )}
          </div>

          <button
            className="primary-button"
            type="button"
            onClick={handleLaunch}
            disabled={!selectedFocus || launching}
          >
            {launching ? "Loading question..." : "Launch drill →"}
          </button>
        </GlassPanel>

        <GlassPanel>
          <span className="section-kicker">How it works</span>
          <h3>One question. Full feedback.</h3>
          <div className="focus-stack">
            <article className="focus-card">
              <span>Step 1</span>
              <strong>Pick a topic and question type above</strong>
            </article>
            <article className="focus-card">
              <span>Step 2</span>
              <strong>Get one targeted AI-generated question</strong>
            </article>
            <article className="focus-card">
              <span>Step 3</span>
              <strong>Answer it — code editor for technical, text for behavioral</strong>
            </article>
            <article className="focus-card">
              <span>Step 4</span>
              <strong>Get full rubric scoring, strengths, weaknesses, and ideal answer</strong>
            </article>
            <article className="focus-card">
              <span>Tip</span>
              <strong>Use drills daily to fix specific weak spots identified in full sessions</strong>
            </article>
          </div>
        </GlassPanel>
      </section>
    </div>
  );
}
