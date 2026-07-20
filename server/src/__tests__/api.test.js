import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";

process.env.JWT_SECRET = "test-secret-with-enough-entropy-1234567890";
process.env.CLIENT_ORIGIN = "http://localhost:5173";
process.env.AI_PROVIDER = "fallback";
delete process.env.MONGO_URI;
delete process.env.MONGODB_URI;

const { createApp } = await import("../app.js");

async function startServer() {
  const server = createApp().listen(0);
  await once(server, "listening");
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}/api`,
    close: () => new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve()))),
  };
}

function getCookie(response) {
  const cookie = response.headers.get("set-cookie");
  assert.ok(cookie, "expected Set-Cookie header");
  return cookie.split(";")[0];
}

async function json(response) {
  return response.json();
}

test("auth flow validates credentials and uses httpOnly cookies", async () => {
  const server = await startServer();
  const email = `qa-${Date.now()}@example.com`;

  try {
    const weak = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "QA", email, password: "password" }),
    });
    assert.equal(weak.status, 400);

    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "QA Candidate",
        email,
        password: "Password123",
        preferredRole: "Full Stack",
        experienceLevel: "Intermediate",
      }),
    });
    assert.equal(registered.status, 201);
    assert.match(registered.headers.get("set-cookie"), /HttpOnly/i);

    const body = await json(registered);
    assert.equal(body.user.email, email);
    assert.equal(body.accessToken, undefined);

    const cookie = getCookie(registered);
    const me = await fetch(`${server.baseUrl}/auth/me`, {
      headers: { cookie },
    });
    assert.equal(me.status, 200);
    assert.equal((await json(me)).user.email, email);

    const badLogin = await fetch(`${server.baseUrl}/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password: "WrongPassword123" }),
    });
    assert.equal(badLogin.status, 401);
  } finally {
    await server.close();
  }
});

test("protected APIs reject unauthenticated and unsafe requests", async () => {
  const server = await startServer();

  try {
    const unauthenticated = await fetch(`${server.baseUrl}/interviews`);
    assert.equal(unauthenticated.status, 401);

    const unsafe = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ $where: "sleep(1000)" }),
    });
    assert.equal(unsafe.status, 400);
  } finally {
    await server.close();
  }
});

test("authenticated users can create and complete a fallback interview", async () => {
  const server = await startServer();
  const email = `interview-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Interview Tester",
        email,
        password: "Password123",
      }),
    });
    const cookie = getCookie(registered);

    const created = await fetch(`${server.baseUrl}/interviews`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        role: "Full Stack",
        level: "Intermediate",
        mode: "chat",
        interviewType: "Technical",
        companyStyle: "Product",
        questionCount: 1,
      }),
    });
    assert.equal(created.status, 201);
    const createdBody = await json(created);
    assert.equal(createdBody.interview.questions.length, 1);

    const answered = await fetch(`${server.baseUrl}/interviews/${createdBody.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        questionIndex: 0,
        answer: "I would secure JWT auth with httpOnly cookies, short expiry, issuer validation, CSRF controls, and clear logout semantics.",
      }),
    });
    assert.equal(answered.status, 200);
    const answeredBody = await json(answered);
    // Submitting the final answer marks the interview ready to grade, but
    // does NOT reveal results yet — that only happens after an explicit
    // "End Interview" call, even though grading itself already started
    // in the background the moment the answer was submitted.
    assert.equal(answeredBody.interview.status, "needs_grading");
    assert.equal(answeredBody.interview.questions[0].evaluation, null);

    const ended = await fetch(`${server.baseUrl}/interviews/${createdBody.interview.id}/end`, {
      method: "POST",
      headers: { cookie },
    });
    assert.equal(ended.status, 200);
    const endedBody = await json(ended);
    assert.equal(endedBody.interview.status, "completed");
    assert.ok(endedBody.interview.questions[0].evaluation.score >= 0);
    assert.ok(endedBody.interview.overallFeedback);
  } finally {
    await server.close();
  }
});

test("submitted answers are assessed for authenticity/integrity signals", async () => {
  const server = await startServer();
  const email = `integrity-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Integrity Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const created = await fetch(`${server.baseUrl}/interviews`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        role: "Full Stack",
        level: "Intermediate",
        mode: "chat",
        interviewType: "Technical",
        companyStyle: "Product",
        questionCount: 1,
      }),
    });
    const createdBody = await json(created);

    const answered = await fetch(`${server.baseUrl}/interviews/${createdBody.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        questionIndex: 0,
        answer: "I would use rate limiting and caching to keep the service stable under load.",
        integritySignals: {
          tabSwitches: 4,
          pasteEvents: 1,
          pasteCharCount: 500,
          burstTypingEvents: 2,
          answerDurationMs: 4000,
        },
      }),
    });
    assert.equal(answered.status, 200);
    // Integrity is graded in the background and stays hidden until the
    // interview is ended, same as the score itself.
    const answeredBody = await json(answered);
    assert.equal(answeredBody.interview.questions[0].integrity, null);

    const ended = await json(
      await fetch(`${server.baseUrl}/interviews/${createdBody.interview.id}/end`, {
        method: "POST",
        headers: { cookie },
      }),
    );

    // Behavioral penalties should meaningfully lower the integrity score
    const integrity = ended.interview.questions[0].integrity;
    assert.ok(integrity.integrityScore < 60, "heavy behavioral signals should lower integrity score");
    assert.ok(integrity.flags.length > 0, "flags should be populated when signals are suspicious");
    assert.equal(integrity.tabSwitches, 4);

    // And it must be persisted on the interview record, not just the response
    const fetched = await json(
      await fetch(`${server.baseUrl}/interviews/${createdBody.interview.id}`, { headers: { cookie } }),
    );
    assert.ok(fetched.interview.questions[0].integrity, "integrity must be persisted and serialized back");
    assert.equal(fetched.interview.questions[0].integrity.tabSwitches, 4);
  } finally {
    await server.close();
  }
});

test("recruiter role requires admin promotion (no self-signup) and overrides are scoped to organization", async () => {
  const server = await startServer();
  const stamp = Date.now();
  const orgDomain = `acme-${stamp}.test`;
  const candidateEmail = `candidate@${orgDomain}`;
  const wouldBeRecruiterEmail = `recruiter@${orgDomain}`;
  const adminEmail = `admin-${stamp}@example.com`;
  const outsiderEmail = `outsider-${stamp}@another-org.test`;

  process.env.BOOTSTRAP_ADMIN_EMAILS = adminEmail;

  try {
    // Self-signup can never grant recruiter/admin, even if requested
    const sneakyResponse = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: "Sneaky",
        email: `sneaky-${stamp}@example.com`,
        password: "Password123",
        role: "admin",
      }),
    });
    assert.equal((await json(sneakyResponse)).user.role, "candidate");

    const candidateResponse = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Candidate", email: candidateEmail, password: "Password123" }),
    });
    const candidateCookie = getCookie(candidateResponse);
    await json(candidateResponse);

    const recruiterResponse = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Recruiter", email: wouldBeRecruiterEmail, password: "Password123" }),
    });
    const recruiterCookie = getCookie(recruiterResponse);
    const recruiterBody = await json(recruiterResponse);
    assert.equal(recruiterBody.user.role, "candidate", "starts as an ordinary candidate account");

    const outsiderResponse = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Outsider", email: outsiderEmail, password: "Password123" }),
    });
    const outsiderCookie = getCookie(outsiderResponse);
    const outsiderBody = await json(outsiderResponse);

    // Bootstrap admin: granted purely by server-side env config, not user input
    const adminResponse = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Admin", email: adminEmail, password: "Password123" }),
    });
    const adminCookie = getCookie(adminResponse);
    assert.equal((await json(adminResponse)).user.role, "admin");

    // Non-admin cannot promote anyone
    const forbiddenPromotion = await fetch(
      `${server.baseUrl}/auth/users/${recruiterBody.user.id}/role`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: candidateCookie },
        body: JSON.stringify({ role: "recruiter" }),
      },
    );
    assert.equal(forbiddenPromotion.status, 403);

    // Admin promotes both the in-org account and the outsider to recruiter
    for (const userId of [recruiterBody.user.id, outsiderBody.user.id]) {
      const promoted = await fetch(`${server.baseUrl}/auth/users/${userId}/role`, {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: adminCookie },
        body: JSON.stringify({ role: "recruiter" }),
      });
      assert.equal(promoted.status, 200);
    }

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie: candidateCookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Intermediate",
          mode: "chat",
          interviewType: "Technical",
          companyStyle: "Product",
          questionCount: 1,
        }),
      }),
    );

    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: candidateCookie },
      body: JSON.stringify({
        questionIndex: 0,
        answer: "I would design the API with clear versioning and pagination.",
      }),
    });

    // Overriding a score only makes sense once the interview has actually
    // been graded — end it (as the candidate) so the question has a real
    // AI evaluation for the recruiter to review and override.
    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/end`, {
      method: "POST",
      headers: { cookie: candidateCookie },
    });

    const overridePayload = {
      score: 9,
      rubric: { accuracy: 9, structure: 9, communication: 9, impact: 9 },
      verdict: "Strong hire",
      reason: "Manually reviewed transcript; answer was stronger than the AI score reflected.",
    };

    // Candidate cannot override their own score
    const candidateAttempt = await fetch(
      `${server.baseUrl}/interviews/${created.interview.id}/questions/0/override`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: candidateCookie },
        body: JSON.stringify(overridePayload),
      },
    );
    assert.equal(candidateAttempt.status, 403);

    // A recruiter from a DIFFERENT organization cannot override this candidate
    const outsiderAttempt = await fetch(
      `${server.baseUrl}/interviews/${created.interview.id}/questions/0/override`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: outsiderCookie },
        body: JSON.stringify(overridePayload),
      },
    );
    assert.equal(outsiderAttempt.status, 403);

    // Same-org recruiter without a reason is rejected
    const noReason = await fetch(
      `${server.baseUrl}/interviews/${created.interview.id}/questions/0/override`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: recruiterCookie },
        body: JSON.stringify({ score: 9 }),
      },
    );
    assert.equal(noReason.status, 400);

    // Valid same-org recruiter override succeeds and preserves the AI's original score
    const overridden = await fetch(
      `${server.baseUrl}/interviews/${created.interview.id}/questions/0/override`,
      {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: recruiterCookie },
        body: JSON.stringify(overridePayload),
      },
    );
    assert.equal(overridden.status, 200);
    const overriddenBody = await json(overridden);
    const evaluation = overriddenBody.interview.questions[0].evaluation;
    assert.equal(evaluation.humanOverride.overridden, true);
    assert.equal(evaluation.humanOverride.score, 9);
    assert.equal(evaluation.humanOverride.overriddenBy.name, "Recruiter");
    assert.ok(typeof evaluation.humanOverride.originalScore === "number");
    // The overall report average must reflect the human-reviewed score
    assert.equal(overriddenBody.interview.overallFeedback.averageScore, 9);
  } finally {
    await server.close();
  }
});

test("public share link omits internal user ID and private context", async () => {
  const server = await startServer();
  const email = `share-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Sharer", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Intermediate",
          mode: "chat",
          interviewType: "Technical",
          companyStyle: "Product",
          questionCount: 1,
          resumeHighlights: "Built a payments platform at Acme.",
          jobDescription: "Senior backend engineer at Acme.",
        }),
      }),
    );

    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ questionIndex: 0, answer: "I would use idempotency keys and retries." }),
    });

    // Public sharing only works for completed interviews - finish it first.
    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/end`, {
      method: "POST",
      headers: { cookie },
    });

    // Sanity check: the authenticated view DOES include the owner's user ID
    const privateView = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}`, { headers: { cookie } }),
    );
    assert.ok(privateView.interview.userId, "authenticated owner view should include userId");

    // The public share link must not leak it, or resume/JD context
    const publicView = await json(
      await fetch(`${server.baseUrl}/interviews/public/${created.interview.id}`),
    );
    assert.equal(publicView.interview.userId, null);
    assert.equal(publicView.interview.resumeHighlights, "");
    assert.equal(publicView.interview.jobDescription, "");
    // But the actual interview content is still there — it's a share feature, not a lockout
    assert.equal(publicView.interview.questions.length, 1);
  } finally {
    await server.close();
  }
});

test("integrity signals catch implausible timing and cross-question style shifts", async () => {
  const server = await startServer();
  const email = `timing-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Timing Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Advanced",
          mode: "chat",
          interviewType: "Technical",
          companyStyle: "Product",
          questionCount: 3,
        }),
      }),
    );

    const naturalAnswer =
      "I'd probably start by checking the logs, you know, and honestly I'd want to reproduce it locally first before touching prod. It's usually a race condition in my experience.";

    // Two natural-sounding answers to establish a style baseline
    for (let i = 0; i < 2; i += 1) {
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          questionIndex: i,
          answer: naturalAnswer,
          integritySignals: { answerDurationMs: 60000 },
        }),
      });
    }

    // Third answer: long, formal, contraction-free, one run-on sentence,
    // and submitted almost instantly
    const suspiciousAnswer =
      "The optimal solution requires careful consideration of scalability, maintainability, and performance characteristics across the entire distributed system architecture, taking into account production traffic patterns, failure modes, monitoring requirements, and long-term operational cost implications for the engineering organization.";
    const thirdAnswer = await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({
        questionIndex: 2,
        answer: suspiciousAnswer,
        integritySignals: { answerDurationMs: 400 },
      }),
    });
    assert.equal(thirdAnswer.status, 200);

    // Integrity/evaluation data is intentionally hidden until the interview
    // is ended (grading now happens in the background as each answer comes
    // in, but must not be visible to the candidate mid-interview).
    const ended = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}/end`, {
        method: "POST",
        headers: { cookie },
      }),
    );
    const thirdQuestion = ended.interview.questions[2];

    const timingFlagged = thirdQuestion.integrity.flags.some((flag) => flag.includes("faster than is plausible"));
    const styleFlagged = thirdQuestion.integrity.flags.some((flag) => flag.includes("differs sharply"));
    assert.ok(timingFlagged, `expected a timing-anomaly flag, got: ${JSON.stringify(thirdQuestion.integrity.flags)}`);
    assert.ok(styleFlagged, `expected a style-shift flag, got: ${JSON.stringify(thirdQuestion.integrity.flags)}`);
  } finally {
    await server.close();
  }
});

test("recruiter org console is role-gated", async () => {
  const server = await startServer();
  const email = `console-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Plain Candidate", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const candidateAttempt = await fetch(`${server.baseUrl}/interviews/org`, { headers: { cookie } });
    assert.equal(candidateAttempt.status, 403);

    const unauthenticated = await fetch(`${server.baseUrl}/interviews/org`);
    assert.equal(unauthenticated.status, 401);
  } finally {
    await server.close();
  }
});

test("question generation respects declared interview type and reflects difficulty level", async () => {
  const server = await startServer();
  const email = `qgen-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "QGen Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    // Technical-only interviews must never surface a behavioral-category question
    for (let i = 0; i < 5; i += 1) {
      const created = await json(
        await fetch(`${server.baseUrl}/interviews`, {
          method: "POST",
          headers: { "content-type": "application/json", cookie },
          body: JSON.stringify({
            role: "Frontend Engineer",
            level: "Advanced",
            mode: "chat",
            interviewType: "Technical",
            companyStyle: "Product",
            questionCount: 1,
          }),
        }),
      );
      assert.equal(created.interview.questions[0].category, "technical");
      assert.match(created.interview.questions[0].prompt, /^Deep dive:/);
    }

    // Behavioral-only interviews must be correctly tagged as behavioral,
    // not mislabeled "technical" (the source-category tagging bug)
    const behavioralCreated = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Frontend Engineer",
          level: "Beginner",
          mode: "chat",
          interviewType: "Behavioral",
          companyStyle: "Product",
          questionCount: 1,
        }),
      }),
    );
    assert.equal(behavioralCreated.interview.questions[0].category, "behavioral");
    assert.match(behavioralCreated.interview.questions[0].prompt, /^Foundation check:/);
  } finally {
    await server.close();
  }
});

test("all questions are generated upfront at creation, not one at a time during the interview", async () => {
  const server = await startServer();
  const email = `pregenerate-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Pregen Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Intermediate",
          mode: "chat",
          interviewType: "Mixed",
          companyStyle: "Product",
          questionCount: 5,
        }),
      }),
    );

    // All 5 questions must exist immediately after creation — the candidate
    // should never wait on the AI mid-interview to see the next question.
    assert.equal(created.interview.questions.length, 5);
    for (const q of created.interview.questions) {
      assert.ok(q.prompt && q.prompt.length > 0, "every question must already have real prompt text");
    }
  } finally {
    await server.close();
  }
});

test("submitting an answer never reveals its score/feedback until the interview is ended", async () => {
  const server = await startServer();
  const email = `hidden-results-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Hidden Results Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Intermediate",
          mode: "chat",
          interviewType: "Technical",
          companyStyle: "Product",
          questionCount: 3,
        }),
      }),
    );

    // Answer all three questions back-to-back, the way a candidate actually
    // would — none of these responses should ever contain scoring data,
    // even though grading is already happening in the background for each.
    for (let i = 0; i < 3; i += 1) {
      const res = await json(
        await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
          method: "POST",
          headers: { "content-type": "application/json", cookie },
          body: JSON.stringify({ questionIndex: i, answer: `My answer to question ${i + 1}, with enough detail to be gradeable.` }),
        }),
      );
      assert.equal(res.interview.questions[i].evaluation, null, `question ${i} evaluation must stay hidden mid-interview`);
      assert.equal(res.interview.overallFeedback, null, "overall feedback must stay hidden mid-interview");
    }

    // Ending reveals everything at once, and — this is the actual fix —
    // returns promptly rather than sequentially grading each question one
    // at a time (this interview's questions were already being graded
    // concurrently in the background while being answered).
    const startedAt = Date.now();
    const ended = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}/end`, {
        method: "POST",
        headers: { cookie },
      }),
    );
    const elapsedMs = Date.now() - startedAt;

    assert.equal(ended.interview.status, "completed");
    assert.ok(elapsedMs < 5000, `ending should be fast since grading already ran in the background, took ${elapsedMs}ms`);
    for (let i = 0; i < 3; i += 1) {
      assert.ok(ended.interview.questions[i].evaluation, `question ${i} must be graded by the time the interview ends`);
      assert.ok(typeof ended.interview.questions[i].evaluation.score === "number");
    }
    assert.ok(ended.interview.overallFeedback);
    assert.ok(typeof ended.interview.overallFeedback.averageScore === "number");
  } finally {
    await server.close();
  }
});

test("doubt clarification is only available after the interview ends, and remembers the conversation", async () => {
  const server = await startServer();
  const email = `doubts-${Date.now()}@example.com`;
  const otherEmail = `other-${Date.now()}@example.com`;

  try {
    const registered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Doubts Tester", email, password: "Password123" }),
    });
    const cookie = getCookie(registered);

    const otherRegistered = await fetch(`${server.baseUrl}/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Someone Else", email: otherEmail, password: "Password123" }),
    });
    const otherCookie = getCookie(otherRegistered);

    const created = await json(
      await fetch(`${server.baseUrl}/interviews`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({
          role: "Full Stack",
          level: "Intermediate",
          mode: "chat",
          interviewType: "Technical",
          companyStyle: "Product",
          questionCount: 1,
        }),
      }),
    );

    // Can't ask doubts before the interview is even finished
    const tooEarly = await fetch(`${server.baseUrl}/interviews/${created.interview.id}/doubts`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ message: "Why did I lose points on question 1?" }),
    });
    assert.equal(tooEarly.status, 409);

    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/answer`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ questionIndex: 0, answer: "I would cache aggressively and use a CDN." }),
    });
    await fetch(`${server.baseUrl}/interviews/${created.interview.id}/end`, {
      method: "POST",
      headers: { cookie },
    });

    // A stranger can't ask doubts about someone else's interview
    const strangerAttempt = await fetch(`${server.baseUrl}/interviews/${created.interview.id}/doubts`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: otherCookie },
      body: JSON.stringify({ message: "What was the score?" }),
    });
    assert.equal(strangerAttempt.status, 403);

    // Empty message is rejected
    const empty = await fetch(`${server.baseUrl}/interviews/${created.interview.id}/doubts`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ message: "   " }),
    });
    assert.equal(empty.status, 400);

    // The owner can ask, after completion, and gets a real reply
    const firstAsk = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}/doubts`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ message: "Why did I score what I did on question 1?" }),
      }),
    );
    assert.equal(firstAsk.doubtChat.length, 2);
    assert.equal(firstAsk.doubtChat[0].role, "user");
    assert.equal(firstAsk.doubtChat[1].role, "assistant");
    assert.ok(firstAsk.doubtChat[1].text.length > 0);

    // A second question appends to (not replaces) the same conversation
    const secondAsk = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}/doubts`, {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ message: "What would a stronger answer have included?" }),
      }),
    );
    assert.equal(secondAsk.doubtChat.length, 4);

    // And it's actually persisted, visible on a fresh fetch of the interview
    const fetched = await json(
      await fetch(`${server.baseUrl}/interviews/${created.interview.id}`, { headers: { cookie } }),
    );
    assert.equal(fetched.interview.doubtChat.length, 4);
  } finally {
    await server.close();
  }
});
