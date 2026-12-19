"use client";

import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useEffect, useRef } from "react";

/** A number that counts up from 0 the first time it scrolls into view. */
export default function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const count = useMotionValue(reduce ? value : 0);
  const rounded = useTransform(count, (v) => Math.round(v));

  useEffect(() => {
    // Reduced motion is only known after hydration, when the count may already sit at 0.
    if (reduce) {
      count.set(value);
      return;
    }
    if (!inView) return;
    const controls = animate(count, value, { duration: 1.8, ease: [0.16, 1, 0.3, 1] });
    return () => controls.stop();
  }, [inView, reduce, count, value]);

  return <motion.span ref={ref}>{rounded}</motion.span>;
}
