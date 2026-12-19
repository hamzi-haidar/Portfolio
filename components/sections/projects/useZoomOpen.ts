import { useScroll, useTransform } from "motion/react";
import type { RefObject } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";

/**
 * The opening of a case study: its picture starts as a small rounded window and zooms open as it scrolls to the middle
 * of the screen. Returns the style for the motion element; with reduced motion the picture is simply open.
 */
export function useZoomOpen(target: RefObject<HTMLElement | null>) {
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target, offset: ["start end", "center center"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.7, 1]);
  const clipPath = useTransform(
    scrollYProgress,
    [0, 1],
    ["inset(14% 18% 14% 18% round 40px)", "inset(0% 0% 0% 0% round 16px)"],
  );
  return reduce ? { scale: 1, clipPath: "none" } : { scale, clipPath };
}
