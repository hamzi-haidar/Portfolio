"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { prefersReducedMotion } from "@/lib/useReducedMotion";
import { createEffects, createSkin, draw, react, stepEffects, versionOf, type Labels } from "./draw";
import { createWorld, step } from "./world";

const BEST_KEY = "ship-it:best";
/** Sharper than this isn't visible on small moving things, but costs a lot on a phone. */
const MAX_DPR = 2;
/** How long (s) the picked letter takes to fly from the word to its place. */
const FLY_IN = 0.65;
/** After a crash the sparks fly for this long (s) before the result shows. */
const CRASH_PAUSE = 0.7;
const HOLD_KEYS = [" ", "ArrowUp", "w", "W"];

export type Pick = {
  /** The letter that becomes the ship. */
  letter: string;
  /** Its centre on the screen and its size, in px: where the ship starts from. */
  x: number;
  y: number;
  size: number;
};

type Props = {
  pick: Pick;
  height: number;
  onClose: () => void;
};

type Result = { score: number; version: string; newBest: boolean };

/**
 * "Ship It", the mini game hidden in the footer's giant HAMZI. The letter you pick becomes a ship: hold to rise, let
 * go to fall, and get as many releases out as you can through the errors, bugs and merge conflicts flying at you.
 * Pixels are points, passing close to an error is a bonus, and a `try` catches the next one that hits.
 * The rules are in world.ts, the drawing in draw.ts; this runs the loop and shows the text around it.
 */
export default function ShipIt({ pick, height, onClose }: Props) {
  const t = useTranslations("footer.game");
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const score = useRef<HTMLSpanElement>(null);
  const version = useRef<HTMLSpanElement>(null);
  const again = useRef<HTMLButtonElement>(null);
  /** Whether the player is holding, read by the loop every frame. */
  const holding = useRef(false);
  const [phase, setPhase] = useState<"ready" | "playing" | "over">("ready");
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY)) || 0);

  const restart = useCallback(() => {
    holding.current = false;
    setPhase("ready");
    setRound((n) => n + 1);
  }, []);

  // One round, from the ship flying in to the crash.
  useEffect(() => {
    const el = stage.current;
    const ctx = canvas.current?.getContext("2d");
    if (!el || !canvas.current || !ctx) return;
    const still = prefersReducedMotion();
    const labels: Labels = { close: t("near"), caught: t("caught"), release: (v) => t("release", { version: v }) };
    const dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
    const box = el.getBoundingClientRect();
    const world = createWorld(box.width, height);
    const effects = createEffects();
    canvas.current.width = box.width * dpr;
    canvas.current.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const theme = () => document.documentElement.dataset.theme;
    let skinTheme = theme();
    let skin = createSkin(el, world, pick.letter, dpr);
    // Only the first round flies in from the word; after a crash the ship is simply back.
    const start = round === 0 && !still ? { x: pick.x - box.left, y: pick.y - box.top, scale: pick.size / world.unit } : null;
    let state: "ready" | "playing" | "crashed" = "ready";
    let clock = 0;
    let crashedAt = 0;
    let last = performance.now();
    let frame = 0;
    let shownScore = -1;
    let shownRelease = -1;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      clock += dt;
      if (theme() !== skinTheme) {
        skinTheme = theme();
        skin = createSkin(el, world, pick.letter, dpr);
      }

      const landed = !start || clock > FLY_IN;
      if (state === "ready" && holding.current && landed) {
        state = "playing";
        setPhase("playing");
      }
      if (state === "playing") {
        for (const event of step(world, dt, holding.current)) {
          react(effects, event, world, labels);
          if (event.type !== "crash") continue;
          state = "crashed";
          crashedAt = clock;
        }
      }
      stepEffects(effects, world, dt, state === "playing");

      const { x, y, vy } = world.ship;
      const k = start ? 1 - (1 - Math.min(1, clock / FLY_IN)) ** 3 : 1;
      const hover = state === "ready" && !still ? Math.sin(clock * 3) * 6 * k : 0;
      const ship = {
        x: start ? start.x + (x - start.x) * k : x,
        y: (start ? start.y + (y - start.y) * k : y) + hover,
        scale: start ? start.scale + (1 - start.scale) * k : 1,
        // A full turn on the way in, then it leans the way it is going.
        turn: k < 1 ? k * Math.PI * 2 : (vy / height) * 0.55,
      };
      draw(ctx, world, effects, skin, ship, still);

      // Straight to the text, so counting up never re-renders anything.
      const points = Math.floor(world.score);
      if (points !== shownScore && score.current) score.current.textContent = String((shownScore = points));
      if (world.release !== shownRelease && version.current)
        version.current.textContent = versionOf((shownRelease = world.release));

      if (state === "crashed" && clock - crashedAt > CRASH_PAUSE) {
        const previous = Number(localStorage.getItem(BEST_KEY)) || 0;
        if (points > previous) localStorage.setItem(BEST_KEY, String(points));
        setBest(Math.max(previous, points));
        setResult({ score: points, version: versionOf(world.release), newBest: points > previous });
        setPhase("over");
        return;
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    // Scrolled mostly out of view, the round waits for the next press; scrolled away, the game closes.
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) onClose();
        else if (entry.intersectionRatio < 0.4 && state === "playing") {
          state = "ready";
          holding.current = false;
          setPhase("ready");
        }
      },
      { threshold: [0, 0.4] },
    );
    watcher.observe(el);
    // Turning the phone changes the stage, so the round starts over.
    const sizer = new ResizeObserver(() => {
      if (el.clientWidth !== Math.round(box.width)) restart();
    });
    sizer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      watcher.disconnect();
      sizer.disconnect();
    };
  }, [round, pick, height, onClose, restart, t]);

  // Letting go counts anywhere, also outside the stage.
  useEffect(() => {
    const letGo = () => {
      holding.current = false;
    };
    const events = ["pointerup", "pointercancel", "blur"] as const;
    for (const name of events) addEventListener(name, letGo);
    return () => {
      for (const name of events) removeEventListener(name, letGo);
    };
  }, []);

  // The keyboard follows: on the stage while playing, on "play again" after a crash.
  useEffect(() => {
    (phase === "over" ? again : stage).current?.focus({ preventScroll: true });
  }, [phase]);

  const onPointerDown = (e: PointerEvent) => {
    if (phase !== "over" && e.button === 0 && !(e.target as Element).closest("button")) holding.current = true;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") return onClose();
    if (phase === "over" || !HOLD_KEYS.includes(e.key) || (e.target as Element).closest("button")) return;
    e.preventDefault();
    holding.current = e.type === "keydown";
  };

  return (
    <div
      ref={stage}
      role="group"
      aria-label={t("title")}
      tabIndex={-1}
      onPointerDown={onPointerDown}
      onKeyDown={onKey}
      onKeyUp={onKey}
      onContextMenu={(e) => e.preventDefault()}
      style={{ height }}
      // While a round can be played, a finger on the stage flies the ship instead of scrolling the page.
      className={`absolute inset-x-0 top-0 select-none overflow-hidden border-y border-line font-display outline-none [-webkit-touch-callout:none] ${phase === "over" ? "" : "touch-none"}`}
    >
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />

      <div className="pointer-events-none absolute inset-x-5 top-4 flex items-start justify-between gap-4 sm:inset-x-12">
        <p className="flex items-baseline gap-3" aria-hidden="true">
          <span ref={score} className="text-4xl font-extrabold tabular-nums leading-none text-fg" />
          <span ref={version} dir="ltr" className="font-semibold tabular-nums text-accent" />
          {best > 0 && (
            <span className="text-sm font-semibold text-muted">{t("best", { score: best })}</span>
          )}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("close")}
          className="pointer-events-auto -mt-1 grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-bg transition-colors hover:border-accent hover:text-accent"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </div>

      {phase === "ready" && (
        <div className="pointer-events-none absolute inset-x-5 bottom-8 text-center">
          <p className="text-2xl font-extrabold text-fg sm:text-3xl">{t("title")}</p>
          <p className="mx-auto mt-2 max-w-md text-balance font-sans text-base text-muted">
            {t("how")} <span className="hidden pointer-fine:inline">{t("keys")}</span>
          </p>
        </div>
      )}

      {phase === "over" && result && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-5 bg-bg/85 px-5 text-center">
          <div role="status">
            <p className="font-semibold text-muted">{t("crashed", { version: result.version })}</p>
            <p className="mt-1 text-6xl font-extrabold tabular-nums leading-none text-fg">{result.score}</p>
            <p className="mt-3 font-semibold text-accent">
              {result.newBest ? t("newBest") : t("best", { score: best })}
            </p>
          </div>
          <button
            ref={again}
            type="button"
            onClick={restart}
            className="min-h-12 cursor-pointer rounded-full bg-accent px-8 font-sans font-semibold text-accent-fg transition-transform hover:scale-105"
          >
            {t("again")}
          </button>
        </div>
      )}
    </div>
  );
}
