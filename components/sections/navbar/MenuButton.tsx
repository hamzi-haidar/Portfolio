"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { forwardRef } from "react";

type Props = { open: boolean; onClick: () => void };

const bar = "absolute h-0.5 w-5 rounded-full bg-current";

/** Hamburger that morphs into an X. */
const MenuButton = forwardRef<HTMLButtonElement, Props>(function MenuButton({ open, onClick }, ref) {
  const t = useTranslations("nav");
  const reduce = useReducedMotion();
  const transition = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 400, damping: 30 };

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-controls="mobile-menu"
      aria-label={open ? t("close") : t("menu")}
      className="relative grid size-11 place-items-center rounded-full border border-line text-fg md:hidden"
    >
      <motion.span className={bar} animate={{ y: open ? 0 : -6, rotate: open ? 45 : 0 }} transition={transition} />
      <motion.span className={bar} animate={{ opacity: open ? 0 : 1, scaleX: open ? 0 : 1 }} transition={transition} />
      <motion.span className={bar} animate={{ y: open ? 0 : 6, rotate: open ? -45 : 0 }} transition={transition} />
    </button>
  );
});

export default MenuButton;
