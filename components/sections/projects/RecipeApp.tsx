"use client";

import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import Reveal from "@/components/ui/Reveal";
import type { FeaturedProject } from "@/lib/content";
import CaseText from "./CaseText";
import RepoLinks from "./RepoLinks";
import StackChips from "./StackChips";
import TiltFrame from "./TiltFrame";

/** Recipe App case study: collage swings in from one side, the text from the other. */
export default function RecipeApp({ project }: { project: FeaturedProject }) {
  const t = useTranslations("projects.recipeApp");
  const rtl = useLocale() === "ar";
  const [collage] = project.images;

  return (
    <article className="grid items-center gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <Reveal from={rtl ? "right" : "left"} amount={0.3}>
        <TiltFrame>
          <Image
            src={collage.src}
            width={collage.width}
            height={collage.height}
            alt={t("alt")}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="h-auto w-full"
          />
        </TiltFrame>
      </Reveal>
      <Reveal from={rtl ? "left" : "right"} amount={0.3} delay={0.15}>
        <CaseText title={t("title")} tag={t("tag")} description={t("description")}>
          <StackChips items={project.stack} />
          <RepoLinks repos={project.repos} />
        </CaseText>
      </Reveal>
    </article>
  );
}
