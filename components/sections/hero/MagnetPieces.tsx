"use client";

import { animate, AnimatePresence, motion, useMotionValue, type MotionValue } from "motion/react";
import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import Magnet from "./Magnet";
import type { Point } from "./nameParticles";
import { useParallax, type ParallaxSource } from "./parallax";

/** Closer than this (px, centre to centre) when one is let go, the two pieces snap into a magnet. */
const SNAP = 90;
/** Within this distance (px) they lean toward each other: the hint that they belong together. */
const ATTRACT = 260;
/** How far (px) a piece leans at most. */
const LEAN = 16;
/** While the name is in pieces (data-awake, see useNameEgg.ts) they tug at each other every so often (ms). */
const TUG_EVERY = 2600;
const LEAN_SPRING = { type: "spring", stiffness: 260, damping: 18 } as const;
/** Sent to the other one, a piece speeds up all the way there, as magnets do. */
const SNAP_TO = { duration: 0.42, ease: "easeIn" } as const;
const POP = { type: "spring", visualDuration: 0.45, bounce: 0.45 } as const;

type Lean = { x: MotionValue<number>; y: MotionValue<number> };
type PieceRef = RefObject<HTMLDivElement | null>;

const centreOf = (el: HTMLElement): Point => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};
const leanTo = (lean: Lean, x: number, y: number) => {
  animate(lean.x, x, LEAN_SPRING);
  animate(lean.y, y, LEAN_SPRING);
};

type PieceProps = {
  pieceRef: PieceRef;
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
  onDrop: () => void;
  onTap: () => void;
};

/** One half of the magnet: a small tilted square that drifts with the parallax. Dropped alone, it springs back. */
function Piece({ pieceRef, lean, parallax, depth, lift, tilt, colour, className, onDrag, onDrop, onTap }: PieceProps) {
  const drift = useParallax(parallax, depth, lift);
  const dragged = useRef(false);
  return (
    // The parallax moves this wrapper; the drag moves the piece inside it, so the two never fight.
    <motion.div style={drift} className={`absolute will-change-transform ${className}`}>
      <motion.div
        ref={pieceRef}
        data-cursor=""
        // Motion makes tap targets focusable, but this one is hidden from assistive technology.
        tabIndex={-1}
        drag
        dragMomentum={false}
        dragSnapToOrigin
        onPointerDown={() => {
          dragged.current = false;
        }}
        onDragStart={() => {
          dragged.current = true;
        }}
        onDrag={onDrag}
        onDragEnd={onDrop}
        onTap={() => !dragged.current && onTap()}
        initial={{ scale: 0, rotate: tilt }}
        animate={{ scale: 1, rotate: tilt }}
        exit={{ scale: 0, opacity: 0, transition: { duration: 0.15 } }}
        whileHover={{ scale: 1.15 }}
        whileDrag={{ scale: 1.25, rotate: 0 }}
        transition={POP}
        // Bigger than the square it shows, so a finger finds it.
        className="pointer-events-auto -m-2 cursor-grab touch-none select-none p-2 outline-none active:cursor-grabbing"
      >
        {/* The lean moves only what's drawn, so the piece's own drag position stays put. */}
        <motion.div style={lean} className={`size-8 rounded-md ${colour}`} />
      </motion.div>
    </motion.div>
  );
}

type Props = ParallaxSource & {
  /** Goes up by one at every win: the magnet then breaks back into its two pieces, back in their places. */
  wins: number;
  magnetRef: RefObject<Point | null>;
  onMagnetMove: () => void;
};

/**
 * The hero's hidden tool. Two small squares, coral and blue, drift with the parallax. Dragged together, or with a
 * click on either one, they snap into a magnet.
 */
export default function MagnetPieces({ wins, magnetRef, onMagnetMove, ...parallax }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const coral = useRef<HTMLDivElement>(null);
  const blue = useRef<HTMLDivElement>(null);
  const coralLean = { x: useMotionValue(0), y: useMotionValue(0) };
  const blueLean = { x: useMotionValue(0), y: useMotionValue(0) };
  // Where the magnet formed (px from the area's top-left), and after how many wins: the next win takes it apart.
  const [magnet, setMagnet] = useState<(Point & { wins: number }) | null>(null);
  const formed = magnet?.wins === wins ? magnet : null;
  // One piece is on its way to the other: a tug now would stop it halfway, and the magnet would never form.
  const flying = useRef(false);

  /** From the coral piece to the blue one, or null while they aren't there. */
  const between = useCallback(() => {
    if (!coral.current || !blue.current) return null;
    const from = centreOf(coral.current);
    const to = centreOf(blue.current);
    const d = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    return { from, to, d, dx: (to.x - from.x) / d, dy: (to.y - from.y) / d };
  }, []);

  const join = (at: Point) => {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    for (const value of [coralLean.x, coralLean.y, blueLean.x, blueLean.y]) value.jump(0);
    setMagnet({ x: at.x - box.left, y: at.y - box.top, wins });
  };

  /** Close together they lean toward each other, more the closer they are. */
  const attract = () => {
    const gap = between();
    if (!gap) return;
    const pull = gap.d < ATTRACT ? (1 - gap.d / ATTRACT) * LEAN : 0;
    leanTo(coralLean, gap.dx * pull, gap.dy * pull);
    leanTo(blueLean, -gap.dx * pull, -gap.dy * pull);
  };
  const drop = () => {
    const gap = between();
    if (gap && gap.d < SNAP) return join({ x: (gap.from.x + gap.to.x) / 2, y: (gap.from.y + gap.to.y) / 2 });
    leanTo(coralLean, 0, 0);
    leanTo(blueLean, 0, 0);
  };
  /** A click sends a piece flying to the other one. */
  const send = async (piece: "coral" | "blue") => {
    const gap = between();
    if (!gap || flying.current) return;
    flying.current = true;
    const [lean, way, target] = piece === "coral" ? [coralLean, 1, gap.to] : ([blueLean, -1, gap.from] as const);
    await Promise.all([animate(lean.x, gap.dx * gap.d * way, SNAP_TO), animate(lean.y, gap.dy * gap.d * way, SNAP_TO)]);
    flying.current = false;
    join(target);
  };

  // The hint, without a word: while there are pixels to pick up, the two pieces tug at each other.
  useEffect(() => {
    if (formed) return;
    const tug = () => {
      if (!area.current?.closest("[data-awake]")) return;
      const gap = between();
      if (!gap || gap.d < ATTRACT || flying.current) return;
      const keyframes = (to: number) => [0, to * LEAN, 0];
      const options = { duration: 0.7, ease: "easeInOut" } as const;
      animate(coralLean.x, keyframes(gap.dx), options);
      animate(coralLean.y, keyframes(gap.dy), options);
      animate(blueLean.x, keyframes(-gap.dx), options);
      animate(blueLean.y, keyframes(-gap.dy), options);
    };
    const timer = setInterval(tug, TUG_EVERY);
    return () => clearInterval(timer);
  }, [formed, between, coralLean.x, coralLean.y, blueLean.x, blueLean.y]);

  return (
    // Stacked over the hero's text column, which would otherwise take the presses, and over the particle canvas so the
    // pixels never cover the pieces (that one rises above the magnet, see nameParticles.ts); still under the navbar.
    <div ref={area} className="pointer-events-none absolute inset-0 z-[46]">
      {/* On first load the pieces are simply there; after a win they pop back in. */}
      <AnimatePresence initial={false}>
        {formed
          ? [<Magnet key="magnet" start={formed} area={area} magnetRef={magnetRef} onMove={onMagnetMove} />]
          : [
              <Piece
                key="coral"
                pieceRef={coral}
                lean={coralLean}
                parallax={parallax}
                depth={-70}
                lift={160}
                tilt={12}
                colour="bg-coral"
                // On a phone placed by the screen's height: the hero is taller than what shows of it.
                className="end-[10%] max-md:top-[80svh] md:bottom-[16%]"
                onDrag={attract}
                onDrop={drop}
                onTap={() => void send("coral")}
              />,
              <Piece
                key="blue"
                pieceRef={blue}
                lean={blueLean}
                parallax={parallax}
                depth={55}
                lift={-100}
                tilt={-12}
                colour="bg-accent"
                className="end-[38%] top-[24%] max-md:end-[8%] max-md:top-[18%]"
                onDrag={attract}
                onDrop={drop}
                onTap={() => void send("blue")}
              />,
            ]}
      </AnimatePresence>
    </div>
  );
}
