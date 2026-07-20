const BADGES = [
  {
    id: "first_session",
    label: "First Step",
    description: "Completed your first interview",
    icon: "🎯",
    condition: (stats) => stats.totalCompleted >= 1,
  },
  {
    id: "third_session",
    label: "Getting Started",
    description: "Completed 3 interviews",
    icon: "🔥",
    condition: (stats) => stats.totalCompleted >= 3,
  },
  {
    id: "ten_sessions",
    label: "Committed",
    description: "Completed 10 interviews",
    icon: "💪",
    condition: (stats) => stats.totalCompleted >= 10,
  },
  {
    id: "score_7",
    label: "Strong Signal",
    description: "Scored 7+ in a session",
    icon: "⭐",
    condition: (stats) => stats.bestScore >= 7,
  },
  {
    id: "score_9",
    label: "Elite Performer",
    description: "Scored 9+ in a session",
    icon: "🏆",
    condition: (stats) => stats.bestScore >= 9,
  },
  {
    id: "streak_3",
    label: "On a Roll",
    description: "3-day practice streak",
    icon: "🌊",
    condition: (stats) => stats.streak >= 3,
  },
  {
    id: "streak_7",
    label: "Week Warrior",
    description: "7-day practice streak",
    icon: "⚡",
    condition: (stats) => stats.streak >= 7,
  },
  {
    id: "all_rounder",
    label: "All-Rounder",
    description: "Practiced 3 different roles",
    icon: "🎭",
    condition: (stats) => stats.uniqueRoles >= 3,
  },
  {
    id: "behavioral_master",
    label: "Storyteller",
    description: "Completed 5 behavioral interviews",
    icon: "📖",
    condition: (stats) => stats.behavioralCount >= 5,
  },
  {
    id: "technical_master",
    label: "Code Warrior",
    description: "Completed 5 technical interviews",
    icon: "💻",
    condition: (stats) => stats.technicalCount >= 5,
  },
];

const LEVELS = [
  { level: 1, label: "Novice", minXP: 0, maxXP: 100 },
  { level: 2, label: "Practitioner", minXP: 100, maxXP: 300 },
  { level: 3, label: "Competent", minXP: 300, maxXP: 600 },
  { level: 4, label: "Proficient", minXP: 600, maxXP: 1000 },
  { level: 5, label: "Expert", minXP: 1000, maxXP: 1500 },
  { level: 6, label: "Master", minXP: 1500, maxXP: Infinity },
];

export function computeGamificationStats(history) {
  const completed = history.filter((i) => i.status === "completed");
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Streak calculation
  const sessionDays = [
    ...new Set(
      completed.map((i) => {
        const d = new Date(i.completedAt || i.createdAt);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      }),
    ),
  ].sort((a, b) => b - a);

  let streak = 0;
  let checkDay = today.getTime();
  for (const day of sessionDays) {
    if (day === checkDay || day === checkDay - 86400000) {
      streak++;
      checkDay = day - 86400000;
    } else {
      break;
    }
  }

  const bestScore = Math.max(0, ...completed.map((i) => i.overallFeedback?.averageScore || 0));
  const uniqueRoles = new Set(completed.map((i) => i.role)).size;
  const behavioralCount = completed.filter((i) => i.interviewType === "Behavioral").length;
  const technicalCount = completed.filter((i) => i.interviewType === "Technical").length;

  // XP calculation: 10 XP per completed session + bonus for high scores
  const xp = completed.reduce((sum, i) => {
    const score = i.overallFeedback?.averageScore || 0;
    return sum + 10 + Math.floor(score * 2);
  }, 0);

  const currentLevel = LEVELS.slice()
    .reverse()
    .find((l) => xp >= l.minXP) || LEVELS[0];
  const nextLevel = LEVELS[currentLevel.level] || currentLevel;
  const progressToNext =
    currentLevel.maxXP === Infinity
      ? 100
      : Math.min(
          100,
          Math.round(((xp - currentLevel.minXP) / (currentLevel.maxXP - currentLevel.minXP)) * 100),
        );

  const stats = {
    totalCompleted: completed.length,
    bestScore,
    streak,
    uniqueRoles,
    behavioralCount,
    technicalCount,
    xp,
  };
  const earnedBadges = BADGES.filter((b) => b.condition(stats));

  return { stats, earnedBadges, allBadges: BADGES, currentLevel, nextLevel, progressToNext, xp };
}

export { BADGES, LEVELS };
