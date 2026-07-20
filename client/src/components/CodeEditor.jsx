import { useState } from "react";

const LANGUAGE_STARTERS = {
  javascript: "// Write your solution here\nfunction solution() {\n  \n}\n",
  python: "# Write your solution here\ndef solution():\n    pass\n",
  java: "// Write your solution here\npublic class Solution {\n    public void solve() {\n        \n    }\n}\n",
  cpp: "// Write your solution here\n#include <iostream>\nusing namespace std;\n\nvoid solution() {\n    \n}\n",
  typescript: "// Write your solution here\nfunction solution(): void {\n  \n}\n",
};

export default function CodeEditor({ value, onChange, questionCategory, onPaste }) {
  const [language, setLanguage] = useState("javascript");

  // Only show code editor for technical questions
  if (questionCategory !== "technical") {
    return null;
  }

  const handleLanguageChange = (lang) => {
    setLanguage(lang);
    onChange(LANGUAGE_STARTERS[lang]);
  };

  return (
    <div className="code-editor-wrap">
      <div className="code-editor-toolbar">
        <span className="field-label">Language</span>
        <div className="inline-chip-row">
          {Object.keys(LANGUAGE_STARTERS).map((lang) => (
            <button
              key={lang}
              type="button"
              className={`pill-button ${language === lang ? "active" : ""}`}
              onClick={() => handleLanguageChange(lang)}
            >
              {lang}
            </button>
          ))}
        </div>
      </div>
      <div className="code-editor-surface">
        <textarea
          aria-label={`${language} answer editor`}
          spellCheck="false"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onPaste={onPaste}
          className="code-editor-textarea"
        />
      </div>
      <p className="upload-note">
        Write your solution above. Add comments explaining your approach and any tradeoffs.
        The AI evaluates your logic, structure, and explanation — not just whether code runs.
      </p>
    </div>
  );
}
