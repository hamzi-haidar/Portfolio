"use client";

import Image from "next/image";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionValue,
  type PanInfo,
} from "motion/react";
import { useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type Ref } from "react";
import Lightbox, { ExpandIcon } from "@/components/ui/Lightbox";
import type { ProjectImage } from "@/lib/content";
import { useReducedMotion } from "@/lib/useReducedMotion";

type Labels = {
  /** Short word shown in the custom cursor over the deck, e.g. "Drag". */
  drag: string;
  /** Accessible name of the deck, mentions drag and arrow keys. */
  deck: string;
  /** Label for each dot, gets the screen number. */
  dot: (n: number) => string;
  /** Label for opening the front screen full size, gets the screen number. */
  zoom: (n: number) => string;
  close: string;
};

type Props = {
  images: ProjectImage[];
  /** Alt text per image, same order as `images`. */
  alts: string[];
  sizes: string;
  /** How far open the fan is, from 0 (a tight stack) to 1. Pass a scroll-linked value to open it on scroll. */
  spread?: MotionValue<number>;
  /** Aspect ratio of every frame, so mixed screenshot sizes line up. */
  aspect?: string;
  labels: Labels;
  className?: string;
};

/** A screen leaving the front during a shuffle. */
type Leave = {
  /** Changes on every shuffle, so the same screen can leave twice in a row. */
  id: number;
  /** Stacking order of its fading copy: above every screen, in the order the leaving screens had. */
  z: number;
  /** The side it was thrown toward (-1 left, 1 right). Only the old front screen gets one. */
  toward?: 1 | -1;
};

/** Soft spring shared by every move in the deck, so a shuffle reads as one smooth motion. */
const SPRING = { type: "spring", visualDuration: 0.5, bounce: 0.18 } as const;
/** Same pace without the bounce, for opacity (a bounce would overshoot past fully visible). */
const FADE_SPRING = { type: "spring", visualDuration: 0.5, bounce: 0 } as const;
/** How far (px) or how fast (px/s) a drag must go to change the screen. */
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 450;
/** A press that moves less than this (px) counts as a tap, not a drag. */
const TAP_SLOP = 6;
// A released screen glides back instead of snapping.
const RELEASE = { bounceStiffness: 90, bounceDamping: 16 } as const;
/**
 * The screen leaving the front drifts a little further the way it was thrown, with a slight turn, before it settles
 * into its place at the back. Small on purpose: it stays within its own frame and never reaches the next card.
 */
const nudge = (toward: 1 | -1): Keyframe[] => [
  { transform: "translateX(0) rotate(0deg)", easing: "ease-out" },
  { transform: `translateX(${toward * 13}%) rotate(${toward * 6}deg)`, offset: 0.3, easing: "ease-in-out" },
  { transform: "translateX(0) rotate(0deg)" },
];
const NUDGE_MS = 700;
/** How long the leaving screen takes to sink under the ones now in front of it. */
const SINK: KeyframeAnimationOptions = { duration: 480, easing: "cubic-bezier(0.33, 0, 0.2, 1)" };

/** Where a screen sits (percent of the frame): behind the front one, alternating sides, stepping up. */
function fanOffset(depth: number, open: number) {
  if (depth === 0) return { x: 0, y: 0 };
  const side = depth % 2 === 0 ? 1 : -1;
  const step = Math.ceil(depth / 2);
  return { x: side * (5 + open * 7) * (1 + (step - 1) * 0.5), y: -step * (4 + open * 1.4) };
}

/**
 * How a screen looks at each depth: a step sideways and up, smaller, slightly turned and dimmed. One transform string
 * rather than separate values, because the browser can then run the whole move by itself, off the main thread. That
 * keeps a shuffle smooth on a phone, where moving every screen from JavaScript on every frame was not.
 */
function poseOf(depth: number) {
  const { x, y } = fanOffset(depth, 1);
  const side = depth % 2 === 0 ? 1 : -1;
  const turn = depth === 0 ? 0 : side * (2 + Math.ceil(depth / 2) * 1.5);
  return {
    transform: `translate(${x}%, ${y}%) scale(${1 - depth * 0.07}) rotate(${turn}deg)`,
    opacity: depth > 3 ? 0 : 1 - depth * 0.12,
  };
}

/**
 * Screenshots stacked like a fanned deck. Drag the front screen sideways or tap it to send it to the back,
 * or use the dots and arrow keys; the expand button shows the screen full size. The stack leans toward the pointer.
 */
export default function ScreenDeck({ images, alts, sizes, spread, aspect = "16 / 10", labels, className = "" }: Props) {
  const reduce = useReducedMotion();
  const [front, setFront] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  // The last shuffle: which screens left the front (front-most first) and which way the front one was thrown.
  const [shuffle, setShuffle] = useState<{ id: number; leaving: number[]; toward: 1 | -1 } | null>(null);
  const shuffleCount = useRef(0);
  const count = images.length;

  // Pointer position over the deck, -0.5 to 0.5 on each axis.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 18 });
  const sy = useSpring(py, { stiffness: 120, damping: 18 });
  const rotateY = useTransform(sx, (v) => v * 8);
  const rotateX = useTransform(sy, (v) => v * -8);

  const alwaysOpen = useMotionValue(1);
  const open = spread ?? alwaysOpen;

  /**
   * Brings `target` to the front. The stack only ever rotates forward: the screens in front of the target move to
   * the back in their order, so the others keep their order and never pass through each other.
   */
  const go = (target: number, toward?: 1 | -1) => {
    if (target === front) return;
    if (!reduce) {
      const steps = (target - front + count) % count;
      const startSide = document.documentElement.dir === "rtl" ? 1 : -1;
      shuffleCount.current += 1;
      setShuffle({
        id: shuffleCount.current,
        leaving: Array.from({ length: steps }, (_, k) => (front + k) % count),
        toward: toward ?? startSide,
      });
    }
    setFront(target);
  };
  const next = (front + 1) % count;
  const previous = (front - 1 + count) % count;

  // One stable object per leaving screen, so a re-render (opening the lightbox, say) doesn't replay its exit.
  const leaves = useMemo(() => {
    const byIndex = new Map<number, Leave>();
    shuffle?.leaving.forEach((index, k) =>
      byIndex.set(index, { id: shuffle.id, z: 2 * count - k, toward: k === 0 ? shuffle.toward : undefined }),
    );
    return byIndex;
  }, [shuffle, count]);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - rect.left) / rect.width - 0.5);
    py.set((e.clientY - rect.top) / rect.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const onDragEnd = (_: unknown, { offset, velocity }: PanInfo) => {
    const swiped = Math.abs(offset.x) > SWIPE_DISTANCE || Math.abs(velocity.x) > SWIPE_VELOCITY;
    if (!swiped) return;
    // Pulling toward the reading start brings the next screen, the other way the previous one (LTR and RTL).
    // Either way the thrown screen drifts the way the hand moved.
    const towardStart = document.documentElement.dir === "rtl" ? offset.x > 0 : offset.x < 0;
    go(towardStart ? next : previous, offset.x < 0 ? -1 : 1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const rtl = document.documentElement.dir === "rtl";
    go((e.key === "ArrowRight") !== rtl ? next : previous);
  };

  const multiple = count > 1;

  return (
    <div className={className}>
      <div
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onKeyDown={multiple ? onKeyDown : undefined}
        tabIndex={multiple ? 0 : undefined}
        role="group"
        aria-roledescription="carousel"
        aria-label={labels.deck}
        className="relative rounded-2xl [perspective:1400px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        style={{ aspectRatio: aspect }}
      >
        {/*
          The stack tilts as one flat group. preserve-3d would sort the screens by depth instead of z-index, and
          as they all sit at the same depth, a screen sliding behind another would cut into it mid-move.
        */}
        <motion.div
          style={{ rotateX: reduce ? 0 : rotateX, rotateY: reduce ? 0 : rotateY }}
          className="absolute inset-0"
        >
          {images.map((image, i) => (
            <Layer
              key={image.src}
              image={image}
              alt={alts[i]}
              sizes={sizes}
              depth={(i - front + count) % count}
              count={count}
              open={open}
              pointerX={sx}
              pointerY={sy}
              reduce={reduce}
              draggable={multiple && i === front && !reduce}
              cursorLabel={multiple ? labels.drag : undefined}
              leave={leaves.get(i) ?? null}
              onDragEnd={onDragEnd}
              onTap={() => (multiple ? go(next) : setZoomed(true))}
            />
          ))}
        </motion.div>
      </div>

      <div className="mt-5 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label={labels.zoom(front + 1)}
          className="grid size-9 cursor-pointer place-items-center rounded-full border border-line transition-colors hover:border-accent hover:text-accent"
        >
          <ExpandIcon />
        </button>
        {multiple && (
          <>
            <div className="flex items-center">
              {images.map((image, i) => (
                <button
                  key={image.src}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={labels.dot(i + 1)}
                  aria-pressed={front === i}
                  className="grid size-6 cursor-pointer place-items-center"
                >
                  {/* The pill grows out of its dot by scaling: a changing width would lay the page out on every frame. */}
                  <span className="relative block size-1.5 rounded-full bg-line">
                    <span
                      className={`absolute -inset-x-[9px] inset-y-0 rounded-full bg-accent transition-[scale,opacity] duration-500 ease-out-expo ${front === i ? "" : "scale-x-25 opacity-0"}`}
                    />
                  </span>
                </button>
              ))}
            </div>
            <span aria-hidden="true" dir="ltr" className="min-w-10 text-xs font-semibold tabular-nums text-muted">
              {front + 1} / {count}
            </span>
          </>
        )}
      </div>

      <Lightbox
        open={zoomed}
        onClose={() => setZoomed(false)}
        image={images[front]}
        alt={alts[front]}
        closeLabel={labels.close}
      />
    </div>
  );
}

type LayerProps = {
  image: ProjectImage;
  alt: string;
  sizes: string;
  /** 0 is the front screen, 1 the one behind it, and so on. */
  depth: number;
  count: number;
  /** How far open the fan is, 0 to 1. */
  open: MotionValue<number>;
  pointerX: MotionValue<number>;
  pointerY: MotionValue<number>;
  reduce: boolean;
  draggable: boolean;
  cursorLabel?: string;
  /** Set when this screen just left the front. */
  leave: Leave | null;
  onDragEnd: (event: unknown, info: PanInfo) => void;
  onTap: () => void;
};

function Layer({
  image,
  alt,
  sizes,
  depth,
  count,
  open,
  pointerX,
  pointerY,
  reduce,
  draggable,
  cursorLabel,
  leave,
  onDragEnd,
  onTap,
}: LayerProps) {
  // What still follows the visitor directly: the fan opening with the scroll, and the parallax with the mouse, where
  // deeper screens drift further. On a phone neither moves, so this stays still.
  const depthFactor = useSpring(depth, { stiffness: 120, damping: 20 });
  useLayoutEffect(() => depthFactor.set(depth), [depth, depthFactor]);
  const shift = useTransform(() => {
    const now = fanOffset(depth, open.get());
    const full = fanOffset(depth, 1);
    const d = depthFactor.get();
    const x = pointerX.get() * (14 + d * 10);
    const y = pointerY.get() * (10 + d * 8);
    return `translate(calc(${now.x - full.x}% + ${x}px), calc(${now.y - full.y}% + ${y}px))`;
  });

  // The drag position and the lift while dragging, shared with the sinking copy (below) so the two always match.
  const dragX = useMotionValue(0);
  const dragScale = useMotionValue(1);
  const root = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const rootFace = useRef<HTMLDivElement>(null);
  const copyFace = useRef<HTMLDivElement>(null);
  // While pulled out, the screen gets its own GPU layer and lifts the journey card above its neighbour. Set on the
  // elements: no re-render.
  useMotionValueEvent(dragX, "change", (v) => {
    for (const el of [root.current, copy.current]) el?.toggleAttribute("data-swinging", Math.abs(v) > 0.5);
  });

  /*
   * A screen leaving the front drops to the back of the stack at once, but a copy of it stays on top, in exactly the
   * same place, and fades out. So the screens now in front of it appear over it gradually, as if it sinks through
   * them. Swapping the stacking order in one go instead would make one screen cut into another mid-move, and moving
   * it fully clear first takes it far outside its frame. The copy is always mounted (invisible), so its image is
   * ready the moment it is needed; it is set before the browser paints so the swap never shows.
   */
  useLayoutEffect(() => {
    if (!leave || !copy.current) return;
    copy.current.style.zIndex = String(leave.z);
    copy.current.animate([{ opacity: 1 }, { opacity: 0 }], SINK);
    if (!leave.toward) return;
    for (const el of [rootFace.current, copyFace.current]) el?.animate(nudge(leave.toward), NUDGE_MS);
  }, [leave]);

  // The pointer stays over the screen while dragging it, so the release would also count as a tap. Only a
  // press that barely moved is a tap: comparing positions is reliable, the order of drag and tap events isn't.
  const pressX = useRef(0);

  const face = (ref: Ref<HTMLDivElement>, isCopy: boolean) => (
    <motion.div style={reduce ? undefined : { transform: shift }} className="absolute inset-0">
      <div ref={ref} className="absolute inset-0">
        <motion.div
          initial={false}
          animate={reduce ? { transform: "none", opacity: depth === 0 ? 1 : 0 } : poseOf(depth)}
          transition={reduce ? { duration: 0 } : { ...SPRING, opacity: FADE_SPRING }}
          className="absolute inset-0 overflow-hidden rounded-2xl border border-line bg-surface-2 shadow-2xl shadow-black/40"
        >
          <Image
            src={image.src}
            fill
            draggable={false}
            alt={depth === 0 && !isCopy ? alt : ""}
            sizes={sizes}
            className="pointer-events-none select-none object-cover object-top"
          />
          {/* Dims the screens behind. A fading black veil is far cheaper than a brightness filter on every screen. */}
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{ opacity: reduce ? 0 : depth * 0.15 }}
            transition={FADE_SPRING}
            className="pointer-events-none absolute inset-0 bg-black"
          />
        </motion.div>
      </div>
    </motion.div>
  );

  return (
    <>
      <motion.div
        ref={root}
        aria-hidden={depth !== 0}
        // Motion makes tap targets focusable; the deck itself already takes focus and the arrow keys.
        tabIndex={-1}
        drag={draggable ? "x" : false}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.8}
        dragSnapToOrigin
        dragTransition={RELEASE}
        onPointerDown={(e) => (pressX.current = e.pageX)}
        onDragStart={() => animate(dragScale, 1.03, SPRING)}
        onDragEnd={(event, info) => {
          animate(dragScale, 1, SPRING);
          onDragEnd(event, info);
        }}
        onTap={depth === 0 ? (_, { point }) => Math.abs(point.x - pressX.current) < TAP_SLOP && onTap() : undefined}
        whileDrag={{ cursor: "grabbing" }}
        data-cursor={depth === 0 ? cursorLabel : undefined}
        style={{ x: dragX, scale: dragScale, zIndex: count - depth }}
        className={`absolute inset-0 data-[swinging]:will-change-transform ${depth === 0 ? (draggable ? "cursor-grab" : "cursor-pointer") : "pointer-events-none"}`}
      >
        {face(rootFace, false)}
      </motion.div>
      {!reduce && count > 1 && (
        <motion.div
          ref={copy}
          aria-hidden="true"
          style={{ x: dragX, scale: dragScale }}
          className="pointer-events-none absolute inset-0 opacity-0 data-[swinging]:will-change-transform"
        >
          {face(copyFace, true)}
        </motion.div>
      )}
    </>
  );
}
