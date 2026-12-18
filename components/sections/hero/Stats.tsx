"use client";

import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useTranslations } from "next-intl";
import Reveal from "@/components/ui/Reveal";
import { stats } from "@/lib/content";
import CountUp from "./CountUp";

const ENTRANCES = ["left", "up", "right"] as const;
const MAX_TILT = 10;

type Stat = (typeof stats)[number];

/** A card that tilts in 3D toward the pointer. */
function StatCard({ stat, label }: { stat: Stat; label: string }) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 200, damping: 18 };
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-MAX_TILT, MAX_TILT]), spring);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [MAX_TILT, -MAX_TILT]), spring);

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <div className="[perspective:900px]" onPointerMove={onMove} onPointerLeave={onLeave}>
      <motion.div
        style={{ rotateX, rotateY }}
        // Transparent outline: keeps the tilted layer's unsmoothed edge off the visible border.
        className="rounded-3xl border border-line bg-surface p-8 outline outline-transparent sm:p-10"
      >
        <p className="font-display text-7xl font-bold leading-none text-accent sm:text-8xl rtl:text-right" dir="ltr">
          <CountUp value={stat.value} />
        </p>
        <p className="mt-4 text-lg text-muted">{label}</p>
      </motion.div>
    </div>
  );
}

export default function Stats() {
  const t = useTranslations("hero.stats");

  return (
    <section aria-label={t("label")} className="mx-auto grid w-full max-w-[1400px] gap-6 px-6 py-16 sm:px-10 md:grid-cols-3">
      {stats.map((stat, i) => (
        <Reveal key={stat.id} from={ENTRANCES[i % ENTRANCES.length]} delay={i * 0.1}>
          <StatCard stat={stat} label={t(stat.id)} />
        </Reveal>
      ))}
    </section>
  );
}
