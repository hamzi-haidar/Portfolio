"use client";

import { motion } from "motion/react";
import type { PointerEvent } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Props = {
  label: string;
  index: number;
  /** Whether a "/" separator follows this word. */
  last: boolean;
};

const WAVE: Keyframe[] = [
  { transform: "translateY(0)", easing: "ease-out" },
  { transform: "translateY(-7px)", easing: "ease-out" },
  { transform: "translateY(0)" },
];

/**
 * A quick wave through the letters; every letter ends level. Native animations of transform run on the
 * compositor, and plain letter spans keep dozens of motion components out of the page.
 */
function wave(e: PointerEvent<HTMLElement>) {
  if (e.pointerType === "touch") return;
  e.currentTarget.querySelectorAll<HTMLElement>("[data-letter]").forEach((el, i) => {
    // A wave still running is left to finish, so sweeping back and forth never makes letters jump.
    if (el.getAnimations().length) return;
    el.animate(WAVE, { duration: 450, delay: i * 25 });
  });
}

/**
 * One skill as type, not a button: it rises out of a mask when scrolled into view;
 * on hover its letters ripple, it brightens and an accent underline draws in.
 */
export default function SkillWord({ label, index, last }: Props) {
  const reduce = useReducedMotion();

  return (
    // The visibility trigger sits on the always-visible item: the word itself starts hidden under
    // its mask, so it would never count as "in view" on its own.
    <motion.li
      initial={reduce ? false : "hidden"}
      whileInView="shown"
      viewport={{ once: true, margin: "-8% 0px" }}
      className="flex items-baseline"
    >
      <span className="overflow-hidden pb-1">
        <motion.span
          variants={{
            hidden: { y: "110%" },
            shown: { y: "0%", transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: reduce ? 0 : index * 0.05 } },
          }}
          className="block"
        >
          {/* Skill names are Latin: split into letters, an RTL page would lay them out backwards. */}
          <span
            dir="ltr"
            onPointerEnter={reduce ? undefined : wave}
            className="group relative inline-flex whitespace-pre font-display text-[clamp(1.5rem,3.4vw,2.75rem)] font-bold leading-tight text-muted transition-colors duration-300 hover:text-fg"
          >
            {[...label].map((char, i) => (
              <span key={i} data-letter className="inline-block">
                {char}
              </span>
            ))}
            <span
              aria-hidden="true"
              className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-accent transition-transform duration-500 ease-out-expo group-hover:scale-x-100"
            />
          </span>
        </motion.span>
      </span>
      {!last && (
        // Fades in with its word, so rows of lone slashes never show ahead of the words.
        <motion.span
          aria-hidden="true"
          variants={{ hidden: { opacity: 0 }, shown: { opacity: 1, transition: { duration: 0.6, delay: reduce ? 0 : index * 0.05 + 0.2 } } }}
          className="px-3 font-display text-[clamp(1.25rem,2.6vw,2rem)] text-accent/50 md:px-4"
        >
          /
        </motion.span>
      )}
    </motion.li>
  );
}
