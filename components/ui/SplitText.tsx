"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { ElementType } from "react";

type Props = {
  text: string;
  as?: ElementType;
  className?: string;
  /** "words": each word rises out of a mask. "letters": letters fly in from scattered spots. */
  by?: "words" | "letters";
  delay?: number;
  stagger?: number;
  /** Play when scrolled into view (default) or immediately on mount. */
  trigger?: "inView" | "mount";
};

// Deterministic scatter so server and client render the same values.
const scatter = (i: number) => ({
  x: Math.round(Math.sin(i * 12.9898) * 220),
  y: Math.round(Math.cos(i * 78.233) * 180),
  rotate: Math.round(Math.sin(i * 3.7) * 30),
});

/**
 * Text that assembles itself. Screen readers get the plain text once;
 * the animated pieces are hidden from them.
 */
export default function SplitText({
  text,
  as: Tag = "span",
  className,
  by = "words",
  delay = 0,
  stagger = by === "words" ? 0.06 : 0.04,
  trigger = "inView",
}: Props) {
  const reduce = useReducedMotion();
  const play = trigger === "mount" ? { animate: "shown" } : { whileInView: "shown", viewport: { once: true, amount: 0.5 } };
  const words = text.split(" ");
  let letterIndex = 0;

  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <motion.span
        aria-hidden="true"
        initial={reduce ? false : "hidden"}
        {...play}
        transition={{ delayChildren: delay, staggerChildren: stagger }}
        className="inline"
      >
        {words.map((word, w) => (
          <span key={w} className="inline-block whitespace-nowrap">
            {by === "words" ? (
              <span className="inline-block overflow-hidden pb-[0.08em] align-top">
                <motion.span
                  className="inline-block"
                  variants={{ hidden: { y: "110%", rotate: 8 }, shown: { y: "0%", rotate: 0 } }}
                  transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                >
                  {word}
                </motion.span>
              </span>
            ) : (
              word.split("").map((ch) => {
                const i = letterIndex++;
                return (
                  <motion.span
                    key={i}
                    className="inline-block"
                    variants={{ hidden: { opacity: 0, ...scatter(i) }, shown: { opacity: 1, x: 0, y: 0, rotate: 0 } }}
                    transition={{ type: "spring", stiffness: 140, damping: 16 }}
                  >
                    {ch}
                  </motion.span>
                );
              })
            )}
            {w < words.length - 1 && <span className="inline-block">&nbsp;</span>}
          </span>
        ))}
      </motion.span>
    </Tag>
  );
}
