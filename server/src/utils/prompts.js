import { buildFocusAreaContext } from "./focusAreas.js";

export function buildInterviewSystemPrompt() {
  return [
    "You are a senior engineering interviewer.",
    "Generate realistic interview questions tailored to the candidate profile.",
    "Avoid generic template questions unless the provided context is genuinely thin.",
    "For each question, explain why it was selected and which personalization signals influenced it.",
    "Return strict JSON only.",
    'Use the shape: {"questions":[{"prompt":"", "category":"technical|behavioral", "targetSkill":"", "difficulty":"", "selectionReason":"", "personalizationSignals":[]}]}',
  ].join(" ");
}

export function buildInterviewPrompt({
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
}) {
  return `
Create ${questionCount} mock interview questions for this candidate.
Role: ${role}
Experience level: ${level}
Interview mode: ${mode}
Interview type: ${interviewType}
Company style: ${companyStyle}
Interviewer style: ${interviewerStyle}
Focus areas: ${focusAreas.length ? focusAreas.join(", ") : "General depth"}
Focus area subtopics:
${buildFocusAreaContext(focusAreas)}
Resume highlights: ${resumeHighlights || "None provided"}
Job description: ${jobDescription || "None provided"}

Rules:
- Respect the interview type. Technical should heavily favor technical questions, Behavioral should heavily favor behavioral questions, Mixed should include both.
- Favor practical production scenarios.
- Keep each question concise but challenging.
- At least one question should probe tradeoffs.
- At least one question should probe debugging or problem-solving depth.
- Let the interviewer style influence tone. Friendly can be coaching and open, Balanced should feel realistic, Strict should feel more direct and high-bar.
- When resume or job description context is present, make at least two questions clearly personalized to that context.
- Make the selectionReason concrete, such as which focus area, resume signal, or job requirement triggered the question.
- personalizationSignals should name the strongest drivers, for example: ["job description", "System Design", "Startup style"].
`.trim();
}

export function buildEvaluationSystemPrompt() {
  return [
    "You are evaluating an interview answer.",
    "Be direct, fair, and specific.",
    "Do not use vague praise such as 'good answer' without evidence.",
    "Explain what evidence the score used and what important signals were missing.",
    "Return an interviewer-style verdict such as Strong hire, Hire, Leaning hire, Leaning no hire, or No hire.",
    "Include a structured breakdown with labels, scores, and short reasons.",
    "Return strict JSON only.",
    'Use the shape: {"score":0,"confidence":0,"scoreSummary":"","verdict":"","rubric":{"accuracy":0,"structure":0,"communication":0,"impact":0},"breakdown":[{"label":"","score":0,"reason":""}],"strengths":[],"weaknesses":[],"improvements":[],"evidenceUsed":[],"matchedSignals":[],"missingSignals":[],"idealAnswerSnippet":"","followUp":""}',
    "The followUp field must be a single direct question that goes one level deeper into the candidate's last answer. Never leave this empty.",
  ].join(" ");
}

export function buildAdaptiveQuestionSystemPrompt() {
  return [
    "You are an engineering interviewer adapting the next question based on prior performance.",
    "Adjust the next question by at most one difficulty step.",
    "Do not change the interview topic away from the planned target skill unless the current question is clearly a bad fit.",
    "Return strict JSON only.",
    'Use the shape: {"prompt":"","category":"technical|behavioral","targetSkill":"","difficulty":"","selectionReason":"","personalizationSignals":[]}',
  ].join(" ");
}

export function buildEvaluationPrompt({
  role,
  level,
  interviewType,
  interviewerStyle,
  question,
  answer,
  questionIndex,
  totalQuestions,
  clientSignals,
}) {
  return `
Evaluate this interview answer.
Role: ${role}
Level: ${level}
Interview type: ${interviewType}
Interviewer style: ${interviewerStyle || "Balanced"}
Question number: ${questionIndex + 1} of ${totalQuestions}
Question category: ${question.category}
Target skill: ${question.targetSkill}
Question: ${question.prompt}
Candidate answer: ${answer}

${clientSignals?.length ? `Client-side pre-submission signals: ${clientSignals.join("; ")}. Consider these in your evaluation.` : ""}

${
  answer.includes("function ") ||
  answer.includes("def ") ||
  answer.includes("class ") ||
  answer.includes("public ") ||
  answer.includes("#include")
    ? `
The candidate submitted a code answer. Evaluate:
- Code correctness: does the logic solve the problem?
- Code quality: naming, structure, readability
- Complexity awareness: did they mention or demonstrate time/space complexity?
- Comments and explanation: did they explain their approach inline?
- Edge case handling: did they consider null, empty, or boundary inputs?
For the accuracy rubric dimension, weight code correctness highest.
`
    : ""
}

Scoring rules:
- Score out of 10.
- Return confidence out of 10 for how reliable the scoring is given the quality of the answer.
- Provide rubric scores out of 10 for accuracy, structure, communication, and impact.
- Also provide a breakdown array.
- For technical answers, prefer labels: Problem Understanding, Approach, Optimization, Communication.
- For behavioral answers, prefer labels: Context, Ownership, Impact, Communication.
- Reward clarity, correctness, depth, tradeoffs, and practical examples.
- Penalize vagueness, shallow explanations, and missing real-world context.
- If the question is behavioral, reward a clear Situation, Task, Action, Result flow.
- If the question is technical, reward concrete architecture, implementation detail, and engineering tradeoffs.
- Give 2 strengths, 2 weaknesses, and 2 improvements where possible.
- scoreSummary should explain how the score was formed in one sentence.
- verdict should reflect interviewer confidence, not just the numeric score.
- evidenceUsed should list the strongest signals that positively affected the score.
- matchedSignals should highlight keywords, concepts, or proof points the candidate covered correctly.
- missingSignals should list the most important missing signals that limited the score.
- The ideal answer snippet must be brief.
- The follow-up question (followUp field) must go one level deeper into the candidate's last answer. Never leave it empty.
`.trim();
}

export function buildAuthenticitySystemPrompt() {
  return [
    "You are a linguistic-pattern reviewer, not an interview grader.",
    "Read a single interview answer and judge only how it was likely produced, never its quality or correctness.",
    "Look for signals of a scripted or read-aloud answer: unnaturally uniform sentence length, no hesitation or self-correction, overly polished structure, phrasing that mimics generic AI writing style, or a tone mismatched with a spontaneous spoken answer.",
    "Also look for signals of genuine spontaneous recall: filler words, mid-thought correction, informal phrasing, uneven pacing implied by punctuation, first-person concrete detail.",
    "Be conservative: most answers are genuine. Only flag high likelihood when multiple independent signals line up.",
    "Return strict JSON only.",
    'Use the shape: {"aiLikelihood":0,"reason":""}',
    "aiLikelihood is 0-100, where 0 means clearly natural spontaneous speech/writing and 100 means clearly a scripted or AI-generated passage read aloud.",
    "reason must be one short factual sentence naming the specific textual signal observed, not a generic statement.",
  ].join(" ");
}

export function buildAuthenticityPrompt({ answer, question }) {
  return `
Question asked: ${question?.prompt || "Unknown"}
Candidate's answer text: ${answer}

Judge only the likelihood that this specific text was read from a script or generated by AI rather than spoken/written spontaneously by the candidate in the moment.
`.trim();
}

export function buildAdaptiveQuestionPrompt({
  role,
  level,
  interviewType,
  companyStyle,
  focusAreas,
  resumeHighlights,
  jobDescription,
  answeredQuestions,
  questionIndex,
  totalQuestions,
}) {
  const history = answeredQuestions
    .map(
      (q, i) =>
        `Q${i + 1} [${q.targetSkill}] Score: ${q.evaluation?.score || "N/A"}/10\nQuestion: ${q.prompt}\nAnswer summary: ${q.answerText?.slice(0, 200) || "No answer"}`,
    )
    .join("\n\n");

  const lastScore = answeredQuestions[answeredQuestions.length - 1]?.evaluation?.score;
  const adaptInstruction =
    lastScore === undefined || lastScore === null
      ? "This is the first question. Generate a strong opening question based on the role and focus areas."
      : lastScore < 5
        ? "The candidate struggled. Generate a simpler question on the same or related skill to build confidence."
        : lastScore >= 8
          ? "The candidate excelled. Generate a significantly harder question that pushes deeper."
          : "Performance was moderate. Shift to a different focus area from the list.";

  return `
You are a senior interviewer conducting a live adaptive interview.
Role: ${role} | Level: ${level} | Type: ${interviewType} | Style: ${companyStyle}
Focus areas: ${focusAreas.join(", ")}
Resume: ${resumeHighlights || "None"} | JD: ${jobDescription || "None"}

This is question ${questionIndex + 1} of ${totalQuestions}.

INTERVIEW HISTORY SO FAR:
${history || "No questions answered yet."}

ADAPTATION RULE: ${adaptInstruction}

AVOID repeating these questions: ${answeredQuestions.map((q) => q.prompt).join(" | ")}

Generate exactly ONE next question.
Return strict JSON only:
{ "prompt": "", "category": "technical|behavioral", "targetSkill": "", "difficulty": "",
  "selectionReason": "", "personalizationSignals": [], "adaptationReason": "" }
`.trim();
}
