"use client";

import { motion, useMotionValue, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { useReducedMotion } from "@/lib/useReducedMotion";

const INTERACTIVE = "a, button, input, textarea, select, [data-cursor]";

/**
 * A dot that follows the pointer with a spring and grows over anything clickable.
 * Elements can set data-cursor="label" to show a short word inside it (e.g. "View").
 * Only on devices with a fine pointer and when motion is allowed.
 */
export default function Cursor() {
  // Both read false on the server, so the cursor appears only after hydration and the markup always matches.
  const fine = useMediaQuery("(pointer: fine)");
  const reduce = useReducedMotion();
  const enabled = fine && !reduce;
  const [label, setLabel] = useState("");
  const [active, setActive] = useState(false);
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 });

  useEffect(() => {
    if (!enabled) return;
    const move = (e: PointerEvent) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest(INTERACTIVE);
      setActive(Boolean(target));
      setLabel(target?.getAttribute("data-cursor") ?? "");
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  const size = label ? 84 : active ? 48 : 14;

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[60] grid place-items-center rounded-full bg-accent text-xs font-semibold uppercase tracking-wider text-accent-fg mix-blend-normal"
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: size, height: size, opacity: active && !label ? 0.35 : 1 }}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
    >
      {label}
    </motion.div>
  );
}
