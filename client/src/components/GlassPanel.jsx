import { motion } from "framer-motion";

export default function GlassPanel({ children, className = "", delay = 0 }) {
  return (
    <motion.section
      className={`glass-panel ${className}`.trim()}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay }}
    >
      {children}
    </motion.section>
  );
}
