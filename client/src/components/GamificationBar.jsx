import { computeGamificationStats } from "../data/gamification.js";
import { useInterview } from "../context/InterviewContext.jsx";

export default function GamificationBar() {
  const { history } = useInterview();
  const { currentLevel, progressToNext, xp, stats } = computeGamificationStats(history);

  return (
    <div className="gamification-bar">
      <div className="level-info">
        <span className="level-badge">Lv.{currentLevel.level}</span>
        <div>
          <strong>{currentLevel.label}</strong>
          <p>{xp} XP total</p>
        </div>
      </div>
      <div className="xp-track">
        <div className="xp-fill" style={{ width: `${progressToNext}%` }} />
      </div>
      <div className="streak-chip">
        <span>🔥</span>
        <strong>{stats.streak}</strong>
        <span>day streak</span>
      </div>
    </div>
  );
}
