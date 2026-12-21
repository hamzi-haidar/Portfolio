"use client";

import { motion, type Variants } from "motion/react";
import { useEffect, useState, type MouseEvent } from "react";
import type { Point } from "./nameParticles";

const NAME = ["HAMZI", "HAIDAR"];

// Deterministic offsets so server and client render the same values.
const scatter = (i: number) => ({
  x: Math.round(Math.sin(i * 12.9898) * 420),
  y: Math.round(Math.cos(i * 78.233) * 320),
  rotate: Math.round(Math.sin(i * 3.7) * 70),
  opacity: 0,
});

const letterVariants: Variants = {
  hidden: (i: number) => scatter(i),
  shown: { x: 0, y: 0, rotate: 0, opacity: 1 },
};

const FLY_SPRING = { type: "spring", stiffness: 140, damping: 14 } as const;
// Quick and snappy so a hover jump answers the pointer straight away.
const HOVER_SPRING = { type: "spring", stiffness: 600, damping: 22 } as const;

type Props = {
  ariaLabel: string;
  /** Starts the letters flying in. */
  ready: boolean;
  reduceMotion: boolean | null;
  /** Hidden while the particles stand in for the letters (they keep their space, so nothing below moves). */
  hidden: boolean;
  /** A click on the name, with its place on the screen, or null for a key press. */
  onBreak: (point: Point | null) => void;
};

/** The giant name. Letters fly in and jump on hover, and a click breaks a piece off them (see useNameEgg.ts). */
export default function NameButton({ ariaLabel, ready, reduceMotion, hidden, onBreak }: Props) {
  // With reduced motion a click only lights the name up.
  const [glow, setGlow] = useState(false);
  // The staggered delay is only for the fly-in; after it, every letter reacts instantly to hover.
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    if (!glow) return;
    const timer = setTimeout(() => setGlow(false), 700);
    return () => clearTimeout(timer);
  }, [glow]);

  const total = NAME.join("").length;
  let index = 0;

  const onClick = (e: MouseEvent) => {
    if (reduceMotion) setGlow(true);
    else onBreak(e.detail > 0 ? { x: e.clientX, y: e.clientY } : null);
  };

  return (
    <h1 className="select-none font-display text-[clamp(64px,11.5vw,176px)] font-bold uppercase leading-[0.9] rtl:text-right" dir="ltr">
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={onClick}
        // The h1 is dir="ltr" so the Latin letters keep their order; in Arabic the name still sits on the right.
        className={`inline-block cursor-pointer text-left rtl:text-right ${hidden ? "opacity-0" : "opacity-100 transition-opacity duration-300"} ${glow ? "text-accent" : ""}`}
      >
        {NAME.map((word) => (
          <span key={word} aria-hidden="true" className="block whitespace-nowrap">
            {word.split("").map((letter) => {
              const i = index++;
              return (
                <motion.span
                  key={i}
                  data-glyph
                  custom={i}
                  variants={letterVariants}
                  initial={reduceMotion ? false : "hidden"}
                  animate={ready ? "shown" : "hidden"}
                  // Always on: switching hover off while a letter is lifted (as a click on it does) would leave
                  // it stuck up, because it would never get the end of the hover.
                  whileHover={reduceMotion ? undefined : { y: -28, transition: HOVER_SPRING }}
                  transition={landed ? FLY_SPRING : { ...FLY_SPRING, delay: ready ? i * 0.035 : 0 }}
                  onAnimationComplete={(name) => {
                    if (name === "shown" && i === total - 1) setLanded(true);
                  }}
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
