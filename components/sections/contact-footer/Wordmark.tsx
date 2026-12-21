"use client";

import { motion, useInView } from "motion/react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { useCallback, useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion } from "@/lib/useReducedMotion";
import FooterLetter from "./FooterLetter";
import type { Pick } from "./ship-it/ShipIt";

const WORDMARK = Array.from("HAMZI");

// Loaded only once the footer comes into view (see onViewportEnter), so the game costs nothing before.
const ShipIt = dynamic(() => import("./ship-it/ShipIt"), { ssr: false });

/** The game's height (px): most of a phone's screen, less on a laptop, and never taller than fits. */
const stageHeight = () => Math.min(540, Math.max(320, Math.round(window.innerHeight * 0.64)));

/**
 * The giant HAMZI at the bottom of the page, and the way into "Ship It", the mini game hidden in it. Picking a letter
 * makes room for the stage: that letter takes off as the ship, and the others drop out of the way until it closes.
 */
export default function Wordmark() {
  const t = useTranslations("footer.game");
  const reduce = useReducedMotion();
  const area = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLButtonElement>(null);
  // The letters come up by themselves once half the word shows. Tied to the scroll, the last ones stayed down until the
  // very end of the page, which on a phone took a few more swipes.
  const seen = useInView(area, { amount: 0.5 });
  const [game, setGame] = useState<{ pick: Pick; index: number; height: number } | null>(null);

  const start = (e: MouseEvent<HTMLButtonElement>) => {
    const letters = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-glyph]")];
    // A key press (or a click between two letters) has no letter under it: the first one flies.
    const index = Math.max(0, letters.findIndex((el) => el.contains(e.target as Node)));
    const r = letters[index].getBoundingClientRect();
    setGame({
      index,
      height: stageHeight(),
      pick: { letter: WORDMARK[index], x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.height * 0.8 },
    });
  };
  const close = useCallback(() => {
    const focused = area.current?.contains(document.activeElement);
    // Flushed at once, because the word can't take the focus back while it is still disabled.
    flushSync(() => setGame(null));
    if (focused) word.current?.focus({ preventScroll: true });
  }, []);

  return (
    <motion.div
      ref={area}
      initial={false}
      animate={{ height: game ? game.height : "auto" }}
      transition={{ duration: reduce ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
      onAnimationComplete={() =>
        game && area.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })
      }
      onViewportEnter={() => void import("./ship-it/ShipIt")}
      // As wide as the footer, so the game runs from edge to edge.
      className="relative -mx-5 sm:-mx-12"
    >
      <button
        ref={word}
        type="button"
        dir="ltr"
        onClick={start}
        disabled={game !== null}
        aria-label={t("play")}
        className="block w-full cursor-pointer select-none whitespace-nowrap text-center font-display text-[16vw] font-extrabold leading-[0.8] tracking-tighter disabled:cursor-default"
      >
        {WORDMARK.map((letter, i) => (
          <FooterLetter
            key={i}
            letter={letter}
            index={i}
            state={game ? (i === game.index ? "flying" : "away") : seen || reduce ? "home" : "below"}
          />
        ))}
      </button>
      {game && <ShipIt pick={game.pick} height={game.height} onClose={close} />}
    </motion.div>
  );
}
