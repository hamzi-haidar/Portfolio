"use client";

import { motion, type Variants } from "motion/react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { burstText } from "@/lib/particleText";

const NAME = ["HAMZI", "HAIDAR"];

// Deterministic offsets so server and client render the same values.
const scatter = (i: number) => ({
  x: Math.round(Math.sin(i * 12.9898) * 420),
  y: Math.round(Math.cos(i * 78.233) * 320),
  rotate: Math.round(Math.sin(i * 3.7) * 70),
  opacity: 0,
});

const letterVariants: Variants = {
  hidden: (i: number) => scatter(i),
  shown: { x: 0, y: 0, rotate: 0, opacity: 1 },
};

const FLY_SPRING = { type: "spring", stiffness: 140, damping: 14 } as const;
/** The magnet carries at most this share of the pixels, so clearing the name takes several trips past the bugs. */
const MAGNET_CAPACITY = 0.25;
/** A bug that scatters the magnet's load pops, and the magnet reels. */
const BUG_POP: Keyframe[] = [{ scale: 1 }, { scale: 2 }, { scale: 1 }];
const MAGNET_REEL: Keyframe[] = [
  { rotate: "0deg", opacity: 1 },
  { rotate: "-16deg", opacity: 0.5 },
  { rotate: "12deg", opacity: 0.5 },
  { rotate: "-6deg", opacity: 0.7 },
  { rotate: "0deg", opacity: 1 },
];
// Quick and snappy so a hover jump answers the pointer straight away.
const HOVER_SPRING = { type: "spring", stiffness: 600, damping: 22 } as const;

type Props = {
  ariaLabel: string;
  /** What the particles spell when they come out of the portal circle. */
  portalMessage: string;
  /** Starts the letters flying in. */
  ready: boolean;
  reduceMotion: boolean | null;
  /** Every pixel made it into the portal. */
  onPortalWin?: () => void;
};

/**
 * The giant name. Letters fly in and jump on hover. A click breaks a piece off the name in a small blast, and every
 * click after it breaks off more; left alone for a moment, the name rebuilds itself. The hidden game: the magnet
 * (MagnetPieces.tsx) picks up the broken-off pixels, a load at a time, and dropping all of them into the portal circle
 * wins. Bugs guard the portal (PortalGuards.tsx): one touching the magnet's load scatters it.
 */
export default function NameButton({ ariaLabel, portalMessage, ready, reduceMotion, onPortalWin }: Props) {
  // While the particles are out, the real letters are hidden (they keep their space, so nothing below moves).
  const [bursting, setBursting] = useState(false);
  // With reduced motion a click only lights the name up.
  const [glow, setGlow] = useState(false);
  // The staggered delay is only for the fly-in; after it, every letter reacts instantly to hover.
  const [landed, setLanded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const burst = useRef<{ stop: () => void; finish: () => void }>(null);
  useEffect(() => () => burst.current?.stop(), []);
  useEffect(() => {
    if (!glow) return;
    const timer = setTimeout(() => setGlow(false), 700);
    return () => clearTimeout(timer);
  }, [glow]);

  const total = NAME.join("").length;
  let index = 0;

  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (bursting) return;
    if (reduceMotion) {
      setGlow(true);
      return;
    }
    const el = button.current;
    if (!el) return;
    const letters = [...el.querySelectorAll<HTMLElement>("[data-glyph]")];
    const rect = el.getBoundingClientRect();
    // A keyboard press has no pointer position: burst from the middle of the name.
    const origin = e.detail > 0 ? { x: e.clientX, y: e.clientY } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const hero = document.getElementById("hero");
    if (!hero) return;
    const portal = hero.querySelector<HTMLElement>("[data-portal]");
    const magnetEl = () => hero.querySelector<HTMLElement>("[data-magnet]");
    // The bugs as the game last read them, so a hit can be matched back to its bug.
    let guards: HTMLElement[] = [];
    burst.current = burstText(letters, {
      origin,
      // The pixels stay inside the hero and scroll with it.
      bounds: hero,
      // Kept out from under the fixed navbar, where nobody could see them.
      topCover: () => Math.max(0, document.getElementById("top")?.getBoundingClientRect().bottom ?? 0),
      partial: true,
      magnet: {
        // It pulls from just under its poles, so the carried pixels hang below it, in view.
        read: () => {
          const el = magnetEl();
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.bottom + 6, held: el.hasAttribute("data-held") };
        },
        capacity: MAGNET_CAPACITY,
        // Its ring shows the load, coral when full; the hunting bug goes after it while it carries (see
        // MagnetPieces.tsx and PortalGuards.tsx).
        onLoad: (carried, most) => {
          const el = magnetEl();
          el?.style.setProperty("--load", String(carried / most));
          el?.toggleAttribute("data-carrying", carried > 0);
          el?.toggleAttribute("data-full", carried >= most);
        },
      },
      portal,
      message: portalMessage,
      // The message is earned: every pixel has to go into the circle. While the game runs the circle shows how far
      // along the reader is (Decor.tsx draws the ring, percentage and hint from these); left alone, the name
      // rebuilds (after a while longer once some pixels are in).
      game: {
        idleMs: 8000,
        onScore: (score, all) => {
          portal?.style.setProperty("--pct", String(Math.floor((score / all) * 100)));
          portal?.setAttribute("data-collecting", "");
        },
        onEnd: () => portal?.removeAttribute("data-collecting"),
        hazards: () => {
          guards = [...hero.querySelectorAll<HTMLElement>("[data-bug][data-active]")];
          return guards.map((bug) => {
            const r = bug.getBoundingClientRect();
            // The radius from its layout size: the bounding box of a turned bug is larger than the bug.
            return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: bug.offsetWidth / 2 };
          });
        },
        onHit: (index) => {
          guards[index]?.animate(BUG_POP, { duration: 400, easing: "ease-out" });
          magnetEl()?.querySelector("[data-magnet-body]")?.animate(MAGNET_REEL, { duration: 600, easing: "ease-out" });
        },
      },
      onWin: () => {
        onPortalWin?.();
        // The impact shakes the hero a little.
        hero.animate(
          [{ translate: "0 0" }, { translate: "-10px 6px" }, { translate: "8px -6px" }, { translate: "-5px 3px" }, { translate: "0 0" }],
          { duration: 480, easing: "ease-out" },
        );
      },
      onSettled: () => {
        portal?.removeAttribute("data-collecting");
        // Back to zero while hidden, so the next round doesn't count down from the last one.
        portal?.style.removeProperty("--pct");
        burst.current = null;
        setBursting(false);
      },
    });
    setBursting(true);
  };

  return (
    <h1 className="select-none font-display text-[clamp(64px,11.5vw,176px)] font-bold uppercase leading-[0.9] rtl:text-right" dir="ltr">
      <button
        ref={button}
        type="button"
        aria-label={ariaLabel}
        onClick={onClick}
        // The h1 is dir="ltr" so the Latin letters keep their order; in Arabic the name still sits on the right.
        className={`inline-block cursor-pointer text-left rtl:text-right ${bursting ? "opacity-0" : "opacity-100 transition-opacity duration-300"} ${glow ? "text-accent" : ""}`}
      >
        {NAME.map((word) => (
          <span key={word} aria-hidden="true" className="block whitespace-nowrap">
            {word.split("").map((letter) => {
              const i = index++;
              return (
                <motion.span
                  key={i}
                  data-glyph
                  custom={i}
                  variants={letterVariants}
                  initial={reduceMotion ? false : "hidden"}
                  animate={ready ? "shown" : "hidden"}
                  // Always on: switching hover off while a letter is lifted (as a click on it does) would leave
                  // it stuck up, because it would never get the end of the hover.
                  whileHover={reduceMotion ? undefined : { y: -28, transition: HOVER_SPRING }}
                  transition={landed ? FLY_SPRING : { ...FLY_SPRING, delay: ready ? i * 0.035 : 0 }}
                  onAnimationComplete={(name) => {
                    if (name === "shown" && i === total - 1) setLanded(true);
                  }}
                  className="inline-block transition-colors duration-200 hover:text-accent"
                >
                  {letter}
                </motion.span>
              );
            })}
          </span>
        ))}
      </button>
    </h1>
  );
}
