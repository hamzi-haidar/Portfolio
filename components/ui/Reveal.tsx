"use client";

import { motion, type HTMLMotionProps } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Direction = "up" | "down" | "left" | "right" | "none";

const offsets: Record<Direction, { x?: number; y?: number; rotate?: number }> = {
  up: { y: 80 },
  down: { y: -80 },
  left: { x: -160, rotate: -3 },
  right: { x: 160, rotate: 3 },
  none: {},
};

type Props = HTMLMotionProps<"div"> & {
  from?: Direction;
  delay?: number;
  /** Fraction of the element that must be visible before it plays. */
  amount?: number;
};

/**
 * Slides content in from a side when it scrolls into view (once).
 * "left" and "right" are physical directions; in RTL pass the side you want to see.
 */
export default function Reveal({ from = "up", delay = 0, amount = 0.25, children, ...rest }: Props) {
  const reduce = useReducedMotion();
  const o = offsets[from];

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, scale: 0.96, ...o }}
      whileInView={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 1 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}
