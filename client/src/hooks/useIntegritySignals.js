import { useCallback, useEffect, useRef } from "react";

// Any single burst of typed characters faster than this is not plausible for
// manual typing (a fast typist tops out well under this) and most likely
// means text was inserted programmatically or via a paste that bypassed the
// paste event (e.g. some browser extensions, autofill tools).
const IMPLAUSIBLE_CHARS_PER_MS = 0.15; // ~7ms per character sustained
const MIN_BURST_CHARS = 12;

/**
 * Captures real-time authenticity/integrity signals while a candidate is
 * actively answering a question: tab/window switches away from the
 * interview, paste events into the answer field, and implausibly fast
 * bursts of text that don't correspond to a paste event.
 *
 * This is disclosed to the candidate in the UI — it is not hidden
 * monitoring. See the "Integrity monitoring" banner in InterviewPage.
 */
export default function useIntegritySignals({ active }) {
  const tabSwitchesRef = useRef(0);
  const pasteEventsRef = useRef(0);
  const pasteCharCountRef = useRef(0);
  const burstTypingEventsRef = useRef(0);
  const lastValueRef = useRef("");
  const lastChangeAtRef = useRef(null);
  const justPastedRef = useRef(false);
  const startedAtRef = useRef(null);

  useEffect(() => {
    if (active && !startedAtRef.current) {
      startedAtRef.current = Date.now();
    }
    if (!active) {
      startedAtRef.current = null;
    }
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        tabSwitchesRef.current += 1;
      }
    };

    const handleBlur = () => {
      // Window-level blur (e.g. switching to another application entirely)
      tabSwitchesRef.current += 1;
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [active]);

  const handlePaste = useCallback((event) => {
    const pastedText = event.clipboardData?.getData("text") || "";
    pasteEventsRef.current += 1;
    pasteCharCountRef.current += pastedText.length;
    justPastedRef.current = true;
    // Clear the "just pasted" flag after this tick's onChange has a chance
    // to see it, so a legitimate paste isn't double-counted as a burst.
    window.setTimeout(() => {
      justPastedRef.current = false;
    }, 50);
  }, []);

  const trackChange = useCallback((nextValue) => {
    const now = Date.now();
    const previousValue = lastValueRef.current;
    const previousAt = lastChangeAtRef.current;
    const delta = nextValue.length - previousValue.length;

    if (
      !justPastedRef.current &&
      previousAt &&
      delta >= MIN_BURST_CHARS &&
      now - previousAt < delta / IMPLAUSIBLE_CHARS_PER_MS
    ) {
      burstTypingEventsRef.current += 1;
    }

    lastValueRef.current = nextValue;
    lastChangeAtRef.current = now;
  }, []);

  const reset = useCallback(() => {
    tabSwitchesRef.current = 0;
    pasteEventsRef.current = 0;
    pasteCharCountRef.current = 0;
    burstTypingEventsRef.current = 0;
    lastValueRef.current = "";
    lastChangeAtRef.current = null;
    justPastedRef.current = false;
    startedAtRef.current = active ? Date.now() : null;
  }, [active]);

  const getSignals = useCallback(
    () => ({
      tabSwitches: tabSwitchesRef.current,
      pasteEvents: pasteEventsRef.current,
      pasteCharCount: pasteCharCountRef.current,
      burstTypingEvents: burstTypingEventsRef.current,
      answerDurationMs: startedAtRef.current ? Date.now() - startedAtRef.current : 0,
    }),
    [],
  );

  return { handlePaste, trackChange, reset, getSignals };
}
