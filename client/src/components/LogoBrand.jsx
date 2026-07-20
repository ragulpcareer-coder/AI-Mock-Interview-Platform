import { Radio } from "lucide-react";

export function LogoBrand() {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div
        style={{
          width: 44,
          height: 44,
          minWidth: 44,
          minHeight: 44,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 16,
          border: "1px solid rgba(0,212,200,0.25)",
          background: "rgba(0,212,200,0.12)",
          color: "#00D4C8",
          boxShadow: "0 0 24px rgba(0,212,200,0.18)",
          flexShrink: 0,
        }}
      >
        <Radio size={22} strokeWidth={2.2} style={{ display: "block", flexShrink: 0 }} />
      </div>
      <div>
        <p
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "var(--text-primary)",
            lineHeight: 1.2,
          }}
        >
          SignalHire
        </p>
        <p
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.28em",
            color: "#7BE8DE",
            lineHeight: 1.4,
            marginTop: 2,
          }}
        >
          AI Interview Workspace
        </p>
      </div>
    </div>
  );
}

export default LogoBrand;
