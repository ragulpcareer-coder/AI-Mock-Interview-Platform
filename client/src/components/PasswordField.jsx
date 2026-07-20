import { Eye, EyeOff, Lock } from "lucide-react";
import InputField from "./InputField.jsx";

/**
 * @param {import("./InputField.jsx").default extends never ? never : {
 *   id: string,
 *   label: string,
 *   value: string,
 *   onChange: (value: string) => void,
 *   onBlur?: () => void,
 *   error?: string,
 *   showPassword: boolean,
 *   onTogglePassword: () => void,
 * }} props
 */
export default function PasswordField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  showPassword,
  onTogglePassword,
}) {
  return (
    <InputField
      id={id}
      label={label}
      icon={<Lock size={16} />}
      type={showPassword ? "text" : "password"}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      autoComplete="current-password"
      placeholder="Enter your password"
      error={error}
      rightSlot={
        <button
          type="button"
          aria-label={showPassword ? "Hide password" : "Show password"}
          className="rounded-md p-1 text-[var(--text-muted)] transition hover:text-[var(--accent)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-deep)]"
          onClick={onTogglePassword}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      }
    />
  );
}
