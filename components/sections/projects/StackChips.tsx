"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";

const list = { hidden: {}, shown: { transition: { staggerChildren: 0.07 } } };
const item = {
  hidden: { y: "110%" },
  shown: { y: "0%", transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } },
};

/**
 * The technologies behind a project as a line of type, like the tags on the journey cards:
 * each name rises out of a mask in turn, separated by small stars, and brightens on hover.
 */
export default function StackChips({ items }: { items: string[] }) {
  const reduce = useReducedMotion();

  return (
    <motion.ul
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, amount: 0.6 }}
      variants={list}
      className="flex flex-wrap items-center gap-x-3 gap-y-2"
    >
      {items.map((name, i) => (
        <li key={name} className="flex items-center gap-3">
          <span className="overflow-hidden">
            <motion.span
              variants={item}
              className="block text-sm font-semibold uppercase tracking-wider text-coral transition-colors duration-300 hover:text-fg"
            >
              {name}
            </motion.span>
          </span>
          {i < items.length - 1 && (
            <span aria-hidden="true" className="text-[10px] text-accent/60">
              ✦
            </span>
          )}
        </li>
      ))}
    </motion.ul>
  );
}
