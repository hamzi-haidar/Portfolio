"use client";

import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import Magnetic from "@/components/ui/Magnetic";

const DOTS = 14;

// Deterministic burst so server and client markup agree.
const dots = Array.from({ length: DOTS }, (_, i) => {
  const angle = (i / DOTS) * Math.PI * 2;
  const distance = 70 + (i % 3) * 22;
  return { x: Math.round(Math.cos(angle) * distance), y: Math.round(Math.sin(angle) * distance), coral: i % 2 === 0 };
});

function Confetti() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
      {dots.map((dot, i) => (
        <motion.span
          key={i}
          className={`absolute size-2.5 rounded-full ${dot.coral ? "bg-coral" : "bg-accent-fg"}`}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: dot.x, y: dot.y, opacity: 0, scale: 0.4 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </span>
  );
}

/** Submit button that morphs into a check mark and bursts confetti once the message is sent. */
export default function SendButton({ sent }: { sent: boolean }) {
  const t = useTranslations("contact.form");
  const reduce = useReducedMotion();

  return (
    <Magnetic className="relative inline-block">
      <button
        type="submit"
        className="relative inline-flex min-h-12 min-w-40 items-center justify-center gap-2 rounded-full bg-accent-fg px-8 font-sans text-lg font-bold text-accent transition-transform hover:scale-105 active:scale-95"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={sent ? "sent" : "idle"}
            className="inline-flex items-center gap-2"
            initial={reduce ? false : { y: 12, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduce ? undefined : { y: -12, opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            {sent && (
              <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <motion.path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  initial={reduce ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                />
              </svg>
            )}
            {sent ? t("sentButton") : t("send")}
          </motion.span>
        </AnimatePresence>
        {sent && !reduce && <Confetti key="burst" />}
      </button>
    </Magnetic>
  );
}
