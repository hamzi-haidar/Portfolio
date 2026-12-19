"use client";

import { animate, AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { markPreloaderDone, useSkipPreloader } from "./intro";

const COUNT_SECONDS = 1.3;

/** Full-screen counter that wipes upward like a curtain. Visible from first paint, removed when done. */
export default function Preloader() {
  const t = useTranslations("hero.preloader");
  const skip = useSkipPreloader();
  const [phase, setPhase] = useState<"playing" | "done">("playing");
  const progress = useMotionValue(0);
  const percent = useTransform(progress, (v) => `${Math.round(v)}%`);

  useEffect(() => {
    if (skip) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    const controls = animate(progress, 100, {
      duration: COUNT_SECONDS,
      ease: [0.65, 0, 0.35, 1],
      onComplete: () => {
        root.style.overflow = "";
        setPhase("done");
      },
    });
    return () => {
      controls.stop();
      root.style.overflow = "";
    };
  }, [skip, progress]);

  if (skip) return null;

  return (
    <AnimatePresence onExitComplete={markPreloaderDone}>
      {phase === "playing" && (
        <motion.div
          className="fixed inset-0 z-[65] flex flex-col justify-between bg-accent p-6 text-accent-fg sm:p-10"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
        >
          <p className="text-sm font-medium tracking-wide" dir="ltr">
            {t("label")}
          </p>
          <motion.p
            dir="ltr"
            // A fixed box sized for "100%": growing from "9%" to "100%" would otherwise shift the layout.
            className="w-[4.2ch] self-end text-right font-display text-[clamp(96px,22vw,320px)] font-bold leading-none tabular-nums"
          >
            {percent}
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
