"use client";

import { motion, type Variants } from "motion/react";
import { useState } from "react";

const NAME = ["HAMZI", "HAIDAR"];

// Deterministic offsets so server and client render the same values.
const scatter = (i: number) => ({
  x: Math.round(Math.sin(i * 12.9898) * 420),
  y: Math.round(Math.cos(i * 78.233) * 320),
  rotate: Math.round(Math.sin(i * 3.7) * 70),
  opacity: 0,
});

const burst = (i: number) => {
  const angle = i * 2.4;
  return {
    x: Math.round(Math.cos(angle) * (140 + (i % 4) * 60)),
    y: Math.round(Math.sin(angle) * (120 + (i % 3) * 70)),
    rotate: Math.round(Math.sin(i * 5.1) * 90),
  };
};

const letterVariants: Variants = {
  hidden: (i: number) => scatter(i),
  shown: { x: 0, y: 0, rotate: 0, opacity: 1 },
  burst: (i: number) => ({ ...burst(i), opacity: 1 }),
};

type Props = {
  ariaLabel: string;
  /** Starts the letters flying in. */
  ready: boolean;
  reduceMotion: boolean | null;
};

/** The giant name. Letters fly in, jump on hover, and burst apart or reassemble on click. */
export default function NameButton({ ariaLabel, ready, reduceMotion }: Props) {
  const [scattered, setScattered] = useState(false);
  const state = !ready ? "hidden" : scattered ? "burst" : "shown";
  let index = 0;

  return (
    <h1 className="font-display text-[clamp(64px,11.5vw,176px)] font-bold uppercase leading-[0.9]" dir="ltr">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-pressed={scattered}
        onClick={() => setScattered((s) => !s)}
        className="block cursor-pointer text-start"
      >
        {NAME.map((word) => (
          <span key={word} aria-hidden="true" className="block whitespace-nowrap">
            {word.split("").map((letter) => {
              const i = index++;
              return (
                <motion.span
                  key={i}
                  custom={i}
                  variants={letterVariants}
                  initial={reduceMotion ? false : "hidden"}
                  animate={state}
                  whileHover={reduceMotion || scattered ? undefined : { y: -28, rotate: i % 2 ? 4 : -4 }}
                  transition={{ type: "spring", stiffness: 140, damping: 14, delay: ready && !scattered ? i * 0.035 : 0 }}
                  className="inline-block transition-colors duration-200 hover:text-accent"
                >
                  {letter}
                </motion.span>
              );
            })}
          </span>
        ))}
      </button>
    </h1>
  );
}
