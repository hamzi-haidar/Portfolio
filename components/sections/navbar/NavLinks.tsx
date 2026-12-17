"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { NAV_SECTIONS } from "./links";
import RollingText from "./RollingText";
import useActiveSection from "./useActiveSection";

/** Desktop navigation with a sliding pill behind the active section. */
export default function NavLinks() {
  const t = useTranslations("nav");
  const active = useActiveSection();

  return (
    <nav aria-label={t("label")} className="hidden md:block">
      <ul className="flex items-center gap-1">
        {NAV_SECTIONS.map((id) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? "location" : undefined}
              className="group relative flex min-h-11 items-center rounded-full px-4 text-sm font-medium text-muted transition-colors hover:text-fg aria-[current=location]:text-fg"
            >
              {active === id && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0 rounded-full bg-surface-2"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">
                <RollingText>{t(id)}</RollingText>
                <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-accent transition-transform duration-500 ease-out-expo group-hover:scale-x-100 group-focus-visible:scale-x-100 rtl:origin-right" />
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
