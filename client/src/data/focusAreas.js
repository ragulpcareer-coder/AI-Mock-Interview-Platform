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
          "Dynamic Programming",
        ],
      },
      {
        name: "System Design",
        subtopics: [
          "Scalability",
          "Load Balancing",
          "Caching",
          "API Design",
          "Rate Limiting",
          "High Availability",
        ],
      },
      {
        name: "Data Analysis & Visualization",
        subtopics: [
          "SQL & Joins",
          "Dashboarding",
          "Matplotlib / Seaborn",
          "Statistical Significance",
          "Data Cleaning",
          "Insights Communication",
        ],
      },
      {
        name: "Cloud Infrastructure",
        subtopics: [
          "AWS / GCP / Azure",
          "Terraform (IaC)",
          "Serverless",
          "Networking & VPC",
          "IAM & Security",
          "Cost Optimization",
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
          "XSS / CSRF / Injection",
          "Encryption & Hashing",
          "API Security",
          "Threat Modeling",
        ],
      },
      {
        name: "Computer Networks",
        subtopics: [
          "OSI & TCP/IP",
          "HTTP / HTTPS",
          "DNS",
          "Subnetting",
          "Load Balancers",
          "TCP / UDP",
        ],
      },
      {
        name: "Artificial Intelligence / Machine Learning",
        subtopics: [
          "Classification & Regression",
          "Model Evaluation",
          "Overfitting",
          "Neural Networks",
          "Prompt Engineering",
          "LLM Concepts",
        ],
      },
      {
        name: "Databases",
        subtopics: [
          "SQL",
          "NoSQL",
          "Normalization",
          "Transactions & ACID",
          "Indexing",
          "Replication & Sharding",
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
          "React Basics",
          "State Management",
          "API Integration",
          "Responsive Design",
          "Accessibility",
          "Performance Optimization",
        ],
      },
      {
        name: "Backend Engineering",
        subtopics: [
          "REST APIs",
          "Authentication",
          "Middleware",
          "Error Handling",
          "WebSockets",
          "Logging & Monitoring",
        ],
      },
      {
        name: "Mobile Development",
        subtopics: [
          "iOS (Swift)",
          "Android (Kotlin)",
          "React Native",
          "Mobile Performance",
          "Push Notifications",
          "App Store Deployment",
        ],
      },
      {
        name: "QA & Testing",
        subtopics: [
          "Unit Testing",
          "Integration Testing",
          "End-to-End (Cypress/Playwright)",
          "Regression Testing",
          "Test Strategy",
          "CI/CD Pipeline Integration",
        ],
      },
      {
        name: "Debugging",
        subtopics: [
          "Stack Traces",
          "Bug Isolation",
          "Log Analysis",
          "Performance Bottlenecks",
          "Memory Leaks",
          "Edge Cases",
        ],
      },
      {
        name: "Performance",
        subtopics: [
          "Lazy Loading",
          "Caching",
          "CDN Usage",
          "Database Optimization",
          "Backend Optimization",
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
          "Career goals",
        ],
      },
      {
        name: "Product Management",
        subtopics: [
          "Prioritization",
          "Roadmap Strategy",
          "Metrics (North Star)",
          "Product Design",
          "Stakeholder Management",
          "User Empathy",
        ],
      },
      {
        name: "DevOps / Deployment",
        subtopics: [
          "CI/CD",
          "Docker Basics",
          "Cloud Basics",
          "Monitoring",
          "Environment Management",
          "Scaling & Deployment",
        ],
      },
    ],
  },
];

export const focusAreaMap = Object.fromEntries(
  focusAreaGroups.flatMap((group) => group.items.map((item) => [item.name, item])),
);

focusAreaMap.Frontend = focusAreaMap["Frontend Engineering"];
focusAreaMap.Backend = focusAreaMap["Backend Engineering"];
focusAreaMap.React = focusAreaMap["Frontend Engineering"];
focusAreaMap["Node.js"] = focusAreaMap["Backend Engineering"];
focusAreaMap.Security = focusAreaMap.Cybersecurity;
focusAreaMap["Security Engineering"] = focusAreaMap.Cybersecurity;
