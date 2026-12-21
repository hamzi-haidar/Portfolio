/** Where the hero's name has ink, as evenly spaced points: the homes of its particles (see nameParticles.ts). */
export type Ink = {
  /** Changes when the name is laid out differently (a resize, a font that arrived): the points are then out of date. */
  key: string;
  count: number;
  /** Distance between two neighbouring points (px). */
  gap: number;
  fontSize: number;
  /** Every point, in random order, in px from the name's top-left corner. */
  homeX: Float32Array;
  homeY: Float32Array;
  /** Which letter each point belongs to. */
  letter: Uint8Array;
  /** The same number of points spread over the message, set in the name's typeface in the same place. */
  messageX: Float32Array;
  messageY: Float32Array;
};

type Points = { x: number; y: number }[];

/** More particles than this add cost, not beauty; on a big screen they are spaced further apart instead. */
export const MAX_POINTS = 6000;
/** Never closer together than this (px): the letters should still read as pixels. */
const MIN_GAP = 2;
/** Room (px) around the letters, for strokes that stick out of their box. */
const PAD = 24;

/** The last letter moves with every change of size or font. */
export const inkKey = (name: HTMLElement, letters: HTMLElement[]) => {
  const end = letters[letters.length - 1];
  return [name.offsetWidth, end.offsetLeft, end.offsetTop].join();
};

const shuffle = (points: Points) => {
  for (let i = points.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [points[i], points[j]] = [points[j], points[i]];
  }
  return points;
};

/**
 * Every letter's box, in px from the name's top-left corner. Offsets rather than screen positions: those would include
 * whatever moves the letters for a moment (flying in, a hover, the hero scrolling away).
 */
const measureLetters = (name: HTMLElement, letters: HTMLElement[]) =>
  letters.map((el) => {
    const left = el.offsetLeft - name.offsetLeft;
    const top = el.offsetTop - name.offsetTop;
    return { text: el.textContent ?? "", left, right: left + el.offsetWidth, top, bottom: top + el.offsetHeight };
  });

/** Reads the ink of the name and of the message. Null when there is no canvas to draw them on. */
export function readInk(name: HTMLElement, letters: HTMLElement[], message: string): Ink | null {
  const boxes = measureLetters(name, letters);
  const left = Math.min(0, ...boxes.map((b) => b.left)) - PAD;
  const top = Math.min(...boxes.map((b) => b.top)) - PAD;
  const width = Math.ceil(Math.max(name.offsetWidth, ...boxes.map((b) => b.right)) + PAD - left);
  const height = Math.ceil(Math.max(...boxes.map((b) => b.bottom)) + PAD - top);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.translate(-left, -top);

  /** Points `gap` apart on whatever is drawn, then a clean canvas. `gap` depends on how much ink there is. */
  const sample = (gapFor: (inked: number) => number) => {
    const pixels = ctx.getImageData(0, 0, width, height).data;
    ctx.clearRect(left, top, width, height);
    let inked = 0;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 128) inked++;
    const gap = gapFor(inked);
    const points: Points = [];
    for (let y = gap / 2; y < height; y += gap)
      for (let x = gap / 2; x < width; x += gap)
        if (pixels[((y | 0) * width + (x | 0)) * 4 + 3] > 128) points.push({ x: x + left, y: y + top });
    return { gap, points: shuffle(points) };
  };

  const { fontStyle, fontWeight, fontSize, fontFamily } = getComputedStyle(letters[0]);
  const size = parseFloat(fontSize);
  const font = (px: number) => `${fontStyle} ${fontWeight} ${px}px ${fontFamily}`;
  ctx.font = font(size);
  for (const b of boxes) {
    // Browsers centre the font's own height in the line, which gives the baseline.
    const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText(b.text);
    ctx.fillText(b.text, b.left, (b.top + b.bottom + ascent - descent) / 2);
  }
  const { gap, points } = sample((inked) => Math.max(MIN_GAP, Math.sqrt(inked / MAX_POINTS)));
  const count = points.length;
  if (count === 0) return null;

  // The message, over the letters' middle, but moved or shrunk to stay within the name's own width.
  const fit = Math.min(1, name.offsetWidth / ctx.measureText(message).width);
  ctx.font = font(size * fit);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const half = ctx.measureText(message).width / 2;
  const middle = (Math.min(...boxes.map((b) => b.left)) + Math.max(...boxes.map((b) => b.right))) / 2;
  ctx.fillText(message, Math.min(Math.max(middle, half), name.offsetWidth - half), top + height / 2);
  const spots = sample((inked) => Math.sqrt(inked / count)).points;

  return {
    key: inkKey(name, letters),
    count,
    gap,
    fontSize: size,
    homeX: Float32Array.from(points, (p) => p.x),
    homeY: Float32Array.from(points, (p) => p.y),
    letter: Uint8Array.from(points, (p) =>
      Math.max(0, boxes.findIndex((b) => p.x >= b.left && p.x < b.right && p.y >= b.top && p.y < b.bottom)),
    ),
    messageX: Float32Array.from(points, (_, i) => spots[i % spots.length].x),
    messageY: Float32Array.from(points, (_, i) => spots[i % spots.length].y),
  };
}
