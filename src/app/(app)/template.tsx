"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * Re-mounts on every navigation (unlike layout.tsx), so this is where a
 * page-to-page transition lives. Deliberately quiet — opacity only, no
 * y-offset — so it reads as a state change, not page-load choreography,
 * for a surface users navigate dozens of times a day.
 */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      className="flex min-w-0 flex-1 flex-col"
      initial={reduceMotion ? undefined : { opacity: 0 }}
      animate={reduceMotion ? undefined : { opacity: 1 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
