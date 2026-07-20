/**
 * @param {{ seconds: number }} props
 */
export default function RateLimitWarning({ seconds }) {
  if (seconds <= 0) return null;

  return (
    <div className="rounded-[var(--radius-md)] border border-[rgba(255,184,77,0.25)] bg-[rgba(255,184,77,0.08)] px-4 py-3 text-[13px] text-[#fcd34d]">
      Too many attempts, please wait {seconds} seconds.
    </div>
  );
}
