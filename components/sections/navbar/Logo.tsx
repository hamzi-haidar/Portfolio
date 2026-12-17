"use client";

import { motion, type Variants } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

const letters = ["H", "H", "."];

const flip: Variants = {
  rest: { rotateX: 0, y: 0 },
  hover: (i: number) => ({
    rotateX: [0, 360],
    y: [0, -4, 0],
    transition: { duration: 0.6, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] },
  }),
};

/** "HH." wordmark; the letters flip one after another on hover. */
export default function Logo() {
  const reduce = useReducedMotion();

  return (
    <motion.a
      href="#top"
      aria-label="Hamzi Haidar"
      initial="rest"
      whileHover={reduce ? undefined : "hover"}
      whileFocus={reduce ? undefined : "hover"}
      className="inline-flex min-h-11 items-center font-display text-2xl font-extrabold tracking-tight [perspective:400px]"
    >
      {letters.map((char, i) => (
        <motion.span
          key={i}
          custom={i}
          variants={flip}
          aria-hidden
          className={`inline-block ${char === "." ? "text-accent" : ""}`}
        >
          {char}
        </motion.span>
      ))}
    </motion.a>
  );
}
