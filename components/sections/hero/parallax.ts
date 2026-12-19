import { useSpring, useTransform, type MotionValue } from "motion/react";

/** The hero's pointer position (each axis from -1 to 1) and how far the hero has scrolled away (0 to 1). */
export type ParallaxSource = {
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  scrollProgress: MotionValue<number>;
};

const SPRING = { stiffness: 80, damping: 18 };

/**
 * A springy mouse parallax plus a scroll lift, as x and y offsets in px: `depth` px of travel with the pointer at
 * the screen's edge, `lift` px over the scroll through the hero.
 */
export function useParallax({ mouseX, mouseY, scrollProgress }: ParallaxSource, depth: number, lift: number) {
  const x = useSpring(useTransform(mouseX, (v) => v * depth), SPRING);
  const mouseShift = useSpring(useTransform(mouseY, (v) => v * depth), SPRING);
  const scrollShift = useTransform(scrollProgress, [0, 1], [0, lift]);
  const y = useTransform(() => scrollShift.get() + mouseShift.get());
  return { x, y };
}
