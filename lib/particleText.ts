/**
 * Blows a piece of big text apart into particles, lets the reader play with them, then rebuilds the text.
 *
 * The letters are drawn onto a hidden canvas exactly where they sit on the page, and every few pixels of ink
 * becomes a particle that remembers its home. A canvas laid over an area of the page (`bounds`) then animates them:
 * - they burst away from the click (with `partial`, only the pixels around each click break off),
 * - holding the pointer down gathers them into a swirling ball that follows it; letting go while moving throws it
 *   (with a `magnet`, only the magnet gathers, only the pixels that have broken off, and only so many at a time),
 * - after a quiet moment they stream home, left to right, and the real text fades back in.
 *
 * Optionally a round element works as a portal, and the whole thing becomes a small game (see `Options.game`).
 *
 * Kept cheap: a handful of colours (one fill change each), only the area the particles cover is repainted, and the
 * page layout is read once per frame, never in the pointer handlers.
 */

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Home, relative to the anchor's top-left corner when the text burst. */
  hx: number;
  hy: number;
  /** Its place in the portal message, relative the same way. */
  tx: number;
  ty: number;
  /** Delay (ms) before this one heads home, so the text rebuilds in a sweep. */
  wait: number;
  /** Index into the palette: its own colour once loose, and the colour of its letter while still standing. */
  c: number;
  lc: number;
  /** How it circles when gathered (0 to 1): each on its own orbit, so a gathered swarm is a full cloud, not a clump. */
  o: number;
  /** Still part of the text (with `partial`): it stays home until a click breaks it off. */
  pinned: boolean;
  /** Held by the magnet. */
  stuck: boolean;
  /** Swallowed by the portal: hidden until it comes back out. */
  gone: boolean;
  /** When (ms) it starts spiralling into the portal; 0 when it isn't caught. */
  inAt: number;
  /** Where the spiral starts: distance and angle from the portal's centre (r0 < 0 until it starts). */
  r0: number;
  a0: number;
  /** How far along the spiral it is, eased, 0 to 1. */
  k: number;
  /** The release (drop or throw) it was last part of. */
  batch: number;
  /** When it was thrown, while it is still in flight; 0 otherwise. Flying into the portal catches it. */
  flying: number;
};

type Circle = { x: number; y: number; r: number };
type Box = { x0: number; y0: number; x1: number; y1: number };

type Game = {
  /** Particles swallowed so far, out of all of them. Called as they go in. */
  onScore: (score: number, total: number) => void;
  /** After each drop or throw, once all of it has landed, with the particles it got into the portal. */
  onDrop?: (dropped: number) => void;
  /**
   * Ends the game by itself after this long (ms) without playing (pressing, or holding the magnet); moving the
   * pointer doesn't count. While nothing is in the portal it waits at most QUIET_MS.
   */
  idleMs?: number;
  /** How close to the portal (in portal radii) a particle must be when dropped over it to go in. Default 2.2. */
  catchRadius?: number;
  /**
   * Hazards, in viewport pixels: touching one blows the carried swarm apart (a magnet is stunned for a moment too),
   * and knocks thrown particles off course (they no longer count). Each counts once per drop or throw.
   */
  hazards?: () => Circle[];
  /** Called with the index (in the hazards list) of the hazard that was hit. */
  onHit?: (hazard: number) => void;
  /** Every particle is in (and there is no message): the game ends itself right after. */
  onClear?: () => void;
  /** The game ended: cleared, won, finished, idle or scrolled away. */
  onEnd?: () => void;
};

/** Something the reader drags around to pick up the loose pixels, instead of gathering them with the pointer. */
type Magnet = {
  /** Where it pulls (viewport pixels) and whether it is held, read every frame. Null while there is none. */
  read: () => { x: number; y: number; held: boolean } | null;
  /** The most it carries at once, as a share of all the particles. Default: all of them. */
  capacity?: number;
  /** Its load changed: how many it carries, out of the most it can. */
  onLoad?: (carried: number, capacity: number) => void;
};

type Options = {
  /** Where the burst starts, in viewport pixels. */
  origin: { x: number; y: number };
  /**
   * The area the particles live in: the canvas covers it and scrolls with it, and the particles bounce off its edges.
   * Once it has scrolled out of view the effect ends at once and the text is simply back.
   */
  bounds: HTMLElement;
  /** How much of the top of the viewport is covered (px), by a fixed navbar say: the particles stay below it. */
  topCover?: () => number;
  /** Share of particles drawn in a second colour instead of the text colour. */
  accentShare?: number;
  /** That second colour: a CSS custom property name. Defaults to the accent. */
  accentVar?: string;
  /** Called when the particles are home and the real text should show again. */
  onSettled: () => void;
  /** An element that moves (and scales) with the text, to keep the homes in step. Defaults to the first letter's parent. */
  anchor?: HTMLElement;
  /** A round element the particles can be dropped into. An optional child with data-glow is faded in as it reacts. */
  portal?: HTMLElement | null;
  /**
   * With a game: swallowing every particle is the win. The portal collapses and flares, and the particles erupt and
   * spell this out before they go home.
   */
  message?: string;
  /** Called when the message starts to form. */
  onWin?: () => void;
  /**
   * Only the pixels around the click break off, and every later click breaks off more; the rest stays standing as
   * the text.
   */
  partial?: boolean;
  /**
   * While held, the magnet picks up the loose pixels near it and carries them; let go over the portal, they go in.
   * Whipped around too fast, it flings some off. Pixels still part of the text don't move, and pressing the pointer
   * no longer gathers.
   */
  magnet?: Magnet;
  /**
   * Game mode: the particles stay loose until `finish()` (or idle, or scrolled away). Dropping the swarm over the
   * portal, or throwing it in, sends it in; each particle in counts.
   */
  game?: Game;
};

/** Particles stay loose this long (ms) after the burst or a release before heading home. */
const FREE_MS = 2000;
/** Above this many particles the sampling gets coarser, to keep every frame cheap. */
const MAX_PARTICLES = 6500;
/** On modest hardware (few cores or little memory) only this share of them, on a canvas at 1x resolution. */
const MODEST_SHARE = 0.55;
/** How long (ms) a particle takes to spiral in from the portal's edge; from further out it takes longer. */
const SPIRAL_MS = 480;
/** How far round (radians) it turns on the way in. */
const SPIN = 2.6;
/** A full drop goes in over about this long (ms), so the progress can be seen counting up. */
const DROP_SPREAD_MS = 800;
/** The fastest throw, in pixels per frame. */
const MAX_THROW = 46;
/** A thrown particle stays in flight (and can fly into the portal) this long (ms) at most. */
const THROW_MS = 1400;
/** With this share in, the portal pulls in the stragglers by itself: hunting the last few pixels is no fun. */
const VACUUM_AT = 0.97;
/** The beat at 100% before the win: the full ring shows while the portal swells. */
const CHARGE_MS = 600;
/** With nothing in the portal, a game ends after this long (ms) without playing, and the text rebuilds. */
const QUIET_MS = 2500;
/** With `partial`, a click breaks off the pixels within this share of the font size. */
const CHIP_SIZE = 0.55;
/** The magnet picks up loose pixels within this distance (px). */
const MAGNET_REACH = 170;
/** Carried pixels further than this (px) from it fly off: what a hard whip of the magnet does. */
const SPILL = 250;
/** A hazard this much closer (px) than its edge to where the magnet pulls hits the swarm it carries. */
const MAGNET_HIT = 30;
/** After a hit the magnet picks nothing up for this long (ms). */
const STUN_MS = 700;
/** How long the message holds once it has formed. */
const MESSAGE_MS = 4200;
/** Shockwave rings after the win. */
const RING_MS = 1400;
/** A trail takes about this long (ms) to fade out completely. */
const TRAIL_MS = 280;
/** Out of view for this long (ms) and the effect ends. */
const AWAY_MS = 250;

export function burstText(
  letters: HTMLElement[],
  {
    origin,
    bounds,
    topCover,
    accentShare = 0.28,
    accentVar = "--accent",
    onSettled,
    anchor = letters[0].parentElement ?? letters[0],
    portal,
    message,
    onWin,
    partial = false,
    magnet,
    game,
  }: Options,
) {
  const noop = { stop() {}, finish() {} };
  const accent = getComputedStyle(document.documentElement).getPropertyValue(accentVar).trim() || "#8c9bff";

  // The stage: where `bounds` sits on the page. Particles live in stage pixels, so they scroll with the page.
  const stageBox = { x: 0, y: 0, w: 0, h: 0 };
  const measureStage = () => {
    const r = bounds.getBoundingClientRect();
    Object.assign(stageBox, { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height });
  };
  measureStage();
  /** Viewport pixels to stage pixels. */
  const local = (x: number, y: number) => ({ x: x + scrollX - stageBox.x, y: y + scrollY - stageBox.y });
  const anchorStart = anchor.getBoundingClientRect();
  const anchorAt = local(anchorStart.left, anchorStart.top);

  // 1. Where every letter's ink is, at the size it has on screen.
  const boxes = letters.map((el) => {
    const rect = el.getBoundingClientRect();
    // A zero-size inline block sits on the baseline, which is where canvas text is drawn from.
    const probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
    el.appendChild(probe);
    const baseline = probe.getBoundingClientRect().top;
    probe.remove();
    const style = getComputedStyle(el);
    // A letter mid-hover is lifted by a transform: aim for where it rests, which is where it reappears.
    const lift = style.transform === "none" ? new DOMMatrix() : new DOMMatrix(style.transform);
    return {
      text: el.textContent ?? "",
      left: rect.left - lift.e,
      top: rect.top - lift.f,
      right: rect.right - lift.e,
      bottom: rect.bottom - lift.f,
      baseline: baseline - lift.f,
      font: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`,
      size: parseFloat(style.fontSize),
      weight: style.fontWeight,
      family: style.fontFamily,
      color: style.color,
    };
  });
  const pad = 40;
  const minX = Math.min(...boxes.map((b) => b.left)) - pad;
  const minY = Math.min(...boxes.map((b) => b.top)) - pad;
  const width = Math.ceil(Math.max(...boxes.map((b) => b.right)) - minX + pad);
  const height = Math.ceil(Math.max(...boxes.map((b) => b.bottom)) - minY + pad);

  const ink = document.createElement("canvas");
  ink.width = width;
  ink.height = height;
  const inkCtx = ink.getContext("2d", { willReadFrequently: true });
  if (!inkCtx) return noop;
  inkCtx.textBaseline = "alphabetic";
  for (const b of boxes) {
    inkCtx.font = b.font;
    inkCtx.fillText(b.text, b.left - minX, b.baseline - minY);
  }
  const pixels = inkCtx.getImageData(0, 0, width, height).data;
  let inkCount = 0;
  for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) inkCount++;
  const device = navigator as Navigator & { deviceMemory?: number };
  const modest = (device.hardwareConcurrency ?? 8) <= 4 || (device.deviceMemory ?? 8) <= 4;
  const gap = Math.max(3, Math.ceil(Math.sqrt(inkCount / (MAX_PARTICLES * (modest ? MODEST_SHARE : 1)))));

  // 2. Colours: each letter's own colour plus the accent. Few colours means few fill changes per frame.
  const palette: string[] = [];
  const colour = (value: string) => {
    const at = palette.indexOf(value);
    return at >= 0 ? at : palette.push(value) - 1;
  };
  const accentIndex = colour(accent);
  const letterColour = boxes.map((b) => colour(b.color));

  // Particle positions are stage pixels; homes and message spots are kept relative to the anchor.
  const toStageX = (viewportX: number) => viewportX + scrollX - stageBox.x;
  const toStageY = (viewportY: number) => viewportY + scrollY - stageBox.y;
  const all: Particle[] = [];
  for (let y = 0; y < height; y += gap) {
    for (let x = 0; x < width; x += gap) {
      if (pixels[(y * width + x) * 4 + 3] <= 128) continue;
      const vx = x + minX;
      const owner = Math.max(0, boxes.findIndex((b) => vx >= b.left && vx < b.right));
      const sx = toStageX(vx);
      const sy = toStageY(y + minY);
      all.push({
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        hx: sx - anchorAt.x,
        hy: sy - anchorAt.y,
        tx: 0,
        ty: 0,
        wait: ((x / width) * 420 + Math.random() * 140) | 0,
        c: Math.random() < accentShare ? accentIndex : letterColour[owner],
        lc: letterColour[owner],
        o: Math.random(),
        pinned: partial,
        stuck: false,
        gone: false,
        inAt: 0,
        r0: -1,
        a0: 0,
        k: 0,
        batch: 0,
        flying: 0,
      });
    }
  }
  // Drawn in colour order, so the fill changes once per colour.
  all.sort((a, b) => a.c - b.c);
  const size = Math.max(2, gap - 0.5);
  const total = all.length;

  // The portal message, drawn in the same box and typeface as the text (shrunk to fit), as targets for the particles.
  const placeMessage = () => {
    if (!message) return false;
    const { size: fontSize, weight, family } = boxes[0];
    inkCtx.clearRect(0, 0, width, height);
    inkCtx.font = `${weight} ${fontSize}px ${family}`;
    const fit = Math.min(1, (width - pad * 2) / inkCtx.measureText(message).width);
    inkCtx.font = `${weight} ${fontSize * fit}px ${family}`;
    inkCtx.textAlign = "center";
    inkCtx.textBaseline = "middle";
    inkCtx.fillText(message, width / 2, height / 2);
    const data = inkCtx.getImageData(0, 0, width, height).data;
    const spots: { x: number; y: number }[] = [];
    for (let y = 0; y < height; y += gap)
      for (let x = 0; x < width; x += gap)
        if (data[(y * width + x) * 4 + 3] > 128) spots.push({ x: toStageX(x + minX) - anchorAt.x, y: toStageY(y + minY) - anchorAt.y });
    if (!spots.length) return false;
    // Shuffled, so every particle crosses to a random spot: the message condenses out of the swarm.
    for (let i = spots.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    all.forEach((p, i) => {
      const spot = spots[i % spots.length];
      p.tx = spot.x;
      p.ty = spot.y;
    });
    return true;
  };

  // 3. The canvas: laid over the stage, ignoring the pointer, so the page keeps working underneath.
  const stage = document.createElement("canvas");
  stage.setAttribute("aria-hidden", "true");
  document.body.appendChild(stage);
  const ctx = stage.getContext("2d");
  if (!ctx) {
    stage.remove();
    return noop;
  }
  const layout = () => {
    measureStage();
    stage.style.cssText = `position:absolute;left:${stageBox.x}px;top:${stageBox.y}px;width:${stageBox.w}px;height:${stageBox.h}px;pointer-events:none;z-index:45;transition:opacity .35s ease`;
    // Capped: past 1.5x the extra sharpness on tiny squares isn't visible, but the cost is.
    const dpr = Math.min(window.devicePixelRatio || 1, modest ? 1 : 1.5);
    stage.width = stageBox.w * dpr;
    stage.height = stageBox.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  layout();

  // 4. State and input. The pointer is kept in viewport pixels and turned into stage pixels each frame, so the
  // swarm stays under it while the page scrolls.
  const pointer = { x: -9999, y: -9999, down: false };
  // The last few pointer positions, to tell how fast it was going when it let go.
  const trail: { t: number; x: number; y: number }[] = [];
  let lastKick = performance.now();
  // The last time the reader played (pressed, or held the magnet): moving the mouse around doesn't count.
  let lastPlay = performance.now();
  // The magnet: whether it was held last frame, and where it pulled (stage pixels).
  let magnetHeld = false;
  let magnetAt = { x: 0, y: 0 };
  const capacity = Math.max(1, Math.round(total * (magnet?.capacity ?? 1)));
  // Until when a hit keeps the magnet from picking anything up, and the load it last reported.
  let stunUntil = 0;
  let reportedLoad = 0;
  let stuckCount = 0;
  let looseCount = 0;
  // "play" is the normal state; "charge" is the beat at 100% before the win; "message" is the win itself.
  let mode: "play" | "charge" | "message" = "play";
  let modeSince = 0;
  let finished = !game;
  let gone = 0;
  // Particles that have started spiralling in: the score. It leads `gone` by one spiral.
  let entered = 0;
  let reported = -1;
  /** One release aimed at the portal (a drop or a throw), scored once everything in it has landed. */
  type Batch = { caught: number; left: number; air: number; hit: boolean };
  const batches = new Map<number, Batch>();
  let nextBatch = 1;
  /** Shockwaves: from the portal at the win, small ones where a click breaks the text. */
  let rings: { at: number; x: number; y: number; reach: number; ms: number; colour?: string }[] = [];
  let flashAt = 0;
  let awaySince = 0;
  // Read from the page once per frame (in the loop), used by the pointer handlers too.
  let circle: Circle | null = null;
  let near = false;

  const glow = portal?.querySelector<HTMLElement>("[data-glow]");
  /** Scale keyframes on the portal; its glow, if it has one, fades with it (opacity only: cheap). */
  const pulse = (scale: number[], glowFrames: number[], duration: number, easing = "cubic-bezier(0.22, 1, 0.36, 1)") => {
    portal?.animate(scale.map((s) => ({ scale: s })), { duration, easing });
    glow?.animate(glowFrames.map((o) => ({ opacity: o })), { duration, easing });
  };
  const insideCircle = (x: number, y: number) => !!circle && Math.hypot(x - circle.x, y - circle.y) < circle.r;
  const setNear = (value: boolean) => {
    if (value === near) return;
    near = value;
    portal?.toggleAttribute("data-near", value);
  };
  /** Gathering is allowed during play; once a game is over the particles are on their way home. */
  const canGather = () => mode === "play" && (!game || !finished);

  /** A thrown particle stops counting as in flight. */
  const land = (p: Particle) => {
    if (!p.flying) return;
    p.flying = 0;
    const batch = batches.get(p.batch);
    if (batch) batch.air--;
  };
  /** Sends a particle into the portal from time `at` (ms), as part of batch `id`. */
  const catchInto = (p: Particle, id: number, at: number) => {
    land(p);
    const batch = batches.get(id);
    if (batch) {
      batch.caught++;
      batch.left++;
    }
    p.batch = id;
    p.inAt = at;
    p.r0 = -1;
  };
  const newBatch = () => {
    const id = nextBatch++;
    batches.set(id, { caught: 0, left: 0, air: 0, hit: false });
    return id;
  };

  const blast = (cx: number, cy: number, power: number) => {
    for (const p of all) {
      if (p.gone || p.pinned) continue;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      // Strong near the blast, still felt across the whole text, each particle a little different.
      const force = power * Math.exp(-dist / 600) * (0.6 + Math.random() * 0.8);
      // Part of the push goes sideways, all one way round, so the burst spins out like a galaxy.
      p.vx += (dx / dist - (dy / dist) * 0.45) * force + (Math.random() - 0.5) * 3;
      p.vy += (dy / dist + (dx / dist) * 0.45) * force + (Math.random() - 0.5) * 3 - 1.5;
    }
    lastKick = performance.now();
  };

  const chipRadius = boxes[0].size * CHIP_SIZE;
  /** Breaks off the pixels of the text around a point (stage pixels) in a small blast, and kicks loose ones near it. */
  const chip = (cx: number, cy: number) => {
    const now = performance.now();
    for (const p of all) {
      if (p.gone || p.inAt) continue;
      const dx = p.x - cx;
      const dy = p.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const broken = p.pinned;
      if (d > chipRadius * (broken ? 1 : 2)) continue;
      p.pinned = false;
      // Hardest at the middle of the click, each one a little different, and a little upward.
      const force = (broken ? 16 : 7) * (1 - d / (chipRadius * 2.2)) * (0.6 + Math.random() * 0.8);
      p.vx += (dx / d) * force + (Math.random() - 0.5) * 2;
      p.vy += (dy / d) * force + (Math.random() - 0.5) * 2 - 2;
    }
    rings.push({ at: now, x: cx, y: cy, reach: chipRadius * 1.8, ms: 450 });
    lastPlay = lastKick = now;
  };

  /** The magnet is let go: over the portal what it carries goes in, anywhere else it falls loose. */
  const releaseMagnet = (at: { x: number; y: number }, now: number) => {
    const carried = all.filter((p) => p.stuck);
    if (!carried.length) return;
    const drop = game && !finished && mode === "play" && insideCircle(at.x, at.y);
    const id = drop ? newBatch() : 0;
    const spread = 150 + DROP_SPREAD_MS * (carried.length / total);
    for (const p of carried) {
      p.stuck = false;
      if (drop) catchInto(p, id, now + Math.random() * spread);
    }
    lastKick = now;
  };

  /** How fast (pixels per frame) the pointer was going over its last 100ms; zero if it had stopped. */
  const throwSpeed = (now: number) => {
    const last = trail[trail.length - 1];
    const first = trail.find((s) => now - s.t < 100);
    if (!last || !first || first === last || now - last.t > 80) return { x: 0, y: 0 };
    const frames = (last.t - first.t) / 16.67;
    const x = (last.x - first.x) / frames;
    const y = (last.y - first.y) / frames;
    const cap = Math.min(1, MAX_THROW / (Math.hypot(x, y) || 1));
    return { x: x * cap, y: y * cap };
  };

  const onMove = (e: PointerEvent) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    trail.push({ t: performance.now(), x: e.clientX, y: e.clientY });
    if (trail.length > 8) trail.shift();
  };
  const onDown = (e: PointerEvent) => {
    onMove(e);
    lastPlay = performance.now();
    // Pressing on something draggable (the magnet) isn't a click on the text.
    const onDraggable = e.target instanceof Element && !!e.target.closest("[data-draggable]");
    if (partial && !onDraggable && mode === "play") {
      // A click while the text rebuilds starts the game again.
      if (game && finished) {
        finished = false;
        reported = -1;
      }
      const at = local(e.clientX, e.clientY);
      chip(at.x, at.y);
    }
    if (!magnet) pointer.down = true;
  };
  const onUp = (e: PointerEvent) => {
    if (!pointer.down) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.down = false;
    setNear(false);
    const now = performance.now();
    lastPlay = now;
    lastKick = now;
    if (!canGather()) return;
    const at = local(e.clientX, e.clientY);
    const v = throwSpeed(now);
    // Separate scores: the drop as soon as it is in, the throw once all of it has landed.
    const dropId = newBatch();
    const throwId = newBatch();
    const thrown = batches.get(throwId)!;
    // Let go over the portal: what was carried there goes in. Anywhere else the swarm is thrown the way the
    // pointer was going (from wherever it is: on a quick flick it trails behind), and whatever flies into the
    // portal goes in too.
    const drop = game && circle && insideCircle(at.x, at.y) ? circle : null;
    const reach = drop ? drop.r * (game?.catchRadius ?? 2.2) : 0;
    const dropped: Particle[] = [];
    for (const p of all) {
      if (p.gone || p.inAt) continue;
      if (drop && Math.hypot(p.x - drop.x, p.y - drop.y) < reach) {
        dropped.push(p);
      } else {
        // Keeping a little of its swirl, so the swarm spreads a bit in flight.
        land(p);
        p.vx = v.x * (0.85 + Math.random() * 0.3) + p.vx * 0.15;
        p.vy = v.y * (0.85 + Math.random() * 0.3) + p.vy * 0.15;
        if (game) {
          p.batch = throwId;
          p.flying = now;
          thrown.air++;
        }
      }
    }
    // A drop goes in over a moment, longer the more it holds, so the progress can be seen counting up.
    const spread = 150 + DROP_SPREAD_MS * (dropped.length / total);
    for (const p of dropped) catchInto(p, dropId, now + Math.random() * spread);
  };
  const onLeave = () => {
    pointer.x = pointer.y = -9999;
    pointer.down = false;
    setNear(false);
  };
  // Pressing and dragging would otherwise select the text underneath, or drag a link or image.
  const block = (e: Event) => e.preventDefault();
  getSelection()?.removeAllRanges();
  addEventListener("selectstart", block);
  addEventListener("dragstart", block);
  addEventListener("pointermove", onMove, { passive: true });
  addEventListener("pointerdown", onDown, { passive: true });
  addEventListener("pointerup", onUp, { passive: true });
  addEventListener("pointercancel", onLeave, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  addEventListener("resize", layout);

  /** Everything is in: collapse, flash, shockwaves, then the particles erupt and spell the message. */
  const win = (now: number) => {
    if (!circle || !placeMessage()) return finish();
    finished = true;
    game?.onEnd?.();
    mode = "message";
    modeSince = now;
    flashAt = now;
    batches.clear();
    const reach = Math.max(stageBox.w, stageBox.h) * 0.9;
    for (let i = 0; i < 3; i++) rings.push({ at: now + i * 160, x: circle.x, y: circle.y, reach, ms: RING_MS });
    pulse([0.6, 1.6, 1], [1, 1, 0], 1100);
    for (const p of all) {
      p.gone = p.pinned = p.stuck = false;
      p.inAt = p.flying = p.k = 0;
      p.x = circle.x + (Math.random() - 0.5) * 8;
      p.y = circle.y + (Math.random() - 0.5) * 8;
      p.vx = p.vy = 0;
    }
    gone = entered = 0;
    blast(circle.x, circle.y, 34);
    onWin?.();
  };

  const start = local(origin.x, origin.y);
  if (partial) chip(start.x, start.y);
  else blast(start.x, start.y, 34);

  // 5. The loop.
  let frame = 0;
  let last = performance.now();
  let homeSince = 0;
  let settled = false;
  let airborne = 0;
  // The areas painted lately: fading their union (instead of the whole stage) never leaves a mark.
  const painted: (Box & { t: number })[] = [{ x0: 0, y0: 0, x1: stageBox.w, y1: stageBox.h, t: performance.now() }];
  // Frames (in 60ths of a second) not faded yet. On a fast screen the fade waits for a whole one: fading by a tiny
  // amount every frame never quite clears the canvas (its 8-bit rounding leaves a dark residue).
  let unfaded = 0;
  // Where the text was last frame, and when anything last moved: once everything rests the canvas already shows
  // the right picture, so the loop stops repainting it (debris left lying around costs nothing).
  let lastAnchor = { x: NaN, y: NaN, scale: NaN };
  let lastMotion = performance.now();

  /** Draws a frame: fades the trails, then the particles, then the effects. Positions are in stage pixels. */
  const paint = (now: number, dt: number, arriving: boolean, forming: number, x0: number, y0: number, x1: number, y1: number, flash: number) => {
    const { w, h } = stageBox;
    // Fade only where something was painted recently: the particles, the rings, everything during the flash.
    for (const ring of rings) {
      x0 = Math.min(x0, ring.x - ring.reach - 8);
      y0 = Math.min(y0, ring.y - ring.reach - 8);
      x1 = Math.max(x1, ring.x + ring.reach + 8);
      y1 = Math.max(y1, ring.y + ring.reach + 8);
    }
    painted.push(flash > 0 ? { x0: 0, y0: 0, x1: w, y1: h, t: now } : { x0: x0 - 8, y0: y0 - 8, x1: x1 + size + 8, y1: y1 + size + 8, t: now });
    while (painted[0].t < now - TRAIL_MS) painted.shift();
    const area = painted.reduce(
      (u, b) => ({ x0: Math.min(u.x0, b.x0), y0: Math.min(u.y0, b.y0), x1: Math.max(u.x1, b.x1), y1: Math.max(u.y1, b.y1) }),
      { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity },
    );
    const fx0 = Math.max(0, area.x0);
    const fy0 = Math.max(0, area.y0);
    const fx1 = Math.min(w, area.x1);
    const fy1 = Math.min(h, area.y1);
    // Trails: fade the last frames a little instead of clearing them, then draw on top.
    unfaded += dt;
    const clear = arriving || mode === "message";
    if ((unfaded >= 1 || clear) && fx1 > fx0 && fy1 > fy0) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0,0,0,${clear ? 1 : 1 - 0.62 ** unfaded})`;
      ctx.fillRect(fx0, fy0, fx1 - fx0, fy1 - fy0);
      ctx.globalCompositeOperation = "source-over";
      unfaded = 0;
    }

    // While the message holds, a gentle wave runs through it and a few particles glint.
    const holding = mode === "message" && forming > 900;
    // The text still standing, in its letters' colour; then everything loose, colour by colour.
    let current = -1;
    for (const p of all) {
      if (!p.pinned) continue;
      if (p.lc !== current) {
        current = p.lc;
        ctx.fillStyle = palette[current];
      }
      ctx.fillRect(p.x, p.y, size, size);
    }
    current = -1;
    for (const p of all) {
      if (p.gone || p.pinned) continue;
      if (p.c !== current) {
        current = p.c;
        ctx.fillStyle = palette[current];
      }
      // Shrinking as they spiral in.
      const s = p.k ? Math.max(1, size * (1 - p.k * 0.7)) : size;
      const wave = holding ? Math.sin(now / 160 - p.tx / 45) * 2 : 0;
      ctx.fillRect(p.x, p.y + wave, s, s);
    }
    if (holding) {
      ctx.fillStyle = "#fff";
      for (let i = 0; i < (total / 160) * Math.min(dt, 1); i++) {
        const p = all[(Math.random() * total) | 0];
        ctx.fillRect(p.x - 1, p.y - 1, size + 2, size + 2);
      }
    }

    // Effects: the soft flash of the win, and the shockwaves.
    if (flash > 0) {
      ctx.globalAlpha = flash * 0.18;
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h);
    }
    for (const ring of rings) {
      const age = (now - ring.at) / ring.ms;
      if (age < 0) continue;
      ctx.strokeStyle = ring.colour ?? accent;
      ctx.globalAlpha = (1 - age) * 0.8;
      ctx.lineWidth = 4 * (1 - age) + 1;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.reach * (0.06 + (1 - Math.pow(1 - age, 3)) * 0.94), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const tick = (now: number) => {
    // Time since the last frame, in 60ths of a second. Every speed, pull and friction is scaled by it, so the
    // motion is the same on a 60Hz screen and a 144Hz one.
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;
    const drift = 0.955 ** dt;
    const drag = 0.87 ** dt;
    const settle = 0.8 ** dt;
    const { w, h } = stageBox;

    // Scrolled out of view: end at once, the text is simply back.
    const visible = stageBox.y < scrollY + innerHeight && stageBox.y + h > scrollY;
    awaySince = visible ? 0 : awaySince || now;
    if (awaySince && now - awaySince > AWAY_MS) {
      if (!finished) game?.onEnd?.();
      settled = true;
      onSettled();
      stop();
      return;
    }

    // Everything read from the page this frame, in one go.
    const a = anchor.getBoundingClientRect();
    const at = local(a.left, a.top);
    const scale = anchorStart.width ? a.width / anchorStart.width : 1;
    if (portal) {
      const r = portal.getBoundingClientRect();
      const c = local(r.left + r.width / 2, r.top + r.height / 2);
      circle = { x: c.x, y: c.y, r: r.width / 2 };
    }
    const ptr = local(pointer.x, pointer.y);
    // The top wall: the stage's top, or lower while something fixed covers it.
    const top = topCover ? Math.max(0, scrollY + topCover() - stageBox.y) : 0;
    const playing = !finished && mode === "play";
    const m = magnet?.read();
    const pull = m?.held && canGather() ? local(m.x, m.y) : null;
    if (magnetHeld && !pull) releaseMagnet(magnetAt, now);
    magnetHeld = !!pull;
    if (pull) {
      magnetAt = pull;
      lastPlay = now;
    }
    const carrying = !!pull && stuckCount > 0;
    const hazards =
      game?.hazards && playing && (pointer.down || airborne > 0 || carrying)
        ? game.hazards().map((hz) => ({ ...local(hz.x, hz.y), r: hz.r }))
        : null;
    setNear(
      !!game &&
        playing &&
        ((pointer.down && insideCircle(ptr.x, ptr.y)) || (!!pull && stuckCount > 0 && insideCircle(pull.x, pull.y))),
    );

    // Releases whose particles have all landed are scored.
    for (const [id, batch] of batches) {
      if (batch.air > 0 || batch.left > 0) continue;
      batches.delete(id);
      if (batch.caught && playing) game?.onDrop?.(batch.caught);
    }
    if (game && playing) {
      if (gone === total) {
        if (message) {
          // The full ring holds for a beat while the portal swells, then it blows.
          mode = "charge";
          modeSince = now;
          pulse([1, 1.18], [0, 1], CHARGE_MS, "ease-in");
        } else {
          game.onClear?.();
          finish();
        }
      } else if (message && !batches.size && looseCount && gone >= total * VACUUM_AT) {
        // Nearly all in: the portal pulls in the loose stragglers itself (text still standing has to be broken).
        const id = newBatch();
        for (const p of all) {
          if (p.gone || p.inAt || p.pinned) continue;
          p.stuck = false;
          catchInto(p, id, now + Math.random() * 500);
        }
      } else if (game.idleMs && !pointer.down && !magnetHeld && !batches.size) {
        // Nobody playing: the text rebuilds, sooner while nothing is in the portal.
        const wait = gone > 0 ? game.idleMs : Math.min(game.idleMs, QUIET_MS);
        if (now - lastPlay > wait) finish();
      }
    }
    if (mode === "charge" && now - modeSince > CHARGE_MS) win(now);
    if (mode === "message" && now - modeSince > MESSAGE_MS) {
      mode = "play";
      lastKick = now - FREE_MS + 200;
    }
    // Hazards: the carried swarm blows apart if it touches one.
    if (hazards && pointer.down) {
      const index = hazards.findIndex((hz) => Math.hypot(hz.x - ptr.x, hz.y - ptr.y) < hz.r + 36);
      if (index >= 0) {
        pointer.down = false;
        setNear(false);
        blast(hazards[index].x, hazards[index].y, 22);
        game?.onHit?.(index);
      }
    }
    // ...and the magnet's swarm too: it scatters away from the hazard, and the magnet is stunned for a moment.
    if (hazards && pull && carrying && now >= stunUntil) {
      const index = hazards.findIndex((hz) => Math.hypot(hz.x - pull.x, hz.y - pull.y) < hz.r + MAGNET_HIT);
      if (index >= 0) {
        const hz = hazards[index];
        stunUntil = now + STUN_MS;
        for (const p of all) {
          if (!p.stuck) continue;
          p.stuck = false;
          const dx = p.x - hz.x;
          const dy = p.y - hz.y;
          const d = Math.hypot(dx, dy) || 1;
          const force = 9 + Math.random() * 9;
          p.vx = (dx / d) * force + (Math.random() - 0.5) * 4;
          p.vy = (dy / d) * force + (Math.random() - 0.5) * 4;
        }
        rings.push({ at: now, x: hz.x, y: hz.y, reach: 90, ms: 450, colour: "#ff5a5a" });
        setNear(false);
        game?.onHit?.(index);
      }
    }

    const gathering = pointer.down && canGather();
    const forming = mode === "message" && now - modeSince > 260 ? now - modeSince - 260 : -1;
    const returning = finished && mode === "play" && !gathering && now - lastKick > FREE_MS;
    const sinceReturn = now - lastKick - FREE_MS;
    let worst = 0;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    // How many more the magnet can pick up this frame: none while stunned or full.
    const room = pull && now >= stunUntil ? capacity - stuckCount : 0;
    let picked = 0;
    airborne = stuckCount = looseCount = 0;
    let moving = at.x !== lastAnchor.x || at.y !== lastAnchor.y || scale !== lastAnchor.scale;
    lastAnchor = { x: at.x, y: at.y, scale };

    for (const p of all) {
      if (p.gone) continue;
      if (p.pinned) {
        // Still part of the text: it stays put, moving only with it.
        p.x = at.x + p.hx * scale;
        p.y = at.y + p.hy * scale;
      } else if (p.inAt && circle && now >= p.inAt) {
        // Into the portal along a fixed spiral that always ends in its centre, speeding up on the way.
        if (p.r0 < 0) {
          entered++;
          p.r0 = Math.hypot(p.x - circle.x, p.y - circle.y);
          p.a0 = Math.atan2(p.y - circle.y, p.x - circle.x);
        }
        const t = Math.min(1, (now - p.inAt) / Math.min(1400, SPIRAL_MS + p.r0 * 0.6));
        if (t >= 1) {
          p.gone = true;
          p.inAt = 0;
          p.k = 0;
          gone++;
          const batch = batches.get(p.batch);
          if (batch) batch.left--;
          continue;
        }
        moving = true;
        p.k = t * t;
        const angle = p.a0 + p.k * SPIN;
        p.x = circle.x + Math.cos(angle) * p.r0 * (1 - p.k);
        p.y = circle.y + Math.sin(angle) * p.r0 * (1 - p.k);
        p.vx = p.vy = 0;
      } else {
        const d2 = pull ? (p.x - pull.x) ** 2 + (p.y - pull.y) ** 2 : Infinity;
        // Whipped off: it keeps the speed it had, and flies.
        if (p.stuck && d2 > SPILL ** 2) p.stuck = false;
        if (p.inAt && circle) {
          // Waiting its turn to go in: it circles the portal's centre.
          swirl(p, circle.x, circle.y, dt, drag);
        } else if (forming > p.wait * 0.6) {
          const k = Math.min(0.1, 0.014 + (forming - p.wait * 0.6) / 8000);
          p.vx = (p.vx + (at.x + p.tx * scale - p.x) * k * dt) * settle;
          p.vy = (p.vy + (at.y + p.ty * scale - p.y) * k * dt) * settle;
        } else if (returning && sinceReturn > p.wait) {
          const k = Math.min(0.09, 0.012 + (sinceReturn - p.wait) / 9000);
          p.vx = (p.vx + (at.x + p.hx * scale - p.x) * k * dt) * settle;
          p.vy = (p.vy + (at.y + p.hy * scale - p.y) * k * dt) * settle;
        } else if (pull && (p.stuck || (picked < room && d2 < MAGNET_REACH ** 2))) {
          // Picked up by the magnet: it stays with it until let go.
          if (!p.stuck) picked++;
          p.stuck = true;
          stuckCount++;
          swirl(p, pull.x, pull.y, dt, drag);
        } else if (gathering) {
          land(p);
          swirl(p, ptr.x, ptr.y, dt, drag);
        } else {
          // Loose: they drift and slow down. Burst out of whole text they float up a little; broken pieces stay
          // where they land, where they can be found again.
          p.vx *= drift;
          p.vy = p.vy * drift - (partial ? 0 : 0.02 * dt);
          if (p.flying) {
            if (now - p.flying > THROW_MS || p.vx * p.vx + p.vy * p.vy < 2.25) land(p);
            else if (circle && Math.hypot(p.x - circle.x, p.y - circle.y) < circle.r) catchInto(p, p.batch, now);
            else if (hazards) deflect(p, hazards);
            if (p.flying) airborne++;
          }
        }
        if (!p.inAt) looseCount++;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // Walls while loose: a particle that leaves the stage can't be gathered again.
        if (!returning && forming < 0) {
          if (p.x < 0 || p.x > w - size) {
            p.x = Math.min(Math.max(p.x, 0), w - size);
            p.vx *= -0.5;
          }
          if (p.y < top || p.y > h - size) {
            p.y = Math.min(Math.max(p.y, top), h - size);
            p.vy *= -0.5;
          }
        }
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.03) moving = true;
      }
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
      if (returning) worst = Math.max(worst, Math.abs(at.x + p.hx * scale - p.x) + Math.abs(at.y + p.hy * scale - p.y));
    }

    if (stuckCount !== reportedLoad) {
      reportedLoad = stuckCount;
      magnet?.onLoad?.(stuckCount, capacity);
    }
    // The score as it happens, so a progress display can count up while the portal swallows.
    if (game && !finished && entered !== reported) {
      reported = entered;
      game.onScore(entered, total);
    }

    rings = rings.filter((ring) => now - ring.at < ring.ms);
    const flash = flashAt > 0 ? 1 - (now - flashAt) / 380 : 0;
    if (moving || rings.length || flash > 0 || mode !== "play") lastMotion = now;
    // Asleep once the trails have faded with nothing moving: the canvas already shows the right picture.
    if (now - lastMotion < TRAIL_MS + 50) paint(now, dt, returning && worst < 6, forming, x0, y0, x1, y1, flash);

    // Home: hand back to the real text, which fades in under the fading particles.
    if (returning && worst < 1.2) homeSince ||= now;
    else homeSince = 0;
    if (!settled && homeSince && now - homeSince > 80) {
      settled = true;
      onSettled();
      stage.style.opacity = "0";
      setTimeout(stop, 380);
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  /**
   * A tight swirling ball around a point: a strong pull in, a gentle swirl around. Far-off particles are pulled
   * harder, so the whole swarm keeps up with the pointer instead of trailing behind it.
   */
  function swirl(p: Particle, x: number, y: number, dt: number, drag: number) {
    const dx = x - p.x;
    const dy = y - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const pull = Math.min(6, 2600 / (d * d + 600) + 1.3 + d * 0.006);
    const spin = 0.2 + p.o * 0.6;
    p.vx = (p.vx + ((dx / d) * pull - (dy / d) * pull * spin) * dt) * drag;
    p.vy = (p.vy + ((dy / d) * pull + (dx / d) * pull * spin) * dt) * drag;
  }

  /** A thrown particle that hits a hazard bounces off it and no longer counts; the first hit of a throw is reported. */
  function deflect(p: Particle, hazards: Circle[]) {
    for (const [index, hz] of hazards.entries()) {
      const dx = p.x - hz.x;
      const dy = p.y - hz.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > hz.r + 4) continue;
      const kick = 8 + Math.random() * 6;
      p.vx = (dx / d) * kick;
      p.vy = (dy / d) * kick;
      const batch = batches.get(p.batch);
      land(p);
      if (batch && !batch.hit) {
        batch.hit = true;
        game?.onHit?.(index);
      }
      return;
    }
  }

  function stop() {
    cancelAnimationFrame(frame);
    removeEventListener("selectstart", block);
    removeEventListener("dragstart", block);
    removeEventListener("pointermove", onMove);
    removeEventListener("pointerdown", onDown);
    removeEventListener("pointerup", onUp);
    removeEventListener("pointercancel", onLeave);
    document.documentElement.removeEventListener("pointerleave", onLeave);
    removeEventListener("resize", layout);
    portal?.removeAttribute("data-near");
    if (reportedLoad) magnet?.onLoad?.(0, capacity);
    stage.remove();
  }

  /** Ends a game: everything swallowed streams back out of the portal and the text rebuilds. */
  function finish() {
    if (finished) return;
    finished = true;
    game?.onEnd?.();
    pointer.down = false;
    mode = "play";
    setNear(false);
    batches.clear();
    for (const p of all) {
      p.stuck = false;
      p.inAt = p.flying = p.k = 0;
      if (!p.gone) continue;
      p.gone = false;
      if (circle) {
        p.x = circle.x + (Math.random() - 0.5) * 10;
        p.y = circle.y + (Math.random() - 0.5) * 10;
        p.vx = p.vy = 0;
      }
    }
    gone = entered = 0;
    if (circle) blast(circle.x, circle.y, 14);
    lastKick = performance.now() - FREE_MS + 300;
  }

  return { stop, finish };
}
