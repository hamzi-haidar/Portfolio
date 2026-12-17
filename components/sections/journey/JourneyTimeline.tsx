import { useTranslations } from "next-intl";
import { motion, useTransform, type MotionValue } from "motion/react";
import type { JourneyItem } from "@/lib/content";

type Props = {
  items: JourneyItem[];
  /** Smoothed scroll progress, 0 to 1. */
  progress: MotionValue<number>;
  /** Scroll progress at which each card is centred. */
  stops: number[];
  rtl: boolean;
};

/** A line that fills as the track moves; each year tick lights up when its card arrives. */
export default function JourneyTimeline({ items, progress, stops, rtl }: Props) {
  const t = useTranslations("journey");

  return (
    <div
      role="progressbar"
      aria-label={t("timelineLabel")}
      className="absolute inset-x-24 bottom-10 h-6"
    >
      <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
      <motion.div
        className="absolute inset-x-0 top-1/2 h-px bg-accent"
        style={{ scaleX: progress, originX: rtl ? 1 : 0 }}
      />
      {items.map((item, i) => (
        <Tick
          key={item.id}
          year={item.year}
          showYear={i === 0 || items[i - 1].year !== item.year}
          progress={progress}
          at={stops[i]}
        />
      ))}
    </div>
  );
}

function Tick({ year, showYear, progress, at }: { year: number; showYear: boolean; progress: MotionValue<number>; at: number }) {
  const lit = useTransform(progress, (v): number => (v >= at ? 1 : 0));
  const scale = useTransform(lit, [0, 1], [1, 1.8]);
  const labelOpacity = useTransform(lit, [0, 1], [0.45, 1]);

  return (
    <div className="absolute top-1/2 -translate-y-1/2" style={{ insetInlineStart: `${at * 100}%` }}>
      <motion.span style={{ scale }} className="block size-2 -translate-x-1/2 rounded-full bg-accent rtl:translate-x-1/2" />
      {showYear && (
        <motion.span
          style={{ opacity: labelOpacity }}
          className="absolute top-4 -translate-x-1/2 text-xs font-semibold text-muted rtl:translate-x-1/2"
        >
          {year}
        </motion.span>
      )}
    </div>
  );
}
