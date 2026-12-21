import { ERRORS, speedOf, type GameEvent, type World } from "./world";

/**
 * Draws "Ship It" on a canvas. Everything with text or curves is painted once onto its own little canvas (a sprite)
 * and then only copied, so a frame costs a few dozen image copies and rectangles, on a phone too.
 */

type Sprite = { image: HTMLCanvasElement; w: number; h: number };

export type Skin = {
  accent: string;
  danger: string;
  line: string;
  font: string;
  ship: Sprite;
  errors: Sprite[];
  bug: Sprite;
  wallTop: Sprite;
  wallBottom: Sprite;
  shield: Sprite;
};

/** The words that pop up over the round, already translated. */
export type Labels = { close: string; caught: string; release: (version: string) => string };

type Spark = { x: number; y: number; vx: number; vy: number; life: number; size: number; danger: boolean };
type Floater = { text: string; x: number; y: number; age: number };

/** What only looks good and changes nothing in the round: sparks, words, the shake and the speed lines. */
export type Effects = {
  sparks: Spark[];
  floaters: Floater[];
  /** Seconds of shake left. */
  shake: number;
  /** The speed lines: x from 0 to 1 across the stage, y the same, depth from 0 (far, slow) to 1. */
  streaks: { x: number; y: number; depth: number }[];
  /** Until the next piece of the ship's trail. */
  trail: number;
  crashed: boolean;
};

const MONO = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const FLOATER_SECONDS = 0.9;
const SHAKE_SECONDS = 0.35;

export const versionOf = (release: number) => `v1.${release}`;

export const createEffects = (): Effects => ({
  sparks: [],
  floaters: [],
  shake: 0,
  streaks: Array.from({ length: 22 }, (_, i) => ({ x: Math.random(), y: (i + Math.random()) / 22, depth: Math.random() })),
  trail: 0,
  crashed: false,
});

/** Paints the sprites in the page's current colours, at the screen's sharpness. */
export function createSkin(stage: HTMLElement, world: World, letter: string, dpr: number): Skin {
  const style = getComputedStyle(stage);
  const colour = (name: string) => style.getPropertyValue(name).trim();
  const [accent, accentFg, danger, surface, line, fg] = ["--accent", "--accent-fg", "--coral", "--surface", "--line", "--fg"].map(colour);
  const { unit, height } = world;

  const sprite = (w: number, h: number, paint: (ctx: CanvasRenderingContext2D) => void): Sprite => {
    const image = document.createElement("canvas");
    image.width = Math.ceil(w * dpr);
    image.height = Math.ceil(h * dpr);
    const ctx = image.getContext("2d");
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      paint(ctx);
    }
    return { image, w, h };
  };
  const box = (ctx: CanvasRenderingContext2D, w: number, h: number, radius: number, fill: string, stroke?: string) => {
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (!stroke) return;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  };

  /** Half of a merge conflict: a tall block with its marker written down the side that faces the way through. */
  const wall = (marker: string, top: boolean) => {
    const w = unit * 1.15;
    return sprite(w, height, (ctx) => {
      box(ctx, w, height, 6, surface, danger);
      ctx.fillStyle = danger;
      ctx.font = `700 ${unit * 0.42}px ${MONO}`;
      ctx.translate(w / 2, top ? height - unit * 0.5 : unit * 0.5);
      ctx.rotate(-Math.PI / 2);
      ctx.textAlign = top ? "left" : "right";
      ctx.fillText(marker, 0, 0);
    });
  };

  return {
    accent,
    danger,
    line,
    font: style.fontFamily,
    ship: sprite(unit, unit, (ctx) => {
      box(ctx, unit, unit, unit * 0.24, accent);
      ctx.fillStyle = accentFg;
      const size = unit * 0.62;
      ctx.font = `800 ${size}px ${style.fontFamily}`;
      // The typeface is very wide: an M is drawn smaller than an I to fit the tile.
      const fit = Math.min(1, (unit * 0.66) / ctx.measureText(letter).width);
      ctx.font = `800 ${size * fit}px ${style.fontFamily}`;
      ctx.fillText(letter, unit / 2, unit * 0.53);
    }),
    errors: ERRORS.map((text) => {
      const w = unit * (0.7 + text.length * 0.27);
      const h = unit * 0.95;
      return sprite(w, h, (ctx) => {
        box(ctx, w, h, 8, surface, danger);
        ctx.fillStyle = fg;
        ctx.font = `600 ${unit * 0.42}px ${MONO}`;
        ctx.fillText(text, w / 2, h / 2 + 1, w - 12);
      });
    }),
    bug: sprite(unit, unit, (ctx) => {
      // Drawn on a 24 by 24 grid, head to the left: the way it flies.
      ctx.scale(unit / 24, unit / 24);
      ctx.translate(12, 12);
      ctx.rotate(-Math.PI / 2);
      ctx.translate(-12, -12);
      ctx.strokeStyle = ctx.fillStyle = danger;
      ctx.lineCap = "round";
      ctx.lineWidth = 1.8;
      ctx.stroke(new Path2D("M8 4l2 3M16 4l-2 3M4 10h4M4 15h4M20 10h-4M20 15h-4"));
      ctx.beginPath();
      ctx.ellipse(12, 13, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = surface;
      ctx.stroke(new Path2D("M12 8v11"));
    }),
    wallTop: wall("<<<<<<< HEAD", true),
    wallBottom: wall(">>>>>>> main", false),
    shield: sprite(unit * 1.3, unit * 0.8, (ctx) => {
      box(ctx, unit * 1.3, unit * 0.8, unit * 0.4, surface, accent);
      ctx.fillStyle = accent;
      ctx.font = `700 ${unit * 0.4}px ${MONO}`;
      ctx.fillText("try", unit * 0.65, unit * 0.41);
    }),
  };
}

/** Turns what happened in a step into sparks, words and shake. */
export function react(effects: Effects, event: GameEvent, world: World, labels: Labels) {
  const { type, x, y } = event;
  const say = (text: string) => effects.floaters.push({ text, x, y: y - world.unit * 0.9, age: 0 });
  const burst = (count: number, power: number, danger: boolean) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const force = power * (0.3 + Math.random() * 0.7);
      effects.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        life: 0.5 + Math.random() * 0.6,
        size: 3 + Math.random() * 4,
        danger,
      });
    }
  };
  if (type === "pixel") burst(4, 120, false);
  if (type === "shield") burst(10, 200, false);
  if (type === "close") say(labels.close);
  if (type === "release") say(labels.release(versionOf(world.release)));
  if (type === "caught") {
    burst(26, 340, true);
    say(labels.caught);
    effects.shake = SHAKE_SECONDS / 2;
  }
  if (type === "crash") {
    burst(46, 460, false);
    burst(16, 300, true);
    effects.shake = SHAKE_SECONDS;
    effects.crashed = true;
  }
}

/** Moves the effects on by `dt` seconds. `moving` is off while the round waits to start. */
export function stepEffects(effects: Effects, world: World, dt: number, moving: boolean) {
  const speed = moving ? speedOf(world) : 40;
  for (const streak of effects.streaks) {
    streak.x -= ((speed * (0.25 + streak.depth * 0.75)) / world.width) * dt;
    if (streak.x < -0.15) {
      streak.x = 1.05;
      streak.y = Math.random();
    }
  }
  // The trail: little pixels left behind by the ship.
  effects.trail -= dt;
  if (moving && !effects.crashed && effects.trail <= 0) {
    effects.trail = 0.035;
    const { x, y, vy } = world.ship;
    effects.sparks.push({
      x: x - world.unit * 0.5,
      y: y + (Math.random() - 0.5) * world.unit * 0.5,
      vx: -speed * 0.55,
      vy: vy * 0.15,
      life: 0.45,
      size: 3 + Math.random() * 3,
      danger: false,
    });
  }
  for (const spark of effects.sparks) {
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
    spark.vx *= 1 - 1.6 * dt;
    spark.vy *= 1 - 1.6 * dt;
    spark.life -= dt;
  }
  for (const floater of effects.floaters) floater.age += dt;
  effects.sparks = effects.sparks.filter((spark) => spark.life > 0);
  effects.floaters = effects.floaters.filter((floater) => floater.age < FLOATER_SECONDS);
  effects.shake = Math.max(0, effects.shake - dt);
}

/** `ship` is where to draw it and how big: at the start it is still flying in from the word. */
export function draw(
  ctx: CanvasRenderingContext2D,
  world: World,
  effects: Effects,
  skin: Skin,
  ship: { x: number; y: number; scale: number; turn: number },
  still: boolean,
) {
  const { width, height, unit } = world;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  if (effects.shake > 0 && !still) {
    const power = (effects.shake / SHAKE_SECONDS) * 9;
    ctx.translate((Math.random() - 0.5) * power, (Math.random() - 0.5) * power);
  }

  ctx.fillStyle = skin.line;
  for (const { x, y, depth } of effects.streaks) ctx.fillRect(x * width, y * height, 14 + depth * 46, 1 + depth);

  const put = ({ image, w, h }: Sprite, x: number, y: number) => ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  for (const item of world.items) {
    const left = item.x - item.w / 2;
    const top = item.y - item.h / 2;
    if (left > width) continue;
    switch (item.kind) {
      case "error":
        put(skin.errors[item.label], item.x, item.y);
        break;
      case "bug":
        put(skin.bug, item.x, item.y);
        break;
      case "shield":
        put(skin.shield, item.x, item.y);
        break;
      case "pixel":
        ctx.fillStyle = skin.accent;
        ctx.fillRect(left, top, item.w, item.h);
        break;
      default: {
        // A wall is painted as tall as the stage; only the end that faces the way through is shown.
        const { image } = item.kind === "wallTop" ? skin.wallTop : skin.wallBottom;
        const shown = (item.h / height) * image.height;
        ctx.drawImage(image, 0, item.kind === "wallTop" ? image.height - shown : 0, image.width, shown, left, top, item.w, item.h);
      }
    }
  }

  for (const spark of effects.sparks) {
    ctx.globalAlpha = Math.min(1, spark.life * 2);
    ctx.fillStyle = spark.danger ? skin.danger : skin.accent;
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;

  if (!effects.crashed) {
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.scale(ship.scale, ship.scale);
    ctx.rotate(ship.turn);
    // Just caught an error: the ship blinks for as long as nothing can hit it.
    if (world.time < world.safeUntil && Math.floor(world.time * 10) % 2) ctx.globalAlpha = 0.35;
    put(skin.ship, 0, 0);
    ctx.globalAlpha = 1;
    if (world.shield) {
      ctx.strokeStyle = skin.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, unit * 0.9, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.textAlign = "center";
  ctx.font = `700 ${unit * 0.5}px ${skin.font}`;
  for (const { text, x, y, age } of effects.floaters) {
    ctx.globalAlpha = 1 - (age / FLOATER_SECONDS) ** 2;
    ctx.fillStyle = skin.accent;
    ctx.fillText(text, Math.max(x, unit * 2.6), Math.max(unit, y - age * unit * 1.4));
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
