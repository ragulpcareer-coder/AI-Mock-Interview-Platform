import { XCircle } from "lucide-react";

/**
 * @param {{ message: string }} props
 */
export default function ErrorBanner({ message }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="login-error-banner flex items-start gap-2 rounded-[var(--radius-md)] border border-[rgba(248,113,113,0.25)] bg-[rgba(248,113,113,0.08)] px-4 py-3 text-[13px] text-[var(--accent-red)]"
    >
      <XCircle size={16} className="mt-0.5 shrink-0 text-[var(--accent-red)]" />
      <span>{message}</span>
    </div>
  );
}
