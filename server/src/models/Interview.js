import mongoose from "mongoose";

const overrideSchema = new mongoose.Schema(
  {
    overridden: {
      type: Boolean,
      default: false,
    },
    // Snapshot of the AI's original scoring, captured once on first override
    // so it is never lost even if a score is overridden more than once.
    originalScore: Number,
    originalRubric: {
      accuracy: Number,
      structure: Number,
      communication: Number,
      impact: Number,
    },
    originalVerdict: String,
    score: Number,
    rubric: {
      accuracy: Number,
      structure: Number,
      communication: Number,
      impact: Number,
    },
    verdict: String,
    reason: {
      type: String,
      default: "",
    },
    overriddenBy: {
      name: String,
      userId: String,
    },
    overriddenAt: Date,
  },
  { _id: false },
);

const evaluationSchema = new mongoose.Schema(
  {
    rubric: {
      accuracy: Number,
      structure: Number,
      communication: Number,
      impact: Number,
    },
    breakdown: {
      type: [
        new mongoose.Schema(
          {
            label: String,
            score: Number,
            reason: String,
          },
          { _id: false },
        ),
      ],
      default: [],
    },
    score: Number,
    confidence: Number,
    scoreSummary: String,
    verdict: String,
    isTimeout: {
      type: Boolean,
      default: false,
    },
    strengths: [String],
    weaknesses: [String],
    improvements: [String],
    evidenceUsed: [String],
    matchedSignals: [String],
    missingSignals: [String],
    idealAnswerSnippet: String,
    followUp: String,
    humanOverride: {
      type: overrideSchema,
      default: () => ({ overridden: false }),
    },
  },
  { _id: false },
);

const integritySchema = new mongoose.Schema(
  {
    // Behavioral signals captured client-side while the answer was in progress
    tabSwitches: { type: Number, default: 0 },
    pasteEvents: { type: Number, default: 0 },
    pasteCharCount: { type: Number, default: 0 },
    burstTypingEvents: { type: Number, default: 0 },
    answerDurationMs: { type: Number, default: 0 },
    // Linguistic pattern read on the submitted text (AI-assisted, with a
    // deterministic fallback — see assessAuthenticity in ai.service.js)
    aiLikelihood: { type: Number, default: null },
    aiLikelihoodReason: { type: String, default: "" },
    // 0-100 combined score, higher = more likely a genuine, unassisted answer
    integrityScore: { type: Number, default: 100 },
    flags: { type: [String], default: [] },
  },
  { _id: false },
);

const questionSchema = new mongoose.Schema(
  {
    prompt: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: "technical",
    },
    targetSkill: {
      type: String,
      default: "Problem solving",
    },
    difficulty: {
      type: String,
      default: "Intermediate",
    },
    answerText: {
      type: String,
      default: "",
    },
    followUp: {
      type: String,
      default: "",
    },
    followUpResponse: {
      type: String,
      default: "",
    },
    followUpEvaluation: {
      type: evaluationSchema,
      default: null,
    },
    selectionReason: {
      type: String,
      default: "",
    },
    adaptationReason: {
      type: String,
      default: "",
    },
    personalizationSignals: {
      type: [String],
      default: [],
    },
    evaluation: {
      type: evaluationSchema,
      default: null,
    },
    integrity: {
      type: integritySchema,
      default: () => ({}),
    },
    clientSignals: {
      type: [String],
      default: [],
    },
    integritySignals: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
    },
    isTimeout: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const interviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    role: {
      type: String,
      required: true,
    },
    level: {
      type: String,
      required: true,
    },
    mode: {
      type: String,
      enum: ["chat", "voice"],
      default: "chat",
    },
    interviewType: {
      type: String,
      enum: ["Technical", "Behavioral", "Mixed"],
      default: "Mixed",
    },
    companyStyle: {
      type: String,
      default: "Product",
    },
    interviewerStyle: {
      type: String,
      enum: ["Friendly", "Balanced", "Strict"],
      default: "Balanced",
    },
    focusAreas: {
      type: [String],
      default: [],
    },
    resumeHighlights: {
      type: String,
      default: "",
    },
    jobDescription: {
      type: String,
      default: "",
    },
    durationMinutes: {
      type: Number,
      default: 20,
    },
    totalQuestions: {
      type: Number,
      default: 5,
    },
    status: {
      type: String,
      enum: ["in_progress", "needs_grading", "completed"],
      default: "in_progress",
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    overallFeedback: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    // Post-results Q&A: only usable once status is "completed", lets the
    // candidate ask follow-up questions about their score/feedback.
    doubtChat: {
      type: [
        {
          role: { type: String, enum: ["user", "assistant"], required: true },
          text: { type: String, required: true },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

interviewSchema.index({ user: 1, createdAt: -1 });
interviewSchema.index({ status: 1, createdAt: -1 });

const Interview =
  mongoose.models.Interview || mongoose.model("Interview", interviewSchema);

export default Interview;
