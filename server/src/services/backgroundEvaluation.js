import Interview from "../models/Interview.js";
import { isDatabaseReady } from "../config/db.js";
import { getMemoryInterviewById, updateMemoryInterview } from "./memoryStore.js";
import { assessAuthenticity, evaluateInterviewAnswer } from "./ai.service.js";

/**
 * Background evaluation tracking
 * ================================
 * The candidate should never wait on AI grading mid-interview: submitting
 * an answer must feel instant, and results must only appear after "End
 * Interview". To make that possible without making the *end* of the
 * interview slow instead, each answer is graded in the background the
 * moment it's submitted — overlapping with the time the candidate spends
 * reading and answering the *next* question, which is normally much longer
 * than a single AI call takes.
 *
 * `pendingEvaluations` tracks the in-flight promise for each
 * (interview, question) pair currently being graded in the background. If
 * "End Interview" is clicked while a grade is still in flight, the finish
 * step awaits that same promise instead of starting a redundant duplicate
 * AI call. Anything with no in-flight promise (e.g. the very last question,
 * submitted seconds before ending) is graded then, but all such remaining
 * questions are graded in parallel, not one at a time.
 *
 * This is an in-process, best-effort optimization layer (no external job
 * queue), consistent with the rest of this app's zero-external-dependency
 * design. If the server restarts mid-evaluation, the in-flight map is
 * simply empty on the next request and grading falls back to running at
 * end-of-interview — slower, but never incorrect or stuck.
 */
const pendingEvaluations = new Map();

function keyFor(interviewId, questionIndex) {
  return `${interviewId}:${questionIndex}`;
}

async function persistQuestionResult(interviewId, questionId, questionIndex, evaluation, integrity) {
  if (isDatabaseReady()) {
    await Interview.updateOne(
      { _id: interviewId, "questions._id": questionId },
      {
        $set: {
          "questions.$.evaluation": evaluation,
          "questions.$.integrity": integrity,
          "questions.$.followUp": evaluation.followUp || "",
        },
      },
    );
    return;
  }

  const interview = await getMemoryInterviewById(interviewId);
  if (!interview) return;
  const question = interview.questions?.[questionIndex];
  if (!question) return;
  question.evaluation = evaluation;
  question.integrity = integrity;
  question.followUp = evaluation.followUp || "";
  await updateMemoryInterview(interviewId, interview);
}

function buildFallbackEvaluation() {
  return {
    score: 6,
    confidence: 6,
    scoreSummary: "Automated scoring fallback due to an AI grading error.",
    strengths: ["Completed response"],
    weaknesses: ["AI grading was unable to complete for this answer"],
    improvements: ["Please review this answer manually"],
    idealAnswerSnippet: "A strong response is expected.",
  };
}

/**
 * Kicks off grading for one answered question in the background. Does NOT
 * block the caller — submitAnswer calls this and responds to the client
 * immediately without awaiting it.
 */
export function scheduleBackgroundEvaluation({
  interviewId,
  questionId,
  questionIndex,
  question,
  interviewMeta,
  priorAnswerTexts,
}) {
  const key = keyFor(interviewId, questionIndex);

  const job = (async () => {
    try {
      const evaluation = await evaluateInterviewAnswer({
        role: interviewMeta.role,
        level: interviewMeta.level,
        interviewType: interviewMeta.interviewType || "Mixed",
        interviewerStyle: interviewMeta.interviewerStyle || "Balanced",
        question: {
          prompt: question.prompt,
          category: question.category,
          targetSkill: question.targetSkill,
        },
        answer: question.answerText,
        questionIndex,
        totalQuestions: interviewMeta.totalQuestionCount,
        clientSignals: question.clientSignals,
      });
      evaluation.isTimeout = Boolean(question.isTimeout);

      const integrity = await assessAuthenticity({
        answer: question.answerText,
        question: { prompt: question.prompt },
        behavioral: question.integritySignals || {},
        difficulty: question.difficulty,
        priorAnswerTexts,
      });

      await persistQuestionResult(interviewId, questionId, questionIndex, evaluation, integrity);
      return { evaluation, integrity };
    } catch (err) {
      console.error(`Background grading failed for question ${questionIndex}:`, err.message);
      const evaluation = buildFallbackEvaluation();
      const integrity = { integrityScore: 100, flags: [] };
      try {
        await persistQuestionResult(interviewId, questionId, questionIndex, evaluation, integrity);
      } catch (persistErr) {
        console.error("Also failed to persist fallback evaluation:", persistErr.message);
      }
      return { evaluation, integrity };
    } finally {
      pendingEvaluations.delete(key);
    }
  })();

  pendingEvaluations.set(key, job);
  return job;
}

/**
 * Returns the in-flight grading promise for a question, if one is running,
 * so a caller (end-of-interview) can await the same job instead of
 * starting a duplicate.
 */
export function getPendingEvaluation(interviewId, questionIndex) {
  return pendingEvaluations.get(keyFor(interviewId, questionIndex)) || null;
}
