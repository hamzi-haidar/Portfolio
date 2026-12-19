"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import Reveal from "@/components/ui/Reveal";
import SplitText from "@/components/ui/SplitText";
import { jobs } from "@/lib/content";
import JobRow from "./JobRow";

export default function Experience() {
  const t = useTranslations("experience");
  const isRtl = useLocale() === "ar";
  const [openId, setOpenId] = useState<string | null>(jobs[0].id);

  return (
    <section id="experience" aria-label={t("title")} className="overflow-x-clip border-t border-line px-6 py-28 md:px-12 md:py-40">
      <div className="mx-auto max-w-5xl">
        <p className="mb-4 text-sm tracking-widest text-accent uppercase">{t("eyebrow")}</p>
        <SplitText as="h2" text={t("title")} className="font-display text-4xl font-bold md:text-6xl" />

        <div className="mt-14 border-t border-line">
          {jobs.map((job, i) => {
            // Alternate sides; "left"/"right" are physical, so flip them in RTL to keep the start/end rhythm.
            const fromStart = i % 2 === 0;
            const from = fromStart === !isRtl ? "left" : "right";
            return (
              <Reveal key={job.id} from={from} amount={0.4}>
                <JobRow job={job} open={openId === job.id} onToggle={() => setOpenId(openId === job.id ? null : job.id)} />
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
