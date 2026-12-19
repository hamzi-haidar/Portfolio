"use client";

import { AnimatePresence, motion, useMotionValue, useMotionValueEvent, useSpring, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useParallax, type ParallaxSource } from "./parallax";

/** Closer than this (px, centre to centre) when one is let go, the two pieces snap into a magnet. */
const SNAP = 60;
/** Within this distance (px) they lean toward each other: the hint that they belong together. */
const ATTRACT = 220;
/** How far (px) a piece leans at most. */
const LEAN = 14;
const LEAN_SPRING = { stiffness: 260, damping: 18 };
const POP = { type: "spring", visualDuration: 0.45, bounce: 0.45 } as const;

type Lean = { x: MotionValue<number>; y: MotionValue<number> };
type Area = RefObject<HTMLDivElement | null>;

const centre = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * The parallax of a piece the reader can pick up: while it is held the parallax waits, so the piece stays under the
 * pointer; let go, it carries on from where the piece was dropped, without a jump.
 */
function useHoldableParallax(source: ParallaxSource, depth: number, lift: number) {
  const drift = useParallax(source, depth, lift);
  const x = useMotionValue(drift.x.get());
  const y = useMotionValue(drift.y.get());
  // The drift when the piece was picked up, and how far the drift has run on without it since.
  const heldAt = useRef<{ x: number; y: number } | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  useMotionValueEvent(drift.x, "change", (v) => {
    if (!heldAt.current) x.set(v - offset.current.x);
  });
  useMotionValueEvent(drift.y, "change", (v) => {
    if (!heldAt.current) y.set(v - offset.current.y);
  });
  const hold = () => {
    heldAt.current = { x: drift.x.get(), y: drift.y.get() };
  };
  const release = () => {
    if (!heldAt.current) return;
    offset.current.x += drift.x.get() - heldAt.current.x;
    offset.current.y += drift.y.get() - heldAt.current.y;
    heldAt.current = null;
  };
  return { style: { x, y }, hold, release };
}

type PieceProps = {
  pieceRef: Area;
  area: Area;
  lean: Lean;
  parallax: ParallaxSource;
  /** Pointer travel in px at the screen edge, and scroll travel in px over the hero. */
  depth: number;
  lift: number;
  tilt: number;
  /** Background colour class. */
  colour: string;
  /** Position classes. */
  className: string;
  onDrag: () => void;
  onDragEnd: () => void;
};

/** One half of the magnet: a small tilted square that drifts with the parallax and can be dragged anywhere in the hero. */
function Piece({ pieceRef, area, lean, parallax, depth, lift, tilt, colour, className, onDrag, onDragEnd }: PieceProps) {
  const drift = useHoldableParallax(parallax, depth, lift);
  return (
    // The parallax moves this wrapper; the drag moves the piece inside it, so the two never fight.
    <motion.div style={drift.style} className={`absolute will-change-transform ${className}`}>
      <motion.div
        ref={pieceRef}
        data-draggable
        data-cursor=""
        drag
        dragMomentum={false}
        dragElastic={0.1}
        dragConstraints={area}
        onDragStart={drift.hold}
        onDrag={onDrag}
        onDragEnd={() => {
          drift.release();
          onDragEnd();
        }}
        initial={{ scale: 0, rotate: tilt }}
        animate={{ scale: 1, rotate: tilt }}
        exit={{ scale: 0, opacity: 0, transition: { duration: 0.15 } }}
        whileHover={{ scale: 1.15 }}
        whileDrag={{ scale: 1.25, rotate: 0 }}
        transition={POP}
        className="pointer-events-auto size-8 cursor-grab touch-none select-none active:cursor-grabbing"
      >
        {/* The lean moves only what's drawn, so the piece's own drag position stays put. */}
        <motion.div style={lean} className={`size-full rounded-md ${colour}`} />
      </motion.div>
    </motion.div>
  );
}

/**
 * The two pieces snapped together. Held, it picks up the loose pixels (NameButton.tsx reads data-held), as many as
 * it can carry: NameButton sets --load (0 to 1), data-carrying and data-full on it, which the ring around it shows.
 */
function Magnet({ x, y, area }: { x: number; y: number; area: Area }) {
  const [held, setHeld] = useState(false);
  // Letting go anywhere ends the hold, also when the pointer has slipped off the magnet.
  useEffect(() => {
    if (!held) return;
    const release = () => setHeld(false);
    addEventListener("pointerup", release);
    addEventListener("pointercancel", release);
    return () => {
      removeEventListener("pointerup", release);
      removeEventListener("pointercancel", release);
    };
  }, [held]);

  return (
    <motion.div
      data-magnet
      data-draggable
      data-cursor=""
      data-held={held || undefined}
      drag
      dragMomentum={false}
      dragElastic={0.1}
      dragConstraints={area}
      onPointerDown={() => setHeld(true)}
      initial={{ scale: 0.2, rotate: -40, opacity: 0 }}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      exit={{ scale: 1.8, opacity: 0, transition: { duration: 0.35 } }}
      whileHover={{ scale: 1.08 }}
      whileDrag={{ scale: 1.12 }}
      transition={POP}
      style={{ left: x, top: y }}
      className="group pointer-events-auto absolute size-14 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none select-none [transition:--load_200ms_ease-out] active:cursor-grabbing"
    >
      {/* The click of the two halves meeting: one ring, once. */}
      <motion.span
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.6, opacity: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent"
      />
      {/* The load: a ring that fills as it picks pixels up, coral once it can't take any more. */}
      <svg
        viewBox="0 0 80 80"
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -rotate-90 opacity-0 transition-opacity duration-200 group-data-[carrying]:opacity-100"
      >
        <circle cx="40" cy="40" r="37" fill="none" strokeWidth="3" className="stroke-fg/10" />
        <circle
          cx="40"
          cy="40"
          r="37"
          fill="none"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength={100}
          className="stroke-accent transition-[stroke] duration-200 [stroke-dasharray:calc(var(--load,0)*100)_100] group-data-[full]:stroke-coral"
        />
      </svg>
      <svg data-magnet-body viewBox="0 0 56 56" className="size-full overflow-visible" aria-hidden="true">
        {/* A horseshoe magnet, open side down: the coral piece is one arm, the blue piece the other. */}
        <path d="M15 46V26A13 13 0 0 1 28 13" fill="none" stroke="var(--coral)" strokeWidth="11" />
        <path d="M28 13A13 13 0 0 1 41 26V46" fill="none" stroke="var(--accent)" strokeWidth="11" />
        <path d="M15 40V47M41 40V47" fill="none" stroke="var(--fg)" strokeWidth="11" />
      </svg>
      {/* While held: a pulse where it pulls, just under the poles. */}
      {held && (
        <span className="pointer-events-none absolute left-1/2 top-full size-7 -translate-x-1/2 animate-ping rounded-full border-2 border-accent/70 group-data-[full]:border-coral/70" />
      )}
    </motion.div>
  );
}

type Props = ParallaxSource & {
  /** Goes up by one at every win: the magnet then breaks back into its two pieces, back in their places. */
  round: number;
};

/**
 * The hero's hidden tool. Two small squares, coral and blue, drift with the parallax and can be dragged around;
 * brought together they snap into a magnet. Held, the magnet picks up the pixels broken off the name (see
 * NameButton.tsx) and carries them, so they can be dropped into the portal circle.
 */
export default function MagnetPieces({ round, ...parallax }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const coral = useRef<HTMLDivElement>(null);
  const blue = useRef<HTMLDivElement>(null);
  const coralLean = { x: useSpring(0, LEAN_SPRING), y: useSpring(0, LEAN_SPRING) };
  const blueLean = { x: useSpring(0, LEAN_SPRING), y: useSpring(0, LEAN_SPRING) };
  // Where the magnet formed (px from the area's top-left), and in which round: a win starts the next one.
  const [magnet, setMagnet] = useState<{ x: number; y: number; round: number } | null>(null);
  const formed = magnet?.round === round ? magnet : null;

  /** Leans the pieces toward each other as they get close; on letting go, snaps them together if close enough. */
  const attract = (letGo: boolean) => {
    if (!coral.current || !blue.current || !area.current) return;
    const a = centre(coral.current);
    const b = centre(blue.current);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    if (letGo && d < SNAP) {
      const box = area.current.getBoundingClientRect();
      for (const value of [coralLean.x, coralLean.y, blueLean.x, blueLean.y]) value.jump(0);
      setMagnet({ x: (a.x + b.x) / 2 - box.left, y: (a.y + b.y) / 2 - box.top, round });
      return;
    }
    const pull = d < ATTRACT ? (1 - d / ATTRACT) * LEAN : 0;
    coralLean.x.set((dx / d) * pull);
    coralLean.y.set((dy / d) * pull);
    blueLean.x.set((-dx / d) * pull);
    blueLean.y.set((-dy / d) * pull);
  };

  return (
    // Stacked over the hero's text column, which would otherwise take the presses, and over the particle canvas
    // (z-45) so the pixels never cover the pieces; still under the navbar (z-50).
    <div ref={area} className="pointer-events-none absolute inset-0 z-[46]">
      {/* On first load the pieces are simply there; after a win they pop back in. */}
      <AnimatePresence initial={false}>
        {formed
          ? [<Magnet key="magnet" x={formed.x} y={formed.y} area={area} />]
          : [
              <Piece
                key="coral"
                pieceRef={coral}
                area={area}
                lean={coralLean}
                parallax={parallax}
                depth={-70}
                lift={160}
                tilt={12}
                colour="bg-coral"
                className="bottom-[16%] end-[10%]"
                onDrag={() => attract(false)}
                onDragEnd={() => attract(true)}
              />,
              <Piece
                key="blue"
                pieceRef={blue}
                area={area}
                lean={blueLean}
                parallax={parallax}
                depth={55}
                lift={-100}
                tilt={-12}
                colour="bg-accent"
                className="end-[38%] top-[24%] max-md:end-[8%] max-md:top-[18%]"
                onDrag={() => attract(false)}
                onDragEnd={() => attract(true)}
              />,
            ]}
      </AnimatePresence>
    </div>
  );
}
