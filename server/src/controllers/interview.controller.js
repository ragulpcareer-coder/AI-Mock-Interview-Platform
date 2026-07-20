import Interview from "../models/Interview.js";
import mongoose from "mongoose";
import {
  assessAuthenticity,
  buildOverallFeedback,
  evaluateInterviewAnswer,
  generateInterviewQuestions,
  mintRealtimeToken,
  answerInterviewDoubt,
} from "../services/ai.service.js";
import { scheduleBackgroundEvaluation, getPendingEvaluation } from "../services/backgroundEvaluation.js";
import { extractPdfTextFromBase64 } from "../utils/pdfText.js";
import {
  createMemoryInterview,
  findMemoryUserById,
  getMemoryInterviewById,
  listMemoryInterviews,
  updateMemoryInterview,
} from "../services/memoryStore.js";
import User from "../models/User.js";
import { isDatabaseReady } from "../config/db.js";
import { deriveOrganization } from "../utils/organization.js";

/**
 * A recruiter/admin may act on an interview they don't own only if:
 *  - they are "admin" (platform-level, no org restriction), or
 *  - they are "recruiter" AND share an email-domain-derived organization
 *    with the candidate who owns the interview.
 * Fails closed (returns false) on any missing data rather than granting
 * access by default.
 */
async function canReviewInterview(reviewerUserId, interview) {
  if (!interview.user) return false;

  const reviewer = isDatabaseReady()
    ? await User.findById(reviewerUserId)
    : await findMemoryUserById(reviewerUserId);

  if (!reviewer || reviewer.role === "candidate") return false;
  if (reviewer.role === "admin") return true;

  const ownerId = interview.user.toString?.() || interview.user;
  const owner = isDatabaseReady()
    ? await User.findById(ownerId)
    : await findMemoryUserById(ownerId);

  if (!owner) return false;

  return deriveOrganization(reviewer.email) === deriveOrganization(owner.email);
}

export async function getPublicInterview(req, res, next) {
  try {
    const { id } = req.params;

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id).lean()
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (interview.status !== "completed") {
      return res.status(403).json({ message: "Only completed interviews can be shared." });
    }

    // Return limited public data — no resume highlights, JD, or internal user ID
    const publicInterview = formatInterview(interview);
    publicInterview.resumeHighlights = "";
    publicInterview.jobDescription = "";
    publicInterview.userId = null;

    return res.json({ interview: publicInterview });
  } catch (error) {
    next(error);
  }
}

function formatInterview(interview) {
  if (!interview) {
    return null;
  }

  const resultsVisible = interview.status === "completed";

  return {
    id: interview.id || interview._id?.toString(),
    userId: interview.user?.toString?.() || interview.userId || null,
    status: interview.status,
    role: interview.role,
    level: interview.level,
    companyStyle: interview.companyStyle,
    interviewerStyle: interview.interviewerStyle || "Balanced",
    mode: interview.mode,
    interviewType: interview.interviewType || "Mixed",
    focusAreas: interview.focusAreas || [],
    resumeHighlights: interview.resumeHighlights || "",
    jobDescription: interview.jobDescription || "",
    durationMinutes: interview.durationMinutes || 20,
    questions: (interview.questions || []).map((question, index) => ({
      index,
      prompt: question.prompt,
      category: question.category,
      targetSkill: question.targetSkill,
      difficulty: question.difficulty,
      selectionReason: question.selectionReason || "",
      adaptationReason: question.adaptationReason || "",
      personalizationSignals: question.personalizationSignals || [],
      answerText: question.answerText || "",
      // Grading now happens in the background as soon as an answer is
      // submitted (see backgroundEvaluation.js), so these fields can be
      // populated well before the interview actually ends. They must stay
      // hidden from the client until "End Interview" — otherwise a
      // candidate could see question 1's score while still answering
      // question 3, which defeats the point of reviewing results at the end.
      evaluation: resultsVisible ? question.evaluation || null : null,
      integrity: resultsVisible ? question.integrity || null : null,
      followUp: question.followUp || "",
      followUpResponse: question.followUpResponse || "",
      followUpEvaluation: resultsVisible ? question.followUpEvaluation || null : null,
    })),
    overallFeedback: resultsVisible ? interview.overallFeedback || null : null,
    doubtChat: resultsVisible ? interview.doubtChat || [] : [],
    totalQuestions: interview.totalQuestions || 5,
    startedAt: interview.startedAt,
    completedAt: interview.completedAt,
    createdAt: interview.createdAt,
    updatedAt: interview.updatedAt,
  };
}

function getReadinessBand(score) {
  if (score >= 8.5) {
    return "Standout";
  }

  if (score >= 7) {
    return "Strong";
  }

  if (score >= 5.5) {
    return "Developing";
  }

  return "Needs work";
}

function buildBenchmark(currentAverage, previousInterviews) {
  const completedHistory = previousInterviews
    .map((item) => item.overallFeedback?.averageScore)
    .filter((value) => Number.isFinite(value));
  const priorAverage = completedHistory.length
    ? Number((completedHistory.reduce((sum, value) => sum + value, 0) / completedHistory.length).toFixed(1))
    : null;
  const delta = priorAverage === null ? null : Number((currentAverage - priorAverage).toFixed(1));
  const trendLabel =
    delta === null
      ? "First benchmarked session"
      : delta >= 0.8
        ? "Trending up"
        : delta <= -0.8
          ? "Below your recent baseline"
          : "Holding near your baseline";

  return {
    readinessBand: getReadinessBand(currentAverage),
    priorAverage,
    delta,
    trendLabel,
    calibrationNote:
      "This benchmark compares the session against the platform rubric and your saved history. It is not a global percentile against other users.",
  };
}

async function gradeCompletedInterview(interview, req) {
  interview.status = "completed";
  interview.completedAt = new Date();

  const questionsNeedingGrading = (interview.questions || [])
    .map((question, index) => ({ question, index }))
    .filter(({ question }) => question.answerText && (!question.evaluation || !question.evaluation.score));

  // Grade everything concurrently. Most questions were likely already
  // graded in the background while the candidate was answering subsequent
  // questions (see backgroundEvaluation.js) — for those, this just awaits
  // the same in-flight job rather than starting a duplicate. Anything with
  // no in-flight job (typically just the final question, submitted only
  // moments ago) is graded now, in parallel with everything else.
  await Promise.all(
    questionsNeedingGrading.map(async ({ question, index }) => {
      const pending = getPendingEvaluation(interview.id || interview._id, index);
      if (pending) {
        try {
          const { evaluation, integrity } = await pending;
          question.evaluation = evaluation;
          question.integrity = integrity;
          question.followUp = evaluation.followUp || "";
          return;
        } catch (err) {
          console.error(`Pending background grade failed for question ${index}:`, err.message);
          // fall through and grade it directly below
        }
      }

      try {
        console.log(`Grading question ${index + 1}/${interview.questions.length}...`);
        const evaluation = await evaluateInterviewAnswer({
          role: interview.role,
          level: interview.level,
          interviewType: interview.interviewType || "Mixed",
          interviewerStyle: interview.interviewerStyle || "Balanced",
          question: {
            prompt: question.prompt,
            category: question.category,
            targetSkill: question.targetSkill,
          },
          answer: question.answerText,
          questionIndex: index,
          totalQuestions: interview.questions.length,
          clientSignals: question.clientSignals,
        });
        evaluation.isTimeout = Boolean(question.isTimeout);

        const priorAnswerTexts = interview.questions
          .slice(0, index)
          .map((q) => q.answerText)
          .filter(Boolean);

        const integrity = await assessAuthenticity({
          answer: question.answerText,
          question: { prompt: question.prompt },
          behavioral: question.integritySignals || {},
          difficulty: question.difficulty,
          priorAnswerTexts,
        });

        question.evaluation = evaluation;
        question.integrity = integrity;
        question.followUp = evaluation.followUp || "";
      } catch (err) {
        console.error(`Failed to grade question index ${index}:`, err.message);
        question.evaluation = {
          score: 6,
          confidence: 6,
          scoreSummary: "Automated scoring fallback due to AI timeout.",
          strengths: ["Completed response"],
          weaknesses: ["AI grading delayed"],
          improvements: ["Please review with interviewer"],
          idealAnswerSnippet: "A strong response is expected.",
        };
      }
    }),
  );

  interview.overallFeedback = buildOverallFeedback(interview.questions, {
    role: interview.role,
    level: interview.level,
    interviewerStyle: interview.interviewerStyle || "Balanced",
  });

  const previousInterviews = isDatabaseReady()
    ? await Interview.find({
        ...(req?.userId ? { user: req.userId } : {}),
        _id: { $ne: interview._id },
        status: "completed",
      })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean()
    : (await listMemoryInterviews(req?.userId)).filter(
        (item) => item.id !== interview.id && item.status === "completed",
      );

  interview.overallFeedback.benchmark = buildBenchmark(
    interview.overallFeedback.averageScore,
    previousInterviews,
  );
}

export async function createInterview(req, res, next) {
  try {
    const {
      role = "Full Stack",
      level = "Intermediate",
      mode = "chat",
      interviewType = "Mixed",
      companyStyle = "Product",
      interviewerStyle = "Balanced",
      focusAreas = [],
      resumeHighlights = "",
      jobDescription = "",
      questionCount = 5,
      durationMinutes = 20,
    } = req.body;

    if (
      typeof role !== "string" || !role.trim() ||
      typeof level !== "string" || !level.trim() ||
      typeof mode !== "string" || !mode.trim() ||
      typeof interviewType !== "string" || !interviewType.trim() ||
      typeof companyStyle !== "string" || !companyStyle.trim()
    ) {
      return res.status(400).json({ message: "role, level, mode, interviewType, and companyStyle must be non-empty strings." });
    }

    const { questions } = await generateInterviewQuestions({
      role,
      level,
      mode,
      interviewType,
      companyStyle,
      interviewerStyle,
      focusAreas,
      resumeHighlights,
      jobDescription,
      questionCount,
    });

    const payload = {
      user: req.userId || null,
      userId: req.userId || null,
      role,
      level,
      mode,
      interviewType,
      companyStyle,
      interviewerStyle,
      focusAreas,
      resumeHighlights,
      jobDescription,
      durationMinutes,
      totalQuestions: questionCount,
      status: "in_progress",
      questions: questions || [],
      overallFeedback: null,
      startedAt: new Date(),
    };

    const interview = isDatabaseReady()
      ? await Interview.create(payload)
      : await createMemoryInterview(payload);

    return res.status(201).json({
      interview: formatInterview(interview),
      source: "adaptive",
    });
  } catch (error) {
    next(error);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    const { id } = req.params;
    const { questionIndex, answer, isTimeout } = req.body;

    const index = Number(questionIndex);
    if (Number.isNaN(index) || index < 0) {
      return res.status(400).json({ message: "questionIndex must be a valid number >= 0." });
    }

    if (!answer?.trim()) {
      return res.status(400).json({ message: "Answer is required." });
    }

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (req.userId && interview.user?.toString() !== req.userId) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (index >= (interview.questions?.length || 0)) {
      return res.status(400).json({ message: "questionIndex is out of bounds." });
    }

    const question = interview.questions?.[index];
    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    if (interview.status === "completed") {
      return res.status(409).json({ message: "This interview session is already completed." });
    }

    question.answerText = answer.trim();
    question.clientSignals = req.body.clientSignals || [];
    question.integritySignals = req.body.integritySignals || {};
    question.isTimeout = Boolean(isTimeout);

    question.integrity = {
      tabSwitches: question.integritySignals.tabSwitches || 0,
      pasteEvents: question.integritySignals.pasteEvents || 0,
      pasteCharCount: question.integritySignals.pasteCharCount || 0,
      burstTypingEvents: question.integritySignals.burstTypingEvents || 0,
      answerDurationMs: question.integritySignals.answerDurationMs || 0,
      integrityScore: 100,
      flags: [],
    };

    const answeredCount = interview.questions.filter((q) => q.answerText).length;
    const allAnswered = answeredCount >= interview.totalQuestions;

    if (allAnswered) {
      // All questions answered — mark as needs_grading so endInterview can complete it
      interview.status = "needs_grading";
    }

    const savedInterview = isDatabaseReady()
      ? await interview.save()
      : await updateMemoryInterview(id, interview);

    // Grade in the background, overlapping with the time the candidate
    // spends reading and answering the next question — never block this
    // response on AI evaluation. Results stay hidden until "End Interview".
    const priorAnswerTexts = interview.questions
      .slice(0, index)
      .map((q) => q.answerText)
      .filter(Boolean);

    scheduleBackgroundEvaluation({
      interviewId: id,
      questionId: question._id,
      questionIndex: index,
      question: {
        prompt: question.prompt,
        category: question.category,
        targetSkill: question.targetSkill,
        difficulty: question.difficulty,
        answerText: question.answerText,
        isTimeout: question.isTimeout,
        clientSignals: question.clientSignals,
        integritySignals: question.integritySignals,
      },
      interviewMeta: {
        role: interview.role,
        level: interview.level,
        interviewType: interview.interviewType,
        interviewerStyle: interview.interviewerStyle,
        totalQuestionCount: interview.questions.length,
      },
      priorAnswerTexts,
    });

    return res.json({
      interview: formatInterview(savedInterview),
    });
  } catch (error) {
    next(error);
  }
}

export async function submitFollowUp(req, res, next) {
  try {
    const { id } = req.params;
    const { questionIndex, answer } = req.body;

    const index = Number(questionIndex);
    if (Number.isNaN(index) || index < 0) {
      return res.status(400).json({ message: "questionIndex must be a valid number >= 0." });
    }

    if (!answer?.trim()) {
      return res.status(400).json({ message: "Follow-up answer is required." });
    }

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (index >= (interview.questions?.length || 0)) {
      return res.status(400).json({ message: "questionIndex is out of bounds." });
    }

    const question = interview.questions?.[index];

    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    if (!question.followUp) {
      return res.status(409).json({ message: "No follow-up prompt is available for this question." });
    }

    question.followUpResponse = answer.trim();
    interview.updatedAt = new Date();

    const savedInterview = isDatabaseReady()
      ? await interview.save()
      : await updateMemoryInterview(id, interview);

    // Same principle as the main answer flow: never block the response on
    // an AI call. Evaluate the follow-up in the background; unlike the
    // main questions, nothing needs to wait for this one to finish, since
    // it's supplementary context shown alongside the main results, not
    // part of the graded score itself.
    setImmediate(async () => {
      try {
        const followUpEvaluation = await evaluateInterviewAnswer({
          role: interview.role,
          level: interview.level,
          interviewType: interview.interviewType || "Mixed",
          interviewerStyle: interview.interviewerStyle || "Balanced",
          question: {
            prompt: question.followUp,
            category: question.category,
            targetSkill: `${question.targetSkill} follow-up`,
          },
          answer,
          questionIndex: index,
          totalQuestions: interview.questions.length,
        });

        const finalEvaluation = {
          ...followUpEvaluation,
          scoreSummary:
            followUpEvaluation.scoreSummary ||
            "Follow-up response scored for depth, precision, and ability to defend the original answer.",
        };

        if (isDatabaseReady()) {
          await Interview.updateOne(
            { _id: id, "questions._id": question._id },
            { $set: { "questions.$.followUpEvaluation": finalEvaluation } },
          );
        } else {
          const fresh = await getMemoryInterviewById(id);
          if (fresh?.questions?.[index]) {
            fresh.questions[index].followUpEvaluation = finalEvaluation;
            await updateMemoryInterview(id, fresh);
          }
        }
      } catch (err) {
        console.error(`Background follow-up grading failed for question ${index}:`, err.message);
      }
    });

    return res.json({
      interview: formatInterview(savedInterview),
    });
  } catch (error) {
    next(error);
  }
}

export async function endInterview(req, res, next) {
  try {
    const { id } = req.params;

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (req.userId && interview.user?.toString() !== req.userId) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (interview.status === "completed") {
      return res.status(409).json({ message: "This interview session is already completed." });
    }

    await gradeCompletedInterview(interview, req);

    const savedInterview = isDatabaseReady()
      ? await interview.save()
      : await updateMemoryInterview(id, interview);

    return res.json({
      interview: formatInterview(savedInterview),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Post-results doubt clarification. Only usable once the interview is
 * completed — this is intentionally not available mid-interview, both
 * because the results it discusses aren't visible yet and because it
 * would give the candidate a way to fish for answers before finishing.
 */
export async function askInterviewDoubt(req, res, next) {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({ message: "A question is required." });
    }
    if (message.length > 2000) {
      return res.status(400).json({ message: "Please keep your question under 2000 characters." });
    }

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (req.userId && interview.user?.toString() !== req.userId) {
      return res.status(403).json({ message: "Access denied." });
    }

    if (interview.status !== "completed") {
      return res.status(409).json({
        message: "Results aren't available yet — finish the interview first, then come back with any questions.",
      });
    }

    const history = interview.doubtChat || [];
    const { reply } = await answerInterviewDoubt({
      interview: formatInterview(interview),
      message: message.trim(),
      history,
    });

    interview.doubtChat = [
      ...history,
      { role: "user", text: message.trim(), createdAt: new Date() },
      { role: "assistant", text: reply, createdAt: new Date() },
    ];

    const savedInterview = isDatabaseReady()
      ? await interview.save()
      : await updateMemoryInterview(id, interview);

    return res.json({
      doubtChat: formatInterview(savedInterview).doubtChat,
    });
  } catch (error) {
    next(error);
  }
}

export async function getInterview(req, res, next) {
  try {
    const { id } = req.params;

    if (isDatabaseReady() && !mongoose.isValidObjectId(id)) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    if (req.userId && interview.user?.toString() !== req.userId) {
      const allowed = await canReviewInterview(req.userId, interview);
      if (!allowed) {
        return res.status(403).json({ message: "Access denied." });
      }
    }

    return res.json({ interview: formatInterview(interview) });
  } catch (error) {
    next(error);
  }
}

export async function overrideAnswerScore(req, res, next) {
  try {
    const { id, questionIndex } = req.params;
    const index = Number(questionIndex);
    const { score, rubric, verdict, reason } = req.body;

    if (Number.isNaN(index) || index < 0) {
      return res.status(400).json({ message: "questionIndex must be a valid number >= 0." });
    }

    if (!reason || typeof reason !== "string" || reason.trim().length < 5) {
      return res.status(400).json({
        message: "A short reason (5+ characters) is required to override a score, for the audit trail.",
      });
    }

    const numericScore = Number(score);
    if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 10) {
      return res.status(400).json({ message: "score must be a number between 0 and 10." });
    }

    const cleanRubric = ["accuracy", "structure", "communication", "impact"].reduce((acc, key) => {
      const value = Number(rubric?.[key]);
      acc[key] = Number.isNaN(value) ? numericScore : Math.max(0, Math.min(10, value));
      return acc;
    }, {});

    const interview = isDatabaseReady()
      ? await Interview.findById(id)
      : await getMemoryInterviewById(id);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found." });
    }

    const allowed = await canReviewInterview(req.userId, interview);
    if (!allowed) {
      return res.status(403).json({
        message: "You can only override scores for candidates in your organization.",
      });
    }

    if (index >= (interview.questions?.length || 0)) {
      return res.status(400).json({ message: "questionIndex is out of bounds." });
    }

    const question = interview.questions[index];
    if (!question?.evaluation) {
      return res.status(400).json({ message: "This question has not been scored yet." });
    }

    const reviewer = isDatabaseReady()
      ? await User.findById(req.userId)
      : await findMemoryUserById(req.userId);

    const existingOverride = question.evaluation.humanOverride;
    const alreadyOverridden = existingOverride?.overridden;

    question.evaluation.humanOverride = {
      overridden: true,
      // Snapshot the AI's true original values on first override only, so
      // re-overriding never loses what the AI actually said.
      originalScore: alreadyOverridden ? existingOverride.originalScore : question.evaluation.score,
      originalRubric: alreadyOverridden ? existingOverride.originalRubric : question.evaluation.rubric,
      originalVerdict: alreadyOverridden ? existingOverride.originalVerdict : question.evaluation.verdict,
      score: numericScore,
      rubric: cleanRubric,
      verdict: verdict || question.evaluation.verdict,
      reason: reason.trim(),
      overriddenBy: {
        name: reviewer?.name || "Unknown reviewer",
        userId: req.userId,
      },
      overriddenAt: new Date(),
    };
    interview.markModified?.(`questions.${index}.evaluation.humanOverride`);

    // Recompute the report so dashboard/report averages reflect the
    // human-reviewed score, not just the AI's original number.
    if (interview.status === "completed") {
      interview.overallFeedback = buildOverallFeedback(interview.questions, {
        role: interview.role,
        level: interview.level,
        interviewerStyle: interview.interviewerStyle || "Balanced",
      });
    }

    const savedInterview = isDatabaseReady()
      ? await interview.save()
      : await updateMemoryInterview(id, interview);

    return res.json({ interview: formatInterview(savedInterview) });
  } catch (error) {
    next(error);
  }
}

export async function listOrgInterviews(req, res, next) {
  try {
    if (!isDatabaseReady()) {
      return res.status(503).json({
        message: "The recruiter console requires a database connection (not available in memory-only mode).",
      });
    }

    const reviewer = await User.findById(req.userId);
    if (!reviewer) {
      return res.status(401).json({ message: "Session invalid or expired." });
    }

    let candidateIds = null; // null = no restriction (admin)
    if (reviewer.role === "recruiter") {
      const orgCandidates = await User.find({ role: "candidate" }).select("_id email");
      candidateIds = orgCandidates
        .filter((candidate) => deriveOrganization(candidate.email) === deriveOrganization(reviewer.email))
        .map((candidate) => candidate._id);
    }

    const query = {
      status: "completed",
      ...(candidateIds ? { user: { $in: candidateIds } } : {}),
    };

    const interviews = await Interview.find(query)
      .sort({ completedAt: -1 })
      .limit(100)
      .populate("user", "name email")
      .lean();

    return res.json({
      interviews: interviews.map((interview) => ({
        id: interview._id.toString(),
        candidateName: interview.user?.name || "Unknown candidate",
        candidateEmail: interview.user?.email || "",
        role: interview.role,
        level: interview.level,
        averageScore: interview.overallFeedback?.averageScore ?? null,
        overridden: (interview.questions || []).some((q) => q.evaluation?.humanOverride?.overridden),
        completedAt: interview.completedAt,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function listInterviews(req, res, next) {
  try {
    let interviews;

    if (isDatabaseReady()) {
      const query = req.userId ? { user: req.userId } : { user: null };
      interviews = await Interview.find(query).sort({ createdAt: -1 }).lean();
    } else {
      interviews = await listMemoryInterviews(req.userId);
    }

    return res.json({
      interviews: interviews.map(formatInterview),
    });
  } catch (error) {
    next(error);
  }
}

export async function createVoiceToken(req, res, next) {
  try {
    const token = await mintRealtimeToken({
      voice: req.query.voice || "marin",
    });

    if (!token) {
      return res.status(501).json({
        message: "Realtime voice token is unavailable until OPENAI_API_KEY is configured.",
      });
    }

    return res.json(token);
  } catch (error) {
    next(error);
  }
}

export async function parseResume(req, res, next) {
  try {
    const { fileName = "", mimeType = "", contentBase64 = "" } = req.body;

    if (!contentBase64) {
      return res.status(400).json({ message: "Resume content is required." });
    }

    const isPdf =
      mimeType === "application/pdf" || fileName.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      const text = Buffer.from(contentBase64, "base64").toString("utf8").trim();

      return res.json({
        extractedText: text.slice(0, 6000),
        parser: "plain-text",
      });
    }

    const extractedText = extractPdfTextFromBase64(contentBase64);

    if (!extractedText) {
      return res.status(422).json({
        message:
          "This PDF could not be parsed into text. Paste the key resume highlights manually instead.",
      });
    }

    return res.json({
      extractedText: extractedText.slice(0, 6000),
      parser: "pdf-basic",
    });
  } catch (error) {
    next(error);
  }
}
