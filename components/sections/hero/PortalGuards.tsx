"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Bug from "@/components/ui/Bug";

/**
 * The guards' paths round the portal, in portal radii and radians per frame (at 60fps). One circles close, one
 * circles wider the other way with a wobble, one traces a three-petal rose that dives through the middle, so no
 * spot inside the circle stays safe for long.
 */
const CLOSE = { radius: 1.2, speed: 0.022 };
const WIDE = { radius: 1.55, wobble: 0.12, speed: -0.016 };
const ROSE = { radius: 1.45, speed: 0.009 };
/** The fourth bug: from this share in, it hunts the magnet while it carries pixels (Decor.tsx sets --pct). */
const HUNT_FROM = 50;
/** Its top speed in px per frame, before the pace below; quick hands can still outrun it. */
const HUNT_SPEED = 2.4;
/** Where it waits while the magnet is empty: circling this far out, in portal radii. */
const HUNT_ORBIT = { radius: 2.1, speed: 0.012 };
/** Everything speeds up as the portal fills: this much faster at 100%. */
const RAMP = 0.9;
/** How long (ms) the bugs take to crawl out of the portal when a game starts. */
const EMERGE_MS = 700;
const BUGS = 4;

type Point = { x: number; y: number };

/**
 * Bugs that guard the hero's portal while its hidden game runs (see NameButton.tsx): touching one with a loaded
 * magnet scatters the pixels it carries. They come out when the portal gets data-collecting and go back when it loses
 * it; each active one carries data-active, which is how the game finds them.
 */
export default function PortalGuards({ portal }: { portal: RefObject<HTMLDivElement | null> }) {
  const area = useRef<HTMLDivElement>(null);
  const bugs = useRef<(HTMLSpanElement | null)[]>([]);
  const [active, setActive] = useState(false);

  // Follows the portal's data-collecting, which the game sets and clears.
  useEffect(() => {
    const el = portal.current;
    if (!el) return;
    const sync = () => setActive(el.hasAttribute("data-collecting"));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(el, { attributes: true, attributeFilter: ["data-collecting"] });
    return () => observer.disconnect();
  }, [portal]);

  // The crawl: runs only while a game does.
  useEffect(() => {
    const ring = portal.current;
    const hunter = bugs.current[BUGS - 1];
    if (!active || !ring) return;
    const started = performance.now();
    let last = started;
    let frame = 0;
    const phases = [0, Math.PI * 0.66, Math.PI * 0.33, 0];
    // Positions relative to the portal's centre, last frame's for the heading, and each bug's heading.
    const at: Point[] = Array.from({ length: BUGS }, () => ({ x: 0, y: 0 }));
    const headings = new Array<number>(BUGS).fill(0);
    let hunting = false;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 16.67, 3);
      last = now;
      const box = area.current?.getBoundingClientRect();
      if (!box) return;
      const p = ring.getBoundingClientRect();
      const cx = p.left + p.width / 2 - box.left;
      const cy = p.top + p.height / 2 - box.top;
      const r = p.width / 2;
      const pct = Number(ring.style.getPropertyValue("--pct")) || 0;
      const pace = (1 + (pct / 100) * RAMP) * dt;
      // Out of the portal's middle at the start, easing to full size.
      const t = Math.min(1, (now - started) / EMERGE_MS);
      const emerge = 1 - (1 - t) ** 3;

      phases[0] += CLOSE.speed * pace;
      phases[1] += WIDE.speed * pace;
      phases[2] += ROSE.speed * pace;
      phases[3] += HUNT_ORBIT.speed * pace;
      const wide = (WIDE.radius + Math.sin(phases[1] * 3) * WIDE.wobble) * r * emerge;
      const rose = ROSE.radius * r * emerge * Math.cos(3 * phases[2]);
      const next: Point[] = [
        { x: Math.cos(phases[0]) * CLOSE.radius * r * emerge, y: Math.sin(phases[0]) * CLOSE.radius * r * emerge },
        { x: Math.cos(phases[1]) * wide, y: Math.sin(phases[1]) * wide },
        { x: Math.cos(phases[2]) * rose, y: Math.sin(phases[2]) * rose },
        at[3],
      ];

      // The hunter: out from the middle once the portal is half full, after the magnet while it carries pixels.
      if (!hunting && pct >= HUNT_FROM) {
        hunting = true;
        at[3] = { x: 0, y: 0 };
        hunter?.setAttribute("data-active", "");
      }
      if (hunting) {
        const magnet = document.querySelector<HTMLElement>("[data-magnet][data-carrying]");
        let target: Point;
        if (magnet) {
          const m = magnet.getBoundingClientRect();
          // Where the magnet pulls: just under its poles (see NameButton.tsx).
          target = { x: m.left + m.width / 2 - box.left - cx, y: m.bottom + 6 - box.top - cy };
        } else {
          target = { x: Math.cos(phases[3]) * HUNT_ORBIT.radius * r, y: Math.sin(phases[3]) * HUNT_ORBIT.radius * r };
        }
        const dx = target.x - at[3].x;
        const dy = target.y - at[3].y;
        const d = Math.hypot(dx, dy) || 1;
        const step = Math.min(d, HUNT_SPEED * pace);
        next[3] = { x: at[3].x + (dx / d) * step, y: at[3].y + (dy / d) * step };
      }

      next.forEach((point, i) => {
        const dx = point.x - at[i].x;
        const dy = point.y - at[i].y;
        // Facing the way it crawls (its head points up); standing still, it keeps its heading.
        if (dx * dx + dy * dy > 0.01) headings[i] = Math.atan2(dy, dx) + Math.PI / 2;
        at[i] = point;
        const el = bugs.current[i];
        if (el) el.style.transform = `translate(${cx + point.x}px, ${cy + point.y}px) rotate(${headings[i]}rad)`;
      });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      hunter?.removeAttribute("data-active");
    };
  }, [active, portal]);

  return (
    // Over the particle canvas (z-45) like the magnet, so the pixels never hide a bug.
    <div ref={area} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[46]">
      {Array.from({ length: BUGS }, (_, i) => (
        <span
          key={i}
          ref={(el) => {
            bugs.current[i] = el;
          }}
          data-bug
          // The hunter (the last one) turns active by itself, later.
          data-active={active && i < BUGS - 1 ? "" : undefined}
          // Physical left/top: the loop places them in px from the area's top-left, in both reading directions.
          className="absolute left-0 top-0 grid size-7 -translate-x-1/2 -translate-y-1/2 place-items-center opacity-0 transition-opacity duration-300 data-[active]:opacity-100"
        >
          <Bug className="size-7" />
        </span>
      ))}
    </div>
  );
}
