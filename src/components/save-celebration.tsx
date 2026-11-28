"use client";

import { motion } from "framer-motion";
import { Check } from "lucide-react";

const dots = [
  ["#22c55e", -55, -42],
  ["#f59e0b", -25, -65],
  ["#2563eb", 13, -64],
  ["#a855f7", 52, -43],
  ["#34d399", 64, -3],
  ["#f97316", 43, 37],
  ["#22c55e", 4, 55],
  ["#2563eb", -40, 40],
  ["#f59e0b", -64, 4],
] as const;

/** Tiny, tasteful success burst shown after an activity is saved. */
export default function SaveCelebration() {
  return (
    <span className="relative flex h-5 w-5 items-center justify-center">
      <motion.span
        initial={{ scale: 0, rotate: -50 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 24 }}
        className="relative z-10 flex h-5 w-5 items-center justify-center rounded-full bg-white text-forest"
      >
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
      </motion.span>
      {dots.map(([color, x, y], i) => (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
          animate={{ x, y, scale: [0, 1, 0.6], opacity: [1, 1, 0] }}
          transition={{ duration: 0.75, delay: i * 0.018, ease: "easeOut" }}
          className="pointer-events-none absolute h-1.5 w-1.5 rounded-full"
          style={{ background: color }}
        />
      ))}
    </span>
  );
}
