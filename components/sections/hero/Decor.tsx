"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import type { RefObject } from "react";
import MagnetPieces from "./MagnetPieces";
import type { Point } from "./nameParticles";
import { useParallax, type ParallaxSource } from "./parallax";

type LayerProps = ParallaxSource & {
  /** Pointer travel in px at the screen edge. */
  depth: number;
  /** Scroll travel in px over the hero. */
  lift: number;
  className: string;
  children?: React.ReactNode;
};

/** One decorative shape: scroll parallax plus a springy mouse parallax. */
function Layer({ depth, lift, className, children, ...source }: LayerProps) {
  const { x, y } = useParallax(source, depth, lift);

  // One composited layer per shape: moving it never repaints the hero.
  return (
    <motion.div style={{ x, y }} className={`absolute will-change-transform ${className}`}>
      {children}
    </motion.div>
  );
}

type Props = ParallaxSource & {
  /** The name is in pieces (see useNameEgg.ts). */
  awake: boolean;
  /** Times the circle gave its message (see MagnetPieces.tsx). */
  wins: number;
  magnetRef: RefObject<Point | null>;
  onMagnetMove: () => void;
};

/** Decorative background layer. Mouse values run from -1 to 1. */
export default function Decor({ awake, wins, magnetRef, onMagnetMove, ...props }: Props) {
  const t = useTranslations("hero");
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <Layer {...props} depth={-30} lift={120} className="end-[-4%] top-[14%]">
        <span dir="ltr" className="block select-none font-display text-[clamp(200px,38vw,560px)] font-bold leading-none text-line">
          {"</>"}
        </span>
      </Layer>
      {/* Kept to the empty end side so it never crosses the intro text. */}
      <Layer {...props} depth={50} lift={-80} className="end-[26%] top-[62%] max-md:end-[-12%] max-md:top-[78%]">
        {/*
          Also the portal of the name's Easter egg: it glows when the magnet brings pixels near, and holds them in
          orbit. The hint says what it wants, not how. On a phone it hangs off the edge, and slides into view while
          the name is in pieces.
        */}
        <div
          className={`relative transition-transform duration-500 ease-out ${awake ? "max-md:-translate-x-16 max-md:rtl:translate-x-16" : ""}`}
        >
          <div
            data-portal
            className="relative size-[clamp(120px,18vw,260px)] rounded-full border-2 border-accent/50 text-accent transition-[scale,border-color] duration-300 ease-out data-[near]:scale-110 data-[near]:border-accent"
          >
            {/* The glow: a soft ring painted once, then only faded, which costs far less than animating a blur. */}
            <span
              data-glow
              className="pointer-events-none absolute -inset-10 rounded-full opacity-0 transition-opacity duration-300 will-change-[opacity] [background:radial-gradient(closest-side,transparent_68%,color-mix(in_oklab,var(--accent)_55%,transparent)_80%,transparent)] [[data-near]>&]:opacity-100"
            />
          </div>
          {/* Centred under the portal; on a phone lined up with its end edge, so it stays on screen. */}
          <p
            className={`absolute start-1/2 top-full mt-5 w-64 -translate-x-1/2 text-balance text-center text-sm font-semibold text-accent transition-opacity duration-300 rtl:translate-x-1/2 max-md:start-auto max-md:end-0 max-md:mt-4 max-md:w-48 max-md:translate-x-0 max-md:text-end max-md:rtl:translate-x-0 ${awake ? "opacity-100" : "opacity-0"}`}
          >
            {t("portalHint")}
          </p>
        </div>
      </Layer>
      <Layer {...props} depth={90} lift={-200} className="end-[22%] top-[22%]">
        <div className="size-5 rounded-full bg-accent" />
      </Layer>
      <Layer {...props} depth={60} lift={-120} className="start-[44%] top-[12%]">
        <div className="size-3 rounded-full bg-coral" />
      </Layer>
      {/* The two squares that make the magnet. */}
      <MagnetPieces awake={awake} wins={wins} magnetRef={magnetRef} onMagnetMove={onMagnetMove} {...props} />
    </div>
  );
}
