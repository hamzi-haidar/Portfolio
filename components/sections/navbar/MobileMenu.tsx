"use client";

import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { NAV_SECTIONS } from "./links";

type Props = {
  open: boolean;
  /** Viewport point (the menu button centre) the overlay grows from, and the radius that covers the screen. */
  origin: { x: number; y: number; radius: number };
  onClose: () => void;
};

/** Full-screen menu revealed by a growing circular clip-path. */
export default function MobileMenu({ open, origin, onClose }: Props) {
  const t = useTranslations("nav");
  const reduce = useReducedMotion();
  const firstLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;

    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstLink.current?.focus({ preventScroll: true });

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  const at = `${origin.x}px ${origin.y}px`;
  const duration = reduce ? 0 : 0.7;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          data-lenis-prevent
          initial={{ clipPath: `circle(0px at ${at})` }}
          animate={{ clipPath: `circle(${origin.radius}px at ${at})` }}
          exit={{ clipPath: `circle(0px at ${at})` }}
          transition={{ duration, ease: [0.76, 0, 0.24, 1] }}
          className="fixed inset-0 z-40 flex flex-col justify-center bg-bg px-8 md:hidden"
        >
          <nav aria-label={t("label")}>
            <ul className="flex flex-col gap-2">
              {NAV_SECTIONS.map((id, i) => (
                <li key={id} className="overflow-hidden">
                  <motion.a
                    ref={i === 0 ? firstLink : undefined}
                    href={`#${id}`}
                    onClick={onClose}
                    initial={{ y: "110%" }}
                    animate={{ y: 0, transition: { delay: reduce ? 0 : 0.25 + i * 0.08, duration: reduce ? 0 : 0.7, ease: [0.16, 1, 0.3, 1] } }}
                    exit={{ y: "110%", transition: { duration: reduce ? 0 : 0.25 } }}
                    className="flex min-h-11 items-baseline gap-4 py-2 font-display text-[clamp(1.75rem,8vw,5rem)] font-extrabold leading-none tracking-tight transition-colors hover:text-accent focus-visible:text-accent"
                  >
                    <span className="text-sm font-medium text-muted">0{i + 1}</span>
                    {t(id)}
                  </motion.a>
                </li>
              ))}
            </ul>
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
