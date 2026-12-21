"use client";

import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import { useRef } from "react";

const SKILLS = ["React", "Next.js", "TypeScript", "Tailwind CSS", "Motion", "Supabase", "Claude & AI", "Figma"];
/** Copies of the list in the track; the loop wraps after one copy. */
const COPIES = 4;
/** Base speed in percent of one copy per second. */
const BASE_SPEED = 4;

/** Tilted marquee whose speed, direction and skew follow the scroll velocity. */
export default function SkillsBand() {
  const t = useTranslations("hero.skills");
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  // Off screen the band stands still, so it costs nothing while the rest of the page scrolls. The margin is there
  // because it starts exactly where the first screen ends, and merely touching the edge would count as in view.
  const moving = useInView(ref, { margin: "-1px" }) && !reduce;

  const offset = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 80, damping: 40 });
  const boost = useTransform(velocity, [-2000, 2000], [-6, 6], { clamp: false });
  const skew = useTransform(velocity, [-2000, 2000], [8, -8]);
  const x = useTransform(offset, (v) => `${wrap(-100 / COPIES, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (!moving) return;
    const direction = boost.get() < 0 ? -1 : 1;
    offset.set(offset.get() - (BASE_SPEED / COPIES) * (delta / 1000) * (1 + Math.abs(boost.get())) * direction);
  });

  return (
    <div ref={ref} className="overflow-hidden py-10">
      <motion.div
        aria-label={t("label")}
        role="group"
        className="-rotate-2 bg-surface py-6 [border-block:1px_solid_var(--line)]"
      >
        {/*
          The track and its container are always left-to-right so the loop is identical in RTL:
          in an RTL container the wide track would line up from the right edge and slide out of view.
        */}
        <motion.div dir="ltr" style={{ skewX: moving ? skew : 0 }}>
          <motion.ul style={{ x }} className="flex w-max items-center will-change-transform">
            {Array.from({ length: COPIES }, (_, copy) =>
              SKILLS.map((skill) => (
                <li
                  key={`${copy}-${skill}`}
                  aria-hidden={copy > 0}
                  className="flex shrink-0 items-center font-display text-[clamp(32px,5vw,64px)] font-bold uppercase leading-none"
                >
                  <span className="px-6">{skill}</span>
                  <span aria-hidden="true" className="text-accent">
                    ✦
                  </span>
                </li>
              )),
            )}
          </motion.ul>
        </motion.div>
      </motion.div>
    </div>
  );
}
