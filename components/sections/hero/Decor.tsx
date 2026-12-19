"use client";

import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useRef } from "react";
import MagnetPieces from "./MagnetPieces";
import PortalGuards from "./PortalGuards";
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
  /** Wins of the hidden portal game so far (see MagnetPieces.tsx). */
  round: number;
};

/** Decorative background layer. Mouse values run from -1 to 1. */
export default function Decor({ round, ...props }: Props) {
  const t = useTranslations("hero");
  const portal = useRef<HTMLDivElement>(null);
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
          Also the name's portal (see NameButton.tsx): it glows while the magnet carries pixels over it, and shows
          how many are in (ring and percentage, styled in globals.css). The hint says what it wants, not how.
          On a phone it hangs off the edge, and slides fully into view while the game runs.
        */}
        <div className="relative transition-transform duration-500 ease-out max-md:has-[[data-collecting]]:-translate-x-16 max-md:rtl:has-[[data-collecting]]:translate-x-16">
          <div
            ref={portal}
            data-portal
            className="peer relative size-[clamp(120px,18vw,260px)] rounded-full border-2 border-accent/50 text-accent transition-[scale,border-color,--pct] duration-300 ease-out data-[near]:scale-110 data-[near]:border-accent"
          >
            {/* The glow: a soft ring painted once, then only faded, which costs far less than animating a blur. */}
            <span
              data-glow
              className="pointer-events-none absolute -inset-10 rounded-full opacity-0 transition-opacity duration-300 will-change-[opacity] [background:radial-gradient(closest-side,transparent_68%,color-mix(in_oklab,var(--accent)_55%,transparent)_80%,transparent)] [[data-near]>&]:opacity-100"
            />
          </div>
          {/* Centred under the portal; on a phone lined up with its end edge, so it stays on screen. */}
          <p className="absolute start-1/2 top-full mt-5 w-64 -translate-x-1/2 text-balance text-center text-sm font-semibold text-accent opacity-0 transition-opacity duration-300 peer-data-[collecting]:opacity-100 peer-data-[near]:opacity-100 rtl:translate-x-1/2 max-md:start-auto max-md:end-0 max-md:mt-4 max-md:w-48 max-md:translate-x-0 max-md:text-end max-md:rtl:translate-x-0">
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
      {/* The two squares that make the magnet, and the bugs that guard the portal while the game runs. */}
      <MagnetPieces round={round} {...props} />
      <PortalGuards portal={portal} />
    </div>
  );
}
