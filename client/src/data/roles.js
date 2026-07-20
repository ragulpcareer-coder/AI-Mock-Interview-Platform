export const roleGroups = [
  {
    label: "Engineering",
    roles: [
      { value: "Frontend Engineer", description: "UI systems and client performance." },
      { value: "Backend Engineer", description: "API, data, and reliability depth." },
      { value: "Full Stack", description: "End-to-end system execution." },
      { value: "Mobile Developer", description: "iOS, Android, React Native." },
      { value: "DevOps Engineer", description: "CI/CD, infra, reliability." },
      { value: "Cloud Architect", description: "AWS/GCP/Azure system design." },
    ],
  },
  {
    label: "Data & AI",
    roles: [
      { value: "Data Analyst", description: "SQL, dashboards, business insight." },
      { value: "ML Engineer", description: "Model training, deployment, MLOps." },
    ],
  },
  {
    label: "Product & QA",
    roles: [
      { value: "Product Manager", description: "Roadmap, prioritization, metrics." },
      { value: "QA Engineer", description: "Testing strategy, automation, quality." },
      { value: "Security Engineer", description: "AppSec, pentest, threat modeling." },
    ],
  },
];

export const roleOptions = roleGroups.flatMap((group) => group.roles);

export const roleMap = roleOptions.reduce((accumulator, item) => {
  accumulator[item.value] = item;
  return accumulator;
}, {});

const roleAliases = {
  Frontend: "Frontend Engineer",
  Backend: "Backend Engineer",
  "ML Engineer": "ML Engineer",
};

const roleFamilies = {
  "Frontend Engineer": "frontend",
  "Backend Engineer": "backend",
  "Full Stack": "fullstack",
  "Mobile Developer": "frontend",
  "DevOps Engineer": "sre",
  "Cloud Architect": "architecture",
  "Data Analyst": "analytics",
  "ML Engineer": "ml-engineering",
  "Product Manager": "product",
  "QA Engineer": "qa",
  "Security Engineer": "security-engineering",
};

export function normalizeRoleName(role) {
  const normalized = roleAliases[role] || role || "Full Stack";
  // Fallback if the role isn't in our new map
  return roleMap[normalized] ? normalized : "Full Stack";
}

export function getRoleOption(role) {
  return roleMap[normalizeRoleName(role)] || roleMap["Full Stack"];
}

export function getRoleFamily(role) {
  return roleFamilies[normalizeRoleName(role)] || "software";
}
