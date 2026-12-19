"use client";

import { motion, useReducedMotion } from "motion/react";

const list = { hidden: {}, shown: { transition: { staggerChildren: 0.06 } } };
const chip = {
  hidden: { opacity: 0, scale: 0.6, y: 12 },
  shown: { opacity: 1, scale: 1, y: 0, transition: { type: "spring" as const, stiffness: 320, damping: 16 } },
};

/** Technology chips that pop in one after another and wobble on hover. */
export default function StackChips({ items }: { items: string[] }) {
  const reduce = useReducedMotion();

  return (
    <motion.ul
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
      variants={list}
      className="flex flex-wrap gap-2"
    >
      {items.map((name) => (
        <motion.li
          key={name}
          variants={chip}
          whileHover={reduce ? undefined : { rotate: [0, -6, 6, -3, 0], transition: { duration: 0.5 } }}
          className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-sm text-muted"
        >
          {name}
        </motion.li>
      ))}
    </motion.ul>
  );
}
