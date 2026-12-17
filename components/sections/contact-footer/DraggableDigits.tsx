"use client";

import { motion } from "motion/react";

/** Big digits that can be dragged around and spring back to place when released. */
export default function DraggableDigits({ digits }: { digits: string[] }) {
  return (
    <div aria-hidden="true" dir="ltr" className="flex font-display text-[28vw] font-extrabold leading-none text-accent sm:text-[20vw]">
      {digits.map((digit, i) => (
        <motion.span
          key={i}
          drag
          dragSnapToOrigin
          dragElastic={0.6}
          dragTransition={{ bounceStiffness: 300, bounceDamping: 12 }}
          whileHover={{ scale: 1.05, color: "var(--coral)" }}
          whileDrag={{ scale: 1.15, rotate: i % 2 === 0 ? -8 : 8, cursor: "grabbing" }}
          className="inline-block cursor-grab touch-none select-none"
        >
          {digit}
        </motion.span>
      ))}
    </div>
  );
}
