"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";

export type Period = "then" | "now";

const periods: Period[] = ["then", "now"];

type Props = {
  value: Period;
  onChange: (period: Period) => void;
};

/** Segmented Then / Now switch with a pill that slides between the two buttons. */
export default function PeriodSwitch({ value, onChange }: Props) {
  const t = useTranslations("skills");

  return (
    <div role="group" aria-label={t("switchLabel")} className="inline-flex rounded-full border border-line bg-surface p-1">
      {periods.map((period) => {
        const active = value === period;
        return (
          <button
            key={period}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(period)}
            className="relative cursor-pointer rounded-full px-5 py-2 text-sm font-medium"
          >
            {active && (
              <motion.span
                layoutId="skills-period-pill"
                className="absolute inset-0 rounded-full bg-accent"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className={`relative transition-colors duration-200 ${active ? "text-accent-fg" : "text-muted"}`}>
              {t(period)} · {t(`${period}Year`)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
