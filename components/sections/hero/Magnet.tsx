"use client";

import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { coveredTop } from "./coveredTop";
import type { Point } from "./nameParticles";

/** The magnet's size, and how far below it (px) it pulls: the pixels hang there, in view. */
const SIZE = 72;
const BELOW = 8;
/** On a touch screen it rides this far above the finger, which would otherwise cover it. */
const LIFT = 30;
const FLY = { type: "spring", visualDuration: 0.55, bounce: 0.18 } as const;
const POP = { type: "spring", visualDuration: 0.45, bounce: 0.45 } as const;

type Props = {
  /** Where the two pieces met, in px from the hero's top-left corner. */
  start: Point;
  area: RefObject<HTMLDivElement | null>;
  /** Kept up to date with where it pulls, for the particles to read every frame. */
  magnetRef: RefObject<Point | null>;
  /** The reader picked it up or sent it somewhere. */
  onMove: () => void;
};

/**
 * The two pieces snapped together: they are the magnet's poles, and its body draws itself between them. It can be
 * dragged anywhere in the hero, and a click or tap anywhere sends it there. It leans the way it moves.
 */
export default function Magnet({ start, area, magnetRef, onMove }: Props) {
  const [held, setHeld] = useState(false);
  // Its position is the point where it pulls; the drawing hangs above it.
  const x = useMotionValue(start.x);
  const y = useMotionValue(start.y + SIZE / 2 + BELOW);
  const lean = useSpring(useTransform(useVelocity(x), [-1600, 1600], [18, -18]), { stiffness: 200, damping: 16 });
  // From the pointer to the point where it pulls. On touch it eases to just above the finger.
  const gripX = useMotionValue(0);
  const gripY = useMotionValue(0);
  const drag = useRef<{ x: number; y: number; bounds: { left: number; right: number; top: number; bottom: number } } | null>(null);

  /** Where it may go, measured only when it is picked up or sent somewhere. */
  const measure = () => {
    const box = area.current!.getBoundingClientRect();
    const covered = Math.max(0, coveredTop() - box.top);
    return {
      box,
      bounds: { left: SIZE / 2, right: box.width - SIZE / 2, top: covered + SIZE + BELOW, bottom: box.height - BELOW },
    };
  };
  const keepIn = (point: Point, bounds: ReturnType<typeof measure>["bounds"]) => ({
    x: Math.min(Math.max(point.x, bounds.left), bounds.right),
    y: Math.min(Math.max(point.y, bounds.top), bounds.bottom),
  });

  useEffect(() => {
    magnetRef.current = { x: x.get(), y: y.get() };
    return () => {
      magnetRef.current = null;
    };
  }, [magnetRef, x, y]);
  const publish = () => {
    magnetRef.current = { x: x.get(), y: y.get() };
  };
  useMotionValueEvent(x, "change", publish);
  useMotionValueEvent(y, "change", publish);

  /** Puts it where the pointer is, plus the grip, within the hero. */
  const follow = () => {
    if (!drag.current) return;
    const spot = keepIn({ x: drag.current.x + gripX.get(), y: drag.current.y + gripY.get() }, drag.current.bounds);
    x.set(spot.x);
    y.set(spot.y);
  };
  useMotionValueEvent(gripX, "change", follow);
  useMotionValueEvent(gripY, "change", follow);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const { box, bounds } = measure();
    drag.current = null;
    x.stop();
    y.stop();
    const at = { x: e.clientX - box.left, y: e.clientY - box.top };
    gripX.jump(x.get() - at.x);
    gripY.jump(y.get() - at.y);
    drag.current = { ...at, bounds };
    if (e.pointerType !== "mouse") {
      animate(gripX, 0, FLY);
      animate(gripY, -LIFT, FLY);
    }
    setHeld(true);
    onMove();
  };
  const onPointerMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const box = area.current!.getBoundingClientRect();
    drag.current.x = e.clientX - box.left;
    drag.current.y = e.clientY - box.top;
    follow();
  };
  const letGo = () => {
    drag.current = null;
    gripX.stop();
    gripY.stop();
    setHeld(false);
  };

  // A click anywhere in the hero sends it there: no dragging needed, and handy on a phone.
  useEffect(() => {
    const hero = area.current?.closest("section");
    if (!hero) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element;
      // A key press on the name has no position, and links and the magnet itself have their own use for a click.
      if (e.detail === 0 || target.closest("a, [data-magnet]")) return;
      const { box, bounds } = measure();
      const spot = keepIn({ x: e.clientX - box.left, y: e.clientY - box.top }, bounds);
      animate(x, spot.x, FLY);
      animate(y, spot.y, FLY);
      onMove();
    };
    hero.addEventListener("click", onClick);
    return () => hero.removeEventListener("click", onClick);
  });

  return (
    <motion.div
      data-magnet
      data-cursor=""
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onLostPointerCapture={letGo}
      style={{ x, y, width: SIZE, height: SIZE, marginLeft: -SIZE / 2, marginTop: -SIZE - BELOW }}
      // Physical left/top: it is placed in px from the hero's left edge, in both reading directions.
      className="pointer-events-auto absolute left-0 top-0 cursor-grab touch-none select-none will-change-transform active:cursor-grabbing"
    >
      <motion.div
        initial={{ scale: 0.4, opacity: 0 }}
        animate={{ scale: held ? 1.1 : 1, opacity: 1 }}
        exit={{ scale: 1.8, opacity: 0, transition: { duration: 0.35 } }}
        transition={POP}
        style={{ rotate: lean }}
        className="size-full"
      >
        <svg viewBox="0 0 72 72" className="size-full overflow-visible" aria-hidden="true">
          {/* The body: an outlined horseshoe that grows out of the two pieces and closes at the top. */}
          <motion.g initial="open" animate="closed" fill="none" strokeLinecap="butt">
            {[
              { stroke: "var(--fg)", strokeWidth: 20 },
              { stroke: "var(--surface-2)", strokeWidth: 16 },
            ].map((line) =>
              ["M15 52V30A21 21 0 0 1 36 9", "M57 52V30A21 21 0 0 0 36 9"].map((d) => (
                <motion.path
                  key={line.stroke + d}
                  d={d}
                  {...line}
                  variants={{ open: { pathLength: 0 }, closed: { pathLength: 1 } }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              )),
            )}
          </motion.g>
          {/* A line of light along the bend. */}
          <path d="M11 40V30A25 25 0 0 1 24 8.5" fill="none" stroke="var(--fg)" strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
          {/* The poles: the coral square and the blue one it was made from. */}
          <rect x="5" y="50" width="20" height="20" rx="4" fill="var(--coral)" />
          <rect x="47" y="50" width="20" height="20" rx="4" fill="var(--accent)" />
        </svg>
        {/* The click of the two halves meeting: one ring, once. */}
        <motion.span
          initial={{ scale: 0.4, opacity: 0.9 }}
          animate={{ scale: 2.4, opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
        />
      </motion.div>
    </motion.div>
  );
}
