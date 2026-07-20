export default function useAnswerAnalysis(answer, questionCategory) {
  const words = answer.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lowerAnswer = answer.toLowerCase();

  // Filler word detection
  const fillerWords = [
    "um",
    "uh",
    "like",
    "basically",
    "literally",
    "you know",
    "kind of",
    "sort of",
    "i mean",
    "actually",
    "obviously",
    "honestly",
    "right",
    "so basically",
    "yeah",
    "okay so",
  ];
  const foundFillers = fillerWords.filter((f) => lowerAnswer.includes(f));

  // Individual Signal Detectors
  const hasTradeoff = /tradeoff|versus|vs\b|instead of|because|constraint|balance/i.test(answer);
  const hasMetric = /\b\d+(\.\d+)?(%|ms|s\b|x\b|k\b|gb|mb)\b/i.test(answer);
  const hasConcrete =
    /\bfor example\b|\bspecifically\b|\bsuch as\b|\bin practice\b|\bin production\b/i.test(answer);
  const hasResult =
    /result|impact|improved|reduced|delivered|resolved|achieved|optimization/i.test(answer);
  const hasSituation = /\bwhen\b|\bduring\b|\bsituation\b|\bcontext\b|\bat my last\b/i.test(answer);
  const hasAction = /\bi\b.*(did|built|fixed|led|designed|created|changed|reworked|debugged)/i.test(
    answer,
  );

  const isBehavioral = questionCategory === "behavioral";
  const hasSTAR = isBehavioral && hasSituation && hasAction && hasResult;

  // Signals
  const signals = [];
  if (wordCount < 30 && wordCount > 0) {
    signals.push({ type: "warning", text: "Too brief — expand your answer with more depth." });
  }
  if (wordCount > 250) {
    signals.push({ type: "warning", text: "Getting long — focus on the core point." });
  }
  if (foundFillers.length > 0) {
    const list = foundFillers.slice(0, 3).join('", "');
    signals.push({
      type: "alert",
      text: `Fillers detected: "${list}" — try to slow down.`,
    });
  }
  if (!hasTradeoff && wordCount > 40 && !isBehavioral) {
    signals.push({
      type: "tip",
      text: "Add a tradeoff or constraint analysis to strengthen your answer.",
    });
  }
  if (!hasMetric && wordCount > 50) {
    signals.push({
      type: "tip",
      text: "Add a metric or number to make your answer more credible.",
    });
  }
  if (isBehavioral && !hasSTAR && wordCount > 40) {
    signals.push({ type: "tip", text: "Structure with STAR: Situation → Task → Action → Result." });
  }

  // Good signals
  if (hasConcrete) {
    signals.push({ type: "good", text: "Excellent — you used a concrete example." });
  }
  if (hasMetric) {
    signals.push({ type: "good", text: "Excellent — you included a measurable result." });
  }
  if (hasTradeoff && !isBehavioral) {
    signals.push({ type: "good", text: "Excellent — tradeoff analysis detected." });
  }

  // Overall readiness
  const goodCount = signals.filter((s) => s.type === "good").length;
  const issueCount = signals.filter((s) => s.type === "warning" || s.type === "alert").length;
  const readiness =
    wordCount === 0
      ? 0
      : Math.min(
          100,
          Math.max(
            0,
            (wordCount >= 50 ? 30 : wordCount) +
              goodCount * 22 -
              issueCount * 12 +
              (hasConcrete ? 10 : 0),
          ),
        );

  return { wordCount, signals, readiness, foundFillers };
}
