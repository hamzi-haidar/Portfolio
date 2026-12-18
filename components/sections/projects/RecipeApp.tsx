"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import ScreenStrips from "@/components/ui/ScreenStrips";
import type { FeaturedProject } from "@/lib/content";
import { useReducedMotion } from "@/lib/useReducedMotion";
import CaseText from "./CaseText";
import RepoLinks from "./RepoLinks";
import StackChips from "./StackChips";

const SCREENS = ["feed", "details", "home", "login"] as const;

/**
 * Recipe App case study, staged like Wild Oasis: the gallery opens from a small rounded window
 * as it scrolls in, then its screens unfold as strips you sweep across. Text sits below.
 */
export default function RecipeApp({ project }: { project: FeaturedProject }) {
  const t = useTranslations("projects.recipeApp");
  const tDeck = useTranslations("common.deck");
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.7, 1]);
  const clipPath = useTransform(
    scrollYProgress,
    [0, 1],
    ["inset(14% 18% 14% 18% round 40px)", "inset(0% 0% 0% 0% round 16px)"],
  );

  const strips = SCREENS.map((screen, i) => ({
    image: project.images[i],
    name: t(`screenNames.${screen}`),
    alt: t(`screens.${screen}`),
  }));

  return (
    <article className="flex flex-col gap-16">
      <motion.div
        ref={ref}
        style={{ scale: reduce ? 1 : scale, clipPath: reduce ? "none" : clipPath }}
        className="origin-center"
      >
        <ScreenStrips
          strips={strips}
          labels={{
            drag: tDeck("drag"),
            deck: tDeck("label", { title: t("title") }),
            dot: (n) => tDeck("dot", { n }),
            zoom: (n) => tDeck("zoom", { n }),
            close: tDeck("close"),
          }}
        />
      </motion.div>
      <div className="md:ms-auto md:max-w-[55%]">
        <CaseText title={t("title")} tag={t("tag")} description={t("description")}>
          <StackChips items={project.stack} />
          <RepoLinks repos={project.repos} />
        </CaseText>
      </div>
    </article>
  );
}
