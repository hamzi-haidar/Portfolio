"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { frame, cancelFrame } from "motion/react";
import { smoothScrollY } from "@/lib/smoothScrollY";

/**
 * Inertia scrolling with Lenis, driven by Motion's frame loop so scroll-linked
 * animations and smooth scroll share one requestAnimationFrame.
 * Turned off entirely when the visitor prefers reduced motion.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -80 } });
    smoothScrollY.set(lenis.animatedScroll);
    lenis.on("scroll", () => smoothScrollY.set(lenis.animatedScroll));
    const update = ({ timestamp }: { timestamp: number }) => lenis.raf(timestamp);
    frame.update(update, true);

    return () => {
      cancelFrame(update);
      lenis.destroy();
      smoothScrollY.set(null);
    };
  }, []);

  return null;
}
