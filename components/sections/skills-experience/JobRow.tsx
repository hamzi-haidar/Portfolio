"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useFormatter, useTranslations } from "next-intl";
import type { Job } from "@/lib/content";

type Props = {
  job: Job;
  open: boolean;
  onToggle: () => void;
};

/** One accordion row: company, role and dates in a button, description in an animated panel. */
export default function JobRow({ job, open, onToggle }: Props) {
  const t = useTranslations(`experience.jobs.${job.id}`);
  const format = useFormatter();
  const reduce = useReducedMotion();

  const month = (iso: string) =>
    format.dateTime(new Date(`${iso}-01`), { month: "short", year: "numeric", timeZone: "UTC" });

  const buttonId = `job-${job.id}`;
  const panelId = `job-panel-${job.id}`;

  return (
    <div className="group relative border-b border-line">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 start-0 w-0.5 origin-top bg-accent transition-transform duration-500 ease-out-expo group-hover:scale-y-100 group-focus-within:scale-y-100 ${open ? "scale-y-100" : "scale-y-0"}`}
      />
      <button
        id={buttonId}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full cursor-pointer items-center gap-4 py-8 text-start transition-transform duration-500 ease-out-expo ltr:group-hover:translate-x-4 rtl:group-hover:-translate-x-4 md:gap-8"
      >
        <span className="flex flex-1 flex-col gap-2 md:flex-row md:items-baseline md:gap-8">
          <span className="font-display text-2xl font-bold md:w-2/5 md:text-4xl">{t("company")}</span>
          <span className="flex-1 text-muted">{t("role")}</span>
          <span className="text-sm text-muted tabular-nums">
            {month(job.start)} – {month(job.end)}
          </span>
        </span>
        <span
          aria-hidden="true"
          className={`font-display text-3xl leading-none text-accent transition-transform duration-300 ${open ? "rotate-45" : ""}`}
        >
          +
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-8 text-muted md:ps-4">{t("description")}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
