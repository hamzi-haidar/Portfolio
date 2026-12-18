"use client";

import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

/** Typing either spelling of the name, anywhere outside a text field, toggles the mode. */
const SECRETS = ["hamzi", "حمزة"];
const TOAST_MS = 3800;

/**
 * Hidden "blueprint mode": the site shows how it is put together. Every element gets a dashed outline, sections
 * show their names and the page sits on a drafting grid. The switch wipes down the screen like a scanner.
 * The styles live in globals.css under html[data-blueprint].
 */
export default function Blueprint() {
  const t = useTranslations("common.blueprint");
  const [toast, setToast] = useState<"on" | "off" | null>(null);

  useEffect(() => {
    let typed = "";
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
      if (target?.closest("input, textarea, select, [contenteditable=true]")) return;
      typed = (typed + e.key.toLowerCase()).slice(-12);
      if (!SECRETS.some((word) => typed.endsWith(word))) return;
      typed = "";
      toggle();
    };

    const toggle = () => {
      const root = document.documentElement;
      const on = !root.hasAttribute("data-blueprint");
      const apply = () => root.toggleAttribute("data-blueprint", on);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce || !document.startViewTransition) apply();
      else {
        const transition = document.startViewTransition(apply);
        transition.ready
          .then(() =>
            root.animate(
              { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] },
              { duration: 900, easing: "cubic-bezier(0.76, 0, 0.24, 1)", pseudoElement: "::view-transition-new(root)" },
            ),
          )
          .catch(() => {});
      }
      setToast(on ? "on" : "off");
    };

    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[70] flex justify-center px-4">
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast}
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="rounded-full border border-accent/40 bg-surface px-5 py-3 text-sm font-medium shadow-2xl shadow-black/40"
          >
            {t(toast)}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
