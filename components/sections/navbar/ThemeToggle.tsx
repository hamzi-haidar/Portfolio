"use client";

import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import Magnetic from "@/components/ui/Magnetic";

const subscribe = () => () => {};
/** False during SSR and hydration, true afterwards: avoids a theme icon mismatch. */
const useMounted = () => useSyncExternalStore(subscribe, () => true, () => false);

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

function Sun() {
  return (
    <svg {...iconProps} aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function Moon() {
  return (
    <svg {...iconProps} aria-hidden>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}

/** Icon button that morphs between sun and moon. */
export default function ThemeToggle() {
  const t = useTranslations("common.theme");
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const reduce = useReducedMotion();
  const isDark = resolvedTheme === "dark";

  return (
    <Magnetic>
      <button
        type="button"
        onClick={() => setTheme(isDark ? "light" : "dark")}
        // The theme is unknown on the server, so use a neutral label until mounted.
        aria-label={!mounted ? t("toggle") : isDark ? t("toLight") : t("toDark")}
        className="grid size-11 place-items-center rounded-full border border-line text-fg transition-colors hover:bg-surface-2"
      >
        {mounted && (
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={isDark ? "moon" : "sun"}
              initial={reduce ? false : { rotate: -90, scale: 0.4, opacity: 0 }}
              animate={{ rotate: 0, scale: 1, opacity: 1 }}
              exit={reduce ? undefined : { rotate: 90, scale: 0.4, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="grid place-items-center"
            >
              {isDark ? <Moon /> : <Sun />}
            </motion.span>
          </AnimatePresence>
        )}
      </button>
    </Magnetic>
  );
}
