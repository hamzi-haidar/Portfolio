"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useRef } from "react";

type Word = { text: string; filled?: boolean };

const rows: Word[][] = [
  [{ text: "REACT" }, { text: "NEXT.JS", filled: true }, { text: "TYPESCRIPT" }, { text: "MOTION", filled: true }],
  [{ text: "TAILWIND", filled: true }, { text: "SUPABASE" }, { text: "FIGMA", filled: true }, { text: "CLAUDE & AI" }],
];

/** Two rows of huge outlined text that slide in opposite directions as you scroll. */
export default function OutlineMarquee() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const toStart = useTransform(scrollYProgress, [0, 1], ["0%", "-30%"]);
  const toEnd = useTransform(scrollYProgress, [0, 1], ["-30%", "0%"]);
  const xs = [toStart, toEnd];

  return (
    <div ref={ref} aria-hidden="true" dir="ltr" className="overflow-hidden py-10 select-none">
      {rows.map((words, r) => (
        <motion.div
          key={r}
          style={{ x: reduce ? 0 : xs[r] }}
          className="flex w-max gap-[0.4em] font-display text-[clamp(4rem,10vw,9.5rem)] leading-none font-extrabold whitespace-nowrap will-change-transform"
        >
          {[0, 1].flatMap((copy) =>
            words.map((w) => (
              <span
                key={`${copy}-${w.text}`}
                className={
                  w.filled
                    ? "text-accent [-webkit-text-stroke:0]"
                    : "text-transparent [-webkit-text-stroke:1.5px_var(--fg)]"
                }
              >
                {w.text} <span className="text-accent [-webkit-text-stroke:0]">·</span>
              </span>
            )),
          )}
        </motion.div>
      ))}
    </div>
  );
}
