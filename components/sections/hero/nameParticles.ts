/**
 * The hero's name as particles, for the Easter egg in it (see useNameEgg.ts).
 *
 * The letters are drawn onto a hidden canvas exactly where they sit on the page, and every few pixels of ink becomes a
 * particle that remembers its home. A canvas laid over the hero then animates them:
 * - clicks break pieces off the letters;
 * - the magnet peels pixels off any letter it passes and wears them along its field lines, like iron filings;
 * - near the portal circle the pixels stream into it and stay there, in orbit. Once it holds enough, it swallows
 *   everything else by itself, collapses, and the pixels come back out as a message;
 * - left alone for a moment, everything streams home and the real text fades back in.
 *
 * Kept cheap: a handful of colours (one fill change each), only the area the particles cover is repainted, and the page
 * layout is read once per frame.
 */

export type Point = { x: number; y: number };

type Particle = Point & {
  vx: number;
  vy: number;
  /** Home, relative to the name's top-left corner. */
  hx: number;
  hy: number;
  /** Its place in the message, relative the same way. */
  tx: number;
  ty: number;
  /** Delay (ms) before it heads home or into the message, so both happen in a sweep. */
  wait: number;
  /** Index into the palette: its own colour once loose, and the colour of its letter while still part of it. */
  c: number;
  lc: number;
  /** 0 to 1, different for each: how loosely it sits in the text, how far out it orbits, how closely it follows. */
  o: number;
  /** Its spot on the magnet's field lines: along the line between the poles (-1 to 1), and out from it (0 to 1). */
  px: number;
  fx: number;
  fy: number;
  /**
   * "text": still part of a letter. "loose": broken off. "held": on the magnet. "falling": spiralling into the
   * portal. "inside": in orbit there.
   */
  state: "text" | "loose" | "held" | "falling" | "inside";
  /** When (ms) the portal takes it, once it is swallowing everything. */
  due: number;
  /** The fall: when it started, and from what distance and angle. After it, `angle` is where it is in its orbit. */
  fellAt: number;
  distance: number;
  angle: number;
};

type Box = { x0: number; y0: number; x1: number; y1: number };
type Ring = Point & { at: number; reach: number; ms: number };

type Options = {
  /** The area the particles live in. The canvas covers it, and every position is in pixels from its top-left corner. */
  stage: HTMLElement;
  letters: HTMLElement[];
  /** The round element that swallows them. An optional child with data-glow is faded in as it reacts. */
  portal: HTMLElement;
  /** What the particles spell when they come back out of the portal. */
  message: string;
  /** How much of the top of the screen is covered (px), by a fixed navbar say: the particles stay below it. */
  topCover: number;
  /** Where the magnet pulls (in stage pixels), read every frame. Null while there is none. */
  magnet: () => Point | null;
  /** The portal swallowed everything and the message starts to form. */
  onWin: () => void;
  /** The particles are home (or the hero has scrolled away) and the real text should show again. */
  onSettled: () => void;
};

export type NameParticles = {
  /** Breaks a piece off at a point on the screen; without one (a key press), off a random letter. */
  breakAt: (point: Point | null) => void;
  stop: () => void;
};

/** Above this many particles the sampling gets coarser, to keep every frame cheap. */
const MAX_PARTICLES = 6000;
/** On modest hardware (few cores or little memory) only this share of them, on a canvas at 1x resolution. */
const MODEST_SHARE = 0.55;
/** Share of particles in the accent colour and in coral, instead of the text colour. */
const ACCENT_SHARE = 0.24;
const CORAL_SHARE = 0.06;
/** A click breaks off the pixels within this share of the font size. */
const CHIP_SIZE = 0.55;
/** The magnet peels letters within this share of the font size, and picks loose pixels up from further away (px). */
const PEEL_SIZE = 0.62;
const MAGNET_REACH = 190;
/** Half the distance between the magnet's poles (px), as drawn in Magnet.tsx. */
const POLE = 21;
const FIELD_LINES = 7;
/** Once this share is in, the portal swallows the rest by itself: chasing the last few pixels is no fun. */
const ENOUGH = 0.55;
/** Everything on the magnet streams into the portal over about this many frames. */
const FEED_FRAMES = 40;
/** How far round (radians) a particle turns on its way in. */
const SPIN = 3;
/** The beat before the message: the orbits collapse while the portal swells. */
const CHARGE_MS = 700;
/** How long the message holds once it has formed. */
const MESSAGE_MS = 4200;
/** Left alone this long (ms), the name rebuilds: sooner while nothing has been collected yet. */
const QUIET_MS = 4500;
const QUIET_COLLECTED_MS = 9000;
const RING_MS = 1400;
/** A trail takes about this long (ms) to fade out completely. */
const TRAIL_MS = 280;
/** Out of view for this long (ms) and it ends. */
const AWAY_MS = 250;

const shuffle = <T>(list: T[]) => {
  for (let i = list.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [list[i], list[j]] = [list[j], list[i]];
  }
};

/** Where every letter's ink is, in screen pixels, with the font it is set in. */
function measureLetters(letters: HTMLElement[]) {
  return letters.map((el) => {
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
}

/** A random spot on the magnet's field lines: loops that leave one pole and curve round to the other. */
function fieldSpot() {
  // Longer lines hold more pixels.
  const line = Math.ceil(Math.sqrt(Math.random()) * FIELD_LINES) / FIELD_LINES;
  const turn = Math.random() * Math.PI;
  const out = Math.sin(turn);
  return { px: Math.cos(turn), fx: Math.cos(turn) * out * line * 0.95, fy: out * line * 1.15 };
}

/** Starts the particles, still in the shape of the text. Null when there is no canvas to draw on. */
export function startNameParticles(options: Options): NameParticles | null {
  const { stage, letters, portal, message, topCover, magnet, onWin, onSettled } = options;
  const name = letters[0].closest("h1") ?? letters[0];
  const css = getComputedStyle(stage);
  const accent = css.getPropertyValue("--accent").trim();
  const coral = css.getPropertyValue("--coral").trim();

  // 1. The letters, drawn at the size they have on screen.
  const boxes = measureLetters(letters);
  const pad = 40;
  const minX = Math.min(...boxes.map((b) => b.left)) - pad;
  const minY = Math.min(...boxes.map((b) => b.top)) - pad;
  const width = Math.ceil(Math.max(...boxes.map((b) => b.right)) - minX + pad);
  const height = Math.ceil(Math.max(...boxes.map((b) => b.bottom)) - minY + pad);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const ink = document.createElement("canvas");
  ink.width = width;
  ink.height = height;
  const inkCtx = ink.getContext("2d", { willReadFrequently: true });
  if (!ctx || !inkCtx) return null;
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

  // 2. The particles. Few colours means few fill changes per frame.
  const palette = [accent, coral];
  const letterColour = boxes.map((b) => {
    const at = palette.indexOf(b.color);
    return at >= 0 ? at : palette.push(b.color) - 1;
  });
  const colour = (own: number) => {
    const roll = Math.random();
    return roll < CORAL_SHARE ? 1 : roll < CORAL_SHARE + ACCENT_SHARE ? 0 : own;
  };
  const stageStart = stage.getBoundingClientRect();
  const nameStart = name.getBoundingClientRect();
  const all: Particle[] = [];
  for (let y = 0; y < height; y += gap) {
    for (let x = 0; x < width; x += gap) {
      if (pixels[(y * width + x) * 4 + 3] <= 128) continue;
      const screenX = x + minX;
      const screenY = y + minY;
      const owner = Math.max(0, boxes.findIndex((b) => screenX >= b.left && screenX < b.right && screenY < b.bottom));
      all.push({
        x: screenX - stageStart.left,
        y: screenY - stageStart.top,
        vx: 0,
        vy: 0,
        hx: screenX - nameStart.left,
        hy: screenY - nameStart.top,
        tx: 0,
        ty: 0,
        wait: ((x / width) * 420 + Math.random() * 140) | 0,
        c: colour(letterColour[owner]),
        lc: letterColour[owner],
        o: Math.random(),
        ...fieldSpot(),
        state: "text",
        due: 0,
        fellAt: 0,
        distance: 0,
        angle: 0,
      });
    }
  }
  // Drawn in colour order, so the fill changes once per colour.
  all.sort((a, b) => a.c - b.c);
  const size = Math.max(2, gap - 0.5);
  const total = all.length;

  /** The message, drawn in the same box and typeface as the name (shrunk to fit), as targets for the particles. */
  const placeMessage = () => {
    const { size: fontSize, weight, family } = boxes[0];
    inkCtx.clearRect(0, 0, width, height);
    inkCtx.font = `${weight} ${fontSize}px ${family}`;
    const fit = Math.min(1, (width - pad * 2) / inkCtx.measureText(message).width);
    inkCtx.font = `${weight} ${fontSize * fit}px ${family}`;
    inkCtx.textAlign = "center";
    inkCtx.textBaseline = "middle";
    inkCtx.fillText(message, width / 2, height / 2);
    const data = inkCtx.getImageData(0, 0, width, height).data;
    const spots: Point[] = [];
    for (let y = 0; y < height; y += gap)
      for (let x = 0; x < width; x += gap)
        if (data[(y * width + x) * 4 + 3] > 128) spots.push({ x: x + minX - nameStart.left, y: y + minY - nameStart.top });
    // Shuffled, so every particle crosses to a random spot: the message condenses out of the swarm.
    shuffle(spots);
    all.forEach((p, i) => {
      const spot = spots[i % spots.length];
      p.tx = spot.x;
      p.ty = spot.y;
    });
  };

  // 3. The canvas, laid over the stage. It ignores the pointer, so the page keeps working underneath.
  canvas.setAttribute("aria-hidden", "true");
  canvas.className = "pointer-events-none absolute inset-0 z-[45] size-full transition-opacity duration-300";
  stage.append(canvas);
  const view = { w: 0, h: 0 };
  const layout = () => {
    view.w = stage.clientWidth;
    view.h = stage.clientHeight;
    // Capped: past 1.5x the extra sharpness on tiny squares isn't visible, but the cost is.
    const dpr = Math.min(devicePixelRatio || 1, modest ? 1 : 1.5);
    canvas.width = view.w * dpr;
    canvas.height = view.h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  layout();
  addEventListener("resize", layout);

  // 4. State. "swallow" is the portal taking everything that's left, "charge" the beat before it blows, "message" the
  // message, and "home" everything on its way back.
  let mode: "play" | "swallow" | "charge" | "message" | "home" = "play";
  let modeSince = 0;
  const start = performance.now();
  // The last time the reader did something: broke a piece off, or moved the magnet.
  let lastPlay = start;
  let magnetWas: Point | null = null;
  // Falling into the portal or in it already, and held by the magnet, as counted last frame.
  let taken = 0;
  let held = 0;
  let near = false;
  let rings: Ring[] = [];
  let flashAt = 0;
  let awaySince = 0;
  // Read from the page once per frame, used by breakAt and the effects too.
  let circle = { x: 0, y: 0, r: 1 };

  const glow = portal.querySelector<HTMLElement>("[data-glow]");
  /** Scale keyframes on the portal; its glow, if it has one, fades with it (opacity only: cheap). */
  const pulse = (scale: number[], glowFrames: number[], duration: number, easing = "cubic-bezier(0.22, 1, 0.36, 1)") => {
    portal.animate(scale.map((s) => ({ scale: s })), { duration, easing });
    glow?.animate(glowFrames.map((o) => ({ opacity: o })), { duration, easing });
  };
  const setMode = (next: typeof mode, now: number) => {
    mode = next;
    modeSince = now;
  };

  const blast = (from: Point, power: number) => {
    for (const p of all) {
      const dx = p.x - from.x;
      const dy = p.y - from.y;
      const d = Math.hypot(dx, dy) || 1;
      const force = power * Math.exp(-d / 600) * (0.6 + Math.random() * 0.8);
      // Part of the push goes sideways, all one way round, so the burst spins out like a galaxy.
      p.vx += (dx / d - (dy / d) * 0.45) * force + (Math.random() - 0.5) * 3;
      p.vy += (dy / d + (dx / d) * 0.45) * force + (Math.random() - 0.5) * 3 - 1.5;
    }
  };

  const fall = (p: Particle, now: number) => {
    p.state = "falling";
    p.fellAt = now;
    p.distance = Math.hypot(p.x - circle.x, p.y - circle.y);
    p.angle = Math.atan2(p.y - circle.y, p.x - circle.x);
  };

  /** Enough is in: the portal takes the rest, nearest first, letters and all. */
  const swallow = (now: number) => {
    setMode("swallow", now);
    pulse([1, 1.12, 1.06], [0, 1, 1], 1400);
    for (const p of all) p.due = now + Math.hypot(p.x - circle.x, p.y - circle.y) * 0.9 + Math.random() * 260;
  };

  /** Everything collapsed: a flash, shockwaves, then the particles erupt and spell the message. */
  const win = (now: number) => {
    placeMessage();
    setMode("message", now);
    flashAt = now;
    const reach = Math.max(view.w, view.h) * 0.9;
    for (let i = 0; i < 3; i++) rings.push({ at: now + i * 160, x: circle.x, y: circle.y, reach, ms: RING_MS });
    pulse([0.6, 1.6, 1], [1, 1, 0], 1100);
    for (const p of all) {
      p.state = "loose";
      p.vx = p.vy = 0;
    }
    blast(circle, 34);
    onWin();
  };

  /** Back home. What the portal holds is thrown back out first. */
  const goHome = (now: number) => {
    setMode("home", now);
    for (const p of all) {
      if (p.state === "text") continue;
      if (p.state === "inside" || p.state === "falling") {
        const force = 6 + Math.random() * 10;
        p.vx = Math.cos(p.angle) * force;
        p.vy = Math.sin(p.angle) * force;
      }
      p.state = "loose";
    }
  };

  /** The reader is back while everything was streaming home: what has arrived is text again, the rest is loose. */
  const resume = (now: number) => {
    lastPlay = now;
    if (mode !== "home") return;
    setMode("play", now);
    const at = name.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    for (const p of all)
      if (Math.abs(at.left - box.left + p.hx - p.x) + Math.abs(at.top - box.top + p.hy - p.y) < 3) p.state = "text";
  };

  const chipRadius = boxes[0].size * CHIP_SIZE;
  const breakAt = (point: Point | null) => {
    const now = performance.now();
    resume(now);
    if (mode !== "play") return;
    let x: number;
    let y: number;
    if (point) {
      const box = stage.getBoundingClientRect();
      x = point.x - box.left;
      y = point.y - box.top;
    } else {
      // From the keyboard: a random piece each time, and once enough is broken off the portal takes it.
      const standing = all.filter((p) => p.state === "text");
      if (standing.length < total * (1 - ENOUGH)) return swallow(now);
      ({ x, y } = standing[(Math.random() * standing.length) | 0]);
    }
    for (const p of all) {
      if (p.state !== "text" && p.state !== "loose") continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d = Math.hypot(dx, dy) || 1;
      const broken = p.state === "text";
      if (d > chipRadius * (broken ? 1 : 2)) continue;
      p.state = "loose";
      // Hardest at the middle of the click, each one a little different, and a little upward.
      const force = (broken ? 16 : 7) * (1 - d / (chipRadius * 2.2)) * (0.6 + Math.random() * 0.8);
      p.vx += (dx / d) * force + (Math.random() - 0.5) * 2;
      p.vy += (dy / d) * force + (Math.random() - 0.5) * 2 - 2;
    }
    rings.push({ at: now, x, y, reach: chipRadius * 1.8, ms: 450 });
  };

  // 5. The loop.
  let frame = 0;
  let last = start;
  let homeSince = 0;
  let settled = false;
  // The areas painted lately: fading their union (instead of the whole stage) never leaves a mark.
  const painted: (Box & { t: number })[] = [];
  // Frames (in 60ths of a second) not faded yet. On a fast screen the fade waits for a whole one: fading by a tiny
  // amount every frame never quite clears the canvas (its 8-bit rounding leaves a dark residue).
  let unfaded = 0;
  // Where the text was last frame, and when anything last moved: once everything rests the canvas already shows the
  // right picture, so the loop stops repainting it.
  let nameWas = { x: NaN, y: NaN, scale: NaN };
  let lastMotion = start;

  /** Draws a frame: fades the trails, then the particles in the area `box`, then the effects. */
  const paint = (now: number, dt: number, box: Box, clear: boolean, flash: number) => {
    const { w, h } = view;
    let { x0, y0, x1, y1 } = box;
    for (const ring of rings) {
      x0 = Math.min(x0, ring.x - ring.reach);
      y0 = Math.min(y0, ring.y - ring.reach);
      x1 = Math.max(x1, ring.x + ring.reach);
      y1 = Math.max(y1, ring.y + ring.reach);
    }
    painted.push(flash > 0 ? { x0: 0, y0: 0, x1: w, y1: h, t: now } : { x0: x0 - 8, y0: y0 - 8, x1: x1 + size + 8, y1: y1 + size + 8, t: now });
    while (painted[0].t < now - TRAIL_MS) painted.shift();
    for (const b of painted) {
      x0 = Math.min(x0, b.x0);
      y0 = Math.min(y0, b.y0);
      x1 = Math.max(x1, b.x1);
      y1 = Math.max(y1, b.y1);
    }
    // Trails: fade the last frames a little instead of clearing them, then draw on top.
    unfaded += dt;
    if (unfaded >= 1 || clear) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = `rgba(0,0,0,${clear ? 1 : 1 - 0.62 ** unfaded})`;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.globalCompositeOperation = "source-over";
      unfaded = 0;
    }

    // The text still standing, in its letters' colour; then everything else, colour by colour.
    let current = -1;
    for (const p of all) {
      if (p.state !== "text") continue;
      if (p.lc !== current) ctx.fillStyle = palette[(current = p.lc)];
      ctx.fillRect(p.x, p.y, size, size);
    }
    // While the message holds, a gentle wave runs through it and a few particles glint.
    const holding = mode === "message" && now - modeSince > 1200;
    current = -1;
    for (const p of all) {
      if (p.state === "text") continue;
      if (p.c !== current) ctx.fillStyle = palette[(current = p.c)];
      const wave = holding ? Math.sin(now / 160 - p.tx / 45) * 2 : 0;
      ctx.fillRect(p.x, p.y + wave, size, size);
    }
    if (holding) {
      ctx.fillStyle = "#fff";
      for (let i = 0; i < (total / 160) * Math.min(dt, 1); i++) {
        const p = all[(Math.random() * total) | 0];
        ctx.fillRect(p.x - 1, p.y - 1, size + 2, size + 2);
      }
    }

    if (flash > 0) {
      ctx.globalAlpha = flash * 0.18;
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.strokeStyle = accent;
    for (const ring of rings) {
      const age = (now - ring.at) / ring.ms;
      if (age < 0) continue;
      ctx.globalAlpha = (1 - age) * 0.8;
      ctx.lineWidth = 4 * (1 - age) + 1;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.reach * (0.06 + (1 - (1 - age) ** 3) * 0.94), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const tick = (now: number) => {
    // Time since the last frame, in 60ths of a second. Every speed, pull and friction is scaled by it, so the motion
    // is the same on a 60Hz screen and a 144Hz one.
    const dt = Math.min((now - last) / 16.67, 3);
    last = now;

    // Everything read from the page this frame, in one go.
    const box = stage.getBoundingClientRect();
    const nameBox = name.getBoundingClientRect();
    const portalBox = portal.getBoundingClientRect();
    const at = { x: nameBox.left - box.left, y: nameBox.top - box.top };
    const scale = nameBox.width / nameStart.width;
    circle = {
      x: portalBox.left + portalBox.width / 2 - box.left,
      y: portalBox.top + portalBox.height / 2 - box.top,
      r: portalBox.width / 2,
    };

    // Scrolled out of view: end at once, the text is simply back.
    awaySince = box.bottom > 0 ? 0 : awaySince || now;
    if (awaySince && now - awaySince > AWAY_MS) {
      stop();
      onSettled();
      return;
    }

    const m = magnet();
    if (m && magnetWas && Math.hypot(m.x - magnetWas.x, m.y - magnetWas.y) > 0.5) resume(now);
    magnetWas = m && { x: m.x, y: m.y };
    const pull = mode === "play" ? m : null;
    // Its field spreads as it fills up.
    const field = Math.min(190, Math.max(84, view.w * 0.13)) * (0.5 + 0.5 * Math.sqrt(held / total));
    const feeding = !!pull && held > 0 && Math.hypot(pull.x - circle.x, pull.y - circle.y) < circle.r + field * 0.6;
    if (feeding !== near) {
      near = feeding;
      portal.toggleAttribute("data-near", near);
    }

    if (mode === "play") {
      const quiet = taken || held ? QUIET_COLLECTED_MS : QUIET_MS;
      if (taken >= total * ENOUGH) swallow(now);
      else if (now - lastPlay > quiet) goHome(now);
    } else if (mode === "swallow" && taken === total) {
      setMode("charge", now);
      pulse([1.06, 1.24], [1, 1], CHARGE_MS, "ease-in");
    } else if (mode === "charge" && now - modeSince > CHARGE_MS) win(now);
    else if (mode === "message" && now - modeSince > MESSAGE_MS) goHome(now);

    const since = now - modeSince;
    const peel = Math.min(110, boxes[0].size * PEEL_SIZE) * scale;
    // The orbits collapse just before the portal blows.
    const orbit = circle.r * (mode === "charge" ? 1 - 0.85 * (since / CHARGE_MS) ** 2 : 1);
    const orbitSpeed = (mode === "charge" ? 0.12 : 0.02 + 0.03 * (taken / total)) * dt;
    const drift = 0.955 ** dt;
    const settle = 0.8 ** dt;
    const grip = 0.76 ** dt;
    const top = Math.max(0, topCover - box.top);
    let feed = feeding ? Math.max(1, (total / FEED_FRAMES) * dt) : 0;
    let worst = 0;
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    taken = held = 0;
    let moving = at.x !== nameWas.x || at.y !== nameWas.y || scale !== nameWas.scale;
    nameWas = { ...at, scale };

    for (const p of all) {
      const homeX = at.x + p.hx * scale;
      const homeY = at.y + p.hy * scale;
      if (mode === "swallow" && now >= p.due && p.state !== "falling" && p.state !== "inside") fall(p, now);

      if (p.state === "text") {
        p.x = homeX;
        p.y = homeY;
        if (pull) {
          const d2 = (p.x - pull.x) ** 2 + (p.y - pull.y) ** 2;
          // The magnet peels it off; a little further out it only trembles.
          if (d2 < (peel * (0.5 + p.o * 0.5)) ** 2) p.state = "held";
          else if (d2 < (peel * 1.35) ** 2) {
            p.x += (Math.random() - 0.5) * 2.5;
            p.y += (Math.random() - 0.5) * 2.5;
            moving = true;
          }
        }
      } else if (p.state === "falling" || p.state === "inside") {
        taken++;
        moving = true;
        const radius = orbit * (0.2 + 0.68 * Math.sqrt(p.o));
        if (p.state === "falling") {
          // Along a spiral that ends in its orbit, speeding up on the way.
          const t = Math.min(1, (now - p.fellAt) / Math.min(1300, 460 + p.distance * 0.7));
          const k = t * t;
          const angle = p.angle + k * SPIN;
          const r = p.distance + (radius - p.distance) * k;
          p.x = circle.x + Math.cos(angle) * r;
          p.y = circle.y + Math.sin(angle) * r;
          if (t === 1) {
            p.state = "inside";
            p.angle = angle;
          }
        } else {
          p.angle += orbitSpeed * (1.6 - p.o);
          p.x = circle.x + Math.cos(p.angle) * radius;
          p.y = circle.y + Math.sin(p.angle) * radius;
        }
      } else {
        if (p.state === "loose" && pull && (p.x - pull.x) ** 2 + (p.y - pull.y) ** 2 < MAGNET_REACH ** 2) p.state = "held";
        else if (p.state === "held" && !pull && mode !== "swallow") p.state = "loose";

        if (p.state === "held" && pull) {
          held++;
          if (feed >= 1) {
            feed--;
            fall(p, now);
          }
          // To its spot on the field lines, each a little faster or slower: they trail behind and sway.
          const k = 0.05 + p.o * 0.1;
          p.vx = (p.vx + (pull.x + p.px * POLE + p.fx * field - p.x) * k * dt) * grip;
          p.vy = (p.vy + (pull.y + p.fy * field - p.y) * k * dt) * grip;
        } else if (mode === "message" && since > 260 + p.wait * 0.6) {
          const k = Math.min(0.1, 0.014 + (since - 260 - p.wait * 0.6) / 8000);
          p.vx = (p.vx + (at.x + p.tx * scale - p.x) * k * dt) * settle;
          p.vy = (p.vy + (at.y + p.ty * scale - p.y) * k * dt) * settle;
        } else if (mode === "home" && since > 150 + p.wait) {
          const k = Math.min(0.09, 0.012 + (since - 150 - p.wait) / 9000);
          p.vx = (p.vx + (homeX - p.x) * k * dt) * settle;
          p.vy = (p.vy + (homeY - p.y) * k * dt) * settle;
        } else {
          p.vx *= drift;
          p.vy *= drift;
          // One that flies into the portal by itself stays there.
          if (mode === "play" && Math.hypot(p.x - circle.x, p.y - circle.y) < circle.r * 0.8) fall(p, now);
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // Walls while loose: a particle that leaves the stage can't be picked up again.
        if (mode === "play" && p.state === "loose") {
          if (p.x < 0 || p.x > view.w - size) {
            p.x = Math.min(Math.max(p.x, 0), view.w - size);
            p.vx *= -0.5;
          }
          if (p.y < top || p.y > view.h - size) {
            p.y = Math.min(Math.max(p.y, top), view.h - size);
            p.vy *= -0.5;
          }
        }
        if (Math.abs(p.vx) + Math.abs(p.vy) > 0.03) moving = true;
      }
      if (p.x < x0) x0 = p.x;
      if (p.x > x1) x1 = p.x;
      if (p.y < y0) y0 = p.y;
      if (p.y > y1) y1 = p.y;
      if (mode === "home") worst = Math.max(worst, Math.abs(homeX - p.x) + Math.abs(homeY - p.y));
    }

    rings = rings.filter((ring) => now - ring.at < ring.ms);
    const flash = flashAt > 0 ? 1 - (now - flashAt) / 380 : 0;
    if (moving || rings.length || flash > 0 || mode === "message") lastMotion = now;
    // Asleep once the trails have faded with nothing moving: the canvas already shows the right picture.
    if (now - lastMotion < TRAIL_MS + 50)
      paint(now, dt, { x0, y0, x1, y1 }, mode === "message" || (mode === "home" && worst < 6), flash);

    // Home: hand back to the real text, which fades in under the fading particles.
    if (mode === "home" && worst < 1.2) homeSince ||= now;
    else homeSince = 0;
    if (homeSince && now - homeSince > 80 && !settled) {
      settled = true;
      onSettled();
      canvas.style.opacity = "0";
      setTimeout(stop, 320);
      return;
    }
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  function stop() {
    cancelAnimationFrame(frame);
    removeEventListener("resize", layout);
    portal.removeAttribute("data-near");
    canvas.remove();
  }

  return { breakAt, stop };
}
