export default function StatCard({ label, value, helper, tone = "default" }) {
  return (
    <article className={`stat-card ${tone}`.trim()}>
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      <p className="stat-helper">{helper}</p>
    </article>
  );
}
