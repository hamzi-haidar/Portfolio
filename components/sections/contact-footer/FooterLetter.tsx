"use client";

import { motion, useTransform, type MotionValue, type Variants } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Props = {
  letter: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  /** In the word, dropped out of the way of the game, or flying in it (see Wordmark.tsx). */
  state: "home" | "away" | "flying";
};

const SPAN = 0.45; // share of the scroll range each letter takes to rise

const states: Variants = {
  home: (i: number) => ({ y: "0%", opacity: 1, transition: { type: "spring", stiffness: 220, damping: 20, delay: i * 0.05 } }),
  away: (i: number) => ({ y: "110%", transition: { duration: 0.4, ease: [0.7, 0, 0.84, 0], delay: i * 0.04 } }),
  // The game draws it from here on.
  flying: { y: "110%", opacity: 0, transition: { duration: 0 } },
};

/** One giant letter that rises into place, staggered by its position in the word. */
export default function FooterLetter({ letter, index, total, progress, state }: Props) {
  const reduce = useReducedMotion();
  const start = (index / total) * (1 - SPAN);
  const range = [start, start + SPAN];
  const y = useTransform(progress, range, ["105%", "0%"]);
  const rotate = useTransform(progress, range, [index % 2 === 0 ? 14 : -14, 0]);

  return (
    <span className="inline-block overflow-hidden">
      <motion.span style={{ y: reduce ? 0 : y, rotate: reduce ? 0 : rotate }} className="inline-block">
        <motion.span
          data-glyph
          custom={index}
          variants={states}
          initial={false}
          animate={state}
          whileHover={reduce ? undefined : { y: "-6%", transition: { type: "spring", stiffness: 300, damping: 14 } }}
          className="inline-block text-accent transition-colors hover:text-coral"
        >
          {letter}
        </motion.span>
      </motion.span>
    </span>
  );
}
