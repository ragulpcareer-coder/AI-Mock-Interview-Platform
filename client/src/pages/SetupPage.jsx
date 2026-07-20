import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import GlassPanel from "../components/GlassPanel.jsx";
import HelpTip from "../components/HelpTip.jsx";
import { useToast } from "../components/Toast.jsx";
import { focusAreaGroups, focusAreaMap } from "../data/focusAreas.js";
import { getRoleOption, normalizeRoleName, roleGroups } from "../data/roles.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useInterview } from "../context/InterviewContext.jsx";
import { useSettings } from "../context/SettingsContext.jsx";
import { parseResumeFile } from "../services/interviewService.js";

const levels = ["Beginner", "Intermediate", "Advanced"];
const interviewTypes = ["Technical", "Behavioral", "Mixed"];
const interviewerStyles = [
  {
    value: "Friendly",
    label: "Friendly",
    description: "Supportive tone with a bit more coaching space.",
  },
  {
    value: "Balanced",
    label: "Balanced",
    description: "Realistic interviewer tone without unnecessary pressure.",
  },
  {
    value: "Strict",
    label: "Strict",
    description: "Sharper tone, fewer hints, and more pointed follow-ups.",
  },
];
const companyStyles = [
  {
    value: "Product",
    label: "Product (Google / Amazon style)",
  },
  {
    value: "Service",
    label: "Service (Infosys / consulting style)",
  },
  {
    value: "Startup",
    label: "Startup (fast-paced, practical)",
  },
  {
    value: "Enterprise",
    label: "Enterprise (process-heavy, reliability-first)",
  },
];
const modes = [
  {
    label: "Chat",
    value: "chat",
    description: "Full text-based mock interview with real-time scoring.",
  },
  {
    label: "Voice",
    value: "voice",
    description: "Coming soon - OpenAI Realtime voice flow in development.",
    disabled: true,
  },
];
const setupSteps = [
  {
    number: "01",
    label: "Role",
    hint: "Pick the exact job lane you want SignalHire to simulate.",
  },
  {
    number: "02",
    label: "Tech stack",
    hint: "Choose the domains, stack, and company context to probe.",
  },
  {
    number: "03",
    label: "Experience",
    hint: "Set the bar with level, duration, and round intensity.",
  },
  {
    number: "04",
    label: "Interview style",
    hint: "Tune tone, mode, and personalization before you launch.",
  },
];

export default function SetupPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { startInterview } = useInterview();
  const { addToast } = useToast();
  const { settings } = useSettings();
  const voiceSupported =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  const [submitting, setSubmitting] = useState(false);
  const [uploadState, setUploadState] = useState({
    fileName: "",
    message: "",
  });
  const [uploading, setUploading] = useState(false);
  const [focusAreaError, setFocusAreaError] = useState("");
  const [form, setForm] = useState({
    role: normalizeRoleName(location.state?.role || user?.preferredRole || "Software Engineer"),
    level: location.state?.level || user?.experienceLevel || "Intermediate",
    mode: location.state?.mode || settings.defaultInterviewMode || "chat",
    interviewType: location.state?.interviewType || "Mixed",
    companyStyle: location.state?.companyStyle || "Product",
    interviewerStyle: location.state?.interviewerStyle || "Balanced",
    questionCount: 4,
    durationMinutes: 16,
    focusAreas: location.state?.focusAreas || ["System Design", "Behavioral"],
    resumeHighlights: location.state?.resumeHighlights || "",
    jobDescription: location.state?.jobDescription || "",
  });

  useEffect(() => {
    // Save to session storage for continuity if user navigates away and back
    if (location.state) {
      sessionStorage.setItem("sh_setup_prefill", JSON.stringify(location.state));
    }
  }, [location.state]);

  useEffect(() => {
    // Load from location state OR session storage for persistence
    const prefill = location.state || JSON.parse(sessionStorage.getItem("sh_setup_prefill") || "null");

    if (prefill) {
      setForm((prev) => ({ ...prev, ...prefill }));
    }
  }, [location.state]);
  const minutesPerQuestion = Number((form.durationMinutes / form.questionCount).toFixed(1));
  const hasTightTiming = minutesPerQuestion < 2;

  useEffect(() => {
    if (location.state || sessionStorage.getItem("sh_setup_prefill")) {
      return;
    }

    setForm((previous) => ({
      ...previous,
      role: normalizeRoleName(user?.preferredRole || previous.role),
      level: user?.experienceLevel || previous.level,
      mode: settings.defaultInterviewMode || previous.mode,
    }));
  }, [location.state, settings.defaultInterviewMode, user?.experienceLevel, user?.preferredRole]);

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setUploading(true);
    setUploadState({ fileName: file.name, message: "Parsing resume..." });

    try {
      const result = await parseResumeFile(file);
      setForm((previous) => ({ ...previous, resumeHighlights: result.text }));
      setUploadState({
        fileName: file.name,
        message: `✓ Extracted ${result.charCount} characters from ${result.source}. Review and edit below if needed.`,
      });
    } catch (error) {
      const msg = error.response?.data?.message || "Could not parse this file.";
      setUploadState({
        fileName: file.name,
        message: `✗ ${msg} Paste your highlights manually below.`,
      });
    } finally {
      setUploading(false);
    }
  };

  const selectedFocusDetails = form.focusAreas
    .map((area) => focusAreaMap[area])
    .filter(Boolean)
    .slice(0, 3);
  const selectedRole = getRoleOption(form.role);
  const primaryFocus = selectedFocusDetails[0]?.name || "general engineering";
  const previewSummary = `${form.role} ${form.companyStyle.toLowerCase()} ${form.interviewType.toLowerCase()} interview with ${primaryFocus.toLowerCase()} focus and a ${form.interviewerStyle.toLowerCase()} interviewer`;
  const activeStep =
    form.jobDescription.trim() ||
    form.resumeHighlights.trim() ||
    form.interviewerStyle !== "Balanced" ||
    form.mode !== "chat"
      ? 4
      : form.level !== "Intermediate" || form.durationMinutes !== 16
        ? 3
        : form.focusAreas.length > 2 || form.companyStyle !== "Product"
          ? 2
          : 1;

  const toggleFocusArea = (value) => {
    setFocusAreaError("");
    setForm((previous) => ({
      ...previous,
      focusAreas: previous.focusAreas.includes(value)
        ? previous.focusAreas.filter((item) => item !== value)
        : [...previous.focusAreas, value].slice(0, 5),
    }));
  };

  const updateNumberField = (field, min, max) => (event) => {
    const parsedValue = Number.parseInt(event.target.value, 10);

    if (Number.isNaN(parsedValue)) {
      return;
    }

    const clampedValue = Math.min(max, Math.max(min, parsedValue));

    setForm((previous) => {
      if (field === "questionCount") {
        return {
          ...previous,
          questionCount: clampedValue,
          durationMinutes: Math.min(45, Math.max(10, clampedValue * 4)),
        };
      }

      return {
        ...previous,
        [field]: clampedValue,
      };
    });
  };

  const handleStart = async () => {
    if (submitting) {
      return;
    }

    if (form.focusAreas.length === 0) {
      setFocusAreaError("Select at least one focus area to continue");
      return;
    }

    setSubmitting(true);

    try {
      const interview = await startInterview(form);
      if (!interview?.id) {
        throw new Error("Interview creation failed — no ID returned.");
      }
      navigate(`/interview/${interview.id}`);
    } catch (error) {
      addToast(error?.response?.data?.message || error.message || "Interview creation failed.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-grid">
      <section className="split-grid">
        <GlassPanel className="setup-main">
          <div className="panel-header">
            <div>
              <span className="section-kicker">Interview blueprint</span>
              <h2>Configure the pressure before the first question lands.</h2>
            </div>
          </div>

          <div className="setup-stepper" aria-label="Setup progress">
            {setupSteps.map((step, index) => (
              <article
                key={step.number}
                className={`setup-step-card ${index + 1 <= activeStep ? "active" : ""}`.trim()}
              >
                <span>{step.number}</span>
                <strong>{step.label}</strong>
                <p>{step.hint}</p>
              </article>
            ))}
          </div>

          <div className="config-section">
            <span className="field-label">Target role</span>
            {roleGroups.map((group) => (
              <div className="role-group" key={group.label} style={{ marginBottom: "20px" }}>
                <span
                  className="focus-area-group-label"
                  style={{ display: "block", marginBottom: "12px" }}
                >
                  {group.label}
                </span>
                <div className="chip-grid three-up">
                  {group.roles.map((role) => (
                    <button
                      key={role.value}
                      type="button"
                      className={`select-card ${form.role === role.value ? "selected" : ""}`.trim()}
                      onClick={() => setForm((previous) => ({ ...previous, role: role.value }))}
                    >
                      <strong>{role.value}</strong>
                      <p>{role.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="config-section">
            <span className="field-label">Difficulty</span>
            <div className="inline-chip-row">
              {levels.map((level) => (
                <button
                  key={level}
                  type="button"
                  className={`pill-button ${form.level === level ? "active" : ""}`.trim()}
                  onClick={() => setForm((previous) => ({ ...previous, level }))}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Interview type</span>
            <div className="inline-chip-row wrap">
              {interviewTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`pill-button ${form.interviewType === type ? "active" : ""}`.trim()}
                  onClick={() => setForm((previous) => ({ ...previous, interviewType: type }))}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Interviewer style</span>
            <div className="chip-grid three-up">
              {interviewerStyles.map((style) => (
                <button
                  key={style.value}
                  type="button"
                  className={`select-card ${form.interviewerStyle === style.value ? "selected" : ""}`.trim()}
                  onClick={() =>
                    setForm((previous) => ({ ...previous, interviewerStyle: style.value }))
                  }
                >
                  <strong>{style.label}</strong>
                  <p>{style.description}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="config-section">
            <span className="field-label">Mode</span>
            <div className="chip-grid two-up">
              {modes.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  disabled={mode.disabled}
                  className={`select-card ${form.mode === mode.value ? "selected" : ""} ${mode.disabled ? "disabled-card" : ""}`.trim()}
                  onClick={() =>
                    !mode.disabled && setForm((previous) => ({ ...previous, mode: mode.value }))
                  }
                >
                  {mode.disabled ? <span className="disabled-badge">Soon</span> : null}
                  <strong>{mode.label}</strong>
                  <p>{mode.description}</p>
                </button>
              ))}
            </div>
            {form.mode === "voice" && !voiceSupported ? (
              <p className="upload-note">
                Browser speech recognition is unavailable here, and the full realtime voice flow is still in development.
              </p>
            ) : null}
          </div>

          <div className="config-section">
            <span className="field-label">Focus areas <HelpTip text="Pick topics you want the AI to drill. The more specific, the better the questions." /></span>
            <div className="focus-area-groups">
              {focusAreaGroups.map((group) => (
                <div className="focus-area-group" key={group.label}>
                  <span className="focus-area-group-label">{group.label}</span>
                  <div className="inline-chip-row wrap">
                    {group.items.map((item) => (
                      <button
                        key={item.name}
                        type="button"
                        className={`pill-button ${form.focusAreas.includes(item.name) ? "active" : ""}`.trim()}
                        onClick={() => toggleFocusArea(item.name)}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="upload-note">
              Pick up to 5 domains or skill areas. The AI will automatically drill into the matching
              subtopics for each selected domain.
            </p>
            {focusAreaError ? <p className="field-error">{focusAreaError}</p> : null}
          </div>

          <div className="form-grid">
            <div className="field-stack">
              <label htmlFor="setup-company-style">
                Company style
              </label>
              <HelpTip text="Product companies favor system design and depth. Service companies favor process and reliability." />
              <select
                id="setup-company-style"
                name="companyStyle"
                value={form.companyStyle}
                onChange={(event) =>
                  setForm((previous) => ({ ...previous, companyStyle: event.target.value }))
                }
              >
                {companyStyles.map((style) => (
                  <option key={style.value} value={style.value}>
                    {style.label}
                  </option>
                ))}
              </select>
            </div>
            <label htmlFor="setup-question-count">
              Questions
              <input
                id="setup-question-count"
                name="questionCount"
                type="number"
                min="3"
                max="8"
                value={form.questionCount}
                onChange={updateNumberField("questionCount", 3, 8)}
              />
            </label>
            <div className="field-stack">
              <label htmlFor="setup-duration-minutes">
                Duration (minutes)
              </label>
              <HelpTip text="Sets time per question. 4 minutes per question is realistic for most interview formats." />
              <input
                id="setup-duration-minutes"
                name="durationMinutes"
                type="number"
                min="10"
                max="45"
                value={form.durationMinutes}
                onChange={updateNumberField("durationMinutes", 10, 45)}
              />
            </div>
          </div>
          <p className="upload-note">
            ~{minutesPerQuestion} min per question
          </p>
          {hasTightTiming ? (
            <p className="field-error">
              This gives less than 2 minutes per question - consider reducing questions or increasing duration.
            </p>
          ) : null}

          <label htmlFor="setup-resume-highlights">
            Resume highlights or target stack
            <textarea
              id="setup-resume-highlights"
              name="resumeHighlights"
              rows="5"
              value={form.resumeHighlights}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  resumeHighlights: event.target.value,
                }))
              }
              placeholder="Example: Built a Next.js commerce dashboard, improved API latency by 35%, currently targeting frontend product companies."
            />
          </label>

          <label htmlFor="setup-job-description">
            Job description or target requirements
            <textarea
              id="setup-job-description"
              name="jobDescription"
              rows="4"
              value={form.jobDescription}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  jobDescription: event.target.value,
                }))
              }
              placeholder="Paste the main responsibilities, stack expectations, or target role requirements you want the interview to reflect."
            />
          </label>

          <div className="resume-upload-shell">
            <label htmlFor="setup-resume-file">
              Optional resume upload
              <input
                id="setup-resume-file"
                name="resume"
                type="file"
                accept=".txt,.md,.pdf"
                onChange={handleResumeUpload}
                disabled={uploading}
              />
            </label>
            {uploading ? <p className="upload-note">Parsing resume...</p> : null}
            {uploadState.fileName ? (
              <p className="upload-note">
                {uploadState.fileName} | {uploadState.message}
              </p>
            ) : (
              <p className="upload-note">
                Upload a .txt or .md resume file to auto-fill the highlights box. For PDF resumes,
                copy and paste the key sections into the text area below.
              </p>
            )}
          </div>

          <button className="primary-button" type="button" onClick={handleStart} disabled={submitting}>
            {submitting ? "Generating interview..." : "Launch interview session"}
          </button>
        </GlassPanel>

        <GlassPanel className="setup-summary">
          <span className="section-kicker">Session preview</span>
          <h3>What this run will optimize for</h3>

          <div className="focus-stack">
            <article className="focus-card">
              <span>Target lane</span>
              <strong>
                {form.role} | {form.level}
              </strong>
              <p>{selectedRole.description}</p>
            </article>
            <article className="focus-card">
              <span>Format</span>
              <strong>{form.mode === "voice" ? "Voice-assisted round" : "Chat interview round"}</strong>
            </article>
            <article className="focus-card">
              <span>Question mix</span>
              <strong>{form.interviewType} interview</strong>
            </article>
            <article className="focus-card">
              <span>Theme</span>
              <strong>{form.companyStyle}-style questioning</strong>
            </article>
            <article className="focus-card">
              <span>Interviewer tone</span>
              <strong>{form.interviewerStyle}</strong>
            </article>
            <article className="focus-card">
              <span>Simulation</span>
              <strong>{previewSummary}</strong>
            </article>
            <article className="focus-card">
              <span>Focus map</span>
              <strong>{form.focusAreas.join(", ")}</strong>
            </article>
            {selectedFocusDetails.map((item) => (
              <article className="focus-card" key={item.name}>
                <span>{item.name}</span>
                <strong>{item.subtopics.slice(0, 3).join(", ")}</strong>
              </article>
            ))}
            <article className="focus-card">
              <span>Role context</span>
              <strong>
                {form.jobDescription.trim()
                  ? "Job description included"
                  : form.resumeHighlights.trim()
                    ? "Resume-guided interview"
                    : "General role simulation"}
              </strong>
            </article>
            <article className="focus-card">
              <span>Question drivers</span>
              <strong>
                {[
                  form.role,
                  form.interviewType,
                  form.companyStyle,
                  form.interviewerStyle,
                  form.jobDescription.trim() ? "JD" : null,
                  form.resumeHighlights.trim() ? "Resume" : null,
                ]
                  .filter(Boolean)
                  .join(" | ")}
              </strong>
            </article>
          </div>

          <p className="muted-copy">
            The backend chooses questions from your role, interview type, focus areas, company style,
            and any resume or JD context you provide. Each answer is scored with a visible rubric and
            fallback mode keeps the interview running if the live AI provider fails.
          </p>
        </GlassPanel>
      </section>
    </div>
  );
}
