import { useState } from 'react';

export default function HelpTip({ text, position = 'top' }) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="help-tip-wrap">
      <button type="button" className="help-tip-trigger"
        onMouseEnter={() => setVisible(true)} onMouseLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)} onBlur={() => setVisible(false)}
        aria-label="Help">?</button>
      {visible && (
        <span className={`help-tip-popup help-tip-${position}`}>{text}</span>
      )}
    </span>
  );
}
