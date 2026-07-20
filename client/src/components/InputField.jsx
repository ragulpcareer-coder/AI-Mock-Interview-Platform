import { AlertCircle } from "lucide-react";

/**
 * @param {{
 *   id: string,
 *   label: string,
 *   icon: import("lucide-react").LucideIcon,
 *   value: string,
 *   onChange: (event: import("react").ChangeEvent<HTMLInputElement>) => void,
 *   onBlur?: (event: import("react").FocusEvent<HTMLInputElement>) => void,
 *   type?: string,
 *   placeholder?: string,
 *   autoComplete?: string,
 *   inputMode?: import("react").HTMLInputTypeAttribute | undefined,
 *   error?: string,
 *   rightElement?: import("react").ReactNode,
 * }} props
 */
export default function InputField({
  id,
  label,
  icon: Icon,
  value,
  onChange,
  onBlur,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  error,
  rightElement,
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <label
        htmlFor={id}
        style={{
          display: "block",
          fontSize: 14,
          fontWeight: 600,
          color: "var(--text-secondary)",
          marginBottom: 6,
        }}
      >
        {label}
      </label>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        <div
          style={{
            position: "absolute",
            left: 16,
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-muted)",
            display: "flex",
            pointerEvents: "none",
            zIndex: 1,
          }}
        >
          <Icon size={18} />
        </div>
        <input
          id={id}
          aria-label={label}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={(event) => {
            event.target.style.borderColor = error ? "var(--accent-red)" : "var(--border-default)";
            event.target.style.boxShadow = "none";
            if (onBlur) onBlur(event);
          }}
          onFocus={(event) => {
            event.target.style.borderColor = error ? "var(--accent-red)" : "var(--accent)";
            event.target.style.boxShadow = error
              ? "0 0 0 3px rgba(248,113,113,0.15)"
              : "0 0 0 3px var(--accent-dim)";
          }}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          style={{
            width: "100%",
            height: 52,
            paddingLeft: 46,
            paddingRight: rightElement ? 46 : 16,
            background: "rgba(255, 255, 255, 0.94)",
            border: `1.5px solid ${error ? "var(--accent-red)" : "rgba(203, 213, 225, 0.8)"}`,
            borderRadius: "14px",
            color: "#0f172a",
            fontSize: 15,
            fontWeight: 500,
            fontFamily: "var(--font-sans)",
            outline: "none",
            boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
            transition: "border-color var(--transition-fast), box-shadow var(--transition-fast)",
          }}
        />
        {rightElement && (
          <div style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)" }}>
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            fontSize: 12,
            color: "var(--accent-red)",
            marginTop: 2,
          }}
        >
          <AlertCircle size={12} />
          {error}
        </p>
      )}
    </div>
  );
}
