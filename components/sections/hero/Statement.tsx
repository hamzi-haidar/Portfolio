"use client";

import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useRef } from "react";

type WordProps = {
  word: string;
  highlight: boolean;
  progress: MotionValue<number>;
  start: number;
  end: number;
  animated: boolean;
};

/** One word whose opacity follows a slice of the scroll progress. */
function Word({ word, highlight, progress, start, end, animated }: WordProps) {
  const opacity = useTransform(progress, [start, end], [0.15, 1]);

  return (
    // Its own layer lets the scroll-linked fade run on the compositor instead of repainting the sentence each frame.
    <motion.span
      // A plain 1 (not undefined) clears the scroll-linked value if reduced motion turns on after hydration.
      style={{ opacity: animated ? opacity : 1 }}
      className={[highlight && "text-accent", animated && "will-change-[opacity]"].filter(Boolean).join(" ") || undefined}
    >
      {word}
    </motion.span>
  );
}

/** Pinned sentence that lights up word by word as you scroll. Words wrapped in *asterisks* are highlighted. */
export default function Statement() {
  const t = useTranslations("hero");
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  const tokens = t("statement").split(" ");
  const span = 0.1; // each word fades over this slice of progress
  const last = 0.85; // all words are lit by this point

  return (
    <section ref={ref} className={reduce ? "px-6 py-24 sm:px-10" : "relative h-[250vh]"}>
      <div className={reduce ? "" : "sticky top-0 flex h-dvh items-center px-6 sm:px-10"}>
        <p className="mx-auto max-w-[1100px] font-display text-[clamp(28px,5vw,72px)] font-bold leading-[1.15]">
          {tokens.map((token, i) => {
            const start = (i / tokens.length) * (last - span);
            return (
              <span key={i}>
                <Word
                  word={token.replaceAll("*", "")}
                  highlight={token.includes("*")}
                  progress={scrollYProgress}
                  start={start}
                  end={start + span}
                  animated={!reduce}
                />{" "}
              </span>
            );
          })}
        </p>
      </div>
    </section>
  );
}
