"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Props = {
  letter: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
};

const SPAN = 0.45; // share of the scroll range each letter takes to rise

/** One giant letter that rises into place, staggered by its position in the word. */
export default function FooterLetter({ letter, index, total, progress }: Props) {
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
          whileHover={reduce ? undefined : { y: "-6%" }}
          transition={{ type: "spring", stiffness: 300, damping: 14 }}
          className="inline-block text-accent transition-colors hover:text-coral"
        >
          {letter}
        </motion.span>
      </motion.span>
    </span>
  );
}
