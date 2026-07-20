import { focusAreaMap } from "./focusAreas.js";
import { getRoleFamily, normalizeRoleName } from "./roles.js";

const DEMO_HISTORY_KEY = "sh_demo_history";

const questionBank = {
  Frontend: [
    {
      prompt: "Explain how React rendering differs from reconciliation, and how you would spot unnecessary renders.",
      category: "technical",
      targetSkill: "React fundamentals",
    },
    {
      prompt: "Tell me about a UI bug that required you to debug state flow across multiple components.",
      category: "behavioral",
      targetSkill: "Debugging",
    },
    {
      prompt: "When would you optimize a large table with virtualization instead of memoization?",
      category: "technical",
      targetSkill: "Performance optimization",
    },
    {
      prompt: "Describe a time you improved accessibility without slowing down the product team.",
      category: "behavioral",
      targetSkill: "Accessibility",
    },
  ],
  Backend: [
    {
      prompt: "How would you design a retry-safe webhook handler for a payment provider?",
      category: "technical",
      targetSkill: "API design",
    },
    {
      prompt: "Explain one production incident you would diagnose using logs, traces, and metrics together.",
      category: "technical",
      targetSkill: "Observability",
    },
    {
      prompt: "Tell me about a time you simplified an API contract to reduce downstream bugs.",
      category: "behavioral",
      targetSkill: "Pragmatism",
    },
    {
      prompt: "How do you choose between caching, indexing, and denormalization?",
      category: "technical",
      targetSkill: "Databases",
    },
  ],
  "Full Stack": [
    {
      prompt: "Walk me through how you would build a feature that touches React UI, Express API design, and MongoDB storage.",
      category: "technical",
      targetSkill: "System design",
    },
    {
      prompt: "How would you secure JWT authentication across a SPA and API without making the UX painful?",
      category: "technical",
      targetSkill: "Security",
    },
    {
      prompt: "Tell me about a tradeoff you made between frontend polish and backend delivery speed.",
      category: "behavioral",
      targetSkill: "Product thinking",
    },
    {
      prompt: "Describe one optimization you would make if a dashboard became slow after adoption increased.",
      category: "technical",
      targetSkill: "Performance optimization",
    },
  ],
};

const roleFamilyQuestionBank = {
  software: [
    {
      prompt: "How would you design, implement, and safely ship a feature that touches multiple systems or layers?",
      category: "technical",
      targetSkill: "Software engineering",
    },
    {
      prompt: "Tell me about a time you made a technical decision under uncertainty and how you defended it.",
      category: "behavioral",
      targetSkill: "Decision making",
    },
  ],
  product: [
    {
      prompt: "How would you decide whether a product opportunity is worth building when user pain, engineering cost, and business value point in different directions?",
      category: "technical",
      targetSkill: "Product strategy",
    },
    {
      prompt: "Tell me about a time you pushed back on a feature request because it was not the right product decision.",
      category: "behavioral",
      targetSkill: "Stakeholder management",
    },
  ],
  program: [
    {
      prompt: "How would you drive a cross-functional program with technical risk, shifting dependencies, and an immovable launch date?",
      category: "technical",
      targetSkill: "Program execution",
    },
    {
      prompt: "Describe a time you recovered a program that was going off track.",
      category: "behavioral",
      targetSkill: "Delivery recovery",
    },
  ],
  "data-engineering": [
    {
      prompt: "How would you design a data pipeline that handles schema evolution, late-arriving data, and downstream reliability?",
      category: "technical",
      targetSkill: "Data engineering",
    },
    {
      prompt: "Tell me about a time poor data quality created a business problem and how you fixed the root cause.",
      category: "behavioral",
      targetSkill: "Data quality ownership",
    },
  ],
  "data-science": [
    {
      prompt: "How would you decide whether an observed experiment result is trustworthy enough to drive product or business change?",
      category: "technical",
      targetSkill: "Statistical reasoning",
    },
    {
      prompt: "Describe a time your analysis changed a high-stakes decision.",
      category: "behavioral",
      targetSkill: "Analytical influence",
    },
  ],
  "ml-engineering": [
    {
      prompt: "How would you productionize a machine learning system so monitoring, rollback, and reliability are covered?",
      category: "technical",
      targetSkill: "ML systems",
    },
    {
      prompt: "Tell me about a time you had to trade model quality against cost or latency.",
      category: "behavioral",
      targetSkill: "ML tradeoff judgment",
    },
  ],
  analytics: [
    {
      prompt: "How would you define a metric set that distinguishes healthy growth from vanity metrics?",
      category: "technical",
      targetSkill: "Business analytics",
    },
    {
      prompt: "Describe a time you found an insight others missed and turned it into action.",
      category: "behavioral",
      targetSkill: "Insight communication",
    },
  ],
  "security-engineering": [
    {
      prompt: "How would you design secure controls for a new system without blocking engineering velocity completely?",
      category: "technical",
      targetSkill: "Security engineering",
    },
    {
      prompt: "Tell me about a time you influenced a team to accept a more secure but less convenient implementation.",
      category: "behavioral",
      targetSkill: "Security influence",
    },
  ],
  "security-analysis": [
    {
      prompt: "How would you triage a suspicious security event when the first alert is noisy or incomplete?",
      category: "technical",
      targetSkill: "Security analysis",
    },
    {
      prompt: "Describe a time you had to communicate risk clearly during a live investigation.",
      category: "behavioral",
      targetSkill: "Security communication",
    },
  ],
  "offensive-security": [
    {
      prompt: "How would you assess the real business impact of a discovered vulnerability instead of stopping at exploitability alone?",
      category: "technical",
      targetSkill: "Offensive security",
    },
    {
      prompt: "Tell me about a finding that required nuanced communication to land correctly.",
      category: "behavioral",
      targetSkill: "Finding communication",
    },
  ],
  grc: [
    {
      prompt: "How would you translate business or regulatory requirements into controls teams can actually implement and maintain?",
      category: "technical",
      targetSkill: "Governance and compliance",
    },
    {
      prompt: "Describe a time you balanced compliance rigor with delivery reality.",
      category: "behavioral",
      targetSkill: "Compliance pragmatism",
    },
  ],
  iam: [
    {
      prompt: "How would you design an identity and access model that scales across teams and environments?",
      category: "technical",
      targetSkill: "Identity and access management",
    },
    {
      prompt: "Tell me about a time you found a dangerous access-control gap and got it fixed.",
      category: "behavioral",
      targetSkill: "Access risk ownership",
    },
  ],
  cti: [
    {
      prompt: "How would you decide whether a new threat intelligence signal should change defensive priorities or simply be monitored?",
      category: "technical",
      targetSkill: "Threat intelligence",
    },
    {
      prompt: "Describe a time your intelligence assessment changed a team's response to risk.",
      category: "behavioral",
      targetSkill: "Intelligence impact",
    },
  ],
  design: [
    {
      prompt: "How would you balance UX quality, delivery constraints, and measurable outcomes in a design decision?",
      category: "technical",
      targetSkill: "Design strategy",
    },
    {
      prompt: "Tell me about a design decision you defended with user evidence.",
      category: "behavioral",
      targetSkill: "Design advocacy",
    },
  ],
  "design-management": [
    {
      prompt: "How would you raise design quality across a team while still keeping delivery moving?",
      category: "technical",
      targetSkill: "Design leadership",
    },
    {
      prompt: "Describe a time you coached a designer through a difficult cross-functional situation.",
      category: "behavioral",
      targetSkill: "People management",
    },
  ],
  research: [
    {
      prompt: "How would you choose the right research method when time is limited but the decision is high impact?",
      category: "technical",
      targetSkill: "Research methodology",
    },
    {
      prompt: "Tell me about a time your research changed product direction.",
      category: "behavioral",
      targetSkill: "Research influence",
    },
  ],
  marketing: [
    {
      prompt: "How would you diagnose whether a launch underperformed because of messaging, targeting, channel mix, or product readiness?",
      category: "technical",
      targetSkill: "Marketing strategy",
    },
    {
      prompt: "Describe a campaign or launch that did not land as expected and what you changed after learning from it.",
      category: "behavioral",
      targetSkill: "Marketing iteration",
    },
  ],
  "business-strategy": [
    {
      prompt: "How would you evaluate an operational bottleneck to decide whether the right fix is process, systems, hiring, or reprioritization?",
      category: "technical",
      targetSkill: "Business strategy",
    },
    {
      prompt: "Tell me about a time you simplified a messy operational problem into a clear recommendation.",
      category: "behavioral",
      targetSkill: "Structured problem solving",
    },
  ],
  "business-analysis": [
    {
      prompt: "How would you turn ambiguous stakeholder requests into requirements that engineering or operations teams can execute?",
      category: "technical",
      targetSkill: "Requirements analysis",
    },
    {
      prompt: "Describe a time you aligned conflicting stakeholder expectations while clarifying scope.",
      category: "behavioral",
      targetSkill: "Stakeholder alignment",
    },
  ],
  "finance-strategy": [
    {
      prompt: "How would you evaluate whether a strategic initiative makes sense when revenue upside, execution cost, and risk point in different directions?",
      category: "technical",
      targetSkill: "Strategic finance",
    },
    {
      prompt: "Tell me about a time you changed a plan because the economics no longer supported it.",
      category: "behavioral",
      targetSkill: "Strategic judgment",
    },
  ],
  "strategy-operations": [
    {
      prompt: "How would you create leverage for an executive team when there are too many initiatives and not enough clarity on priorities?",
      category: "technical",
      targetSkill: "Strategic execution",
    },
    {
      prompt: "Describe a time you turned executive ambiguity into a clear plan with aligned owners.",
      category: "behavioral",
      targetSkill: "Chief of staff execution",
    },
  ],
  "business-development": [
    {
      prompt: "How would you evaluate whether a partnership opportunity is strategically attractive instead of just superficially exciting?",
      category: "technical",
      targetSkill: "Partnership strategy",
    },
    {
      prompt: "Tell me about a partnership or commercial opportunity you pursued and how you influenced the internal decision.",
      category: "behavioral",
      targetSkill: "Deal influence",
    },
  ],
  consulting: [
    {
      prompt: "How would you structure a recommendation when the problem is broad, the data is incomplete, and stakeholders disagree on the goal?",
      category: "technical",
      targetSkill: "Structured consulting",
    },
    {
      prompt: "Describe a time you had to win trust quickly in a high-pressure client environment.",
      category: "behavioral",
      targetSkill: "Client management",
    },
  ],
  "customer-success": [
    {
      prompt: "How would you diagnose why an important customer is not seeing value even when the product is technically working?",
      category: "technical",
      targetSkill: "Customer success strategy",
    },
    {
      prompt: "Tell me about a time you saved a difficult customer relationship.",
      category: "behavioral",
      targetSkill: "Retention execution",
    },
  ],
  "account-management": [
    {
      prompt: "How would you balance customer advocacy, revenue goals, and delivery constraints in a complex account?",
      category: "technical",
      targetSkill: "Account strategy",
    },
    {
      prompt: "Describe a time you expanded an account by solving a deeper customer problem.",
      category: "behavioral",
      targetSkill: "Relationship growth",
    },
  ],
  sales: [
    {
      prompt: "How would you decide whether a deal is genuinely qualified or just consuming pipeline attention?",
      category: "technical",
      targetSkill: "Sales qualification",
    },
    {
      prompt: "Tell me about a tough deal or objection you turned around.",
      category: "behavioral",
      targetSkill: "Closing execution",
    },
  ],
  recruiting: [
    {
      prompt: "How would you improve a hiring funnel that has strong top-of-funnel volume but weak close rates for the right candidates?",
      category: "technical",
      targetSkill: "Recruiting strategy",
    },
    {
      prompt: "Describe a time you aligned a difficult hiring team around a better process or candidate decision.",
      category: "behavioral",
      targetSkill: "Recruiting influence",
    },
  ],
  investing: [
    {
      prompt: "How would you evaluate an investment opportunity when the market narrative is strong but the underlying fundamentals are mixed?",
      category: "technical",
      targetSkill: "Investment judgment",
    },
    {
      prompt: "Tell me about a decision where you changed your view because the evidence no longer supported the thesis.",
      category: "behavioral",
      targetSkill: "Investment discipline",
    },
  ],
  quant: [
    {
      prompt: "How would you validate whether a trading or quantitative signal is robust rather than just fitting historical noise?",
      category: "technical",
      targetSkill: "Quantitative rigor",
    },
    {
      prompt: "Describe a time you rejected or revised a quantitative idea because the evidence was not strong enough.",
      category: "behavioral",
      targetSkill: "Research discipline",
    },
  ],
  architecture: [
    {
      prompt: "How would you design a solution for a client with conflicting constraints around scale, cost, compliance, and delivery speed?",
      category: "technical",
      targetSkill: "Solution architecture",
    },
    {
      prompt: "Tell me about a time you had to simplify a solution because the ideal architecture was not practical.",
      category: "behavioral",
      targetSkill: "Architectural pragmatism",
    },
  ],
  "engineering-management": [
    {
      prompt: "How would you improve team execution when delivery quality, speed, and morale are all slipping at the same time?",
      category: "technical",
      targetSkill: "Engineering leadership",
    },
    {
      prompt: "Describe a time you raised the engineering bar while keeping the team engaged.",
      category: "behavioral",
      targetSkill: "People leadership",
    },
  ],
  qa: [
    {
      prompt: "How would you design a testing strategy that improves release confidence without creating a brittle, slow pipeline?",
      category: "technical",
      targetSkill: "Quality engineering",
    },
    {
      prompt: "Tell me about a time you found a high-impact quality gap before customers did.",
      category: "behavioral",
      targetSkill: "Quality ownership",
    },
  ],
  sre: [
    {
      prompt: "How would you reduce incident frequency without just adding more alerts and operational toil?",
      category: "technical",
      targetSkill: "Reliability engineering",
    },
    {
      prompt: "Describe a time you improved a service's reliability in a way that changed how the team operated.",
      category: "behavioral",
      targetSkill: "Operational influence",
    },
  ],
  hardware: [
    {
      prompt: "How would you reason about tradeoffs between performance, manufacturability, reliability, and cost in a hardware product?",
      category: "technical",
      targetSkill: "Hardware design",
    },
    {
      prompt: "Tell me about a time you made a hard tradeoff in a hardware project and how you defended it.",
      category: "behavioral",
      targetSkill: "Hardware judgment",
    },
  ],
};

const focusAreaQuestionBank = {
  "Data Structures & Algorithms": [
    {
      prompt: "How would you choose between a hash map, heap, and balanced tree for a problem with frequent inserts and fast top-k queries?",
      category: "technical",
      targetSkill: "Data Structures & Algorithms",
    },
    {
      prompt: "Walk through a dynamic programming problem you have solved and explain how you identified the state transition.",
      category: "technical",
      targetSkill: "Dynamic Programming",
    },
    {
      prompt: "Tell me about a time you got stuck on an algorithmic problem and how you changed your approach to make progress.",
      category: "behavioral",
      targetSkill: "Problem solving",
    },
  ],
  "System Design": [
    {
      prompt: "How would you design a service that handles sudden traffic spikes while keeping latency predictable and costs under control?",
      category: "technical",
      targetSkill: "System Design",
    },
    {
      prompt: "When would you choose a queue-based asynchronous workflow over a synchronous request-response design?",
      category: "technical",
      targetSkill: "Distributed systems",
    },
    {
      prompt: "Describe a time you had to simplify a system design because the original architecture was too expensive or risky to operate.",
      category: "behavioral",
      targetSkill: "Architecture tradeoffs",
    },
  ],
  "Operating Systems": [
    {
      prompt: "How would you explain the difference between processes, threads, and async tasks in a system that handles many concurrent requests?",
      category: "technical",
      targetSkill: "Operating Systems",
    },
    {
      prompt: "A service is slowing down under concurrency. How would you reason about scheduling, locking, and memory pressure to diagnose it?",
      category: "technical",
      targetSkill: "Concurrency",
    },
    {
      prompt: "Tell me about a time understanding concurrency or process behavior changed your debugging approach.",
      category: "behavioral",
      targetSkill: "Systems debugging",
    },
  ],
  Cybersecurity: [
    {
      prompt: "How would you secure a public API that uses JWT auth and is seeing suspicious traffic patterns?",
      category: "technical",
      targetSkill: "API Security",
    },
    {
      prompt: "What protections would you put in place to reduce XSS, CSRF, and injection risk in a modern web application?",
      category: "technical",
      targetSkill: "Secure coding",
    },
    {
      prompt: "Tell me about a time you pushed for a more secure implementation even though it added delivery complexity.",
      category: "behavioral",
      targetSkill: "Security ownership",
    },
  ],
  "Computer Networks": [
    {
      prompt: "A service is intermittently timing out between regions. How would you use DNS, TCP, and load balancer knowledge to debug it?",
      category: "technical",
      targetSkill: "Computer Networks",
    },
    {
      prompt: "Explain how HTTP, TLS, DNS, and a load balancer work together when a user opens your application in the browser.",
      category: "technical",
      targetSkill: "Network fundamentals",
    },
    {
      prompt: "Describe a debugging situation where understanding the network path changed your diagnosis or fix.",
      category: "behavioral",
      targetSkill: "Network debugging",
    },
  ],
  "Artificial Intelligence / Machine Learning": [
    {
      prompt: "How would you evaluate whether an ML model is good enough for production if accuracy alone is misleading?",
      category: "technical",
      targetSkill: "Model evaluation",
    },
    {
      prompt: "What tradeoffs would you consider when adding an LLM feature to a product that needs low latency, cost control, and safe outputs?",
      category: "technical",
      targetSkill: "LLM concepts",
    },
    {
      prompt: "Tell me about a time you had to explain an AI or ML tradeoff to a non-technical stakeholder.",
      category: "behavioral",
      targetSkill: "AI communication",
    },
  ],
  Databases: [
    {
      prompt: "How would you diagnose a database-backed endpoint that became slow after the dataset grew 10x?",
      category: "technical",
      targetSkill: "Database optimization",
    },
    {
      prompt: "When would you choose replication, sharding, or caching first to scale a data-heavy service?",
      category: "technical",
      targetSkill: "Databases",
    },
    {
      prompt: "Describe a time you had to change a schema or query strategy to remove a production bottleneck.",
      category: "behavioral",
      targetSkill: "Database pragmatism",
    },
  ],
  "Frontend Engineering": [
    {
      prompt: "How would you structure a React UI so it stays responsive under heavy state updates and frequent API refreshes?",
      category: "technical",
      targetSkill: "Frontend architecture",
    },
    {
      prompt: "What tradeoffs would make you choose local state, context, or an external store for a growing frontend feature?",
      category: "technical",
      targetSkill: "State management",
    },
    {
      prompt: "Tell me about a time you defended accessibility or responsive design work that others saw as optional.",
      category: "behavioral",
      targetSkill: "Frontend advocacy",
    },
  ],
  "Backend Engineering": [
    {
      prompt: "How would you design a backend service to fail gracefully when a downstream dependency becomes slow or unavailable?",
      category: "technical",
      targetSkill: "Backend reliability",
    },
    {
      prompt: "What middleware, validation, and observability patterns would you standardize in a Node.js API platform?",
      category: "technical",
      targetSkill: "Backend engineering",
    },
    {
      prompt: "Describe a time you had to improve backend reliability without rewriting the entire service.",
      category: "behavioral",
      targetSkill: "Operational ownership",
    },
  ],
  Debugging: [
    {
      prompt: "A bug appears only in production and logs are noisy. How would you narrow the search space and confirm the root cause quickly?",
      category: "technical",
      targetSkill: "Debugging",
    },
    {
      prompt: "How do you approach a memory leak or performance regression when the issue spans multiple services or components?",
      category: "technical",
      targetSkill: "Problem solving",
    },
    {
      prompt: "Tell me about a difficult debugging incident and how you kept the investigation structured under pressure.",
      category: "behavioral",
      targetSkill: "Incident debugging",
    },
  ],
  Performance: [
    {
      prompt: "How would you decide whether to optimize the frontend, backend, database, or caching layer first in a slow product flow?",
      category: "technical",
      targetSkill: "Performance engineering",
    },
    {
      prompt: "What signals would you use to prove that a performance optimization actually improved user experience under load?",
      category: "technical",
      targetSkill: "Performance measurement",
    },
    {
      prompt: "Describe a time you had to push back on a feature because the performance cost was too high.",
      category: "behavioral",
      targetSkill: "Performance judgment",
    },
  ],
  Behavioral: [
    {
      prompt: "Tell me about a time you handled conflict on a team while still delivering the project successfully.",
      category: "behavioral",
      targetSkill: "Teamwork",
    },
    {
      prompt: "Describe a failure or missed expectation and what you changed afterward.",
      category: "behavioral",
      targetSkill: "Learning mindset",
    },
  ],
  "DevOps / Deployment": [
    {
      prompt: "How would you design a safe CI/CD pipeline for a service that cannot afford a broken deployment during peak traffic?",
      category: "technical",
      targetSkill: "Deployment strategy",
    },
    {
      prompt: "What monitoring and rollback signals would you rely on during a risky production release?",
      category: "technical",
      targetSkill: "Operations",
    },
    {
      prompt: "Tell me about a time a deployment went wrong and how you handled communication, rollback, and follow-up.",
      category: "behavioral",
      targetSkill: "Release ownership",
    },
  ],
};

function safeLocalStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
}

function readHistory() {
  const storage = safeLocalStorage();
  if (!storage) {
    return [];
  }

  const raw = storage.getItem(DEMO_HISTORY_KEY);
  if (!raw) {
    return [];
  }

  try {
    return JSON.parse(raw);
  } catch (_error) {
    return [];
  }
}

function writeHistory(history) {
  const storage = safeLocalStorage();
  if (!storage) {
    return;
  }

  storage.setItem(DEMO_HISTORY_KEY, JSON.stringify(history));
}

function buildCategoryPlan(interviewType, count) {
  if (interviewType === "Technical") {
    return Array.from({ length: count }, () => "technical");
  }

  if (interviewType === "Behavioral") {
    return Array.from({ length: count }, () => "behavioral");
  }

  return Array.from({ length: count }, (_, index) =>
    index % 2 === 0 ? "technical" : "behavioral",
  );
}

function buildPersonalizedQuestion(config) {
  const contextSource = (config.jobDescription || config.resumeHighlights || "").trim();

  if (!contextSource) {
    return null;
  }

  const contextPreview = contextSource.replace(/\s+/g, " ").slice(0, 180);
  const category = config.interviewType === "Technical" ? "technical" : "behavioral";

  return {
    prompt:
      category === "technical"
        ? `The role context highlights: "${contextPreview}". Walk through the project or system from your background that best matches it, including the tradeoffs you would defend.`
        : `The role context highlights: "${contextPreview}". Tell me about the experience from your background that best proves you are ready for this role, and explain the impact you drove.`,
    category,
    targetSkill: "Role alignment",
    selectionReason:
      "Chosen first to anchor the session in your strongest resume or job-description context instead of starting with a generic prompt.",
    personalizationSignals: [
      config.jobDescription ? "job description" : null,
      config.resumeHighlights ? "resume highlights" : null,
    ].filter(Boolean),
  };
}

function enrichQuestion(question, config, sourceLabel) {
  const matchingFocusArea = (config.focusAreas || []).find((focusArea) => {
    const normalized = focusAreaMap[focusArea]?.name || focusArea;
    return (
      normalized === question.targetSkill ||
      question.prompt.toLowerCase().includes(normalized.toLowerCase())
    );
  });

  return {
    ...question,
    selectionReason:
      question.selectionReason ||
      `Chosen from the ${sourceLabel} to test ${question.targetSkill.toLowerCase()} in this ${config.level.toLowerCase()} ${config.role.toLowerCase()} interview.`,
    personalizationSignals:
      question.personalizationSignals?.length
        ? question.personalizationSignals
        : [
            config.role,
            config.interviewType,
            matchingFocusArea || null,
            config.companyStyle ? `${config.companyStyle} style` : null,
            config.interviewerStyle ? `${config.interviewerStyle} interviewer` : null,
            config.resumeHighlights ? "resume highlights" : null,
            config.jobDescription ? "job description" : null,
          ].filter(Boolean),
  };
}

function clampScore(value, fallback = 5) {
  const numericValue = Number(value);

  if (Number.isNaN(numericValue)) {
    return fallback;
  }

  return Math.max(1, Math.min(10, Math.round(numericValue)));
}

function buildBreakdown(question, rubric, signals) {
  if (question.category === "behavioral") {
    return [
      {
        label: "Context",
        score: clampScore((rubric.structure + (signals.hasSituation ? 1 : 0)) / 1.5, rubric.structure),
        reason: signals.hasSituation
          ? "The story included enough context to understand the scenario."
          : "The answer needed a clearer setup.",
      },
      {
        label: "Ownership",
        score: clampScore((rubric.accuracy + (signals.hasAction ? 1 : 0)) / 1.5, rubric.accuracy),
        reason: signals.hasAction
          ? "Your role and actions were visible."
          : "Your direct contribution was not clear enough.",
      },
      {
        label: "Impact",
        score: clampScore((rubric.impact + (signals.hasResult ? 1 : 0)) / 1.5, rubric.impact),
        reason: signals.hasResult
          ? "The answer ended with an outcome."
          : "The answer needed a clearer result.",
      },
      {
        label: "Communication",
        score: rubric.communication,
        reason: signals.words.length >= 30
          ? "The story was readable and mostly structured."
          : "The answer was too brief to communicate cleanly.",
      },
    ];
  }

  return [
    {
      label: "Problem Understanding",
      score: clampScore((rubric.accuracy + (signals.overlap > 0 ? 1 : 0)) / 1.5, rubric.accuracy),
      reason: signals.overlap > 0
        ? "The response addressed the core prompt."
        : "The response needed stronger alignment with the actual question.",
    },
    {
      label: "Approach",
      score: rubric.structure,
      reason: signals.sentenceCount >= 3
        ? "The approach was understandable."
        : "The answer needed a clearer step-by-step approach.",
    },
    {
      label: "Optimization",
      score: clampScore((rubric.impact + (signals.hasTradeoff ? 1 : 0)) / 1.5, rubric.impact),
      reason: signals.hasTradeoff
        ? "The answer considered tradeoffs or constraints."
        : "The answer needed more discussion of tradeoffs or edge cases.",
    },
    {
      label: "Communication",
      score: rubric.communication,
      reason: signals.words.length >= 30
        ? "The explanation had enough detail to be understandable."
        : "The explanation was too short to be persuasive.",
    },
  ];
}

function buildVerdict(score, confidence) {
  const combined = ((score || 0) * 0.75) + ((confidence || score || 0) * 0.25);

  if (combined >= 8.8) {
    return "Strong hire";
  }

  if (combined >= 7.3) {
    return "Hire";
  }

  if (combined >= 6.2) {
    return "Leaning hire";
  }

  if (combined >= 5) {
    return "Leaning no hire";
  }

  return "No hire";
}

function scoreAnswer(answer, question) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const promptTokens = question.prompt.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const answerTokens = answer.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  const overlap = promptTokens.filter((token) => token.length > 5 && answerTokens.includes(token)).length;
  const isBehavioral = question.category === "behavioral";
  const sentenceCount = answer
    .split(/[.!?]+/)
    .map((segment) => segment.trim())
    .filter(Boolean).length;
  const hasMetric = /\b\d+(\.\d+)?(%|ms|s|x)?\b/.test(answer);
  const hasTradeoff = /\btradeoff|versus|vs\b|instead of|because|constraint|balance\b/i.test(answer);
  const hasResult =
    /\bresult|impact|improved|reduced|increased|saved|delivered|launched|resolved\b/i.test(
      answer,
    );
  const hasSituation = /\bwhen|during|while|context|situation|project\b/i.test(answer);
  const hasAction =
    /\bI\b.*\b(designed|implemented|led|fixed|built|created|changed|reworked|debugged)\b/i.test(
      answer,
    );
  const matchedSignals = [...new Set(
    promptTokens.filter((token) => token.length > 5 && answerTokens.includes(token)),
  )].slice(0, 5);
  const rubric = {
    accuracy: clampScore(4 + Math.min(overlap, 3) + (hasTradeoff ? 1 : 0) + (words.length > 45 ? 1 : 0)),
    structure: clampScore(
      isBehavioral
        ? 3 + (hasSituation ? 2 : 0) + (hasAction ? 2 : 0) + (hasResult ? 2 : 0)
        : 4 + (sentenceCount >= 3 ? 2 : 0) + (hasTradeoff ? 2 : 0),
    ),
    communication: clampScore(
      4 + (words.length >= 30 && words.length <= 180 ? 3 : 1) + (sentenceCount >= 2 ? 1 : 0),
    ),
    impact: clampScore(3 + (hasMetric ? 3 : 0) + (hasResult ? 2 : 0) + (hasTradeoff ? 1 : 0)),
  };
  const score = clampScore(
    (rubric.accuracy + rubric.structure + rubric.communication + rubric.impact) / 4,
    5,
  );
  const confidence = clampScore(
    4 + (words.length >= 35 ? 2 : 0) + (overlap > 0 ? 1 : 0) + (hasTradeoff ? 1 : 0),
    5,
  );
  const breakdown = buildBreakdown(question, rubric, {
    overlap,
    words,
    sentenceCount,
    hasTradeoff,
    hasSituation,
    hasAction,
    hasResult,
  });

  return {
    rubric,
    breakdown,
    score,
    confidence,
    scoreSummary: isBehavioral
      ? "The answer was scored on story structure, ownership, clarity, and demonstrated impact."
      : "The answer was scored on correctness, structure, communication clarity, and engineering impact.",
    verdict: buildVerdict(score, confidence),
    strengths: [
      words.length > 40
        ? "Answer has enough detail to show practical experience."
        : "Response stays mostly aligned to the prompt.",
      isBehavioral
        ? "Attempts to ground the answer in a real situation instead of staying generic."
        : overlap > 0
          ? `Touches the language of ${question.targetSkill.toLowerCase()}.`
          : "Attempts to connect the answer to implementation choices.",
    ],
    weaknesses: [
      words.length < 40
        ? "Needs more depth, tradeoffs, and production detail."
        : isBehavioral
          ? "Could follow STAR more clearly with situation, action, and measurable result."
          : "Could be structured more clearly with problem, action, and outcome.",
      "Impact is not quantified strongly enough.",
    ],
    improvements: [
      isBehavioral
        ? "Use STAR: set the context, explain your action, and end with the result."
        : "Lead with the core concept, then give one tradeoff and one production example.",
      "End with measurable impact or a concrete result.",
    ],
    evidenceUsed: [
      overlap > 0 ? `Referenced prompt-aligned concepts tied to ${question.targetSkill.toLowerCase()}.` : null,
      hasTradeoff ? "Included an explicit tradeoff or constraint discussion." : null,
      hasMetric ? "Used a measurable signal such as latency, percentage, scale, or another numeric result." : null,
      hasResult ? "Closed with an outcome or result signal." : null,
      isBehavioral && hasAction ? "Showed personal ownership through clear action language." : null,
    ].filter(Boolean),
    matchedSignals,
    missingSignals: [
      !hasTradeoff ? "No explicit tradeoff, constraint, or downside analysis was included." : null,
      !hasMetric ? "No measurable outcome or quantitative evidence was provided." : null,
      isBehavioral && !hasSituation ? "Behavioral answer lacks clear context or setup." : null,
      isBehavioral && !hasResult ? "Behavioral answer does not end with a clear result." : null,
      !isBehavioral && sentenceCount < 3
        ? "Technical answer needs a clearer structure: approach, tradeoff, and example."
        : null,
    ].filter(Boolean),
    idealAnswerSnippet:
      isBehavioral
        ? "A strong answer uses a compact STAR structure and closes with a measurable result."
        : "A strong answer shows technical reasoning, one tradeoff, and the outcome of the decision.",
    followUp: isBehavioral
      ? "What did you learn from that situation, and how would you handle it differently now?"
      : `What would change in your answer if the scale or constraints doubled for this ${question.category} scenario?`,
  };
}

function buildOverallFeedback(questions, context) {
  const completed = questions.filter((question) => question.evaluation);
  const totalScore = completed.reduce((sum, item) => sum + item.evaluation.score, 0);
  const averageScore = completed.length ? Number((totalScore / completed.length).toFixed(1)) : 0;
  const rubricKeys = [
    { key: "accuracy", label: "Accuracy" },
    { key: "structure", label: "Structure" },
    { key: "communication", label: "Communication" },
    { key: "impact", label: "Impact" },
  ];

  const radarMap = completed.reduce((accumulator, question) => {
    const skill = question.targetSkill;
    accumulator[skill] ??= { total: 0, count: 0 };
    accumulator[skill].total += question.evaluation.score;
    accumulator[skill].count += 1;
    return accumulator;
  }, {});

  const radar = Object.entries(radarMap).map(([skill, value]) => ({
    skill,
    score: Number((value.total / value.count).toFixed(1)),
  }));

  const strongestAreas = [...radar]
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map((entry) => entry.skill);
  const improvementAreas = [...radar]
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map((entry) => entry.skill);
  const rubricAverages = rubricKeys.map(({ key, label }) => {
    const totalForKey = completed.reduce(
      (sum, question) => sum + (question.evaluation?.rubric?.[key] || question.evaluation?.score || 0),
      0,
    );

    return {
      key,
      label,
      score: completed.length ? Number((totalForKey / completed.length).toFixed(1)) : 0,
    };
  });
  const weakestRubric = [...rubricAverages].sort((left, right) => left.score - right.score)[0];
  const weakestQuestions = [...completed]
    .sort((left, right) => (left.evaluation?.score || 0) - (right.evaluation?.score || 0))
    .slice(0, 2)
    .map((question) => ({
      prompt: question.prompt,
      targetSkill: question.targetSkill,
      score: question.evaluation?.score || 0,
      reason:
        question.evaluation?.missingSignals?.[0] ||
        question.evaluation?.improvements?.[0] ||
        "Needs a clearer retry with stronger evidence.",
    }));
  const recommendedFocusAreas = [...new Set(improvementAreas)].slice(0, 3);

  return {
    totalScore,
    averageScore,
    strongestAreas,
    improvementAreas,
    rubricAverages,
    weakestQuestions,
    recommendedFocusAreas,
    overallVerdict:
      averageScore >= 8.5
        ? "Strong hire"
        : averageScore >= 7.2
          ? "Hire"
          : averageScore >= 6
            ? "Leaning hire"
            : averageScore >= 5
              ? "Leaning no hire"
              : "No hire",
    hiringSignal:
      averageScore >= 8
        ? "Strong hire signal"
        : averageScore >= 6.5
          ? "Promising with gaps"
          : "Needs more repetition and clarity",
    summary: `Your ${context.level.toLowerCase()} ${context.role.toLowerCase()} run showed the best signal in ${strongestAreas.join(", ") || "general fundamentals"}, and the main improvement area in ${improvementAreas.join(", ") || "answer depth"}.`,
    recommendedPlan: [
      "Practice 2-minute answers that end with measurable impact.",
      "Add one tradeoff and one edge case to every technical response.",
      `Revisit ${improvementAreas[0] || "your weakest skill"} with deliberate drills this week.`,
      `Raise ${weakestRubric?.label?.toLowerCase() || "communication"} by ending answers with a concise result.`,
    ],
    learningLoop: {
      nextFocus: recommendedFocusAreas[0] || improvementAreas[0] || context.role,
      nextInterviewBlueprint: {
        interviewType: improvementAreas.some((item) => /communication|behavior/i.test(item))
          ? "Behavioral"
          : "Technical",
        level: averageScore >= 8 ? context.level : "Intermediate",
        focusAreas: recommendedFocusAreas,
      },
      studyPrompts: [
        "Redo the weakest answer and finish with one measurable outcome.",
        `Practice one stronger tradeoff explanation for ${improvementAreas[0] || "your weakest area"}.`,
        `Prepare one deeper follow-up defense for ${weakestQuestions[0]?.targetSkill || "the lowest-scoring topic"}.`,
      ],
    },
    benchmark: {
      readinessBand:
        averageScore >= 8.5
          ? "Standout"
          : averageScore >= 7
            ? "Strong"
            : averageScore >= 5.5
              ? "Developing"
              : "Needs work",
      priorAverage: null,
      delta: null,
      trendLabel: "Demo-mode baseline",
      calibrationNote:
        "Demo benchmark uses the platform rubric only. It is not a percentile against other candidates.",
    },
    transparency: {
      questionSelection:
        "Questions are chosen from role, interview type, focus areas, company style, and any resume or job-description context provided.",
      scoring:
        "Scores combine rubric dimensions for accuracy, structure, communication, and impact rather than a single opaque grade.",
      fallbackBehavior:
        "If the live AI provider fails, the platform switches to deterministic question and evaluation logic instead of breaking the session.",
    },
    radar,
  };
}

function pickQuestions(config) {
  const normalizedRole = normalizeRoleName(config.role);
  const bank =
    questionBank[normalizedRole] ||
    roleFamilyQuestionBank[getRoleFamily(normalizedRole)] ||
    roleFamilyQuestionBank.software;
  const total = Math.max(3, Math.min(config.questionCount || 5, 8));
  const plan = buildCategoryPlan(config.interviewType || "Mixed", total);
  const focusQuestions = (config.focusAreas || []).flatMap((focusArea) => {
    const mappedFocusArea = focusAreaMap[focusArea]?.name || focusArea;
    return focusAreaQuestionBank[mappedFocusArea] || [];
  });
  const buckets = {
    technical: [
      ...focusQuestions.filter((question) => question.category === "technical"),
      ...bank.filter((question) => question.category === "technical"),
    ],
    behavioral: [
      ...focusQuestions.filter((question) => question.category === "behavioral"),
      ...bank.filter((question) => question.category === "behavioral"),
    ],
  };
  const selected = [];
  const personalized = buildPersonalizedQuestion(config);

  if (personalized) {
    selected.push(personalized);
  }

  for (const preferredCategory of plan) {
    if (selected.length >= total) {
      break;
    }

    const nextQuestion =
      buckets[preferredCategory].shift() ||
      buckets[preferredCategory === "technical" ? "behavioral" : "technical"].shift();

    if (nextQuestion) {
      selected.push(nextQuestion);
    }
  }

  const leftovers = [...buckets.technical, ...buckets.behavioral];

  while (selected.length < total && leftovers.length) {
    selected.push(leftovers.shift());
  }

  return selected.slice(0, total).map((question) => ({
    ...enrichQuestion(
      question,
      config,
      focusQuestions.length ? "focus-area fallback bank" : "role fallback bank",
    ),
    difficulty: config.level,
    answerText: "",
    evaluation: null,
    followUp: "",
    followUpResponse: "",
    followUpEvaluation: null,
  }));
}

function seedHistoryIfNeeded() {
  const existing = readHistory();

  if (existing.length) {
    return existing;
  }

  const seeded = [
    {
      id: "demo-seeded-1",
      role: "Full Stack",
      level: "Intermediate",
      mode: "chat",
      interviewType: "Mixed",
      companyStyle: "Product",
      interviewerStyle: "Balanced",
      focusAreas: ["System Design", "Security"],
      resumeHighlights: "",
      jobDescription: "",
      durationMinutes: 18,
      status: "completed",
      startedAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 3 + 1000 * 60 * 17).toISOString(),
      createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
      updatedAt: new Date(Date.now() - 86400000 * 3 + 1000 * 60 * 17).toISOString(),
      questions: [
        {
          prompt: "Walk me through shipping a feature across React, Express, and MongoDB.",
          category: "technical",
          targetSkill: "System design",
          difficulty: "Intermediate",
          answerText: "I would start with the API contract...",
          evaluation: {
            rubric: {
              accuracy: 8,
              structure: 8,
              communication: 8,
              impact: 7,
            },
            score: 8,
            confidence: 8,
            verdict: "Hire",
            strengths: ["Clear end-to-end thinking", "Good contract-first approach"],
            weaknesses: ["Needed more scaling detail", "Could quantify risks better"],
            improvements: ["Mention rollback strategy", "Call out observability sooner"],
            breakdown: [
              { label: "Problem Understanding", score: 8, reason: "Captured the end-to-end problem." },
              { label: "Approach", score: 8, reason: "Explained a workable delivery path." },
              { label: "Optimization", score: 7, reason: "Could go deeper on scale and tradeoffs." },
              { label: "Communication", score: 8, reason: "Answer was organized and clear." },
            ],
            matchedSignals: ["api", "mongodb"],
            idealAnswerSnippet: "Define API boundaries, schema, rollout, and observability.",
            followUp: "How would your rollout change under high traffic?",
          },
          followUp: "How would your rollout change under high traffic?",
          followUpResponse: "",
          followUpEvaluation: null,
        },
        {
          prompt: "How would you secure JWT authentication across a SPA and API?",
          category: "technical",
          targetSkill: "Security",
          difficulty: "Intermediate",
          answerText: "I would keep tokens server-issued and short-lived...",
          evaluation: {
            rubric: {
              accuracy: 7,
              structure: 7,
              communication: 8,
              impact: 6,
            },
            score: 7,
            confidence: 7,
            verdict: "Leaning hire",
            strengths: ["Reasonable security baseline", "Mentions token lifetime"],
            weaknesses: ["Refresh strategy unclear", "Threat model not complete"],
            improvements: ["Discuss XSS and CSRF explicitly", "Add refresh-token rotation"],
            breakdown: [
              { label: "Problem Understanding", score: 7, reason: "Covered the auth problem at a reasonable level." },
              { label: "Approach", score: 7, reason: "Suggested a workable approach." },
              { label: "Optimization", score: 6, reason: "Needed more threat-model depth." },
              { label: "Communication", score: 8, reason: "Clear enough to follow." },
            ],
            matchedSignals: ["tokens", "auth"],
            idealAnswerSnippet: "Use secure storage, short-lived access tokens, and rotate refresh tokens.",
            followUp: "What changes if the app serves multiple subdomains?",
          },
          followUp: "What changes if the app serves multiple subdomains?",
          followUpResponse: "",
          followUpEvaluation: null,
        },
      ],
      overallFeedback: {
        totalScore: 15,
        averageScore: 7.5,
        strongestAreas: ["System design"],
        improvementAreas: ["Security"],
        hiringSignal: "Promising with gaps",
        overallVerdict: "Hire",
        summary:
          "The run showed strong full-stack framing with security detail still needing more rigor.",
        recommendedPlan: [
          "Practice concise auth threat modeling.",
          "End answers with operational safeguards.",
          "Add measurable impact to each response.",
        ],
        rubricAverages: [
          { key: "accuracy", label: "Accuracy", score: 7.5 },
          { key: "structure", label: "Structure", score: 7 },
          { key: "communication", label: "Communication", score: 8 },
          { key: "impact", label: "Impact", score: 6.5 },
        ],
        radar: [
          { skill: "System design", score: 8 },
          { skill: "Security", score: 7 },
        ],
        benchmark: {
          readinessBand: "Strong",
          priorAverage: null,
          delta: null,
          trendLabel: "Demo-mode baseline",
          calibrationNote:
            "Demo benchmark uses the platform rubric only. It is not a percentile against other candidates.",
        },
        learningLoop: {
          nextFocus: "Security",
          nextInterviewBlueprint: {
            interviewType: "Technical",
            level: "Intermediate",
            focusAreas: ["Security"],
          },
          studyPrompts: [
            "Practice one stronger auth threat-model answer.",
            "Add tradeoffs and explicit risk analysis to security answers.",
            "Prepare a deeper response to token storage and refresh rotation follow-ups.",
          ],
        },
      },
    },
  ];

  writeHistory(seeded);
  return seeded;
}

export function createDemoSession(payload) {
  return {
    token: "demo-token",
    user: {
      id: "demo-user",
      name: payload.name || "Demo Candidate",
      email: payload.email || "demo@signalhire.ai",
      preferredRole: normalizeRoleName(payload.preferredRole || "Software Engineer"),
      experienceLevel: payload.experienceLevel || "Intermediate",
    },
  };
}

export function getDemoHistory() {
  return seedHistoryIfNeeded();
}

export function getDemoInterviewById(id) {
  return getDemoHistory().find((interview) => interview.id === id) || null;
}

export function createDemoInterview(config, user) {
  const history = getDemoHistory();
  const interview = {
    id: `demo-${Date.now()}`,
    userId: user?.id || "demo-user",
    role: normalizeRoleName(config.role),
    level: config.level,
    mode: config.mode,
    interviewType: config.interviewType || "Mixed",
    companyStyle: config.companyStyle,
    interviewerStyle: config.interviewerStyle || "Balanced",
    focusAreas: config.focusAreas,
    resumeHighlights: config.resumeHighlights,
    jobDescription: config.jobDescription || "",
    durationMinutes: config.durationMinutes,
    status: "in_progress",
    questions: pickQuestions(config),
    overallFeedback: null,
    startedAt: new Date().toISOString(),
    completedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  writeHistory([interview, ...history]);
  return interview;
}

export function submitDemoInterviewAnswer(id, questionIndex, answer) {
  const history = getDemoHistory();
  const targetIndex = history.findIndex((item) => item.id === id);

  if (targetIndex === -1) {
    throw new Error("Interview not found.");
  }

  const interview = history[targetIndex];
  const question = interview.questions[questionIndex];

  if (!question) {
    throw new Error("Question not found.");
  }

  question.answerText = answer;

  const isCompleted = interview.questions.every((item) => item.answerText);
  interview.status = isCompleted ? "completed" : "in_progress";
  interview.updatedAt = new Date().toISOString();

  if (isCompleted) {
    interview.completedAt = new Date().toISOString();
    for (const q of interview.questions) {
      if (q.answerText && !q.evaluation) {
        q.evaluation = scoreAnswer(q.answerText, q);
        q.followUp = q.evaluation.followUp;
      }
    }
    interview.overallFeedback = buildOverallFeedback(interview.questions, interview);
  }

  history[targetIndex] = interview;
  writeHistory(history);

  return {
    interview,
  };
}

export function submitDemoInterviewFollowUp(id, questionIndex, answer) {
  const history = getDemoHistory();
  const targetIndex = history.findIndex((item) => item.id === id);

  if (targetIndex === -1) {
    throw new Error("Interview not found.");
  }

  const interview = history[targetIndex];
  const question = interview.questions[questionIndex];

  if (!question?.followUp) {
    throw new Error("No follow-up prompt is available for this question.");
  }

  question.followUpResponse = answer;
  question.followUpEvaluation = scoreAnswer(answer, {
    ...question,
    prompt: question.followUp,
    targetSkill: `${question.targetSkill} follow-up`,
  });
  interview.updatedAt = new Date().toISOString();
  history[targetIndex] = interview;
  writeHistory(history);

  return {
    interview,
    followUpEvaluation: question.followUpEvaluation,
  };
}

export function endDemoInterview(id) {
  const history = getDemoHistory();
  const targetIndex = history.findIndex((item) => item.id === id);

  if (targetIndex === -1) {
    throw new Error("Interview not found.");
  }

  const interview = history[targetIndex];
  if (interview.status === "completed") {
    return { interview };
  }

  interview.status = "completed";
  interview.completedAt = new Date().toISOString();
  interview.updatedAt = new Date().toISOString();

  for (const q of interview.questions) {
    if (q.answerText && !q.evaluation) {
      q.evaluation = scoreAnswer(q.answerText, q);
      q.followUp = q.evaluation.followUp;
    }
  }

  const answered = interview.questions.filter((q) => q.answerText);
  interview.overallFeedback = buildOverallFeedback(answered, interview);

  history[targetIndex] = interview;
  writeHistory(history);

  return { interview };
}
