import { motion } from "framer-motion";

export default function ScoreRing({ score = 0, label = "Average score" }) {
  const percentage = Math.max(0, Math.min(100, Math.round((score / 10) * 100)));

  return (
    <div className="score-ring-wrap">
      <motion.div
        className="score-ring"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        style={{
          background: `conic-gradient(var(--accent) ${percentage}%, var(--ring-track-color) ${percentage}% 100%)`,
        }}
      >
        <div className="score-ring-inner">
          <motion.strong
            initial={{ y: 5 }}
            animate={{ y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
          >
            {Number(score).toFixed(1)}
          </motion.strong>
          <span>/ 10</span>
        </div>
      </motion.div>
      <p>{label}</p>
    </div>
  );
}
