import { motionValue } from "motion/react";

/**
 * Lenis's eased scroll position with sub-pixel precision. window.scrollY is rounded to whole
 * pixels, so animations tied to it step 0px, 1px, 2px a frame on slow scrolls; this value doesn't.
 * Written by SmoothScroll; null until Lenis has started (e.g. reduced motion keeps it off).
 */
export const smoothScrollY = motionValue<number | null>(null);
