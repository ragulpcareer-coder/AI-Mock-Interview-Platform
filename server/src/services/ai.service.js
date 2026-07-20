import OpenAI from "openai";
import { getFocusAreaDetails } from "../utils/focusAreas.js";
import { getRoleFamily } from "../utils/roles.js";
import {
  buildAdaptiveQuestionPrompt,
  buildAdaptiveQuestionSystemPrompt,
  buildAuthenticityPrompt,
  buildAuthenticitySystemPrompt,
  buildEvaluationPrompt,
  buildEvaluationSystemPrompt,
  buildInterviewPrompt,
  buildInterviewSystemPrompt,
} from "../utils/prompts.js";
import { extractJsonFromText, getTextFromResponse } from "../utils/parseJson.js";

let aiStatus = {
  provider: "fallback",
  lastError: null,
  lastSuccessAt: null,
};

function getAIProvider() {
  if (process.env.AI_PROVIDER) {
    return process.env.AI_PROVIDER.toLowerCase();
  }

  if (process.env.GEMINI_API_KEY) {
    return "gemini";
  }

  if (process.env.OPENAI_API_KEY) {
    return "openai";
  }

  return "fallback";
}

function getOpenAIClient() {
  if (!process.env.OPENAI_API_KEY) {
    return null;
  }

  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

function markAIError(message) {
  aiStatus = {
    ...aiStatus,
    provider: getAIProvider(),
    lastError: message,
  };
}

function markAISuccess() {
  aiStatus = {
    provider: getAIProvider(),
    lastError: null,
    lastSuccessAt: new Date().toISOString(),
  };
}

const questionBank = {
  "Frontend Engineer": {
    technical: [
      {
        prompt: "Explain the difference between React rendering, reconciliation, and re-render triggers.",
        targetSkill: "React fundamentals",
      },
      {
        prompt: "How would you debug and fix a hydration mismatch in a server-rendered React app?",
        targetSkill: "Debugging",
      },
      {
        prompt: "When would you choose CSS containment, memoization, or virtualization to improve UI performance?",
        targetSkill: "Performance optimization",
      },
      {
        prompt: "Describe closures in JavaScript and show one real production use case.",
        targetSkill: "JavaScript",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a frontend bug that was hard to reproduce and how you isolated the root cause.",
        targetSkill: "Communication",
      },
      {
        prompt: "Describe a time you pushed back on a UI implementation because of accessibility concerns.",
        targetSkill: "Accessibility",
      },
    ],
  },
  "Backend Engineer": {
    technical: [
      {
        prompt: "How would you design an idempotent API for processing payment webhooks?",
        targetSkill: "API design",
      },
      {
        prompt: "Explain database indexing strategy for high-read versus high-write workloads.",
        targetSkill: "Databases",
      },
      {
        prompt: "How do you identify and resolve Node.js event loop bottlenecks in production?",
        targetSkill: "Performance",
      },
      {
        prompt: "What tradeoffs would you consider when choosing queues over synchronous processing?",
        targetSkill: "Distributed systems",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you handled an outage or severe production incident.",
        targetSkill: "Incident management",
      },
      {
        prompt: "Tell me about a backend feature you simplified because the original design was too complex.",
        targetSkill: "Pragmatism",
      },
    ],
  },
  "Full Stack": {
    technical: [
      {
        prompt: "Walk through how you would build and ship a feature that spans React UI, Express APIs, and MongoDB data modeling.",
        targetSkill: "System design",
      },
      {
        prompt: "How do you keep client state, API contracts, and persistence models aligned as features evolve?",
        targetSkill: "Architecture",
      },
      {
        prompt: "Explain one optimization you would make if a MERN dashboard became slow under load.",
        targetSkill: "Performance optimization",
      },
      {
        prompt: "How would you secure JWT auth across a React SPA and Express API?",
        targetSkill: "Security",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a project where you had to balance shipping speed with long-term maintainability.",
        targetSkill: "Product thinking",
      },
      {
        prompt: "Describe a disagreement between frontend and backend constraints and how you resolved it.",
        targetSkill: "Collaboration",
      },
    ],
  },
  "Data Analyst": {
    technical: [
      {
        prompt: "How would you diagnose a dashboard whose metrics diverged from the source database after a schema change?",
        targetSkill: "Data debugging",
      },
      {
        prompt: "Explain the difference between a left join, inner join, and a window function — when would you use each?",
        targetSkill: "SQL",
      },
      {
        prompt: "How would you build a metric that measures product retention without double-counting users?",
        targetSkill: "Metrics design",
      },
      {
        prompt: "Walk through how you would validate a new data pipeline before it reaches production dashboards.",
        targetSkill: "Data quality",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time your analysis changed a product decision.",
        targetSkill: "Impact",
      },
      {
        prompt: "Describe how you communicated a complex finding to a non-technical stakeholder.",
        targetSkill: "Communication",
      },
    ],
  },
  "DevOps Engineer": {
    technical: [
      {
        prompt: "How would you design a zero-downtime deployment pipeline for a service with 99.9% SLA?",
        targetSkill: "CI/CD",
      },
      {
        prompt: "Walk through how you would diagnose a memory leak in a Kubernetes pod under production load.",
        targetSkill: "Kubernetes",
      },
      {
        prompt: "When would you use blue-green deployment versus canary releases and what risks does each carry?",
        targetSkill: "Deployment strategy",
      },
      {
        prompt: "How would you build observability into a new microservice from day one?",
        targetSkill: "Observability",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about an outage you managed. How did you communicate, resolve, and follow up?",
        targetSkill: "Incident management",
      },
      {
        prompt: "Describe a time you automated a process that used to require manual work.",
        targetSkill: "Automation mindset",
      },
    ],
  },
  "ML Engineer": {
    technical: [
      {
        prompt: "How would you detect and handle data drift in a production ML model?",
        targetSkill: "MLOps",
      },
      {
        prompt: "Walk through the tradeoffs between batch inference and real-time inference for a recommendation system.",
        targetSkill: "Inference architecture",
      },
      {
        prompt: "How would you evaluate a model when accuracy alone is misleading?",
        targetSkill: "Model evaluation",
      },
      {
        prompt: "What would you check first if a model that performed well in staging started degrading in production?",
        targetSkill: "Debugging ML",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to explain an ML model result to a business stakeholder who did not trust it.",
        targetSkill: "Communication",
      },
      {
        prompt: "Describe a model you built that failed in production and what you changed afterward.",
        targetSkill: "Learning from failure",
      },
    ],
  },
  "Product Manager": {
    technical: [],
    behavioral: [
      {
        prompt: "How would you prioritize between three features that all have strong user demand but limited engineering bandwidth?",
        targetSkill: "Prioritization",
      },
      {
        prompt: "Describe how you defined success metrics for a product you launched.",
        targetSkill: "Metrics",
      },
      {
        prompt: "Tell me about a time you had to kill a feature your team had invested in heavily.",
        targetSkill: "Difficult decisions",
      },
      {
        prompt: "How do you balance short-term user requests against long-term product vision?",
        targetSkill: "Strategic thinking",
      },
      {
        prompt: "Describe a time you resolved a conflict between engineering and design teams on your product.",
        targetSkill: "Cross-functional leadership",
      },
      {
        prompt: "Walk through how you would design a new onboarding flow for a B2B SaaS product with a high drop-off rate.",
        targetSkill: "Product thinking",
      },
    ],
  },
  "QA Engineer": {
    technical: [
      {
        prompt: "How would you design a test strategy for a payment feature that needs to work across 12 countries?",
        targetSkill: "Test strategy",
      },
      {
        prompt: "Walk through how you would automate regression tests for a UI that changes frequently.",
        targetSkill: "Test automation",
      },
      {
        prompt: "What is the difference between unit, integration, and end-to-end tests? When would you prioritize each?",
        targetSkill: "Testing fundamentals",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you found a critical bug close to a launch deadline. How did you handle it?",
        targetSkill: "Judgment under pressure",
      },
      {
        prompt: "Tell me about a time you pushed back on a feature release because the quality was not acceptable.",
        targetSkill: "Quality ownership",
      },
    ],
  },
  "Security Engineer": {
    technical: [
      {
        prompt: "How would you perform a threat model for a new payment API before it launches?",
        targetSkill: "Threat modeling",
      },
      {
        prompt: "Walk through how you would identify and fix an SSRF vulnerability in a Node.js service.",
        targetSkill: "AppSec",
      },
      {
        prompt: "What security controls would you put in place for a multi-tenant SaaS application?",
        targetSkill: "Security architecture",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a security incident you responded to. What did you do and what did you learn?",
        targetSkill: "Incident response",
      },
      {
        prompt: "Describe how you built a security awareness culture in a team that did not prioritize it.",
        targetSkill: "Influence",
      },
    ],
  },
  "Cloud Architect": {
    technical: [
      {
        prompt: "How would you design a multi-region active-active architecture that handles 50ms global latency requirements?",
        targetSkill: "Cloud architecture",
      },
      {
        prompt: "Walk through how you would reduce cloud infrastructure costs by 30% without reducing reliability.",
        targetSkill: "Cost optimization",
      },
      {
        prompt: "How would you migrate a monolithic on-premise application to cloud-native services with minimal downtime?",
        targetSkill: "Migration strategy",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a cloud architecture decision you made that did not scale as expected and how you course-corrected.",
        targetSkill: "Learning from failure",
      },
    ],
  },
  "Mobile Developer": {
    technical: [
      {
        prompt: "How would you optimize a React Native app that became slow after adding complex animations and large lists?",
        targetSkill: "Mobile performance",
      },
      {
        prompt: "Walk through how you would handle offline-first data sync in a mobile app with intermittent connectivity.",
        targetSkill: "Offline architecture",
      },
      {
        prompt: "What strategies would you use to reduce the bundle size and startup time of a React Native app?",
        targetSkill: "Mobile optimization",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to explain an ML model result to a business stakeholder who did not trust it.",
        targetSkill: "Cross-platform thinking",
      },
    ],
  },
  frontend: {
    // Kept for backward compatibility
    technical: [
      {
        prompt: "Explain the difference between React rendering, reconciliation, and re-render triggers.",
        targetSkill: "React fundamentals",
      },
      {
        prompt: "How would you debug and fix a hydration mismatch in a server-rendered React app?",
        targetSkill: "Debugging",
      },
      {
        prompt: "When would you choose CSS containment, memoization, or virtualization to improve UI performance?",
        targetSkill: "Performance optimization",
      },
      {
        prompt: "Describe closures in JavaScript and show one real production use case.",
        targetSkill: "JavaScript",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a frontend bug that was hard to reproduce and how you isolated the root cause.",
        targetSkill: "Communication",
      },
      {
        prompt: "Describe a time you pushed back on a UI implementation because of accessibility concerns.",
        targetSkill: "Accessibility",
      },
    ],
  },
  backend: {
    // Kept for backward compatibility
    technical: [
      {
        prompt: "How would you design an idempotent API for processing payment webhooks?",
        targetSkill: "API design",
      },
      {
        prompt: "Explain database indexing strategy for high-read versus high-write workloads.",
        targetSkill: "Databases",
      },
      {
        prompt: "How do you identify and resolve Node.js event loop bottlenecks in production?",
        targetSkill: "Performance",
      },
      {
        prompt: "What tradeoffs would you consider when choosing queues over synchronous processing?",
        targetSkill: "Distributed systems",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you handled an outage or severe production incident.",
        targetSkill: "Incident management",
      },
      {
        prompt: "Tell me about a backend feature you simplified because the original design was too complex.",
        targetSkill: "Pragmatism",
      },
    ],
  },
  fullstack: {
    // Kept for backward compatibility
    technical: [
      {
        prompt: "Walk through how you would build and ship a feature that spans React UI, Express APIs, and MongoDB data modeling.",
        targetSkill: "System design",
      },
      {
        prompt: "How do you keep client state, API contracts, and persistence models aligned as features evolve?",
        targetSkill: "Architecture",
      },
      {
        prompt: "Explain one optimization you would make if a MERN dashboard became slow under load.",
        targetSkill: "Performance optimization",
      },
      {
        prompt: "How would you secure JWT auth across a React SPA and Express API?",
        targetSkill: "Security",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a project where you had to balance shipping speed with long-term maintainability.",
        targetSkill: "Product thinking",
      },
      {
        prompt: "Describe a disagreement between frontend and backend constraints and how you resolved it.",
        targetSkill: "Collaboration",
      },
    ],
  },
  software: {
    technical: [
      {
        prompt: "How would you design, implement, and safely ship a new feature that touches multiple services or layers?",
        targetSkill: "Software engineering",
      },
      {
        prompt: "Tell me how you would debug a production issue when the failure signal is incomplete and several systems could be involved.",
        targetSkill: "Problem solving",
      },
      {
        prompt: "What tradeoffs would you consider when choosing between fast delivery and long-term maintainability?",
        targetSkill: "Engineering judgment",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you made a technical decision under uncertainty and how you defended it.",
        targetSkill: "Decision making",
      },
      {
        prompt: "Describe a project where you had to balance quality, speed, and stakeholder expectations.",
        targetSkill: "Execution",
      },
    ],
  },
  product: {
    technical: [
      {
        prompt: "How would you evaluate whether a product opportunity is worth building when data, user pain, and engineering cost point in different directions?",
        targetSkill: "Product strategy",
      },
      {
        prompt: "Describe how you would define success metrics and rollout criteria for a risky new feature launch.",
        targetSkill: "Product analytics",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to push back on a stakeholder request because it was not the right product decision.",
        targetSkill: "Stakeholder management",
      },
      {
        prompt: "Describe a product bet that did not work and what you changed afterward.",
        targetSkill: "Product learning",
      },
    ],
  },
  program: {
    technical: [
      {
        prompt: "How would you drive a cross-functional program that has technical risk, shifting dependencies, and an immovable launch date?",
        targetSkill: "Program execution",
      },
      {
        prompt: "What signals would you use to identify a delivery plan that looks healthy on paper but is actually at risk?",
        targetSkill: "Risk management",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to align multiple teams with different priorities and constraints.",
        targetSkill: "Cross-functional leadership",
      },
      {
        prompt: "Describe a program that went off track and how you recovered it.",
        targetSkill: "Operational recovery",
      },
    ],
  },
  "data-engineering": {
    technical: [
      {
        prompt: "How would you design a reliable data pipeline that supports late-arriving events, schema evolution, and downstream analytics consumers?",
        targetSkill: "Data engineering",
      },
      {
        prompt: "When would you choose batch, streaming, or a hybrid architecture for a growing data platform?",
        targetSkill: "Data platform design",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time poor data quality caused business or product issues and how you fixed the root cause.",
        targetSkill: "Data quality ownership",
      },
    ],
  },
  "data-science": {
    technical: [
      {
        prompt: "How would you decide whether an observed lift in an experiment is trustworthy enough to influence product or business decisions?",
        targetSkill: "Statistical reasoning",
      },
      {
        prompt: "Explain how you would choose between a simpler interpretable model and a more complex higher-performing model.",
        targetSkill: "Model tradeoffs",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time your analysis changed a high-stakes decision.",
        targetSkill: "Analytical influence",
      },
    ],
  },
  "ml-engineering": {
    technical: [
      {
        prompt: "How would you productionize a machine learning model so that serving reliability, monitoring, and rollback are all covered?",
        targetSkill: "ML systems",
      },
      {
        prompt: "What would you monitor to know whether an ML system is degrading in production even if the infrastructure is healthy?",
        targetSkill: "ML observability",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to choose between model quality and system constraints such as cost or latency.",
        targetSkill: "ML tradeoff judgment",
      },
    ],
  },
  analytics: {
    technical: [
      {
        prompt: "How would you define a metric set that distinguishes between healthy growth and misleading vanity metrics?",
        targetSkill: "Business analytics",
      },
      {
        prompt: "What process would you use to turn a fuzzy business question into an analysis that leaders can act on?",
        targetSkill: "Analytical framing",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you found an insight others missed and how you turned it into action.",
        targetSkill: "Insight communication",
      },
    ],
  },
  "security-engineering": {
    technical: [
      {
        prompt: "How would you design secure controls for a new system without blocking engineering velocity completely?",
        targetSkill: "Security engineering",
      },
      {
        prompt: "How do you prioritize remediation when several medium-risk findings affect different parts of a system?",
        targetSkill: "Risk prioritization",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to influence a team to accept a more secure but less convenient implementation.",
        targetSkill: "Security influence",
      },
    ],
  },
  "security-analysis": {
    technical: [
      {
        prompt: "Walk me through how you would triage a suspicious security event when the first alerts are incomplete or noisy.",
        targetSkill: "Security analysis",
      },
      {
        prompt: "What evidence would you gather first to distinguish a false positive from a real incident?",
        targetSkill: "Incident investigation",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to communicate risk clearly during a live investigation.",
        targetSkill: "Security communication",
      },
    ],
  },
  "offensive-security": {
    technical: [
      {
        prompt: "How would you assess the real business impact of a discovered vulnerability instead of stopping at exploitability alone?",
        targetSkill: "Offensive security",
      },
      {
        prompt: "Explain how you would scope, execute, and report a penetration test so the findings are useful to engineering teams.",
        targetSkill: "Penetration testing",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a finding that looked severe at first but required nuanced communication to land correctly.",
        targetSkill: "Finding communication",
      },
    ],
  },
  grc: {
    technical: [
      {
        prompt: "How would you map business and regulatory requirements into controls that teams can actually implement and maintain?",
        targetSkill: "Governance and compliance",
      },
      {
        prompt: "What makes a control framework operationally useful rather than just audit-friendly?",
        targetSkill: "Control design",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to balance compliance rigor with delivery reality.",
        targetSkill: "Compliance pragmatism",
      },
    ],
  },
  iam: {
    technical: [
      {
        prompt: "How would you design an identity and access model that scales across teams, environments, and changing responsibilities?",
        targetSkill: "Identity and access management",
      },
      {
        prompt: "What failure modes do you watch for in privilege management and access reviews?",
        targetSkill: "Access governance",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you found a dangerous access-control gap and how you got it fixed.",
        targetSkill: "Access risk ownership",
      },
    ],
  },
  cti: {
    technical: [
      {
        prompt: "How would you decide whether a new threat intelligence signal should change defensive priorities or just be monitored?",
        targetSkill: "Threat intelligence",
      },
      {
        prompt: "What makes cyber threat intelligence actionable for security operations and leadership at the same time?",
        targetSkill: "Threat prioritization",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time your intelligence assessment changed how a team responded to risk.",
        targetSkill: "Intelligence impact",
      },
    ],
  },
  design: {
    technical: [
      {
        prompt: "How would you balance user experience quality, delivery constraints, and measurable product outcomes in a design decision?",
        targetSkill: "Design strategy",
      },
      {
        prompt: "What makes a design system useful in practice instead of becoming a static style library?",
        targetSkill: "Design systems",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a design decision you defended with user evidence when stakeholder preferences pointed elsewhere.",
        targetSkill: "Design advocacy",
      },
    ],
  },
  "design-management": {
    technical: [
      {
        prompt: "How would you raise design quality across a team while still keeping product delivery moving?",
        targetSkill: "Design leadership",
      },
      {
        prompt: "What signals tell you a design organization has process debt or unclear quality standards?",
        targetSkill: "Team process",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you coached a designer through a difficult cross-functional situation.",
        targetSkill: "People management",
      },
    ],
  },
  research: {
    technical: [
      {
        prompt: "How would you choose the right research method when time is limited but the decision is high impact?",
        targetSkill: "Research methodology",
      },
      {
        prompt: "How do you turn mixed qualitative and quantitative evidence into a clear product recommendation?",
        targetSkill: "Insight synthesis",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time your research changed a product or design direction.",
        targetSkill: "Research influence",
      },
    ],
  },
  marketing: {
    technical: [
      {
        prompt: "How would you decide whether a launch underperformed because of messaging, audience targeting, channel mix, or product readiness?",
        targetSkill: "Marketing strategy",
      },
      {
        prompt: "What metrics would you prioritize for evaluating a growth or product marketing campaign beyond raw acquisition volume?",
        targetSkill: "Marketing analytics",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a campaign or launch that did not land as expected and what you changed after learning from it.",
        targetSkill: "Marketing iteration",
      },
    ],
  },
  "business-strategy": {
    technical: [
      {
        prompt: "How would you evaluate an operational bottleneck to decide whether the right fix is process, systems, hiring, or strategic reprioritization?",
        targetSkill: "Business strategy",
      },
      {
        prompt: "What makes an operations dashboard actually useful for decision making instead of just descriptive reporting?",
        targetSkill: "Operational analytics",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you simplified a messy operational problem into a clear recommendation.",
        targetSkill: "Structured problem solving",
      },
    ],
  },
  "business-analysis": {
    technical: [
      {
        prompt: "How would you turn ambiguous stakeholder requests into requirements that engineering or operations teams can actually execute?",
        targetSkill: "Requirements analysis",
      },
      {
        prompt: "What process would you use to find the real root cause of a business process failure before recommending a fix?",
        targetSkill: "Process analysis",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to align conflicting stakeholder expectations while clarifying a project scope.",
        targetSkill: "Stakeholder alignment",
      },
    ],
  },
  "finance-strategy": {
    technical: [
      {
        prompt: "How would you evaluate whether a strategic initiative makes sense when revenue upside, execution cost, and risk all point in different directions?",
        targetSkill: "Strategic finance",
      },
      {
        prompt: "What makes a business case decision-grade rather than just a spreadsheet exercise?",
        targetSkill: "Investment logic",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you changed a plan because the economics no longer supported the original strategy.",
        targetSkill: "Strategic judgment",
      },
    ],
  },
  "strategy-operations": {
    technical: [
      {
        prompt: "How would you create leverage for an executive team when there are too many initiatives and not enough clarity on priorities?",
        targetSkill: "Strategic execution",
      },
      {
        prompt: "What signals tell you a leadership operating cadence is improving execution versus just creating more meetings?",
        targetSkill: "Operating rhythm",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you turned executive ambiguity into a clear plan with aligned owners.",
        targetSkill: "Chief of staff execution",
      },
    ],
  },
  "business-development": {
    technical: [
      {
        prompt: "How would you evaluate whether a partnership opportunity is strategically attractive instead of just superficially exciting?",
        targetSkill: "Partnership strategy",
      },
      {
        prompt: "What risks do you examine before recommending a new channel, partner, or market expansion move?",
        targetSkill: "Commercial judgment",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a partnership or commercial opportunity you pursued and how you influenced the internal decision.",
        targetSkill: "Deal influence",
      },
    ],
  },
  consulting: {
    technical: [
      {
        prompt: "How would you structure a recommendation for a client when the problem is broad, the data is incomplete, and stakeholders disagree on the goal?",
        targetSkill: "Structured consulting",
      },
      {
        prompt: "What makes an analysis persuasive to a client beyond simply being correct?",
        targetSkill: "Executive communication",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to win trust quickly in a high-pressure client environment.",
        targetSkill: "Client management",
      },
    ],
  },
  "customer-success": {
    technical: [
      {
        prompt: "How would you diagnose why an important customer is not seeing value even when the product is technically working?",
        targetSkill: "Customer success strategy",
      },
      {
        prompt: "What signals would you use to decide whether an account needs education, product changes, or escalation support?",
        targetSkill: "Customer health judgment",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you saved a difficult customer relationship.",
        targetSkill: "Retention execution",
      },
    ],
  },
  "account-management": {
    technical: [
      {
        prompt: "How would you balance customer advocacy, revenue goals, and delivery constraints in a complex account?",
        targetSkill: "Account strategy",
      },
      {
        prompt: "What makes an account plan operationally useful instead of just a status document?",
        targetSkill: "Commercial planning",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you expanded an account by solving a deeper customer problem instead of just selling harder.",
        targetSkill: "Relationship growth",
      },
    ],
  },
  sales: {
    technical: [
      {
        prompt: "How would you decide whether a deal is genuinely qualified or just consuming pipeline attention?",
        targetSkill: "Sales qualification",
      },
      {
        prompt: "What information do you need before deciding how to handle a major pricing or objection conversation?",
        targetSkill: "Sales strategy",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a tough deal or objection you turned around.",
        targetSkill: "Closing execution",
      },
    ],
  },
  recruiting: {
    technical: [
      {
        prompt: "How would you improve a hiring funnel that has strong top-of-funnel volume but poor close rates for the right candidates?",
        targetSkill: "Recruiting strategy",
      },
      {
        prompt: "What signals help you distinguish a sourcing problem from a process, compensation, or interviewer-quality problem?",
        targetSkill: "Hiring diagnostics",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you aligned a difficult hiring team around a better process or candidate decision.",
        targetSkill: "Recruiting influence",
      },
    ],
  },
  investing: {
    technical: [
      {
        prompt: "How would you evaluate an investment opportunity when market narrative is strong but the underlying fundamentals are mixed?",
        targetSkill: "Investment judgment",
      },
      {
        prompt: "What separates a compelling investment thesis from a shallow narrative?",
        targetSkill: "Thesis quality",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a decision where you changed your view because the diligence evidence no longer supported your initial thesis.",
        targetSkill: "Investment discipline",
      },
    ],
  },
  quant: {
    technical: [
      {
        prompt: "How would you validate whether a trading or quantitative signal is robust rather than just fitting historical noise?",
        targetSkill: "Quantitative rigor",
      },
      {
        prompt: "What tradeoffs do you consider between model quality, latency, execution constraints, and operational reliability?",
        targetSkill: "Quant systems",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you rejected or revised a quantitative idea because the evidence was not strong enough.",
        targetSkill: "Research discipline",
      },
    ],
  },
  architecture: {
    technical: [
      {
        prompt: "How would you design a solution for a client with conflicting constraints around scale, cost, compliance, and delivery speed?",
        targetSkill: "Solution architecture",
      },
      {
        prompt: "What makes an architecture recommendation credible to both technical teams and business stakeholders?",
        targetSkill: "Architecture communication",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to simplify a solution because the ideal architecture was not practical.",
        targetSkill: "Architectural pragmatism",
      },
    ],
  },
  "engineering-management": {
    technical: [
      {
        prompt: "How would you improve team execution when delivery quality, speed, and morale are all slipping at the same time?",
        targetSkill: "Engineering leadership",
      },
      {
        prompt: "What signals tell you whether a team problem is due to process, talent, architecture, or prioritization?",
        targetSkill: "Management diagnosis",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to raise the engineering bar while keeping the team engaged.",
        targetSkill: "People leadership",
      },
    ],
  },
  qa: {
    technical: [
      {
        prompt: "How would you design a testing strategy that improves release confidence without creating a brittle, slow pipeline?",
        targetSkill: "Quality engineering",
      },
      {
        prompt: "What makes an automation suite useful instead of becoming an expensive maintenance burden?",
        targetSkill: "Test strategy",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you found a high-impact quality gap before customers did.",
        targetSkill: "Quality ownership",
      },
    ],
  },
  sre: {
    technical: [
      {
        prompt: "How would you reduce incident frequency without just adding more alerts and more operational toil?",
        targetSkill: "Reliability engineering",
      },
      {
        prompt: "What tradeoffs do you consider between resilience, cost, and delivery speed in platform operations?",
        targetSkill: "Operational tradeoffs",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you improved a service's reliability in a way that changed how the team operated.",
        targetSkill: "Operational influence",
      },
    ],
  },
  hardware: {
    technical: [
      {
        prompt: "How would you reason about design tradeoffs between performance, manufacturability, reliability, and cost in a hardware product?",
        targetSkill: "Hardware design",
      },
      {
        prompt: "What process would you use to diagnose a difficult hardware failure that only appears under certain operating conditions?",
        targetSkill: "Hardware debugging",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to make a hard tradeoff in a hardware project and how you defended it.",
        targetSkill: "Hardware judgment",
      },
    ],
  },
};

const focusAreaQuestionBank = {
  "Data Structures & Algorithms": {
    technical: [
      {
        prompt: "How would you choose between a hash map, heap, and balanced tree for a problem with frequent inserts and fast top-k queries?",
        targetSkill: "Data Structures & Algorithms",
      },
      {
        prompt: "Walk through a dynamic programming problem you have solved and explain how you identified the state transition.",
        targetSkill: "Dynamic Programming",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you got stuck on an algorithmic problem and how you changed your approach to make progress.",
        targetSkill: "Problem solving",
      },
    ],
  },
  "System Design": {
    technical: [
      {
        prompt: "How would you design a service that handles sudden traffic spikes while keeping latency predictable and costs under control?",
        targetSkill: "System Design",
      },
      {
        prompt: "When would you choose a queue-based asynchronous workflow over a synchronous request-response design?",
        targetSkill: "Distributed systems",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to simplify a system design because the original architecture was too expensive or operationally risky.",
        targetSkill: "Architecture tradeoffs",
      },
    ],
  },
  "Operating Systems": {
    technical: [
      {
        prompt: "How would you explain the difference between processes, threads, and async tasks in a system that handles many concurrent requests?",
        targetSkill: "Operating Systems",
      },
      {
        prompt: "A service is slowing down under concurrency. How would you reason about scheduling, locking, and memory pressure to diagnose it?",
        targetSkill: "Concurrency",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time understanding concurrency or process behavior changed your debugging approach.",
        targetSkill: "Systems debugging",
      },
    ],
  },
  Cybersecurity: {
    technical: [
      {
        prompt: "How would you secure a public API that uses JWT auth and is seeing suspicious traffic patterns?",
        targetSkill: "API Security",
      },
      {
        prompt: "What protections would you put in place to reduce XSS, CSRF, and injection risk in a modern web application?",
        targetSkill: "Secure coding",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you pushed for a more secure implementation even though it added delivery complexity.",
        targetSkill: "Security ownership",
      },
    ],
  },
  "Computer Networks": {
    technical: [
      {
        prompt: "A service is intermittently timing out between regions. How would you use DNS, TCP, and load balancer knowledge to debug it?",
        targetSkill: "Computer Networks",
      },
      {
        prompt: "Explain how HTTP, TLS, DNS, and a load balancer work together when a user opens your application in the browser.",
        targetSkill: "Network fundamentals",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a debugging situation where understanding the network path changed your diagnosis or fix.",
        targetSkill: "Network debugging",
      },
    ],
  },
  "Artificial Intelligence / Machine Learning": {
    technical: [
      {
        prompt: "How would you evaluate whether an ML model is good enough for production if accuracy alone is misleading?",
        targetSkill: "Model evaluation",
      },
      {
        prompt: "What tradeoffs would you consider when adding an LLM feature to a product that needs low latency, cost control, and safe outputs?",
        targetSkill: "LLM concepts",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you had to explain an AI or ML tradeoff to a non-technical stakeholder.",
        targetSkill: "AI communication",
      },
    ],
  },
  Databases: {
    technical: [
      {
        prompt: "How would you diagnose a database-backed endpoint that became slow after the dataset grew 10x?",
        targetSkill: "Database optimization",
      },
      {
        prompt: "When would you choose replication, sharding, or caching first to scale a data-heavy service?",
        targetSkill: "Databases",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to change a schema or query strategy to remove a production bottleneck.",
        targetSkill: "Database pragmatism",
      },
    ],
  },
  "Frontend Engineering": {
    technical: [
      {
        prompt: "How would you structure a React UI so it stays responsive under heavy state updates and frequent API refreshes?",
        targetSkill: "Frontend architecture",
      },
      {
        prompt: "What tradeoffs would make you choose local state, context, or an external store for a growing frontend feature?",
        targetSkill: "State management",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time you defended accessibility or responsive design work that others saw as optional.",
        targetSkill: "Frontend advocacy",
      },
    ],
  },
  "Backend Engineering": {
    technical: [
      {
        prompt: "How would you design a backend service to fail gracefully when a downstream dependency becomes slow or unavailable?",
        targetSkill: "Backend reliability",
      },
      {
        prompt: "What middleware, validation, and observability patterns would you standardize in a Node.js API platform?",
        targetSkill: "Backend engineering",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to improve backend reliability without rewriting the entire service.",
        targetSkill: "Operational ownership",
      },
    ],
  },
  Debugging: {
    technical: [
      {
        prompt: "A bug appears only in production and logs are noisy. How would you narrow the search space and confirm the root cause quickly?",
        targetSkill: "Debugging",
      },
      {
        prompt: "How do you approach a memory leak or performance regression when the issue spans multiple services or components?",
        targetSkill: "Problem solving",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a difficult debugging incident and how you kept the investigation structured under pressure.",
        targetSkill: "Incident debugging",
      },
    ],
  },
  Performance: {
    technical: [
      {
        prompt: "How would you decide whether to optimize the frontend, backend, database, or caching layer first in a slow product flow?",
        targetSkill: "Performance engineering",
      },
      {
        prompt: "What signals would you use to prove that a performance optimization actually improved user experience under load?",
        targetSkill: "Performance measurement",
      },
    ],
    behavioral: [
      {
        prompt: "Describe a time you had to push back on a feature because the performance cost was too high.",
        targetSkill: "Performance judgment",
      },
    ],
  },
  Behavioral: {
    technical: [],
    behavioral: [
      {
        prompt: "Tell me about a time you handled conflict on a team while still delivering the project successfully.",
        targetSkill: "Teamwork",
      },
      {
        prompt: "Describe a failure or missed expectation and what you changed afterward.",
        targetSkill: "Learning mindset",
      },
    ],
  },
  "DevOps / Deployment": {
    technical: [
      {
        prompt: "How would you design a safe CI/CD pipeline for a service that cannot afford a broken deployment during peak traffic?",
        targetSkill: "Deployment strategy",
      },
      {
        prompt: "What monitoring and rollback signals would you rely on during a risky production release?",
        targetSkill: "Operations",
      },
    ],
    behavioral: [
      {
        prompt: "Tell me about a time a deployment went wrong and how you handled communication, rollback, and follow-up.",
        targetSkill: "Release ownership",
      },
    ],
  },
};

function normalizeQuestion(question, level) {
  return {
    prompt: question.prompt,
    category: question.category || "technical",
    targetSkill: question.targetSkill || "Problem solving",
    difficulty: question.difficulty || level,
    selectionReason: question.selectionReason || "",
    personalizationSignals: Array.isArray(question.personalizationSignals)
      ? question.personalizationSignals
      : [],
    answerText: "",
    evaluation: null,
    followUp: "",
  };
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

function buildPersonalizedFallbackQuestion(config) {
  const contextSource = (config.jobDescription || config.resumeHighlights || "").trim();
  const primaryFocusArea = getFocusAreaDetails(config.focusAreas || [])[0];

  if (!contextSource && !primaryFocusArea) {
    return null;
  }

  const contextPreview = contextSource.replace(/\s+/g, " ").slice(0, 180);
  const category = config.interviewType === "Technical" ? "technical" : "behavioral";
  const focusLabel = primaryFocusArea?.name || "role alignment";
  const focusSubtopics = primaryFocusArea?.subtopics?.slice(0, 3).join(", ");

  return {
    prompt:
      category === "technical"
        ? `The role context highlights: "${contextPreview || focusLabel}". Walk through the project or system from your background that best matches this requirement, especially around ${focusSubtopics || focusLabel}, and explain the tradeoffs you would defend.`
        : `The role context highlights: "${contextPreview || focusLabel}". Tell me about the experience from your background that best proves you are ready for this role, especially around ${focusSubtopics || focusLabel}, and explain the impact you drove.`,
    category,
    targetSkill: focusLabel,
    selectionReason:
      "Chosen first to anchor the interview in the strongest resume or job-description signal instead of starting with a generic prompt.",
    personalizationSignals: [
      config.jobDescription ? "job description" : null,
      config.resumeHighlights ? "resume highlights" : null,
      primaryFocusArea?.name || null,
    ].filter(Boolean),
  };
}

function enrichFallbackQuestion(question, config, sourceLabel, extraSignals = []) {
  const details = getFocusAreaDetails(config.focusAreas || []);
  const matchingFocus =
    details.find((item) => item.name === question.targetSkill) ||
    details.find((item) => question.prompt.toLowerCase().includes(item.name.toLowerCase()));
  const signals = [
    config.role,
    config.interviewType,
    matchingFocus?.name || null,
    config.companyStyle ? `${config.companyStyle} style` : null,
    config.interviewerStyle ? `${config.interviewerStyle} interviewer` : null,
    config.resumeHighlights ? "resume highlights" : null,
    config.jobDescription ? "job description" : null,
    ...extraSignals,
  ].filter(Boolean);

  return {
    ...question,
    selectionReason:
      question.selectionReason ||
      `Chosen from the ${sourceLabel} path to test ${question.targetSkill.toLowerCase()} in a ${config.level.toLowerCase()} ${config.role.toLowerCase()} interview.`,
    personalizationSignals:
      question.personalizationSignals?.length
        ? question.personalizationSignals
        : [...new Set(signals)],
  };
}

function getDifficultyInstruction(level, category) {
  const normalized = normalizeDifficultyLabel(level);
  const harder = normalized === "Advanced";
  const easier = normalized === "Beginner";
  const prefix = harder ? "Deep dive:" : easier ? "Foundation check:" : "Core question:";
  const instruction =
    category === "behavioral"
      ? harder
        ? "Use a highly specific example, quantify the result, and explain the tradeoff in your decision."
        : easier
          ? "Keep the story simple and concrete, and focus on your action and the result."
          : "Answer with a clear STAR structure and one measurable outcome."
      : harder
        ? "Go one level deeper with tradeoffs, failure modes, and scale constraints."
        : easier
          ? "Focus on the core concept first, then give one simple practical example."
          : "Explain the approach, one tradeoff, and one practical example.";
  return { prefix, instruction };
}

/**
 * Picks an index from a bank array biased by declared difficulty level,
 * instead of always taking index 0. This does two things: it stops the
 * exact same question being asked to every candidate regardless of
 * level, and it gives the declared starting level *some* influence over
 * which underlying question is chosen (Beginner leans toward the front
 * of each hand-ordered bank, Advanced toward the back), on top of the
 * difficulty-instruction wrapper applied separately.
 */
function pickLevelWeightedIndex(arrayLength, level) {
  if (arrayLength <= 1) return 0;
  const normalized = normalizeDifficultyLabel(level);
  const third = arrayLength / 3;
  let start = 0;
  let end = arrayLength;
  if (normalized === "Beginner") {
    end = Math.max(1, Math.ceil(third * 1.5));
  } else if (normalized === "Advanced") {
    start = Math.floor(third * 1.5);
  } else {
    start = Math.floor(third * 0.5);
    end = Math.max(start + 1, Math.ceil(third * 2.5));
  }
  const span = Math.max(1, end - start);
  return start + Math.floor(Math.random() * span);
}

function shiftLevelWeighted(bucket, level) {
  if (!bucket.length) return undefined;
  const index = pickLevelWeightedIndex(bucket.length, level);
  return bucket.splice(index, 1)[0];
}

function buildFallbackQuestions(config) {
  const roleBank = questionBank[getRoleFamily(config.role)] || questionBank.software;
  const totalQuestions = Math.max(1, Math.min(config.questionCount || 5, 10));
  const plan = buildCategoryPlan(config.interviewType || "Mixed", totalQuestions);
  const focusBanks = getFocusAreaDetails(config.focusAreas || [])
    .map((focusArea) => focusAreaQuestionBank[focusArea.name])
    .filter(Boolean);
  const buckets = {
    technical: [
      ...focusBanks.flatMap((bank) => bank.technical || []),
      ...roleBank.technical,
    ].map((question) =>
      normalizeQuestion(
        enrichFallbackQuestion(
          { ...question, category: "technical" },
          config,
          focusBanks.length ? "focus-area fallback bank" : "role fallback bank",
        ),
        config.level,
      ),
    ),
    behavioral: [
      ...focusBanks.flatMap((bank) => bank.behavioral || []),
      ...roleBank.behavioral,
    ].map((question) =>
      normalizeQuestion(
        enrichFallbackQuestion(
          { ...question, category: "behavioral" },
          config,
          focusBanks.length ? "focus-area fallback bank" : "role fallback bank",
        ),
        config.level,
      ),
    ),
  };
  const selectedQuestions = [];
  const personalizedQuestion = buildPersonalizedFallbackQuestion(config);

  if (personalizedQuestion) {
    selectedQuestions.push(normalizeQuestion(personalizedQuestion, config.level));
  }

  for (const preferredCategory of plan) {
    if (selectedQuestions.length >= totalQuestions) {
      break;
    }

    const nextQuestion =
      shiftLevelWeighted(buckets[preferredCategory], config.level) ||
      shiftLevelWeighted(
        buckets[preferredCategory === "technical" ? "behavioral" : "technical"],
        config.level,
      );

    if (nextQuestion) {
      const { prefix, instruction } = getDifficultyInstruction(config.level, nextQuestion.category);
      selectedQuestions.push({
        ...nextQuestion,
        prompt: `${prefix} ${nextQuestion.prompt} ${instruction}`.trim(),
      });
    }
  }

  const leftovers = [...buckets.technical, ...buckets.behavioral];

  while (selectedQuestions.length < totalQuestions && leftovers.length) {
    const nextQuestion = shiftLevelWeighted(leftovers, config.level);
    if (nextQuestion) {
      const { prefix, instruction } = getDifficultyInstruction(config.level, nextQuestion.category);
      selectedQuestions.push({
        ...nextQuestion,
        prompt: `${prefix} ${nextQuestion.prompt} ${instruction}`.trim(),
      });
    }
  }

  return selectedQuestions.slice(0, totalQuestions);
}

function normalizeDifficultyLabel(level) {
  return ["Beginner", "Intermediate", "Advanced"].includes(level) ? level : "Intermediate";
}

function getAdaptiveDifficulty(currentLevel, score) {
  const levels = ["Beginner", "Intermediate", "Advanced"];
  const currentIndex = levels.indexOf(normalizeDifficultyLabel(currentLevel));

  if (score >= 8 && currentIndex < levels.length - 1) {
    return levels[currentIndex + 1];
  }

  if (score <= 4 && currentIndex > 0) {
    return levels[currentIndex - 1];
  }

  return levels[currentIndex];
}

function applyAdaptiveRewrite(nextQuestion, answeredQuestion, evaluation, interview) {
  const targetDifficulty = getAdaptiveDifficulty(nextQuestion.difficulty || interview.level, evaluation.score || 0);
  const harder = targetDifficulty === "Advanced" && targetDifficulty !== nextQuestion.difficulty;
  const easier = targetDifficulty === "Beginner" && targetDifficulty !== nextQuestion.difficulty;
  const adaptivePrefix = harder
    ? "Adaptive deep dive:"
    : easier
      ? "Adaptive foundation check:"
      : "Adaptive next step:";
  const adaptiveInstruction =
    nextQuestion.category === "behavioral"
      ? harder
        ? "Use a highly specific example, quantify the result, and explain the tradeoff in your decision."
        : easier
          ? "Keep the story simple and concrete, and focus on your action and the result."
          : "Answer with a clear STAR structure and one measurable outcome."
      : harder
        ? "Go one level deeper with tradeoffs, failure modes, and scale constraints."
        : easier
          ? "Focus on the core concept first, then give one simple practical example."
          : "Explain the approach, one tradeoff, and one practical example.";

  return {
    ...nextQuestion,
    prompt: `${adaptivePrefix} ${nextQuestion.prompt} ${adaptiveInstruction}`.trim(),
    difficulty: targetDifficulty,
    selectionReason: `Adapted after question "${answeredQuestion.targetSkill}" scored ${evaluation.score}/10. The next question was tuned to ${targetDifficulty.toLowerCase()} difficulty to keep the interview realistic and responsive.`,
    personalizationSignals: [
      ...new Set([
        ...(nextQuestion.personalizationSignals || []),
        "adaptive difficulty",
        answeredQuestion.targetSkill || null,
      ].filter(Boolean)),
    ],
  };
}

function keywordScore(answer, question) {
  const answerTokens = answer.toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean);
  const promptTokens = question.prompt
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .filter((token) => token.length > 5);

  return promptTokens.filter((token) => answerTokens.includes(token)).length;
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
          ? "The answer established enough context to understand the situation."
          : "The answer needed a clearer setup before moving into actions.",
      },
      {
        label: "Ownership",
        score: clampScore((rubric.accuracy + (signals.hasAction ? 1 : 0)) / 1.5, rubric.accuracy),
        reason: signals.hasAction
          ? "The response showed your role and concrete decisions."
          : "Ownership was vague, so it was harder to judge your direct contribution.",
      },
      {
        label: "Impact",
        score: clampScore((rubric.impact + (signals.hasResult ? 1 : 0)) / 1.5, rubric.impact),
        reason: signals.hasResult
          ? "The answer closed with an outcome, which made the story more credible."
          : "The answer needed a clearer result or business impact.",
      },
      {
        label: "Communication",
        score: rubric.communication,
        reason:
          signals.sentenceCount >= 2
            ? "The answer was reasonably structured and understandable."
            : "The answer was too compressed to communicate the story cleanly.",
      },
    ];
  }

  return [
    {
      label: "Problem Understanding",
      score: clampScore((rubric.accuracy + (signals.overlap > 0 ? 1 : 0)) / 1.5, rubric.accuracy),
      reason:
        signals.overlap > 0
          ? "The answer addressed the core prompt and stayed on the target skill."
          : "The answer touched the topic but did not fully anchor itself to the exact problem.",
    },
    {
      label: "Approach",
      score: rubric.structure,
      reason:
        signals.sentenceCount >= 3
          ? "The response described a workable approach instead of listing disconnected ideas."
          : "The response needed a clearer step-by-step approach.",
    },
    {
      label: "Optimization",
      score: clampScore((rubric.impact + (signals.hasTradeoff ? 1 : 0)) / 1.5, rubric.impact),
      reason:
        signals.hasTradeoff
          ? "The answer discussed tradeoffs, constraints, or scale implications."
          : "Optimization depth was limited because tradeoffs and failure modes were not explored.",
    },
    {
      label: "Communication",
      score: rubric.communication,
      reason:
        signals.words.length >= 30
          ? "The explanation had enough detail to be understandable."
          : "The explanation was brief, which reduced clarity and persuasiveness.",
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

function extractMatchedSignals(question, answer) {
  const answerTokens = new Set(answer.toLowerCase().split(/[^a-z0-9+#.]+/).filter(Boolean));
  const promptTokens = [...new Set(
    question.prompt
      .toLowerCase()
      .split(/[^a-z0-9+#.]+/)
      .filter((token) => token.length > 5),
  )];

  return promptTokens.filter((token) => answerTokens.has(token)).slice(0, 5);
}

function buildRubricFromAnswer(answer, question, overlap, words) {
  const sentenceCount = answer
    .split(/[.!?]+/)
    .map((segment) => segment.trim())
    .filter(Boolean).length;
  const hasMetric = /\b\d+(\.\d+)?(%|ms|s|x)?\b/.test(answer);
  const hasTradeoff =
    /\btradeoff|versus|vs\b|instead of|because|constraint|balance|latency|consistency|scale/i.test(
      answer,
    );
  const hasResult =
    /\bresult|impact|improved|reduced|increased|saved|delivered|launched|resolved\b/i.test(
      answer,
    );
  const hasSituation = /\bwhen|during|while|context|situation|project\b/i.test(answer);
  const hasAction =
    /\bI\b.*\b(designed|implemented|led|fixed|built|created|changed|reworked|debugged)\b/i.test(
      answer,
    );
  const isBehavioral = question.category === "behavioral";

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

  return rubric;
}

function fallbackEvaluation({ answer, question }) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const overlap = keywordScore(answer, question);
  const rubric = buildRubricFromAnswer(answer, question, overlap, words);
  const score = clampScore(
    (rubric.accuracy + rubric.structure + rubric.communication + rubric.impact) / 4,
    5,
  );
  const isBehavioral = question.category === "behavioral";
  const sentenceCount = answer
    .split(/[.!?]+/)
    .map((segment) => segment.trim())
    .filter(Boolean).length;
  const hasMetric = /\b\d+(\.\d+)?(%|ms|s|x)?\b/.test(answer);
  const hasTradeoff =
    /\btradeoff|versus|vs\b|instead of|because|constraint|balance|latency|consistency|scale/i.test(
      answer,
    );
  const hasResult =
    /\bresult|impact|improved|reduced|increased|saved|delivered|launched|resolved\b/i.test(answer);
  const hasSituation = /\bwhen|during|while|context|situation|project\b/i.test(answer);
  const hasAction =
    /\bI\b.*\b(designed|implemented|led|fixed|built|created|changed|reworked|debugged)\b/i.test(
      answer,
    );
  const matchedSignals = extractMatchedSignals(question, answer);
  const signalState = {
    overlap,
    words,
    sentenceCount,
    hasMetric,
    hasTradeoff,
    hasResult,
    hasSituation,
    hasAction,
  };
  const confidence = clampScore(
    4 + (words.length >= 35 ? 2 : 0) + (overlap > 0 ? 1 : 0) + (hasTradeoff ? 1 : 0),
    5,
  );
  const breakdown = buildBreakdown(question, rubric, signalState);
  const verdict = buildVerdict(score, confidence);

  return {
    rubric,
    breakdown,
    score,
    confidence,
    scoreSummary: isBehavioral
      ? "The answer was scored on story structure, ownership, clarity, and demonstrated impact."
      : "The answer was scored on correctness, structure, communication clarity, and engineering impact.",
    verdict,
    strengths: [
      words.length > 45
        ? "Provided a reasonably detailed response instead of a one-line answer."
        : "Kept the response focused on the question.",
      isBehavioral
        ? "Attempted to frame the answer around a real situation instead of staying abstract."
        : overlap > 0
          ? `Referenced concepts related to ${question.targetSkill.toLowerCase()}.`
          : "Attempted to connect the answer back to practical implementation.",
    ],
    weaknesses: [
      words.length < 40
        ? "Answer is too brief to demonstrate depth, tradeoffs, or production experience."
        : isBehavioral
          ? "Could use a clearer STAR structure with situation, action, and measurable result."
          : "Could add clearer structure with context, action, and result.",
      "Missing measurable evidence, edge cases, or a concise summary of impact.",
    ],
    improvements: [
      isBehavioral
        ? "Use a tighter STAR structure: set the context, explain your action, then end with the result."
        : "Use a tighter structure: define the concept, explain the tradeoff, then give a production example.",
      `Anchor the answer to ${question.targetSkill.toLowerCase()} with a concrete decision you made.`,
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
        ? "A strong answer would frame the situation, your action, and a measurable result in a compact STAR format."
        : "A strong answer would define the core concept, explain tradeoffs, and show how it affected reliability, performance, or developer experience.",
    followUp: isBehavioral
      ? "What did you learn from that situation, and how would you handle it differently now?"
      : `What tradeoff would make your approach fail for a larger-scale ${question.category} scenario?`,
  };
}

async function askOpenAI({ instructions, input }) {
  const openai = getOpenAIClient();

  if (!openai) {
    throw new Error("OpenAI is not configured (missing OPENAI_API_KEY).");
  }

  try {
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: instructions },
        { role: "user", content: input },
      ],
    });

    markAISuccess();
    return getTextFromResponse(response);
  } catch (error) {
    markAIError(error.message);
    throw error;
  }
}

function getGeminiTextFromResponse(response) {
  const parts = response?.candidates?.[0]?.content?.parts || [];

  return parts
    .map((part) => part.text || "")
    .join("\n")
    .trim();
}

async function askGemini({ instructions, input }) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini is not configured (missing GEMINI_API_KEY).");
  }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: instructions }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: input }],
          },
        ],
        generationConfig: {
          temperature: 0.2,
        },
      }),
    },
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${errorBody}`);
  }

  const data = await response.json();
  markAISuccess();
  return getGeminiTextFromResponse(data);
}

async function askAI(payload) {
  const provider = getAIProvider();

  if (provider === "gemini") {
    return askGemini(payload);
  }

  if (provider === "openai") {
    return askOpenAI(payload);
  }

  return null;
}

export async function generateNextQuestion(config) {
  const provider = getAIProvider();

  if (provider === "fallback") {
    return buildAdaptiveFallbackQuestion(config);
  }

  try {
    const output = await askAI({
      instructions: buildInterviewSystemPrompt(),
      input: buildAdaptiveQuestionPrompt(config),
    });

    const parsed = extractJsonFromText(output);

    if (!parsed || !parsed.prompt) {
      throw new Error("Invalid adaptive question format from AI.");
    }

    return normalizeQuestion(
      {
        ...parsed,
        adaptationReason: parsed.adaptationReason || parsed.selectionReason || "",
      },
      config.level,
    );
  } catch (error) {
    markAIError(error.message);
    console.warn("Falling back to adaptive local question selection:", error.message);
    return buildAdaptiveFallbackQuestion(config);
  }
}

function buildAdaptiveFallbackQuestion(config) {
  const { answeredQuestions, focusAreas, role, level, interviewType } = config;
  const lastScore = answeredQuestions[answeredQuestions.length - 1]?.evaluation?.score;
  const askedPrompts = new Set(answeredQuestions.map((q) => q.prompt));

  const roleBank =
    questionBank[role] || questionBank[getRoleFamily(role)] || questionBank["Full Stack"];
  const focusBanks = getFocusAreaDetails(focusAreas || [])
    .map((fa) => ({ name: fa.name, bank: focusAreaQuestionBank[fa.name] }))
    .filter((f) => f.bank);

  // Respect the declared interview type instead of always mixing technical
  // and behavioral questions together — a candidate who explicitly chose
  // "Technical" should never be handed a behavioral prompt mid-session.
  const categoriesAllowed =
    interviewType === "Technical"
      ? ["technical"]
      : interviewType === "Behavioral"
        ? ["behavioral"]
        : ["technical", "behavioral"];
  const pickCategories = (bank) =>
    categoriesAllowed.flatMap((cat) => (bank?.[cat] || []).map((q) => ({ ...q, category: cat })));

  let bucket = [];
  let adaptationReason = "";

  if (lastScore !== undefined && lastScore !== null && lastScore < 5) {
    // Struggle: Try to find another question on the same skill
    const lastSkill = answeredQuestions[answeredQuestions.length - 1]?.targetSkill;
    const sameSkillQuestions = [
      ...pickCategories(roleBank),
      ...focusBanks.flatMap((fb) => pickCategories(fb.bank)),
    ].filter((q) => q.targetSkill === lastSkill && !askedPrompts.has(q.prompt));

    if (sameSkillQuestions.length) {
      bucket = sameSkillQuestions;
      adaptationReason = `Deepening focus on ${lastSkill} to establish a firmer performance baseline after a challenging previous answer.`;
    }
  } else if (lastScore >= 8) {
    // Excel: Try to find a harder question
    adaptationReason =
      "Previous answer showed high complexity; shifting to a more advanced probe to test the upper limits of your experience.";
  } else {
    // Moderate or first question
    adaptationReason = lastScore
      ? "Performance was consistent; rotating focus to a new core skill from your profile."
      : "Initializing the interview with a foundational probe aligned with your declared focus areas.";
  }

  if (!bucket.length) {
    // Default: Pick from a focus area not yet covered or role bank
    const coveredSkills = new Set(answeredQuestions.map((q) => q.targetSkill));
    const newFocusQuestions = focusBanks
      .filter((fb) => !coveredSkills.has(fb.name))
      .flatMap((fb) => pickCategories(fb.bank))
      .filter((q) => !askedPrompts.has(q.prompt));

    if (newFocusQuestions.length) {
      bucket = newFocusQuestions;
    } else {
      bucket = pickCategories(roleBank).filter((q) => !askedPrompts.has(q.prompt));
    }
  }

  // Final fallback if everything is asked (unlikely)
  const fallback =
    (bucket.length ? shiftLevelWeighted(bucket, level) : null) ||
    pickCategories(roleBank)[0] ||
    roleBank.technical[0];
  const { prefix, instruction } = getDifficultyInstruction(level, fallback.category || "technical");

  return normalizeQuestion(
    {
      ...fallback,
      prompt: `${prefix} ${fallback.prompt} ${instruction}`.trim(),
      selectionReason: fallback.selectionReason || "Selected from the adaptive fallback bank.",
      adaptationReason: adaptationReason || "Calibrating the next question to your performance trend.",
    },
    level,
  );
}

export async function generateInterviewQuestions(config) {
  const fallbackQuestions = buildFallbackQuestions(config);
  const provider = getAIProvider();

  if (provider === "fallback") {
    markAIError("No supported AI provider key is configured.");
    return { questions: fallbackQuestions, source: "fallback" };
  }

  try {
    const output = await askAI({
      instructions: buildInterviewSystemPrompt(),
      input: buildInterviewPrompt(config),
    });

    const parsed = extractJsonFromText(output);
    const questions = (parsed.questions || [])
      .slice(0, Math.max(1, Math.min(config.questionCount || 5, 10)))
      .map((question) =>
        normalizeQuestion(
          enrichFallbackQuestion(
            question,
            config,
            "AI-generated interview plan",
            question.personalizationSignals || [],
          ),
          config.level,
        ),
      );

    if (!questions.length) {
      return { questions: fallbackQuestions, source: "fallback" };
    }

    return { questions, source: provider };
  } catch (error) {
    markAIError(error.message);
    console.error("Falling back to local question generation:", error.message);
    return { questions: fallbackQuestions, source: "fallback" };
  }
}

// --- Real-time authenticity & integrity detection -------------------------
//
// Two independent signal families are combined, on purpose, so a single
// noisy signal can never tank a candidate's integrity score on its own:
//   1. Behavioral signals captured client-side while the answer was being
//      written (tab/window switches, paste events, implausibly fast bursts
//      of text appearing without matching keystroke timing).
//   2. Linguistic pattern signals read off the submitted text itself,
//      estimating how likely it is to be read from a script or generated
//      text versus spontaneous recall.
// The linguistic pass prefers a real AI call for nuance, but always has a
// deterministic fallback so this feature works with zero configuration,
// matching the rest of the platform's reliability approach.

function heuristicAiLikelihood(answer) {
  const text = (answer || "").trim();
  if (!text) {
    return { aiLikelihood: 0, reason: "No answer text to analyze." };
  }

  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const wordCounts = sentences.map((s) => s.split(/\s+/).filter(Boolean).length);
  const meanLen = wordCounts.reduce((a, b) => a + b, 0) / (wordCounts.length || 1);
  const variance =
    wordCounts.reduce((sum, n) => sum + (n - meanLen) ** 2, 0) / (wordCounts.length || 1);
  const stdDev = Math.sqrt(variance);
  const uniformity = sentences.length >= 3 ? stdDev / (meanLen || 1) : 1; // lower = more uniform

  const lowerText = text.toLowerCase();
  const fillerWords = ["um", "uh", "like ", "you know", "kind of", "sort of", "i mean", "honestly", "actually"];
  const fillerHits = fillerWords.filter((w) => lowerText.includes(w)).length;
  const contractionHits = (text.match(/\b\w+'(t|s|re|ve|ll|d|m)\b/gi) || []).length;
  const aiPhrasingHits = [
    "it's important to note",
    "in conclusion",
    "overall, ",
    "furthermore,",
    "in today's",
    "as an ai",
    "leverage",
    "utilize",
    "delve into",
  ].filter((p) => lowerText.includes(p)).length;

  let score = 30; // baseline: mildly skeptical, most answers are genuine
  const reasons = [];

  if (sentences.length >= 3 && uniformity < 0.18) {
    score += 25;
    reasons.push("sentence lengths are unusually uniform");
  }
  if (fillerHits === 0 && wordCounts.length >= 3) {
    score += 10;
    reasons.push("no filler words or hesitation markers present");
  } else if (fillerHits >= 2) {
    score -= 20;
    reasons.push("natural filler/hesitation words present");
  }
  if (contractionHits === 0 && text.split(/\s+/).length > 25) {
    score += 8;
    reasons.push("no contractions used despite answer length");
  } else if (contractionHits >= 2) {
    score -= 10;
    reasons.push("informal contractions present");
  }
  if (aiPhrasingHits > 0) {
    score += 20;
    reasons.push("phrasing common in AI-generated text detected");
  }

  const aiLikelihood = Math.max(0, Math.min(100, Math.round(score)));
  const reason = reasons.length
    ? `Heuristic signal: ${reasons[0]}.`
    : "No strong scripted-language signals detected.";

  return { aiLikelihood, reason };
}

async function assessLinguisticPattern({ answer, question }) {
  const provider = getAIProvider();

  if (provider === "fallback" || !answer || answer.trim().length < 15) {
    return heuristicAiLikelihood(answer);
  }

  try {
    const output = await askAI({
      instructions: buildAuthenticitySystemPrompt(),
      input: buildAuthenticityPrompt({ answer, question }),
    });
    const parsed = extractJsonFromText(output);
    if (!parsed || typeof parsed.aiLikelihood === "undefined") {
      throw new Error("AI authenticity response was empty or missing aiLikelihood.");
    }
    const rawLikelihood = Number(parsed.aiLikelihood);
    const aiLikelihood = Number.isNaN(rawLikelihood)
      ? 30
      : Math.max(0, Math.min(100, Math.round(rawLikelihood)));
    return {
      aiLikelihood,
      reason: parsed.reason || "AI-assisted linguistic review completed.",
    };
  } catch (error) {
    markAIError(error.message);
    return heuristicAiLikelihood(answer);
  }
}

// Rough, deliberately generous thresholds — these should only fire on
// genuinely implausible cases, not penalize a fast typist or a candidate
// who thinks out loud quickly.
const DIFFICULTY_THINKING_MS = {
  beginner: 5000,
  intermediate: 10000,
  advanced: 18000,
};
const GENEROUS_MS_PER_WORD = 300; // ~200 WPM sustained, already very fast

function checkTimingAnomaly(answer, answerDurationMs, difficulty) {
  if (!answerDurationMs || answerDurationMs <= 0) return null;

  const wordCount = (answer || "").trim().split(/\s+/).filter(Boolean).length;
  if (wordCount < 15) return null; // too short to say anything meaningful

  const thinkingMs = DIFFICULTY_THINKING_MS[(difficulty || "").toLowerCase()] || 10000;
  const expectedMinMs = thinkingMs + wordCount * GENEROUS_MS_PER_WORD;

  if (answerDurationMs < expectedMinMs * 0.4) {
    return `Answer (${wordCount} words) arrived faster than is plausible to read the question, think, and write it for a ${difficulty || "this"} difficulty question.`;
  }
  return null;
}

function computeStyleStats(text) {
  const trimmed = (text || "").trim();
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  const words = trimmed.split(/\s+/).filter(Boolean);
  const avgSentenceLen = sentences.length ? words.length / sentences.length : words.length;
  const contractionRate = (trimmed.match(/\b\w+'(t|s|re|ve|ll|d|m)\b/gi) || []).length / (words.length || 1);
  return { avgSentenceLen, contractionRate, wordCount: words.length };
}

function checkCrossQuestionConsistency(answer, priorAnswerTexts) {
  const meaningfulPrior = (priorAnswerTexts || []).filter((text) => (text || "").trim().split(/\s+/).length >= 15);
  if (meaningfulPrior.length < 2) return null; // need a real baseline, not one data point

  const current = computeStyleStats(answer);
  if (current.wordCount < 15) return null;

  const priorStats = meaningfulPrior.map(computeStyleStats);
  const baseline = {
    avgSentenceLen: priorStats.reduce((sum, s) => sum + s.avgSentenceLen, 0) / priorStats.length,
    contractionRate: priorStats.reduce((sum, s) => sum + s.contractionRate, 0) / priorStats.length,
  };

  // Only flag a sharp, specific reversal: candidate used contractions
  // consistently before and suddenly has none, or sentence length more
  // than doubles/halves versus their own established pattern.
  const sentenceLenRatio = current.avgSentenceLen / (baseline.avgSentenceLen || 1);
  const droppedContractions = baseline.contractionRate > 0.03 && current.contractionRate === 0;

  if (droppedContractions && (sentenceLenRatio > 1.5 || sentenceLenRatio < 0.67)) {
    return "This answer's writing style (sentence length, contraction use) differs sharply from the candidate's other answers in this session.";
  }
  return null;
}

export async function assessAuthenticity({
  answer,
  question,
  behavioral = {},
  difficulty = "",
  priorAnswerTexts = [],
}) {
  const {
    tabSwitches = 0,
    pasteEvents = 0,
    pasteCharCount = 0,
    burstTypingEvents = 0,
    answerDurationMs = 0,
  } = behavioral;

  const flags = [];
  let behavioralPenalty = 0;

  if (tabSwitches > 0) {
    behavioralPenalty += Math.min(30, tabSwitches * 10);
    flags.push(
      tabSwitches === 1
        ? "Left the interview tab once while answering."
        : `Left the interview tab ${tabSwitches} times while answering.`,
    );
  }

  const answerLength = (answer || "").trim().length;
  if (pasteEvents > 0 && pasteCharCount >= Math.max(20, answerLength * 0.4)) {
    behavioralPenalty += 25;
    flags.push("Most of the answer was pasted in rather than typed.");
  } else if (pasteEvents > 0) {
    behavioralPenalty += 8;
    flags.push("Part of the answer was pasted in.");
  }

  if (burstTypingEvents > 0) {
    behavioralPenalty += Math.min(20, burstTypingEvents * 10);
    flags.push("Text appeared faster than plausible manual typing at least once.");
  }

  const timingFlag = checkTimingAnomaly(answer, answerDurationMs, difficulty);
  if (timingFlag) {
    behavioralPenalty += 15;
    flags.push(timingFlag);
  }

  const consistencyFlag = checkCrossQuestionConsistency(answer, priorAnswerTexts);
  if (consistencyFlag) {
    behavioralPenalty += 10;
    flags.push(consistencyFlag);
  }

  const { aiLikelihood, reason } = await assessLinguisticPattern({ answer, question });
  if (aiLikelihood >= 65) {
    flags.push("Linguistic pattern review found strong signs of scripted or generated phrasing.");
  } else if (aiLikelihood >= 40) {
    flags.push("Linguistic pattern review found some signs of scripted phrasing.");
  }

  const linguisticPenalty = aiLikelihood * 0.35;
  const integrityScore = Math.max(0, Math.min(100, Math.round(100 - behavioralPenalty - linguisticPenalty)));

  return {
    tabSwitches,
    pasteEvents,
    pasteCharCount,
    burstTypingEvents,
    answerDurationMs,
    aiLikelihood,
    aiLikelihoodReason: reason,
    integrityScore,
    flags,
  };
}

export async function evaluateInterviewAnswer(payload) {
  const provider = getAIProvider();

  if (provider === "fallback") {
    markAIError("No supported AI provider key is configured.");
    return fallbackEvaluation(payload);
  }

  try {
    const output = await askAI({
      instructions: buildEvaluationSystemPrompt(),
      input: buildEvaluationPrompt(payload),
    });

    const parsed = extractJsonFromText(output);
    const rubric = {
      accuracy: clampScore(parsed.rubric?.accuracy, parsed.score || 5),
      structure: clampScore(parsed.rubric?.structure, parsed.score || 5),
      communication: clampScore(parsed.rubric?.communication, parsed.score || 5),
      impact: clampScore(parsed.rubric?.impact, parsed.score || 5),
    };
    const confidence = clampScore(parsed.confidence, 6);
    const score = clampScore(parsed.score || 0);

    return {
      score,
      rubric,
      breakdown: Array.isArray(parsed.breakdown)
        ? parsed.breakdown
            .map((entry) => ({
              label: entry?.label || "",
              score: clampScore(entry?.score, score),
              reason: entry?.reason || "",
            }))
            .filter((entry) => entry.label)
        : [],
      confidence,
      scoreSummary:
        parsed.scoreSummary ||
        "The score combines correctness, answer structure, communication clarity, and demonstrated impact.",
      verdict: parsed.verdict || buildVerdict(score, confidence),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
      evidenceUsed: Array.isArray(parsed.evidenceUsed) ? parsed.evidenceUsed : [],
      matchedSignals: Array.isArray(parsed.matchedSignals) ? parsed.matchedSignals : [],
      missingSignals: Array.isArray(parsed.missingSignals) ? parsed.missingSignals : [],
      idealAnswerSnippet: parsed.idealAnswerSnippet || "",
      followUp: parsed.followUp || "",
    };
  } catch (error) {
    markAIError(error.message);
    console.error("Falling back to heuristic evaluation:", error.message);
    return fallbackEvaluation(payload);
  }
}

export async function adaptUpcomingQuestion({
  interview,
  answeredQuestion,
  evaluation,
  nextQuestion,
}) {
  if (!nextQuestion || !evaluation) {
    return nextQuestion;
  }

  const provider = getAIProvider();

  if (provider === "fallback") {
    return applyAdaptiveRewrite(nextQuestion, answeredQuestion, evaluation, interview);
  }

  try {
    const output = await askAI({
      instructions: buildAdaptiveQuestionSystemPrompt(),
      input: buildAdaptiveQuestionPrompt({
        interview,
        answeredQuestion,
        evaluation,
        nextQuestion,
      }),
    });

    const parsed = extractJsonFromText(output);

    return normalizeQuestion(
      enrichFallbackQuestion(
        {
          ...nextQuestion,
          prompt: parsed.prompt || nextQuestion.prompt,
          difficulty:
            parsed.difficulty ||
            getAdaptiveDifficulty(nextQuestion.difficulty || interview.level, evaluation.score || 0),
          category: parsed.category || nextQuestion.category,
          targetSkill: parsed.targetSkill || nextQuestion.targetSkill,
          selectionReason:
            parsed.selectionReason ||
            `Adapted after the previous answer scored ${evaluation.score}/10 to keep the next question calibrated.`,
          personalizationSignals:
            Array.isArray(parsed.personalizationSignals) && parsed.personalizationSignals.length
              ? parsed.personalizationSignals
              : [
                  ...(nextQuestion.personalizationSignals || []),
                  "adaptive difficulty",
                  answeredQuestion.targetSkill || null,
                ].filter(Boolean),
        },
        interview,
        "adaptive interviewer rewrite",
      ),
      nextQuestion.difficulty || interview.level,
    );
  } catch (error) {
    markAIError(error.message);
    return applyAdaptiveRewrite(nextQuestion, answeredQuestion, evaluation, interview);
  }
}

function effectiveScore(question) {
  const override = question.evaluation?.humanOverride;
  if (override?.overridden && typeof override.score === "number") {
    return override.score;
  }
  return question.evaluation?.score || 0;
}

function effectiveRubric(question) {
  const override = question.evaluation?.humanOverride;
  if (override?.overridden && override.rubric) {
    return override.rubric;
  }
  return question.evaluation?.rubric || {};
}

export function buildOverallFeedback(questions, context) {
  const completed = questions.filter(
    (question) => question.evaluation && !question.evaluation.isTimeout,
  );
  const scores = completed.map((question) => effectiveScore(question));
  const total = scores.reduce((sum, score) => sum + score, 0);
  const averageScore = completed.length ? Number((total / completed.length).toFixed(1)) : 0;
  const rubricKeys = [
    { key: "accuracy", label: "Accuracy" },
    { key: "structure", label: "Structure" },
    { key: "communication", label: "Communication" },
    { key: "impact", label: "Impact" },
  ];

  const skillTotals = completed.reduce((accumulator, question) => {
    const skill = question.targetSkill || "General";
    accumulator[skill] ??= { total: 0, count: 0 };
    accumulator[skill].total += effectiveScore(question);
    accumulator[skill].count += 1;
    return accumulator;
  }, {});

  const skillScores = Object.entries(skillTotals).map(([skill, value]) => ({
    skill,
    score: Number((value.total / value.count).toFixed(1)),
  }));

  const strongestAreas = [...skillScores]
    .sort((left, right) => right.score - left.score)
    .slice(0, 3)
    .map((entry) => entry.skill);

  const improvementAreas = [...skillScores]
    .sort((left, right) => left.score - right.score)
    .slice(0, 3)
    .map((entry) => entry.skill);
  const rubricAverages = rubricKeys.map(({ key, label }) => {
    const totalForKey = completed.reduce(
      (sum, question) => sum + (effectiveRubric(question)[key] ?? effectiveScore(question)),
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
    .sort((left, right) => effectiveScore(left) - effectiveScore(right))
    .slice(0, 2)
    .map((question) => ({
      prompt: question.prompt,
      targetSkill: question.targetSkill,
      score: effectiveScore(question),
      reason:
        question.evaluation?.missingSignals?.[0] ||
        question.evaluation?.improvements?.[0] ||
        "Needs a clearer retry with stronger evidence.",
    }));
  const recommendedFocusAreas = [...new Set(improvementAreas)].slice(0, 3);

  const hiringSignal =
    averageScore >= 8
      ? "Strong hire signal"
      : averageScore >= 6.5
        ? "Promising but inconsistent"
        : "Needs more focused preparation";
  const overallVerdict =
    averageScore >= 8.5
      ? "Strong hire"
      : averageScore >= 7.2
        ? "Hire"
        : averageScore >= 6
          ? "Leaning hire"
          : averageScore >= 5
            ? "Leaning no hire"
            : "No hire";

  return {
    totalScore: total,
    averageScore,
    strongestAreas,
    improvementAreas,
    rubricAverages,
    weakestQuestions,
    recommendedFocusAreas,
    hiringSignal,
    overallVerdict,
    summary: `This ${context.level.toLowerCase()} ${context.role.toLowerCase()} interview showed the strongest evidence in ${strongestAreas.join(", ") || "general problem solving"}, with the biggest improvement opportunity in ${improvementAreas.join(", ") || "answer depth"}.`,
    recommendedPlan: [
      `Practice one concise STAR-style story aligned with ${context.role.toLowerCase()} delivery.`,
      `Rehearse deeper technical tradeoff explanations for ${improvementAreas[0] || "your weakest area"}.`,
      `Raise your ${weakestRubric?.label?.toLowerCase() || "communication"} score by ending each answer with one explicit outcome or tradeoff.`,
    ],
    learningLoop: {
      nextFocus:
        recommendedFocusAreas[0] ||
        improvementAreas[0] ||
        context.role,
      nextInterviewBlueprint: {
        interviewType: improvementAreas.some((item) => /communication|behavior/i.test(item))
          ? "Behavioral"
          : "Technical",
        level: averageScore >= 8 ? context.level : "Intermediate",
        focusAreas: recommendedFocusAreas,
      },
      studyPrompts: [
        `Re-answer the weakest question in under two minutes and end with one measurable outcome.`,
        `Write one stronger answer for ${improvementAreas[0] || "your weakest area"} that includes a tradeoff and a concrete production example.`,
        `Practice one follow-up defense for ${weakestQuestions[0]?.targetSkill || "the lowest-scoring topic"} without adding filler.`,
      ],
    },
    transparency: {
      questionSelection:
        "Questions are chosen from role, interview type, focus areas, company style, and any resume or job-description context provided.",
      scoring:
        "Scores combine rubric dimensions for accuracy, structure, communication, and impact rather than a single opaque grade.",
      fallbackBehavior:
        "If the live AI provider fails, the platform switches to deterministic question and evaluation logic instead of breaking the session.",
    },
    radar: skillScores,
  };
}

export async function mintRealtimeToken({ voice = "marin" } = {}) {
  if (getAIProvider() !== "openai" || !process.env.OPENAI_API_KEY) {
    markAIError("Realtime voice token is only available with an OpenAI provider configuration.");
    return null;
  }

  const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-realtime-preview",
      voice,
      modalities: ["audio", "text"],
    }),
  });

  if (!response.ok) {
    markAIError(`Realtime token request failed: ${response.status}`);
    throw new Error(`Failed to mint realtime token: ${response.status}`);
  }

  markAISuccess();
  return response.json();
}

export function getAIStatus() {
  const provider = getAIProvider();
  const configured =
    (provider === "gemini" && Boolean(process.env.GEMINI_API_KEY)) ||
    (provider === "openai" && Boolean(process.env.OPENAI_API_KEY));

  return {
    provider,
    configured,
    model:
      provider === "gemini"
        ? process.env.GEMINI_MODEL || "gemini-2.5-flash"
        : process.env.OPENAI_MODEL || "gpt-4o-mini",
    lastError: aiStatus.lastError,
    lastSuccessAt: aiStatus.lastSuccessAt,
  };
}

// --- Post-results doubt clarification -------------------------------------
//
// Once an interview is completed and the candidate has seen their scores,
// this lets them ask follow-up questions about *why* they were scored a
// certain way, or to have the ideal answer explained further — grounded in
// their own actual transcript and evaluations, not a generic Q&A.

function buildDoubtClarificationContext(interview) {
  const lines = [];
  lines.push(`Role: ${interview.role} | Level: ${interview.level} | Interview type: ${interview.interviewType || "Mixed"}`);
  if (interview.overallFeedback) {
    lines.push(`Overall average score: ${interview.overallFeedback.averageScore ?? "N/A"}/10`);
    lines.push(`Hiring signal: ${interview.overallFeedback.hiringSignal || "N/A"}`);
    if (interview.overallFeedback.scoreSummary) {
      lines.push(`Overall summary: ${interview.overallFeedback.scoreSummary}`);
    }
  }
  lines.push("");
  lines.push("Question-by-question transcript and grading:");
  (interview.questions || []).forEach((q, i) => {
    lines.push(`\nQ${i + 1} (${q.category || "technical"}, target skill: ${q.targetSkill || "n/a"}): ${q.prompt}`);
    lines.push(`Candidate's answer: ${q.answerText || "(no answer)"}`);
    if (q.evaluation) {
      lines.push(`Score given: ${q.evaluation.score ?? "N/A"}/10`);
      if (q.evaluation.scoreSummary) lines.push(`Reasoning: ${q.evaluation.scoreSummary}`);
      if (Array.isArray(q.evaluation.strengths) && q.evaluation.strengths.length) {
        lines.push(`Strengths noted: ${q.evaluation.strengths.join("; ")}`);
      }
      if (Array.isArray(q.evaluation.weaknesses) && q.evaluation.weaknesses.length) {
        lines.push(`Weaknesses noted: ${q.evaluation.weaknesses.join("; ")}`);
      }
      if (q.evaluation.idealAnswerSnippet) {
        lines.push(`Ideal answer guidance given: ${q.evaluation.idealAnswerSnippet}`);
      }
    }
  });
  return lines.join("\n");
}

function buildDoubtClarificationSystemPrompt() {
  return [
    "You are a supportive, precise interview coach helping a candidate understand the feedback they already received on a completed mock interview.",
    "You have the full transcript of their answers and the scores/reasoning already given. Answer their question directly, referencing the specific question number and their actual answer where relevant.",
    "Do not re-grade or change any score — your job is to explain the existing feedback more clearly, not to issue a new verdict.",
    "If asked for a model answer, give a concise, concrete one grounded in the actual question asked.",
    "Keep responses focused and conversational, 2-5 short paragraphs at most. Do not restate the entire transcript back to them.",
  ].join(" ");
}

function fallbackDoubtResponse(interview, message) {
  const lower = (message || "").toLowerCase();
  const questionNumberMatch = lower.match(/q(?:uestion)?\s*(\d+)/);
  if (questionNumberMatch) {
    const idx = parseInt(questionNumberMatch[1], 10) - 1;
    const q = interview.questions?.[idx];
    if (q?.evaluation) {
      const parts = [`On Question ${idx + 1}, you scored ${q.evaluation.score ?? "N/A"}/10.`];
      if (q.evaluation.scoreSummary) parts.push(q.evaluation.scoreSummary);
      if (Array.isArray(q.evaluation.weaknesses) && q.evaluation.weaknesses.length) {
        parts.push(`The main gaps noted were: ${q.evaluation.weaknesses.join("; ")}.`);
      }
      if (q.evaluation.idealAnswerSnippet) {
        parts.push(`A stronger answer would include: ${q.evaluation.idealAnswerSnippet}`);
      }
      return parts.join(" ");
    }
  }
  if (interview.overallFeedback?.scoreSummary) {
    return `Here's the overall assessment again: ${interview.overallFeedback.scoreSummary} If you tell me which question number you'd like to go deeper on, I can walk through that one specifically.`;
  }
  return "I can walk through any specific question's score or the overall feedback in more detail — just let me know which question number you'd like to revisit, or ask about the overall result.";
}

export async function answerInterviewDoubt({ interview, message, history = [] }) {
  const provider = getAIProvider();

  if (provider === "fallback") {
    return { reply: fallbackDoubtResponse(interview, message), source: "fallback" };
  }

  try {
    const historyText = history
      .slice(-8)
      .map((turn) => `${turn.role === "user" ? "Candidate" : "Coach"}: ${turn.text}`)
      .join("\n");

    const input = [
      buildDoubtClarificationContext(interview),
      historyText ? `\nPrior conversation so far:\n${historyText}` : "",
      `\nCandidate's new question: ${message}`,
    ].join("\n");

    const output = await askAI({
      instructions: buildDoubtClarificationSystemPrompt(),
      input,
    });

    if (!output || !output.trim()) {
      throw new Error("Empty response from AI provider.");
    }

    return { reply: output.trim(), source: provider };
  } catch (error) {
    markAIError(error.message);
    console.warn("Falling back to deterministic doubt response:", error.message);
    return { reply: fallbackDoubtResponse(interview, message), source: "fallback" };
  }
}
