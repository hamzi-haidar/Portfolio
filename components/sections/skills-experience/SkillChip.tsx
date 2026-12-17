"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState, type RefObject } from "react";

type Props = {
  label: string;
  index: number;
  /** The element the chip may be dragged within. */
  area: RefObject<HTMLElement | null>;
};

/** A draggable skill pill: pops in, wobbles on hover, spins on click, snaps back after a drag. */
export default function SkillChip({ label, index, area }: Props) {
  const reduce = useReducedMotion();
  const [spins, setSpins] = useState(0);

  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0, scale: 0.4, y: 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }}
      transition={{ type: "spring", stiffness: 380, damping: 17, delay: reduce ? 0 : index * 0.04 }}
      drag={!reduce}
      dragConstraints={area}
      dragElastic={0.45}
      dragSnapToOrigin
      whileHover={reduce ? undefined : { rotate: [0, -5, 5, -3, 0], transition: { duration: 0.5 } }}
      whileDrag={{ scale: 1.15, rotate: 6, zIndex: 10, cursor: "grabbing" }}
      onTap={() => setSpins((n) => n + 1)}
      className="cursor-grab touch-none select-none"
    >
      <motion.span
        animate={{ rotate: reduce ? 0 : spins * 360 }}
        transition={{ type: "spring", stiffness: 160, damping: 14 }}
        className="block rounded-full border border-line bg-surface px-5 py-2.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent sm:text-base"
      >
        {label}
      </motion.span>
    </motion.li>
  );
}
