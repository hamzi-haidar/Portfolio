"use client";

import { AnimatePresence } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import SplitText from "@/components/ui/SplitText";
import Reveal from "@/components/ui/Reveal";
import { skills } from "@/lib/content";
import PeriodSwitch, { type Period } from "./PeriodSwitch";
import SkillChip from "./SkillChip";

export default function Skills() {
  const t = useTranslations("skills");
  const [period, setPeriod] = useState<Period>("now");
  const area = useRef<HTMLUListElement>(null);

  return (
    <section id="skills" aria-label={t("title")} className="border-t border-line px-6 py-28 md:px-12 md:py-40">
      <div className="mx-auto max-w-5xl">
        <p className="mb-4 text-sm tracking-widest text-accent uppercase">{t("eyebrow")}</p>
        <SplitText as="h2" text={t("title")} className="font-display text-4xl font-bold md:text-6xl" />

        <Reveal className="mt-10">
          <PeriodSwitch value={period} onChange={setPeriod} />
        </Reveal>

        <ul ref={area} className="mt-10 flex min-h-56 flex-wrap content-start gap-3 md:min-h-44">
          <AnimatePresence mode="popLayout" initial={false}>
            {skills[period].map((skill, i) => (
              <SkillChip key={`${period}-${skill}`} label={skill} index={i} area={area} />
            ))}
          </AnimatePresence>
        </ul>

        <p className="mt-6 text-sm text-muted">{t("caption")}</p>
      </div>
    </section>
  );
}
