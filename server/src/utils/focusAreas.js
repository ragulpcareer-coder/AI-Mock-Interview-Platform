export const focusAreaGroups = [
  {
    label: "Technical Domains",
    items: [
      {
        name: "Data Structures & Algorithms",
        subtopics: [
          "Arrays & Strings",
          "Linked Lists",
          "Stacks & Queues",
          "Trees & Binary Trees",
          "Graphs",
          "Recursion & Backtracking",
          "Sorting & Searching",
          "Dynamic Programming",
          "Greedy Algorithms",
          "Bit Manipulation",
        ],
      },
      {
        name: "System Design",
        subtopics: [
          "Scalability",
          "Load Balancing",
          "Caching",
          "Database Design",
          "API Design",
          "Microservices vs Monolith",
          "Message Queues",
          "CAP Theorem",
          "Rate Limiting",
          "High Availability",
        ],
      },
      {
        name: "Operating Systems",
        subtopics: [
          "Processes & Threads",
          "Memory Management",
          "Concurrency",
          "Deadlocks",
          "Scheduling",
          "Synchronization",
        ],
      },
      {
        name: "Cybersecurity",
        subtopics: [
          "Authentication & Authorization",
          "OWASP Top 10",
          "SQL Injection / XSS / CSRF",
          "Encryption & Hashing",
          "Network Security Basics",
          "Secure Coding Practices",
          "API Security",
          "Zero Trust Architecture",
          "Threat Modeling",
        ],
      },
      {
        name: "Computer Networks",
        subtopics: [
          "OSI & TCP/IP Models",
          "HTTP / HTTPS",
          "DNS",
          "IP Addressing & Subnetting",
          "Routing & Switching",
          "Firewalls & NAT",
          "Load Balancers",
          "Network Protocols",
        ],
      },
      {
        name: "Artificial Intelligence / Machine Learning",
        subtopics: [
          "Supervised vs Unsupervised Learning",
          "Classification & Regression",
          "Model Evaluation",
          "Overfitting & Underfitting",
          "Neural Networks Basics",
          "NLP Basics",
          "Prompt Engineering",
          "LLM Concepts",
        ],
      },
      {
        name: "Databases",
        subtopics: [
          "SQL",
          "NoSQL",
          "Database Design",
          "Transactions & ACID",
          "Indexing & Query Optimization",
          "Replication & Sharding",
          "CAP Theorem",
        ],
      },
    ],
  },
  {
    label: "Development Skills",
    items: [
      {
        name: "Frontend Engineering",
        subtopics: [
          "HTML, CSS, JavaScript",
          "React Basics",
          "Component Design",
          "Performance Optimization",
          "State Management",
          "API Integration",
          "Responsive Design",
          "Accessibility",
        ],
      },
      {
        name: "Backend Engineering",
        subtopics: [
          "REST API Design",
          "Authentication",
          "Middleware",
          "Error Handling",
          "Rate Limiting",
          "File Uploads",
          "WebSockets",
          "Logging & Monitoring",
        ],
      },
      {
        name: "Debugging",
        subtopics: [
          "Reading Stack Traces",
          "Identifying Bugs",
          "Log Analysis",
          "Performance Bottlenecks",
          "Memory Leaks",
          "Edge Case Handling",
        ],
      },
      {
        name: "Performance",
        subtopics: [
          "Frontend Optimization",
          "Backend Optimization",
          "Caching Strategies",
          "CDN Usage",
          "Database Optimization",
          "Load Testing",
        ],
      },
    ],
  },
  {
    label: "Interview Topics",
    items: [
      {
        name: "Behavioral",
        subtopics: [
          "Tell me about yourself",
          "Conflict resolution",
          "Leadership",
          "Teamwork",
          "Failure & learning",
          "Strengths & weaknesses",
          "Career goals",
        ],
      },
      {
        name: "DevOps / Deployment",
        subtopics: [
          "CI/CD",
          "Docker Basics",
          "Cloud Fundamentals",
          "Monitoring & Logging",
          "Environment Management",
          "Scaling & Deployment",
        ],
      },
    ],
  },
];

export const focusAreaMap = Object.fromEntries(
  focusAreaGroups.flatMap((group) =>
    group.items.map((item) => [item.name, item]),
  ),
);

focusAreaMap.Frontend = focusAreaMap["Frontend Engineering"];
focusAreaMap.Backend = focusAreaMap["Backend Engineering"];
focusAreaMap.React = focusAreaMap["Frontend Engineering"];
focusAreaMap["Node.js"] = focusAreaMap["Backend Engineering"];
focusAreaMap.Security = focusAreaMap.Cybersecurity;

export function getFocusAreaDetails(focusAreas = []) {
  return focusAreas
    .map((name) => focusAreaMap[name])
    .filter(Boolean);
}

export function buildFocusAreaContext(focusAreas = []) {
  const details = getFocusAreaDetails(focusAreas);

  if (!details.length) {
    return "No specific subtopics provided.";
  }

  return details
    .map((item) => `${item.name}: ${item.subtopics.slice(0, 6).join(", ")}`)
    .join("\n");
}
