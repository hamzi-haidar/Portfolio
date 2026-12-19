"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useRef, type ReactNode } from "react";

const spring = { stiffness: 180, damping: 20, mass: 0.6 };
/** Radius of the spotlight in px. */
const GLOW = 380;

type Props = {
  children: ReactNode;
  className?: string;
  /** Maximum tilt in degrees. */
  maxTilt?: number;
};

/**
 * Rounded, bordered frame that tilts in 3D toward the pointer
 * while a soft accent spotlight follows it.
 */
export default function TiltFrame({ children, className = "", maxTilt = 5 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  const rotateX = useSpring(useMotionValue(0), spring);
  const rotateY = useSpring(useMotionValue(0), spring);
  const glow = useSpring(useMotionValue(0), spring);
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
    rotateY.set((px - 0.5) * 2 * maxTilt);
    rotateX.set((0.5 - py) * 2 * maxTilt);
    glow.set(1);
  };

  const reset = () => {
    rotateX.set(0);
    rotateY.set(0);
    glow.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={move}
      onPointerLeave={reset}
      style={{ rotateX: reduce ? 0 : rotateX, rotateY: reduce ? 0 : rotateY, transformPerspective: 1000 }}
      className={`relative overflow-hidden rounded-2xl border border-line bg-surface ${className}`}
    >
      {children}
      {!reduce && (
        // The spotlight is a fixed gradient disc moved with a transform: changing a gradient's position
        // would repaint the whole screenshot on every pointer move.
        <motion.div
          aria-hidden="true"
          style={{
            x,
            y,
            opacity: glow,
            width: GLOW * 2,
            height: GLOW * 2,
            left: -GLOW,
            top: -GLOW,
            background: "radial-gradient(circle closest-side, color-mix(in srgb, var(--accent) 28%, transparent), transparent 70%)",
          }}
          className="pointer-events-none absolute will-change-transform"
        />
      )}
    </motion.div>
  );
}
