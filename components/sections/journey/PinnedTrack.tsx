"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import type { JourneyItem } from "@/lib/content";
import JourneyIntro from "./JourneyIntro";
import JourneyTimeline from "./JourneyTimeline";
import PinnedCard from "./PinnedCard";
import { CARD_WIDTH, GAP, INTRO_WIDTH, PAD, cardStart, clamp01 } from "./constants";

type Metrics = { viewportWidth: number; viewportHeight: number; distance: number };

/**
 * Tall section with a sticky full-height stage: vertical scroll moves the track sideways.
 * The section's height is the horizontal distance to travel plus one viewport.
 */
export default function PinnedTrack({ items }: { items: JourneyItem[] }) {
  const rtl = useLocale() === "ar";
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const [metrics, setMetrics] = useState<Metrics>({ viewportWidth: 1440, viewportHeight: 900, distance: 0 });

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    const measure = () => {
      const viewportWidth = stage.clientWidth;
      setMetrics({
        viewportWidth,
        viewportHeight: stage.clientHeight,
        distance: Math.max(0, track.offsetWidth - viewportWidth),
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });

  const travelled = useTransform(progress, (p) => p * metrics.distance);
  const x = useTransform(travelled, (d) => (rtl ? d : -d));

  const stops = items.map((_, i) =>
    metrics.distance ? clamp01((cardStart(i) + CARD_WIDTH / 2 - metrics.viewportWidth / 2) / metrics.distance) : 0,
  );

  return (
    <div ref={sectionRef} style={{ height: metrics.distance + metrics.viewportHeight }}>
      <div ref={stageRef} className="sticky top-0 h-dvh overflow-hidden">
        <motion.ul
          ref={trackRef}
          style={{ x, paddingInline: PAD, columnGap: GAP }}
          className="flex h-full w-max items-center pb-16 pt-16 will-change-transform"
        >
          <li className="shrink-0" style={{ width: INTRO_WIDTH }}>
            <JourneyIntro showHint />
          </li>
          {items.map((item, i) => (
            <PinnedCard
              key={item.id}
              item={item}
              index={i}
              travelled={travelled}
              viewportWidth={metrics.viewportWidth}
              rtl={rtl}
            />
          ))}
        </motion.ul>
        <JourneyTimeline items={items} progress={progress} stops={stops} rtl={rtl} />
      </div>
    </div>
  );
}
