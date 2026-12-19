"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef } from "react";
import type { FeaturedProject } from "@/lib/content";
import CaseText from "./CaseText";
import RepoLinks from "./RepoLinks";
import StackChips from "./StackChips";
import TiltFrame from "./TiltFrame";

/**
 * Wild Oasis case study: the dashboard starts as a small rounded window and
 * zooms open as it scrolls in; the bookings card floats over it at its own speed.
 */
export default function WildOasis({ project }: { project: FeaturedProject }) {
  const t = useTranslations("projects.wildOasis");
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [dashboard, bookings, cabins] = project.images;

  const zoom = useScroll({ target: ref, offset: ["start end", "center center"] });
  const scale = useTransform(zoom.scrollYProgress, [0, 1], [0.7, 1]);
  const clipPath = useTransform(
    zoom.scrollYProgress,
    [0, 1],
    ["inset(14% 18% 14% 18% round 40px)", "inset(0% 0% 0% 0% round 16px)"],
  );

  const drift = useScroll({ target: ref, offset: ["start end", "end start"] });
  const floatY = useTransform(drift.scrollYProgress, [0, 1], [90, -90]);
  const floatYSlow = useTransform(drift.scrollYProgress, [0, 1], [-40, 60]);

  return (
    <article className="flex flex-col gap-16">
      <div ref={ref} className="relative">
        <motion.div style={{ scale: reduce ? 1 : scale, clipPath: reduce ? "none" : clipPath }} className="origin-center">
          <TiltFrame>
            <Image
              src={dashboard.src}
              width={dashboard.width}
              height={dashboard.height}
              alt={t("dashboardAlt")}
              sizes="(min-width: 1280px) 1200px, 100vw"
              className="h-auto w-full"
            />
          </TiltFrame>
        </motion.div>
        <motion.div
          style={{ y: reduce ? 0 : floatYSlow }}
          className="relative z-10 hidden will-change-transform md:absolute md:-top-14 md:-start-6 md:block md:w-[30%] lg:-start-12"
        >
          <TiltFrame className="shadow-2xl">
            <Image
              src={cabins.src}
              width={cabins.width}
              height={cabins.height}
              alt={t("cabinsAlt")}
              sizes="30vw"
              className="h-auto w-full"
            />
          </TiltFrame>
        </motion.div>
        <motion.div
          style={{ y: reduce ? 0 : floatY }}
          className="relative z-10 mx-auto mt-6 w-[85%] will-change-transform md:absolute md:-bottom-16 md:-end-6 md:mt-0 md:w-[38%] lg:-end-12"
        >
          <TiltFrame className="shadow-2xl">
            <Image
              src={bookings.src}
              width={bookings.width}
              height={bookings.height}
              alt={t("bookingsAlt")}
              sizes="(min-width: 768px) 38vw, 85vw"
              className="h-auto w-full"
            />
          </TiltFrame>
        </motion.div>
      </div>
      <div className="md:max-w-[55%]">
        <CaseText title={t("title")} tag={t("tag")} description={t("description")}>
          <StackChips items={project.stack} />
          <RepoLinks repos={project.repos} />
        </CaseText>
      </div>
    </article>
  );
}
