export default function BadgeGrid({ earnedBadges, allBadges }) {
  return (
    <div className="badge-grid">
      {allBadges.map((badge) => {
        const earned = earnedBadges.some((b) => b.id === badge.id);
        return (
          <div
            key={badge.id}
            className={`badge-card ${earned ? "earned" : "locked"}`}
            title={badge.description}
          >
            <span className="badge-icon">{earned ? badge.icon : "🔒"}</span>
            <strong>{badge.label}</strong>
            <p>{badge.description}</p>
          </div>
        );
      })}
    </div>
  );
}
