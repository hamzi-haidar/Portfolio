/**
 * The rules of "Ship It" (see ShipIt.tsx): what flies, how it moves and what counts as a hit. No drawing and no DOM.
 * Sizes are in px, times in seconds, and everything scales with the stage, so a round is as hard on a phone as on a
 * laptop.
 */

/** What the errors say, shortest first: longer (so bigger) ones join as the round goes on. */
export const ERRORS = ["404", "NaN", "null", "500", "CORS", "undefined", "TypeError", "SyntaxError"];

type ItemKind = "error" | "bug" | "wallTop" | "wallBottom" | "pixel" | "shield";

type Item = {
  kind: ItemKind;
  /** Centre and size. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** How fast it flies, next to the rest of the world (1). */
  pace: number;
  /** Items that bob do it around this height, by `wave` px. */
  homeY: number;
  wave: number;
  phase: number;
  /** Which of ERRORS it shows. */
  label: number;
  /** Already behind the ship. */
  passed: boolean;
  /** Hit or picked up: dropped at the end of the step. */
  gone: boolean;
};

export type World = {
  width: number;
  height: number;
  /** The ship's size; everything else is sized from it. */
  unit: number;
  ship: { x: number; y: number; vy: number };
  shield: boolean;
  items: Item[];
  score: number;
  /** Releases shipped so far: the round reads as v1.0, v1.1 and so on, each one faster. */
  release: number;
  time: number;
  travelled: number;
  /** Distance at which the next obstacle comes in, and how many have. */
  nextAt: number;
  beat: number;
  /** After a caught error, nothing can hit until this time. */
  safeUntil: number;
};

export type GameEvent = { type: "pixel" | "shield" | "caught" | "close" | "release" | "crash"; x: number; y: number };

const RELEASE_SECONDS = 9;
/** The round gets harder until here, then stays at its hardest. */
const RAMP_SECONDS = 80;
/** Everything flies this many times faster at the hardest. */
const TOP_SPEED = 2.1;
/** Distance between obstacles, in ships: at the start and at the hardest. */
const SPACING = [7.4, 6];
/** The way through a wall, as a share of the stage's height: at the start and at the hardest. */
const WALL_GAP = [0.44, 0.31];
const POINTS = { second: 10, pixel: 10, close: 20, release: 50 };
/** Passing an obstacle this close (in ships) without touching it earns the "close" bonus. */
const CLOSE = 0.42;
/** The ship's hit circle, in ships: smaller than it looks, so a graze is a close call, not a crash. */
const HIT_RADIUS = 0.36;
const SAFE_SECONDS = 1;

const mix = ([from, to]: number[], k: number) => from + (to - from) * k;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const random = (min: number, max: number) => min + Math.random() * (max - min);

const difficulty = (world: World) => Math.min(1, world.time / RAMP_SECONDS);

export function createWorld(width: number, height: number): World {
  const unit = clamp(Math.min(width, height) / 11, 30, 42);
  return {
    width,
    height,
    unit,
    ship: { x: clamp(width * 0.2, unit * 1.9, unit * 6), y: height / 2, vy: 0 },
    shield: false,
    items: [],
    score: 0,
    release: 0,
    time: 0,
    travelled: 0,
    nextAt: unit * 2,
    beat: 0,
    safeUntil: 0,
  };
}

/** How fast the world flies past, in px per second. */
export const speedOf = (world: World) => (120 + world.width * 0.17) * (1 + (TOP_SPEED - 1) * difficulty(world));

/** Moves the round forward by `dt` seconds; `rising` is whether the player is holding. Returns what happened. */
export function step(world: World, dt: number, rising: boolean): GameEvent[] {
  const { ship, unit, height } = world;
  const events: GameEvent[] = [];
  const speed = speedOf(world);
  world.time += dt;
  world.travelled += speed * dt;
  world.score += POINTS.second * dt;

  const release = Math.floor(world.time / RELEASE_SECONDS);
  if (release > world.release) {
    world.release = release;
    world.score += POINTS.release;
    events.push({ type: "release", x: ship.x, y: ship.y });
  }

  // Holding pushes up a little harder than letting go falls, so a late save is possible.
  const topSpeed = height * 0.9;
  ship.vy = clamp(ship.vy + (rising ? -3.9 : 3.3) * height * dt, -topSpeed, topSpeed);
  ship.y += ship.vy * dt;
  const edge = unit / 2;
  if (ship.y < edge || ship.y > height - edge) {
    ship.y = clamp(ship.y, edge, height - edge);
    ship.vy = 0;
  }

  while (world.travelled >= world.nextAt) sendObstacle(world);

  for (const item of world.items) {
    item.x -= speed * item.pace * dt;
    if (item.wave) {
      item.phase += dt * 3.4;
      item.y = item.homeY + Math.sin(item.phase) * item.wave;
    }
    // How far the ship's centre is outside the item's box, on each axis.
    const dx = Math.max(0, Math.abs(ship.x - item.x) - item.w / 2);
    const dy = Math.max(0, Math.abs(ship.y - item.y) - item.h / 2);
    const gap = Math.hypot(dx, dy);

    if (item.kind === "pixel" || item.kind === "shield") {
      if (gap > unit * 0.62) continue;
      item.gone = true;
      if (item.kind === "shield") world.shield = true;
      else world.score += POINTS.pixel;
      events.push({ type: item.kind, x: item.x, y: item.y });
      continue;
    }

    if (gap < unit * HIT_RADIUS && world.time > world.safeUntil) {
      if (!world.shield) {
        events.push({ type: "crash", x: ship.x, y: ship.y });
        return events;
      }
      world.shield = false;
      world.safeUntil = world.time + SAFE_SECONDS;
      // A wall is too big to blow away: the ship passes through what's left of it while it is safe.
      item.gone = item.kind === "error" || item.kind === "bug";
      events.push({ type: "caught", x: ship.x, y: ship.y });
    } else if (!item.passed && item.x < ship.x) {
      item.passed = true;
      if (dy < unit * CLOSE && world.time > world.safeUntil) {
        world.score += POINTS.close;
        events.push({ type: "close", x: ship.x, y: ship.y });
      }
    }
  }
  world.items = world.items.filter((item) => !item.gone && item.x > -item.w);
  return events;
}

/** Sends in the next obstacle, and now and then something worth picking up in the space behind it. */
function sendObstacle(world: World) {
  const { unit, width, height, ship } = world;
  const hard = difficulty(world);
  const spacing = unit * mix(SPACING, hard);
  const beat = world.beat++;
  const start = width + unit * 3;

  const add = (item: Pick<Item, "kind" | "y" | "w" | "h"> & Partial<Item>) =>
    world.items.push({ x: start, pace: 1, homeY: item.y, wave: 0, phase: 0, label: 0, passed: false, gone: false, ...item });
  const addError = (y: number, x = start) => {
    const label = Math.floor(Math.random() * Math.min(ERRORS.length, 3 + world.release));
    const w = unit * (0.7 + ERRORS[label].length * 0.27);
    const h = unit * 0.95;
    add({ kind: "error", x, y: clamp(y, h / 2 + 2, height - h / 2 - 2), w, h, label });
  };
  /** Near where the ship is now, so staying put is never safe. */
  const aimed = clamp(ship.y + random(-1.4, 1.4) * unit, unit, height - unit);

  // Where the next stretch is open, for the pick-ups.
  let open = random(unit * 1.5, height - unit * 1.5);
  if (world.release >= 2 && beat % 4 === 3) {
    // A merge conflict: a wall from the top and one from the bottom, with a way through in between.
    const gap = height * mix(WALL_GAP, hard);
    open = random(gap / 2 + unit * 0.6, height - gap / 2 - unit * 0.6);
    const w = unit * 1.15;
    const top = open - gap / 2;
    const bottom = height - open - gap / 2;
    add({ kind: "wallTop", y: top / 2, w, h: top });
    add({ kind: "wallBottom", y: height - bottom / 2, w, h: bottom });
    world.nextAt += spacing * 1.3;
  } else if (world.release >= 1 && beat % 3 === 1) {
    // A bug: small, faster than the rest, and it zigzags.
    const wave = height * random(0.1, 0.2);
    const y = clamp(aimed, wave + unit, height - wave - unit);
    add({ kind: "bug", y, w: unit * 0.8, h: unit * 0.8, pace: 1.15, wave, phase: random(0, 6) });
    world.nextAt += spacing;
  } else {
    addError(aimed);
    // Later on a second one closes the easy way round, always leaving room for the ship on one side.
    if (Math.random() < 0.25 + hard * 0.6) {
      const far = aimed < height / 2 ? aimed + height * 0.45 : aimed - height * 0.45;
      addError(far, start + unit * random(0, 1.5));
    }
    world.nextAt += spacing;
  }

  const behind = start + spacing / 2;
  if (beat > 0 && beat % 12 === 0 && !world.shield) {
    add({ kind: "shield", x: behind, y: open, w: unit * 1.3, h: unit * 0.8, wave: unit * 0.3 });
  } else if (beat % 2 === 0) {
    const size = unit * 0.34;
    for (let i = 0; i < 4; i++) {
      const y = clamp(open + Math.sin(i * 0.9) * unit * 0.8, unit / 2, height - unit / 2);
      add({ kind: "pixel", x: behind + (i - 1.5) * unit * 0.75, y, w: size, h: size, wave: unit * 0.08, phase: i });
    }
  }
}
