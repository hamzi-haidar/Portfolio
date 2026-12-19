"use client";

import { AnimatePresence, motion, type MotionValue } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import Bug from "@/components/ui/Bug";
import { burstText } from "@/lib/particleText";
import { useReducedMotion } from "@/lib/useReducedMotion";
import FooterLetter from "./FooterLetter";

const WORDMARK = Array.from("HAMZI");
const ROUND_MS = 30_000;
const BEST_KEY = "pixel-drop:best";
/** Points per second left when every pixel is in before time is up. */
const CLEAR_BONUS = 150;
/** Drops this close together (ms) build the combo; a slower drop or a bug resets it. */
const COMBO_MS = 3500;
const MAX_COMBO = 5;
const BUGS = 4;

type Game = {
  phase: "idle" | "playing" | "over";
  score: number;
  best: number;
  left: number;
  combo: number;
  newBest: boolean;
  /** Bonus for clearing every pixel early, 0 if the clock ran out. */
  bonus: number;
  /** Bumps on every bug hit, so the score bar can shake. */
  hits: number;
};

const freshGame = (best = 0): Game => ({ phase: "idle", score: 0, best, left: ROUND_MS, combo: 1, newBest: false, bonus: 0, hits: 0 });

/** Closes a round: adds the bonus and records the best score in this browser. */
function endRound(g: Game, bonus = 0): Game {
  const score = g.score + bonus;
  const newBest = score > g.best;
  if (newBest) localStorage.setItem(BEST_KEY, String(score));
  return { ...g, phase: "over", score, bonus, newBest, best: Math.max(g.best, score) };
}

/**
 * The giant HAMZI at the bottom of the page, and "Pixel Drop", the mini game hidden in it. A click blows the
 * letters into pixels and starts a 30-second round: hold to gather pixels, then drop them in the ring or throw them
 * at it. The ring keeps moving and speeds up, bugs crawl around (blowing a carried swarm apart and knocking thrown
 * pixels off course), and quick drops in a row build a combo. When time is up the pixels stream out of the ring and rebuild the word.
 */
export default function Wordmark({ progress }: { progress: MotionValue<number> }) {
  const t = useTranslations("footer.game");
  const reduce = useReducedMotion();
  const area = useRef<HTMLDivElement>(null);
  const wordmark = useRef<HTMLDivElement>(null);
  // The ring's mover (positioned by the loop) and the ring itself (the portal the particles drop into).
  const ring = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const bugs = useRef<(HTMLSpanElement | null)[]>([]);
  const burst = useRef<{ stop: () => void; finish: () => void }>(null);
  const lastDrop = useRef(0);
  const [bursting, setBursting] = useState(false);
  const [game, setGame] = useState<Game>(freshGame);
  const playing = game.phase === "playing";
  useEffect(() => () => burst.current?.stop(), []);

  // The round clock. Ending it hands the pixels back and records the best score in this browser.
  useEffect(() => {
    if (!playing) return;
    const endAt = Date.now() + ROUND_MS;
    const timer = setInterval(() => {
      const left = Math.max(0, endAt - Date.now());
      if (left > 0) return setGame((g) => ({ ...g, left }));
      clearInterval(timer);
      burst.current?.finish();
      setGame((g) => (g.phase === "playing" ? endRound({ ...g, left: 0 }) : g));
    }, 200);
    return () => clearInterval(timer);
  }, [playing]);

  // The moving parts, straight on the elements each frame (no re-renders): the ring wanders on a looping path
  // and speeds up over the round, the bugs crawl and bounce off the edges.
  useEffect(() => {
    if (!playing) return;
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const started = performance.now();
    const crawlers = Array.from({ length: BUGS }, (_, i) => ({
      x: box.width * (0.15 + 0.7 * Math.random()),
      y: box.height * (0.2 + 0.6 * Math.random()),
      angle: (i / BUGS) * Math.PI * 2 + Math.random(),
    }));
    let phase = 0;
    let last = started;
    let frame = 0;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;
      const { width, height } = area.current!.getBoundingClientRect();
      const pace = 1 + (now - started) / ROUND_MS; // 1x at the start, 2x by the end
      phase += 0.012 * pace * dt;
      const rx = width / 2 + Math.sin(phase) * width * 0.36 + Math.sin(phase * 2.3) * width * 0.06;
      const ry = height / 2 + Math.sin(phase * 1.7 + 1) * height * 0.32;
      if (ring.current) ring.current.style.transform = `translate(${rx}px, ${ry}px)`;
      crawlers.forEach((bug, i) => {
        bug.angle += (Math.random() - 0.5) * 0.25 * dt;
        bug.x += Math.cos(bug.angle) * 1.7 * pace * dt;
        bug.y += Math.sin(bug.angle) * 1.7 * pace * dt;
        if (bug.x < 12 || bug.x > width - 12) bug.angle = Math.PI - bug.angle;
        if (bug.y < 12 || bug.y > height - 12) bug.angle = -bug.angle;
        bug.x = Math.min(Math.max(bug.x, 12), width - 12);
        bug.y = Math.min(Math.max(bug.y, 12), height - 12);
        const el = bugs.current[i];
        if (el) el.style.transform = `translate(${bug.x}px, ${bug.y}px) rotate(${bug.angle}rad)`;
      });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // The final score stays up a few seconds, then the bar goes away.
  useEffect(() => {
    if (game.phase !== "over") return;
    const timer = setTimeout(() => setGame((g) => ({ ...g, phase: "idle" })), 5000);
    return () => clearTimeout(timer);
  }, [game.phase]);

  const start = (e: MouseEvent) => {
    const el = wordmark.current;
    const footer = el?.closest("footer");
    if (bursting || reduce || !el || !footer) return;
    lastDrop.current = 0;
    burst.current = burstText([...el.querySelectorAll<HTMLElement>("[data-glyph]")], {
      origin: { x: e.clientX, y: e.clientY },
      accentVar: "--coral",
      // The pixels stay inside the footer and scroll with it.
      bounds: footer,
      anchor: el,
      portal: target.current,
      game: {
        onScore: () => {},
        // Aim matters: only pixels released right over the ring count.
        catchRadius: 1.4,
        onDrop: (dropped) => {
          const now = performance.now();
          const quick = now - lastDrop.current < COMBO_MS;
          lastDrop.current = now;
          setGame((g) => {
            const combo = quick ? Math.min(MAX_COMBO, g.combo + 1) : 1;
            return { ...g, combo, score: g.score + dropped * combo };
          });
        },
        hazards: () =>
          bugs.current.flatMap((bug) => {
            if (!bug) return [];
            const r = bug.getBoundingClientRect();
            return [{ x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 }];
          }),
        onHit: () => {
          lastDrop.current = 0;
          setGame((g) => ({ ...g, combo: 1, hits: g.hits + 1 }));
        },
        onClear: () =>
          setGame((g) => (g.phase === "playing" ? endRound(g, Math.ceil(g.left / 1000) * CLEAR_BONUS) : g)),
      },
      onSettled: () => {
        burst.current = null;
        setBursting(false);
      },
    });
    setBursting(true);
    setGame({ ...freshGame(Number(localStorage.getItem(BEST_KEY)) || 0), phase: "playing" });
  };

  return (
    // While playing, touch drags gather pixels instead of scrolling the page.
    <div ref={area} className="relative" style={{ touchAction: playing ? "none" : undefined }}>
      <AnimatePresence>
        {game.phase !== "idle" && (
          <motion.div
            key={game.hits}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, x: game.hits ? [0, -8, 7, -4, 0] : 0 }}
            exit={{ opacity: 0, y: 8 }}
            aria-live="polite"
            className="absolute inset-x-0 -top-9 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs font-semibold uppercase tracking-[0.18em] text-muted"
          >
            <span className="text-coral">{t("title")}</span>
            {playing ? (
              <>
                <span>
                  {t("score")} <span className="tabular-nums text-fg">{game.score.toLocaleString()}</span>
                </span>
                <span className={game.combo > 1 ? "text-coral" : ""}>
                  {t("combo")} <span className="tabular-nums">×{game.combo}</span>
                </span>
                <span>
                  {t("best")} <span className="tabular-nums text-fg">{game.best.toLocaleString()}</span>
                </span>
                <span dir="ltr" className={`tabular-nums ${game.left < 6000 ? "text-coral" : "text-fg"}`}>
                  0:{String(Math.ceil(game.left / 1000)).padStart(2, "0")}
                </span>
                <span className="hidden normal-case tracking-normal lg:inline">{t("how")}</span>
              </>
            ) : (
              <span className="text-fg">
                {game.bonus > 0
                  ? t("cleared", { score: game.score.toLocaleString(), bonus: game.bonus.toLocaleString() })
                  : t("over", { score: game.score.toLocaleString() })}{" "}
                {game.newBest && <span className="text-coral">{t("newBest")}</span>}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div
        ref={wordmark}
        aria-hidden="true"
        dir="ltr"
        onClick={start}
        className={`select-none whitespace-nowrap text-center font-display text-[16vw] font-extrabold leading-[0.8] tracking-tighter ${reduce ? "" : "cursor-pointer"} ${bursting ? "opacity-0" : "opacity-100 transition-opacity duration-300"}`}
      >
        {WORDMARK.map((letter, i) => (
          <FooterLetter key={i} letter={letter} index={i} total={WORDMARK.length} progress={progress} />
        ))}
      </div>

      {/*
        The target and the bugs, moved by the loop above from the top-left corner. Always mounted (the particle engine
        holds on to the ring), shown only during a round.
      */}
      <div
        ref={ring}
        aria-hidden="true"
        // Physical left/top: the loop places it in pixels from the left edge, in both reading directions.
        className={`pointer-events-none absolute left-0 top-0 transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`}
      >
        <div
          ref={target}
          className="absolute size-[clamp(72px,8vw,112px)] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-coral text-coral transition-[scale] duration-300 data-[near]:scale-115 data-[near]:border-solid"
        >
          {/* The glow, faded in rather than drawn as an animated blur, which is far cheaper to paint. */}
          <span
            data-glow
            className="absolute -inset-8 rounded-full opacity-0 transition-opacity duration-300 [background:radial-gradient(closest-side,transparent_62%,color-mix(in_oklab,var(--coral)_55%,transparent)_78%,transparent)] [[data-near]>&]:opacity-100"
          />
          <span className="absolute inset-[30%] animate-ping rounded-full bg-coral/25" />
        </div>
      </div>
      {Array.from({ length: BUGS }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            bugs.current[i] = el;
          }}
          aria-hidden="true"
          className={`pointer-events-none absolute left-0 top-0 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center transition-opacity duration-300 ${playing ? "opacity-100" : "opacity-0"}`}
        >
          <Bug className="size-7" />
        </span>
      ))}
    </div>
  );
}
