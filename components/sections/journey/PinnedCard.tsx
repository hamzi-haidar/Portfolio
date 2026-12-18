import { motion, useTransform, type MotionValue } from "motion/react";
import type { JourneyItem } from "@/lib/content";
import JourneyCard from "./JourneyCard";
import { CARD_WIDTH, cardStart, clamp01, tiltFor } from "./constants";

type Props = {
  item: JourneyItem;
  index: number;
  /** Distance the track has travelled so far, in px (always positive). */
  travelled: MotionValue<number>;
  viewportWidth: number;
  rtl: boolean;
};

const MAX_PARALLAX = 24;

/** Wraps a card so it scales, rotates and rises into place as it enters, and drives the image parallax. */
export default function PinnedCard({ item, index, travelled, viewportWidth, rtl }: Props) {
  const tilt = tiltFor(index);
  const start = cardStart(index);

  // 0 while the card is just off-screen, 1 once it has travelled 45% of the viewport in.
  const entered = useTransform(travelled, (d) => clamp01((viewportWidth - (start - d)) / (viewportWidth * 0.45)));
  const scale = useTransform(entered, [0, 1], [0.85, 1]);
  const rotate = useTransform(entered, [0, 1], [tilt * 4, 0]);
  const y = useTransform(entered, [0, 1], [60, 0]);
  const opacity = useTransform(entered, [0, 1], [0.3, 1]);
  // The screenshot deck fans open as the card settles in.
  const spread = useTransform(entered, [0.5, 1], [0, 0.35]);

  // The screenshot trails its card by a few px, mirrored in RTL.
  const parallaxX = useTransform(travelled, (d) => {
    const offsetFromCentre = start + CARD_WIDTH / 2 - d - viewportWidth / 2;
    const shift = Math.max(-MAX_PARALLAX, Math.min(MAX_PARALLAX, offsetFromCentre * 0.035));
    return rtl ? shift : -shift;
  });

  return (
    // No will-change here: with it, Chrome keeps the card drawn at its small entrance scale and stretches
    // that image to full size, which makes the border and text look pixelated.
    <motion.li style={{ scale, rotate, y, opacity, width: CARD_WIDTH }} className="shrink-0 has-[[data-swinging]]:z-10">
      <JourneyCard item={item} tilt={tilt} parallaxX={parallaxX} spread={spread} />
    </motion.li>
  );
}
