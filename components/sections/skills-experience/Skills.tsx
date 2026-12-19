"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import SplitText from "@/components/ui/SplitText";
import { codingSince, skillGroups } from "@/lib/content";
import SkillWord from "./SkillWord";

/** Everything I work with, grouped, set as large type that rises in row by row. */
export default function Skills() {
  const t = useTranslations("skills");
  const reduce = useReducedMotion();

  return (
    <section id="skills" aria-label={t("title")} className="border-t border-line px-6 py-24 md:px-12 md:py-40">
      <div className="mx-auto max-w-6xl">
        <p className="mb-4 text-sm tracking-widest text-accent uppercase">{t("eyebrow")}</p>
        <SplitText as="h2" text={t("title")} className="font-display text-4xl font-bold md:text-6xl" />
        <p className="mt-4 text-muted">{t("since", { year: codingSince })}</p>

        <div className="mt-12 grid gap-10 md:mt-16 md:gap-12">
          {skillGroups.map((group, row) => (
            <motion.div
              key={group.id}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: reduce ? 0 : row * 0.08 }}
              className="grid gap-4 border-t border-line pt-6 md:grid-cols-[14rem_1fr] md:gap-8"
            >
              <h3 className="flex items-baseline gap-3 font-display text-lg font-semibold md:text-xl">
                <span className="text-sm text-accent tabular-nums">0{row + 1}</span>
                {t(`groups.${group.id}`)}
              </h3>
              <ul className="flex flex-wrap items-baseline gap-y-1" aria-label={t(`groups.${group.id}`)}>
                {group.items.map((skill, i) => (
                  <SkillWord key={skill} label={skill} index={i} last={i === group.items.length - 1} />
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
