"use client";

import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Lightbox, { ExpandIcon } from "@/components/ui/Lightbox";
import type { ProjectImage } from "@/lib/content";
import { useReducedMotion } from "@/lib/useReducedMotion";

export type Strip = { image: ProjectImage; name: string; alt: string };

type Labels = {
  /** Short word shown in the custom cursor, e.g. "Drag". */
  drag: string;
  /** Accessible name of the gallery. */
  deck: string;
  /** Label of the button that opens strip n. */
  dot: (n: number) => string;
  zoom: (n: number) => string;
  close: string;
};

type Props = {
  strips: Strip[];
  labels: Labels;
};

const SPRING = { type: "spring", visualDuration: 0.7, bounce: 0.12 } as const;
const EASE = [0.16, 1, 0.3, 1] as const;
/** Pause before a hovered strip opens, so sweeping the mouse past does not flicker every strip open. */
const HOVER_DELAY_MS = 90;
const SWIPE_DISTANCE = 50;

/**
 * Screens as tall strips that never leave the page width. One strip is open; sweep the mouse (or drag)
 * across to open the others, tap them, swipe sideways on touch, or use the arrow keys. Strips unfold
 * from slim panels when they scroll into view. On phones the strips stack vertically.
 */
export default function ScreenStrips({ strips, labels }: Props) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [entered, setEntered] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const n = strips.length;

  const open = (i: number) => setActive((i + n) % n);
  const rtl = () => document.documentElement.dir === "rtl";

  const hover = (i: number, pointerType: string) => {
    if (pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => open(i), HOVER_DELAY_MS);
  };

  // Touch: a sideways swipe moves to the next or previous strip (vertical scrolling stays free).
  const onPanEnd = (e: PointerEvent, { offset }: PanInfo) => {
    if (e.pointerType === "mouse" || Math.abs(offset.x) < SWIPE_DISTANCE) return;
    const towardStart = rtl() ? offset.x > 0 : offset.x < 0;
    open(active + (towardStart ? 1 : -1));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const forward = e.key === "ArrowDown" || (e.key === "ArrowRight") !== rtl();
    open(active + (forward ? 1 : -1));
  };

  return (
    <div>
      <motion.div
        role="group"
        aria-roledescription="carousel"
        aria-label={labels.deck}
        onKeyDown={onKeyDown}
        onPanEnd={onPanEnd}
        onViewportEnter={() => setEntered(true)}
        viewport={{ once: true, amount: 0.4 }}
        onPointerLeave={() => clearTimeout(hoverTimer.current)}
        data-cursor={labels.drag}
        // --closed is how many slim strips sit beside the open one; the screens use it to size themselves.
        style={{ touchAction: "pan-y", "--closed": n - 1 } as CSSProperties}
        className="flex h-[440px] flex-col gap-2 [container-type:size] md:h-[clamp(340px,38vw,560px)] md:flex-row md:gap-3"
      >
        {strips.map((strip, i) => (
          <StripPanel
            key={strip.image.src}
            strip={strip}
            index={i}
            open={entered || reduce ? i === active : false}
            reduce={reduce}
            label={labels.dot(i + 1)}
            onOpen={() => open(i)}
            onHover={(pointerType) => hover(i, pointerType)}
            zoomLabel={labels.zoom(i + 1)}
            onZoom={() => setZoomed(true)}
          />
        ))}
      </motion.div>

      <Lightbox
        open={zoomed}
        onClose={() => setZoomed(false)}
        image={strips[active].image}
        alt={strips[active].alt}
        closeLabel={labels.close}
      />
    </div>
  );
}

type PanelProps = {
  strip: Strip;
  index: number;
  open: boolean;
  reduce: boolean;
  label: string;
  onOpen: () => void;
  onHover: (pointerType: string) => void;
  zoomLabel: string;
  onZoom: () => void;
};

function StripPanel({ strip, index, open, reduce, label, onOpen, onHover, zoomLabel, onZoom }: PanelProps) {
  const number = String(index + 1).padStart(2, "0");

  return (
    <motion.div
      initial={false}
      // Closed strips keep their slim base size; the open one grows into all the free space.
      animate={{ flexGrow: open ? 1 : 0 }}
      transition={reduce ? { duration: 0 } : SPRING}
      className="relative min-h-0 min-w-0 shrink-0 basis-14 overflow-hidden rounded-2xl border border-line bg-bg md:basis-[9%]"
    >
      {/*
        The screen settles from a slight zoom as its strip opens. It always keeps the size of an open strip,
        pinned to the strip start, so opening and closing only move the strip edges: resizing (or re-centring)
        the screenshot on every frame would mean layout and raster work for each image, and count as layout shift.
      */}
      {/*
        Closed strips sink into the page colour by fading the screen itself over the strip's bg-bg. A dark
        overlay on top would leave a light rim: at the rounded clip, the screen shows through its soft edge.
      */}
      <motion.div
        initial={false}
        animate={{ scale: open ? 1 : 1.18, opacity: open ? 1 : 0.22 }}
        transition={reduce ? { duration: 0 } : { duration: 1.2, ease: EASE, opacity: { duration: 0.6, ease: EASE } }}
        className="absolute start-0 top-0 h-[calc(100cqh_-_var(--closed)_*_4rem)] w-full md:h-full md:w-[calc(100cqw_-_var(--closed)_*_(9cqw_+_0.75rem))]"
      >
        <Image
          src={strip.image.src}
          fill
          draggable={false}
          alt={open ? strip.alt : ""}
          sizes="(min-width: 768px) 70vw, 92vw"
          className="pointer-events-none select-none object-cover object-top"
        />
      </motion.div>

      {/* Closed: number and name, written vertically on desktop. */}
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ opacity: open ? 0 : 1 }}
        transition={{ duration: reduce ? 0 : 0.3 }}
        className="pointer-events-none absolute inset-0 flex items-center gap-3 px-5 md:flex-col md:justify-between md:px-0 md:py-6"
      >
        <span className="font-display text-sm font-bold text-accent">{number}</span>
        {/* Arabic stays horizontal and unspaced: letter-spacing and vertical text break its joined letters. */}
        <span className="font-display text-sm font-bold uppercase tracking-[0.2em] md:rotate-180 md:[writing-mode:vertical-rl] rtl:tracking-normal md:rtl:rotate-0 md:rtl:[writing-mode:horizontal-tb]">
          {strip.name}
        </span>
      </motion.span>

      {/* Open: a big name and number rise in over a soft shade at the bottom. */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="caption"
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 bg-linear-to-t from-black/75 to-transparent p-5 pt-20 md:p-7 md:pt-28"
          >
            <span className="overflow-hidden">
              <motion.span
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.15 }}
                className="block font-display text-3xl font-extrabold uppercase leading-none text-white md:text-5xl"
              >
                {strip.name}
              </motion.span>
            </span>
            <span className="overflow-hidden">
              <motion.span
                initial={reduce ? false : { y: "110%" }}
                animate={{ y: "0%" }}
                transition={{ duration: 0.8, ease: EASE, delay: 0.25 }}
                className="block font-display text-lg font-bold text-white/70"
              >
                {number}
              </motion.span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The whole strip is the button that opens it. */}
      <button
        type="button"
        onClick={onOpen}
        onPointerEnter={(e) => onHover(e.pointerType)}
        aria-label={label}
        aria-pressed={open}
        className={`absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-accent ${open ? "cursor-default" : "cursor-pointer"}`}
      />

      {open && (
        <motion.button
          type="button"
          onClick={onZoom}
          aria-label={zoomLabel}
          initial={reduce ? false : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ ...SPRING, delay: reduce ? 0 : 0.3 }}
          className="absolute end-4 top-4 grid size-11 cursor-pointer place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm transition-colors hover:bg-accent hover:text-accent-fg"
        >
          <ExpandIcon />
        </motion.button>
      )}
    </motion.div>
  );
}
