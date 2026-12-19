"use client";

import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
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
        className="flex w-full cursor-pointer items-start gap-6 py-9 ps-5 text-start transition-transform duration-500 ease-out-expo ltr:group-hover:translate-x-4 rtl:group-hover:-translate-x-4 md:items-center md:gap-8 md:py-8 md:ps-8"
      >
        {/* Mobile: dates, company, role stacked with room to breathe. Desktop: one row. */}
        <span className="flex flex-1 flex-col gap-1.5 md:flex-row md:items-baseline md:gap-8">
          <span className="order-first text-xs font-semibold uppercase tracking-widest text-accent tabular-nums md:order-last md:text-sm md:font-normal md:normal-case md:tracking-normal md:text-muted">
            {month(job.start)} – {month(job.end)}
          </span>
          <span className="font-display text-xl font-bold sm:text-2xl md:w-2/5 md:text-3xl lg:text-4xl">{t("company")}</span>
          <span className="text-sm leading-relaxed text-muted md:flex-1 md:text-base">{t("role")}</span>
        </span>
        <span
          aria-hidden="true"
          className={`mt-5 grid size-10 shrink-0 place-items-center rounded-full border border-line text-accent transition-transform duration-300 md:mt-0 ${open ? "rotate-45" : ""}`}
        >
          {/* Drawn, not typed: a "+" character sits off-centre depending on the font. */}
          <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8 2v12M2 8h12" />
          </svg>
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
            <p className="max-w-2xl pb-8 ps-5 text-muted md:ps-8">{t("description")}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
