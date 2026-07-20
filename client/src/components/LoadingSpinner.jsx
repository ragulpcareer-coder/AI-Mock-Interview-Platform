import { Loader2 } from "lucide-react";

/**
 * @param {{ className?: string }} props
 */
export default function LoadingSpinner({ className = "" }) {
  return <Loader2 className={`animate-spin ${className}`.trim()} size={18} aria-hidden="true" />;
}
