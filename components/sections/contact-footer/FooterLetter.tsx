"use client";

import { motion, type Variants } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Props = {
  letter: string;
  index: number;
  /** Under its line until the word is on screen, in the word, out of the way of the game, or flying in it (Wordmark.tsx). */
  state: "below" | "home" | "away" | "flying";
};

// One transform string each: the browser then runs the move by itself, which stays smooth on a phone.
const states: Variants = {
  below: (i: number) => ({ transform: `translateY(110%) rotate(${i % 2 === 0 ? 14 : -14}deg)`, opacity: 1, transition: { duration: 0.3 } }),
  home: (i: number) => ({
    transform: "translateY(0%) rotate(0deg)",
    opacity: 1,
    transition: { type: "spring", stiffness: 220, damping: 20, delay: i * 0.06 },
  }),
  away: (i: number) => ({
    transform: "translateY(110%) rotate(0deg)",
    opacity: 1,
    transition: { duration: 0.4, ease: [0.7, 0, 0.84, 0], delay: i * 0.04 },
  }),
  // The game draws it from here on.
  flying: { transform: "translateY(110%) rotate(0deg)", opacity: 0, transition: { duration: 0 } },
};

/** One giant letter that rises into place, one after the other. */
export default function FooterLetter({ letter, index, state }: Props) {
  const reduce = useReducedMotion();
  return (
    <span className="inline-block overflow-hidden">
      <motion.span
        data-glyph
        custom={index}
        variants={states}
        initial={false}
        animate={state}
        whileHover={
          reduce ? undefined : { transform: "translateY(-6%) rotate(0deg)", transition: { type: "spring", stiffness: 300, damping: 14 } }
        }
        className="inline-block text-accent transition-colors hover:text-coral"
      >
        {letter}
      </motion.span>
    </span>
  );
}
