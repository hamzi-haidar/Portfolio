/**
 * The hero's name as particles, for the Easter egg in it (see useNameEgg.ts).
 *
 * Every few pixels of the letters' ink becomes a particle that remembers its home (nameInk.ts). A canvas laid over the
 * hero then animates them:
 * - clicks break pieces off the letters;
 * - the magnet lifts pixels off any letter it passes, and they whirl around it on three orbits, like electrons;
 * - near the portal circle they spiral into it and stay there, in orbit. Once it holds enough, it swallows everything
 *   else by itself, collapses, and the pixels come back out as a message;
 * - left alone for a moment, everything streams home and the real text shows again.
 *
 * Kept cheap: plain number arrays, one draw call per frame (particleRenderer.ts), and the page layout is read once per
 * frame. All that is slow to prepare is done in createNameParticles, before the first click needs it.
 */
import { inkKey, MAX_POINTS, readInk } from "./nameInk";
import { createParticleRenderer } from "./particleRenderer";

export type Point = { x: number; y: number };

type Options = {
  /** The area the particles live in. The canvas covers it, and every position is in pixels from its top-left corner. */
  stage: HTMLElement;
  name: HTMLElement;
  letters: HTMLElement[];
  /** The round element that swallows them. An optional child with data-glow is faded in as it reacts. */
  portal: HTMLElement;
  /** What the particles spell when they come back out of the portal. */
  message: string;
  /** How much of the top of the screen is covered (px), by a fixed navbar say: the particles stay below it. */
  topCover: () => number;
  /** The magnet's centre (in stage pixels), read every frame. Null while there is none. */
  magnet: () => Point | null;
  /** The particles took the letters' place, which can be hidden now. */
  onWake: () => void;
  /** The portal swallowed everything and the message starts to form. */
  onWin: () => void;
  /** The particles are home (or the hero has scrolled away) and the real text should show again. */
  onSettled: () => void;
  /** The system took the graphics memory back (a phone does, in the background): these particles can't be used again. */
  onLost: () => void;
};

export type NameParticles = {
  /** Puts the particles in the letters' place, if they aren't there yet. */
  wake: () => void;
  /** Breaks a piece off at a point on the screen; without one (a key press), off a random letter. */
  breakAt: (point: Point | null) => void;
  dispose: () => void;
};

/** What a particle is doing: part of a letter, broken off, on the magnet, spiralling into the portal, in orbit there. */
const TEXT = 0;
const LOOSE = 1;
const HELD = 2;
const FALLING = 3;
const INSIDE = 4;

/** The colours, by index. The letters' own colours follow. */
const ACCENT = 0;
const CORAL = 1;
const FG = 2;
const FIRST_LETTER = 3;
/** Share of particles that turn accent or coral once they leave their letter. */
const ACCENT_SHARE = 0.24;
const CORAL_SHARE = 0.06;

/** A click breaks off the pixels within this share of the font size. */
const CHIP_SIZE = 0.55;
/** The magnet lifts pixels off letters within this share of the font size, and at least this far (px). */
const PEEL_SIZE = 0.62;
const PEEL_MIN = 54;
const PEEL_MAX = 110;
/** Letters a little further out swell toward it, by up to this much (px). */
const SWELL = 9;
/** It picks loose pixels up from further away (px). */
const MAGNET_REACH = 190;

/** The orbits around the magnet: how many, how flat they look, and how fast (radians per ms) pixels run along them. */
const ORBITS = 3;
const FLATNESS = 0.36;
const ORBIT_SPEED = 0.0034;
/** The three together also turn, slowly. */
const TURN_SPEED = 0.00022;
/** A pixel takes this long (ms) to lift off and reach its orbit. */
const LIFT_MS = 650;
/** The magnet itself hides what passes behind it, within this distance (px) of its centre. */
const MAGNET_HALF = 22;

/** Once this share is in, the portal swallows the rest by itself: chasing the last few pixels is no fun. */
const ENOUGH = 0.55;
/** Everything on the magnet streams into the portal over about this many frames. */
const FEED_FRAMES = 55;
/** How far round (radians) a particle turns on its way in. */
const SPIN = 3.6;
/** The beat before the message: the orbits collapse while the portal swells. */
const CHARGE_MS = 700;
/** How long the message holds once it has formed. */
const MESSAGE_MS = 4200;
/** Left alone this long (ms), the name rebuilds: sooner while nothing has been collected yet. */
const QUIET_MS = 4500;
const QUIET_COLLECTED_MS = 9000;
const RING_MS = 1400;
/** A shockwave is drawn as this many short streaks. */
const RING_PARTS = 96;
const MAX_RINGS = 6;
/** Room for a few more streaks than there can be particles: the glints in the message. */
const SPARE = 1.2;
/** A moving particle leaves a streak as long as its way over this many frames, up to a limit (px). */
const STREAK_FRAMES = 2.6;
const STREAK_MAX = 38;
/** Out of view for this long (ms) and it ends. */
const AWAY_MS = 250;

/**
 * Prepares the particles and stays ready: the first `wake` or `breakAt` then starts at once. Null when the name can't
 * be drawn (no WebGL, say).
 */
export function createNameParticles(options: Options): NameParticles | null {
  const { stage, name, letters, portal, message, topCover, magnet, onWake, onWin, onSettled, onLost } = options;
  const firstInk = readInk(name, letters, message);
  const renderer = firstInk && createParticleRenderer(MAX_POINTS * SPARE + RING_PARTS * MAX_RINGS);
  if (!firstInk || !renderer) return null;
  let ink = firstInk;
  const { canvas } = renderer;
  canvas.setAttribute("aria-hidden", "true");
  // It ignores the pointer, so the page keeps working underneath.
  canvas.className = "pointer-events-none absolute inset-0 size-full";

  // 1. The particles: one number per particle in each list.
  const swarm = (count: number) => {
    const list = () => new Float32Array(count);
    const seed = list().map(Math.random);
    return {
      state: new Uint8Array(count),
      x: list(),
      y: list(),
      vx: list(),
      vy: list(),
      /** 0 to 1, different for each: how closely it follows the magnet, how far out it orbits the portal. */
      seed,
      /** Its colour once it has left its letter. 0 keeps the letter's. */
      own: Uint8Array.from(seed, () => {
        const roll = Math.random();
        return roll < CORAL_SHARE ? CORAL + 1 : roll < CORAL_SHARE + ACCENT_SHARE ? ACCENT + 1 : 0;
      }),
      /** Delay (ms) before it heads home or into the message, so both happen in a sweep. */
      wait: list().map((_, i) => (ink.homeX[i] / name.offsetWidth) * 420 + Math.random() * 140),
      /** Its place on the magnet's orbit: how far behind the leading pixel (0 to 1), and how far off the line. */
      behind: seed.map(() => Math.random() ** 1.5),
      off: seed.map(() => (Math.random() + Math.random() - 1) * 0.09),
      /** The middle of its orbit around the magnet: its own, so a fast move pulls the swarm out into a tail. */
      cx: list(),
      cy: list(),
      /** When (ms after the start) it was picked up, or started to fall. */
      since: list(),
      /** When the portal takes it, once it is swallowing everything. */
      due: list(),
      /** The fall: from what distance and angle. After it, `angle` is where it is in its orbit. */
      distance: list(),
      angle: list(),
    };
  };
  let all = swarm(ink.count);

  // 2. The state of play. "swallow" is the portal taking everything that's left, "charge" the beat before it blows,
  // "message" the message, and "home" everything on its way back.
  let mode: "play" | "swallow" | "charge" | "message" | "home" = "play";
  // Times are in ms since the start, small enough for the number arrays to hold them exactly.
  let started = 0;
  let modeSince = 0;
  // The last time the reader did something: broke a piece off, or moved the magnet.
  let lastPlay = 0;
  let magnetWas: Point | null = null;
  // Falling into the portal or in it already, and on the magnet, as counted last frame.
  let taken = 0;
  let held = 0;
  let near = false;
  let rings: (Point & { at: number; reach: number; ms: number })[] = [];
  let flashAt = -1;
  let awaySince = 0;
  let homeSince = 0;
  let frame = 0;
  let last = 0;
  let fade: Animation | null = null;
  // The name's place and size last frame: while nothing moves the canvas already shows the right picture.
  let nameWas = { x: NaN, y: NaN, scale: NaN };
  const view = { w: 0, h: 0 };
  let circle = { x: 0, y: 0, r: 1 };
  let covered = 0;

  const clock = () => performance.now() - started;
  const setMode = (next: typeof mode, now: number) => {
    mode = next;
    modeSince = now;
  };

  const layout = () => {
    view.w = stage.clientWidth;
    view.h = stage.clientHeight;
    covered = topCover();
    const css = getComputedStyle(stage);
    const own = ["--accent", "--coral", "--fg"].map((variable) => css.getPropertyValue(variable).trim());
    renderer.setup(view.w, view.h, [...own, ...letters.map((el) => getComputedStyle(el).color)]);
    nameWas = { x: NaN, y: NaN, scale: NaN };
  };

  const wake = () => {
    if (frame) return;
    fade?.cancel();
    if (ink.key !== inkKey(name, letters)) {
      ink = readInk(name, letters, message) ?? ink;
      all = swarm(ink.count);
    }
    all.state.fill(TEXT);
    all.vx.fill(0);
    all.vy.fill(0);
    started = performance.now();
    last = lastPlay = 0;
    taken = held = awaySince = homeSince = 0;
    flashAt = -1;
    magnetWas = null;
    rings = [];
    setMode("play", 0);
    layout();
    stage.append(canvas);
    addEventListener("resize", layout);
    // Drawn at once, so the letters never blink on the way.
    tick();
    onWake();
  };

  const clear = () => {
    removeEventListener("resize", layout);
    canvas.remove();
    renderer.release();
  };
  /** Ends it: the real text is back at once, and the last picture fades away over it. */
  const settle = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    portal.removeAttribute("data-near");
    near = false;
    onSettled();
    fade = canvas.animate({ opacity: [1, 0] }, { duration: 260 });
    fade.onfinish = clear;
  };
  const onContextLost = () => {
    if (frame) settle();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  // 3. What can happen to them.
  const glow = portal.querySelector<HTMLElement>("[data-glow]");
  /** Scale keyframes on the portal; its glow, if it has one, fades with it (opacity only: cheap). */
  const pulse = (scale: number[], glowFrames: number[], duration: number, easing = "cubic-bezier(0.22, 1, 0.36, 1)") => {
    portal.animate(scale.map((s) => ({ scale: s })), { duration, easing });
    glow?.animate(glowFrames.map((o) => ({ opacity: o })), { duration, easing });
  };

  const fall = (i: number, now: number) => {
    all.state[i] = FALLING;
    all.since[i] = now;
    all.distance[i] = Math.hypot(all.x[i] - circle.x, all.y[i] - circle.y);
    all.angle[i] = Math.atan2(all.y[i] - circle.y, all.x[i] - circle.x);
  };

  const pickUp = (i: number, now: number) => {
    all.state[i] = HELD;
    all.since[i] = now;
    all.cx[i] = all.x[i];
    all.cy[i] = all.y[i];
  };

  /** Enough is in: the portal takes the rest, nearest first, letters and all. */
  const swallow = (now: number) => {
    setMode("swallow", now);
    pulse([1, 1.12, 1.06], [0, 1, 1], 1400);
    for (let i = 0; i < ink.count; i++)
      all.due[i] = now + Math.hypot(all.x[i] - circle.x, all.y[i] - circle.y) * 0.9 + Math.random() * 260;
  };

  /** Everything collapsed: a flash, shockwaves, then the particles erupt and spell the message. */
  const win = (now: number) => {
    setMode("message", now);
    flashAt = now;
    const reach = Math.max(view.w, view.h) * 0.9;
    for (let i = 0; i < 3; i++) rings.push({ at: now + i * 160, x: circle.x, y: circle.y, reach, ms: RING_MS });
    pulse([0.6, 1.6, 1], [1, 1, 0], 1100);
    for (let i = 0; i < ink.count; i++) {
      const dx = all.x[i] - circle.x;
      const dy = all.y[i] - circle.y;
      const d = Math.hypot(dx, dy) || 1;
      const force = 34 * (0.6 + Math.random() * 0.8);
      all.state[i] = LOOSE;
      // Part of the push goes sideways, all one way round, so the burst spins out like a galaxy.
      all.vx[i] = (dx / d - (dy / d) * 0.45) * force;
      all.vy[i] = (dy / d + (dx / d) * 0.45) * force - 1.5;
    }
    onWin();
  };

  /** Back home. What the portal holds is thrown back out first. */
  const goHome = (now: number) => {
    setMode("home", now);
    for (let i = 0; i < ink.count; i++) {
      if (all.state[i] === INSIDE || all.state[i] === FALLING) {
        const force = 6 + Math.random() * 10;
        all.vx[i] = Math.cos(all.angle[i]) * force;
        all.vy[i] = Math.sin(all.angle[i]) * force;
      }
      if (all.state[i] !== TEXT) all.state[i] = LOOSE;
    }
  };

  /** The reader is back while everything was streaming home: what has arrived is text again, the rest is loose. */
  const resume = (now: number) => {
    lastPlay = now;
    if (mode !== "home") return;
    setMode("play", now);
    homeSince = 0;
    for (let i = 0; i < ink.count; i++) {
      const dx = nameWas.x + ink.homeX[i] * nameWas.scale - all.x[i];
      const dy = nameWas.y + ink.homeY[i] * nameWas.scale - all.y[i];
      if (Math.abs(dx) + Math.abs(dy) < 3) all.state[i] = TEXT;
    }
  };

  const breakAt = (point: Point | null) => {
    wake();
    const now = clock();
    resume(now);
    if (mode !== "play") return;
    let at: Point;
    if (point) {
      const box = stage.getBoundingClientRect();
      at = { x: point.x - box.left, y: point.y - box.top };
    } else {
      // From the keyboard: a random piece each time, and once enough is broken off the portal takes it.
      const standing: number[] = [];
      for (let i = 0; i < ink.count; i++) if (all.state[i] === TEXT) standing.push(i);
      if (standing.length < ink.count * (1 - ENOUGH)) return swallow(now);
      const i = standing[(Math.random() * standing.length) | 0];
      at = { x: all.x[i], y: all.y[i] };
    }
    const radius = ink.fontSize * CHIP_SIZE;
    for (let i = 0; i < ink.count; i++) {
      const standing = all.state[i] === TEXT;
      if (!standing && all.state[i] !== LOOSE) continue;
      const dx = all.x[i] - at.x;
      const dy = all.y[i] - at.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d > radius * (standing ? 1 : 2)) continue;
      all.state[i] = LOOSE;
      // Hardest at the middle of the click, each one a little different, and a little upward.
      const force = (standing ? 13 : 7) * (1 - d / (radius * 2.2)) * (0.5 + Math.random());
      all.vx[i] += (dx / d) * force + (Math.random() - 0.5) * 2;
      all.vy[i] += (dy / d) * force + (Math.random() - 0.5) * 2 - 1.5;
    }
    if (rings.length < MAX_RINGS - 3) rings.push({ at: now, ...at, reach: radius * 1.8, ms: 450 });
  };

  // 4. The loop.
  /** The shockwaves and the flash. */
  const addEffects = (now: number) => {
    rings = rings.filter((ring) => now - ring.at < ring.ms);
    for (const ring of rings) {
      const age = (now - ring.at) / ring.ms;
      if (age < 0) continue;
      const r = ring.reach * (0.06 + (1 - (1 - age) ** 3) * 0.94);
      const part = (Math.PI * 2 * r) / RING_PARTS;
      for (let i = 0; i < RING_PARTS; i++) {
        const a = (i / RING_PARTS) * Math.PI * 2;
        const [cos, sin] = [Math.cos(a), Math.sin(a)];
        renderer.add(ring.x + cos * r, ring.y + sin * r, sin * part * 1.6, -cos * part * 1.6, 4 * (1 - age) + 1, (1 - age) * 0.8, ACCENT);
      }
    }
    const flash = flashAt < 0 ? 0 : 1 - (now - flashAt) / 380;
    if (flash > 0) renderer.add(view.w / 2, view.h / 2, 0, 0, Math.max(view.w, view.h), flash * 0.18, ACCENT);
    return rings.length > 0 || flash > 0;
  };

  const tick = () => {
    const now = clock();
    // Time since the last frame, in 60ths of a second. Every speed, pull and friction is scaled by it, so the motion
    // is the same on a 60Hz screen and a 144Hz one.
    const dt = Math.min(Math.max((now - last) / 16.67, 0.1), 3);
    last = now;

    // Everything read from the page this frame, in one go.
    const box = stage.getBoundingClientRect();
    const nameBox = name.getBoundingClientRect();
    const portalBox = portal.getBoundingClientRect();
    const at = { x: nameBox.left - box.left, y: nameBox.top - box.top, scale: nameBox.width / name.offsetWidth };
    const { scale } = at;
    circle = {
      x: portalBox.left + portalBox.width / 2 - box.left,
      y: portalBox.top + portalBox.height / 2 - box.top,
      r: portalBox.width / 2,
    };

    // Scrolled out of view: end at once, the text is simply back.
    awaySince = box.bottom > 0 ? 0 : awaySince || now;
    if (awaySince && now - awaySince > AWAY_MS) return settle();

    const m = magnet();
    const magnetMoved = m?.x !== magnetWas?.x || m?.y !== magnetWas?.y;
    if (m && magnetWas && magnetMoved) resume(now);
    // The pixels it holds pass in front of the magnet and behind it; without one, the pieces stay on top.
    if (!m !== !magnetWas || !canvas.style.zIndex) canvas.style.zIndex = m ? "47" : "45";
    magnetWas = m && { x: m.x, y: m.y };
    const pull = mode === "play" ? m : null;
    // Its orbits widen as it fills up.
    const orbit = Math.min(128, Math.max(72, view.w * 0.085)) * (0.7 + 0.3 * Math.sqrt(held / ink.count));
    const feeding = !!pull && held > 0 && Math.hypot(pull.x - circle.x, pull.y - circle.y) < circle.r + orbit * 0.7;
    if (feeding !== near) {
      near = feeding;
      portal.toggleAttribute("data-near", near);
    }

    if (mode === "play") {
      if (taken >= ink.count * ENOUGH) swallow(now);
      else if (now - lastPlay > (taken || held ? QUIET_COLLECTED_MS : QUIET_MS)) goHome(now);
    } else if (mode === "swallow" && taken === ink.count) {
      setMode("charge", now);
      pulse([1.06, 1.24], [1, 1], CHARGE_MS, "ease-in");
    } else if (mode === "charge" && now - modeSince > CHARGE_MS) win(now);
    else if (mode === "message" && now - modeSince > MESSAGE_MS) goHome(now);

    const since = now - modeSince;
    const holding = mode === "message" && since > 1200;
    const peel = Math.min(PEEL_MAX, Math.max(PEEL_MIN, ink.fontSize * PEEL_SIZE)) * scale;
    const swell = peel * 1.7;
    // The portal's orbits collapse just before it blows.
    const well = circle.r * (mode === "charge" ? 1 - 0.85 * (since / CHARGE_MS) ** 2 : 1);
    const wellSpeed = (mode === "charge" ? 0.1 : 0.016 + 0.02 * (taken / ink.count)) * dt;
    const drift = 0.95 ** dt;
    const settling = 0.8 ** dt;
    const top = Math.max(0, covered - box.top);
    const size = ink.gap * 0.86 * scale;
    // The planes of the magnet's orbits, evenly turned like the ones in a drawing of an atom, each wobbling a little.
    const planes = Array.from({ length: ORBITS }, (_, k) => {
      const turn = now * TURN_SPEED + (k * Math.PI) / ORBITS;
      const flat = FLATNESS + Math.sin(now * 0.0009 + k * 2) * 0.09;
      return { cos: Math.cos(turn), sin: Math.sin(turn), flat, deep: Math.sqrt(1 - flat * flat), start: now * ORBIT_SPEED + k * 2.1 };
    });
    let feed = feeding ? Math.max(1, (ink.count / FEED_FRAMES) * dt) : 0;
    let worst = 0;
    let loose = 0;
    taken = held = 0;

    const { state, x, y, vx, vy, seed, own, wait, behind, off, cx, cy, since: from, due, distance, angle } = all;
    for (let i = 0; i < ink.count; i++) {
      const homeX = at.x + ink.homeX[i] * scale;
      const homeY = at.y + ink.homeY[i] * scale;
      const letter = FIRST_LETTER + ink.letter[i];
      if (mode === "swallow" && now >= due[i] && state[i] < FALLING) fall(i, now);

      if (state[i] === TEXT) {
        let px = homeX;
        let py = homeY;
        if (pull) {
          const dx = pull.x - homeX;
          const dy = pull.y - homeY;
          const d = Math.hypot(dx, dy);
          if (d < swell) {
            const lean = ((1 - d / swell) ** 2 * SWELL * 2) / (d || 1);
            px += dx * lean;
            py += dy * lean;
          }
          x[i] = px;
          y[i] = py;
          if (d < peel * (0.5 + seed[i] * 0.5)) pickUp(i, now);
        } else {
          x[i] = px;
          y[i] = py;
        }
        renderer.add(px, py, 0, 0, size, 1, letter);
        continue;
      }

      const wasX = x[i];
      const wasY = y[i];
      let alpha = 1;
      let thick = size;
      let colour = own[i] ? own[i] - 1 : letter;
      if (state[i] === LOOSE && pull && (x[i] - pull.x) ** 2 + (y[i] - pull.y) ** 2 < MAGNET_REACH ** 2) pickUp(i, now);
      else if (state[i] === HELD && !pull) state[i] = LOOSE;

      if (state[i] >= FALLING) {
        taken++;
        const radius = well * (0.2 + 0.68 * Math.sqrt(seed[i]));
        if (state[i] === FALLING) {
          // Along a spiral that ends in its orbit, speeding up on the way.
          const t = Math.min(1, (now - from[i]) / Math.min(1300, 460 + distance[i] * 0.7));
          const k = t * t;
          const a = angle[i] + k * SPIN;
          const r = distance[i] + (radius - distance[i]) * k;
          x[i] = circle.x + Math.cos(a) * r;
          y[i] = circle.y + Math.sin(a) * r;
          if (t === 1) {
            state[i] = INSIDE;
            angle[i] = a;
          }
        } else {
          // The closer to the middle, the faster, as around a black hole.
          angle[i] += wellSpeed / (0.3 + seed[i]);
          x[i] = circle.x + Math.cos(angle[i]) * radius;
          y[i] = circle.y + Math.sin(angle[i]) * radius;
        }
      } else if (state[i] === HELD && pull) {
        held++;
        const age = Math.min(1, (now - from[i]) / LIFT_MS);
        // The middle of its orbit runs after the magnet, slowly at first, while the orbit opens up around it.
        const follow = 1 - Math.exp(-dt * age * (0.1 + seed[i] * 0.22));
        cx[i] += (pull.x - cx[i]) * follow;
        cy[i] += (pull.y - cy[i]) * follow;
        const open = 1 - (1 - age) ** 3;
        const plane = planes[i % ORBITS];
        const a = plane.start - behind[i] * Math.PI * 1.9;
        const r = orbit * (1 + off[i]) * open;
        const along = Math.cos(a) * r;
        const across = Math.sin(a) * r * plane.flat;
        const depth = Math.sin(a) * plane.deep * open;
        x[i] = cx[i] + along * plane.cos - across * plane.sin;
        y[i] = cy[i] + along * plane.sin + across * plane.cos;
        // Brightest at the head of the stream and on the near side.
        const lead = 1 - behind[i];
        alpha = 1 - open * (0.62 - 0.32 * lead - 0.3 * depth);
        thick = size * (1 + open * (lead * 0.35 + depth * 0.3));
        if (depth < -0.1 && Math.abs(x[i] - pull.x) < MAGNET_HALF && Math.abs(y[i] - pull.y) < MAGNET_HALF) alpha = 0;
        if (own[i] !== CORAL + 1) colour = lead > 0.86 ? FG : ACCENT;
        if (feed >= 1) {
          feed--;
          fall(i, now);
        }
      } else {
        loose++;
        if (mode === "message" && since > 260 + wait[i] * 0.6) {
          const k = Math.min(0.1, 0.014 + (since - 260 - wait[i] * 0.6) / 8000);
          vx[i] = (vx[i] + (at.x + ink.messageX[i] * scale - x[i]) * k * dt) * settling;
          vy[i] = (vy[i] + (at.y + ink.messageY[i] * scale - y[i]) * k * dt) * settling;
        } else if (mode === "home" && since > 150 + wait[i]) {
          const k = Math.min(0.09, 0.012 + (since - 150 - wait[i]) / 9000);
          vx[i] = (vx[i] + (homeX - x[i]) * k * dt) * settling;
          vy[i] = (vy[i] + (homeY - y[i]) * k * dt) * settling;
        } else {
          vx[i] *= drift;
          vy[i] *= drift;
          if (mode === "play") {
            // Broken off, they hang in the air like dust.
            x[i] += Math.sin(now * 0.0011 + seed[i] * 40) * 0.16 * dt;
            y[i] += Math.cos(now * 0.0013 + seed[i] * 70) * 0.16 * dt;
            // One that flies into the portal by itself stays there.
            if (Math.hypot(x[i] - circle.x, y[i] - circle.y) < circle.r * 0.8) fall(i, now);
          }
        }
        x[i] += vx[i] * dt;
        y[i] += vy[i] * dt;
        // Walls: a particle that leaves the stage can't be picked up again.
        if (mode === "play") {
          if (x[i] < 0 || x[i] > view.w) {
            x[i] = Math.min(Math.max(x[i], 0), view.w);
            vx[i] *= -0.5;
          }
          if (y[i] < top || y[i] > view.h) {
            y[i] = Math.min(Math.max(y[i], top), view.h);
            vy[i] *= -0.5;
          }
        } else if (mode === "home") worst = Math.max(worst, Math.abs(homeX - x[i]) + Math.abs(homeY - y[i]));
        if (holding) {
          // A gentle wave runs through the message, and a few particles glint.
          const wave = Math.sin(now / 160 - ink.messageX[i] / 45) * 2;
          renderer.add(x[i], y[i] + wave, 0, 0, size, 1, colour);
          if (Math.random() < 0.006 * dt) renderer.add(x[i], y[i] + wave, 0, 0, size * 1.8, 1, FG);
          continue;
        }
      }

      const mx = (x[i] - wasX) / dt;
      const my = (y[i] - wasY) / dt;
      // What the magnet holds keeps its speed when it lets go.
      if (state[i] === HELD) {
        vx[i] = mx;
        vy[i] = my;
      }
      const stretch = -Math.min(STREAK_FRAMES, STREAK_MAX / (Math.hypot(mx, my) || 1));
      renderer.add(x[i], y[i], mx * stretch, my * stretch, thick, alpha, colour);
    }

    const effects = addEffects(now);
    const nameMoved = at.x !== nameWas.x || at.y !== nameWas.y || scale !== nameWas.scale;
    nameWas = at;
    // With only whole letters and nothing moving, the canvas already shows this picture.
    if (loose || held || taken || effects || nameMoved || magnetMoved) renderer.draw();
    else renderer.skip();

    // Home: hand back to the real text.
    if (mode === "home" && worst < 1.2) homeSince ||= now;
    else homeSince = 0;
    if (homeSince && now - homeSince > 80) return settle();
    frame = requestAnimationFrame(tick);
  };

  return {
    wake,
    breakAt,
    dispose() {
      if (frame) settle();
      fade?.cancel();
      clear();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      renderer.dispose();
    },
  };
}
