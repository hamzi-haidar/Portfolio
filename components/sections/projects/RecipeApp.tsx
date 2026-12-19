"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import ScreenStrips from "@/components/ui/ScreenStrips";
import type { FeaturedProject } from "@/lib/content";
import CaseText from "./CaseText";
import { useZoomOpen } from "./useZoomOpen";

const SCREENS = ["feed", "details", "home", "login"] as const;

/**
 * Recipe App case study, staged like Wild Oasis: the gallery opens from a small rounded window
 * as it scrolls in, then its screens unfold as strips you sweep across. Text sits below.
 */
export default function RecipeApp({ project }: { project: FeaturedProject }) {
  const t = useTranslations("projects.recipeApp");
  const tDeck = useTranslations("common.deck");
  const ref = useRef<HTMLDivElement>(null);
  const zoom = useZoomOpen(ref);

  const strips = SCREENS.map((screen, i) => ({
    image: project.images[i],
    name: t(`screenNames.${screen}`),
    alt: t(`screens.${screen}`),
  }));

  return (
    <article className="flex flex-col gap-16">
      <motion.div ref={ref} style={zoom} className="origin-center">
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
        <CaseText project={project} />
      </div>
    </article>
  );
}
