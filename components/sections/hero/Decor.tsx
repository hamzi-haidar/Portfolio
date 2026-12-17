"use client";

import { motion, useSpring, useTransform, type MotionValue } from "motion/react";

type LayerProps = {
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  scrollProgress: MotionValue<number>;
  /** Pointer travel in px at the screen edge. */
  depth: number;
  /** Scroll travel in px over the hero. */
  lift: number;
  className: string;
  children?: React.ReactNode;
};

/** One decorative shape: scroll parallax on the outside, springy mouse parallax inside. */
function Layer({ mouseX, mouseY, scrollProgress, depth, lift, className, children }: LayerProps) {
  const x = useSpring(useTransform(mouseX, (v) => v * depth), { stiffness: 80, damping: 18 });
  const y = useSpring(useTransform(mouseY, (v) => v * depth), { stiffness: 80, damping: 18 });
  const scrollY = useTransform(scrollProgress, [0, 1], [0, lift]);

  return (
    <motion.div style={{ y: scrollY }} className={`absolute ${className}`}>
      <motion.div style={{ x, y }}>{children}</motion.div>
    </motion.div>
  );
}

type Props = Pick<LayerProps, "mouseX" | "mouseY" | "scrollProgress">;

/** Decorative background layer. Mouse values run from -1 to 1. */
export default function Decor(props: Props) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <Layer {...props} depth={-30} lift={120} className="end-[-4%] top-[14%]">
        <span dir="ltr" className="block select-none font-display text-[clamp(200px,38vw,560px)] font-bold leading-none text-line">
          {"</>"}
        </span>
      </Layer>
      <Layer {...props} depth={50} lift={-80} className="start-[8%] top-[58%]">
        <div className="size-[clamp(120px,18vw,260px)] rounded-full border-2 border-accent" />
      </Layer>
      <Layer {...props} depth={90} lift={-200} className="end-[22%] top-[22%]">
        <div className="size-5 rounded-full bg-accent" />
      </Layer>
      <Layer {...props} depth={-70} lift={160} className="end-[10%] bottom-[16%]">
        <div className="size-8 rotate-12 rounded-md bg-coral" />
      </Layer>
      <Layer {...props} depth={60} lift={-120} className="start-[44%] top-[12%]">
        <div className="size-3 rounded-full bg-coral" />
      </Layer>
    </div>
  );
}
