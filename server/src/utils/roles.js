const roleFamilyMap = {
  Frontend: "frontend",
  "Frontend Engineer": "frontend",
  Backend: "backend",
  "Backend Engineer": "backend",
  "Full Stack": "fullstack",
  "Software Engineer": "software",
  "Mobile Engineer": "frontend",
  "QA Engineer": "qa",
  "Test Engineer": "qa",
  "Site Reliability Engineer": "sre",
  DevOps: "sre",
  "Hardware Engineer": "hardware",
  "Solutions Architect": "architecture",
  "Engineering Manager": "engineering-management",
  "Technical Program Manager": "program",
  "Program Manager": "program",
  "Product Manager": "product",
  "Product Designer": "design",
  "Design Manager": "design-management",
  "Visual Designer": "design",
  "User Researcher": "research",
  "Product Marketing Manager": "marketing",
  "Growth Marketing Manager": "marketing",
  "Marketing Manager": "marketing",
  "Data Engineer": "data-engineering",
  "Data Scientist": "data-science",
  "Machine Learning Engineer": "ml-engineering",
  "Data Analyst": "analytics",
  "Product Analyst": "analytics",
  "Quantitative Developer": "quant",
  "Quantitative Researcher": "quant",
  "Quantitative Trader": "quant",
  "Security Engineer": "security-engineering",
  "Security Analyst": "security-analysis",
  "Cybersecurity Specialist": "security-engineering",
  "Penetration Tester": "offensive-security",
  "Ethical Hacker": "offensive-security",
  "GRC Analyst": "grc",
  "IAM Analyst": "iam",
  "CTI Analyst": "cti",
  "BizOps & Strategy": "business-strategy",
  "Business Analyst": "business-analysis",
  "Finance and Strategy": "finance-strategy",
  "Chief of Staff": "strategy-operations",
  "Business Development": "business-development",
  "Management Consultant": "consulting",
  "Customer Success Manager": "customer-success",
  "Account Manager": "account-management",
  "Sales Representative": "sales",
  Recruiter: "recruiting",
  "Private Equity": "investing",
  "Investment Banking": "investing",
  "Venture Capital": "investing",
};

export function normalizeRoleName(role) {
  if (role === "Frontend") {
    return "Frontend Engineer";
  }

  if (role === "Backend") {
    return "Backend Engineer";
  }

  return role || "Software Engineer";
}

export function getRoleFamily(role) {
  return roleFamilyMap[normalizeRoleName(role)] || "software";
}
