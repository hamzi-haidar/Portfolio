"use client";

import { motion, useScroll, useTransform } from "motion/react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useRef } from "react";
import type { FeaturedProject, ProjectImage } from "@/lib/content";
import { useReducedMotion } from "@/lib/useReducedMotion";
import CaseText from "./CaseText";
import TiltFrame from "./TiltFrame";
import { useZoomOpen } from "./useZoomOpen";

type ShotProps = { image: ProjectImage; alt: string; sizes: string; className?: string };

/** One screenshot in a tilting frame. */
function Shot({ image, alt, sizes, className }: ShotProps) {
  return (
    <TiltFrame className={className}>
      <Image src={image.src} width={image.width} height={image.height} alt={alt} sizes={sizes} className="h-auto w-full" />
    </TiltFrame>
  );
}

/**
 * Wild Oasis case study: the dashboard starts as a small rounded window and
 * zooms open as it scrolls in; the bookings card floats over it at its own speed.
 */
export default function WildOasis({ project }: { project: FeaturedProject }) {
  const t = useTranslations("projects.wildOasis");
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [dashboard, bookings, cabins] = project.images;
  const zoom = useZoomOpen(ref);

  const drift = useScroll({ target: ref, offset: ["start end", "end start"] });
  const floatY = useTransform(drift.scrollYProgress, [0, 1], [90, -90]);
  const floatYSlow = useTransform(drift.scrollYProgress, [0, 1], [-40, 60]);

  return (
    <article className="flex flex-col gap-16">
      <div ref={ref} className="relative">
        <motion.div style={zoom} className="origin-center">
          <Shot image={dashboard} alt={t("dashboardAlt")} sizes="(min-width: 1280px) 1200px, 100vw" />
        </motion.div>
        <motion.div
          style={{ y: reduce ? 0 : floatYSlow }}
          className="relative z-10 hidden will-change-transform md:absolute md:-top-14 md:-start-6 md:block md:w-[30%] lg:-start-12"
        >
          <Shot image={cabins} alt={t("cabinsAlt")} sizes="30vw" className="shadow-2xl" />
        </motion.div>
        <motion.div
          style={{ y: reduce ? 0 : floatY }}
          className="relative z-10 mx-auto mt-6 w-[85%] will-change-transform md:absolute md:-bottom-16 md:-end-6 md:mt-0 md:w-[38%] lg:-end-12"
        >
          <Shot image={bookings} alt={t("bookingsAlt")} sizes="(min-width: 768px) 38vw, 85vw" className="shadow-2xl" />
        </motion.div>
      </div>
      <div className="md:max-w-[55%]">
        <CaseText project={project} />
      </div>
    </article>
  );
}
