"use client";

import { motion } from "motion/react";

type Props = {
  ready: boolean;
  reduceMotion: boolean | null;
  delay?: number;
  className?: string;
  children: React.ReactNode;
};

/** Fades and lifts a piece of hero content in once the intro is ready. */
export default function IntroItem({ ready, reduceMotion, delay = 0, className, children }: Props) {
  return (
    <motion.div
      className={className}
      initial={reduceMotion ? false : { opacity: 0, y: 32 }}
      // Reduced motion is only known after hydration, so the hidden start may already be applied:
      // jump straight to visible in that case.
      animate={ready || reduceMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 32 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
