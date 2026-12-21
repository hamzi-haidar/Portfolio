/**
 * Draws thousands of small streaks in a single call, on the graphics chip. A 2D canvas needs one call for each, which
 * is what made a phone stutter. Each streak is a square stretched back along the way it came, fading toward its tail.
 */
export type ParticleRenderer = {
  canvas: HTMLCanvasElement;
  /** Size in CSS px, and the colours that streaks refer to by index. */
  setup: (width: number, height: number, colours: string[]) => void;
  /** Adds a streak to the next frame: its head, the way back to its tail, its thickness, opacity and colour. */
  add: (x: number, y: number, tailX: number, tailY: number, size: number, alpha: number, colour: number) => void;
  /** Draws everything added since the last call. */
  draw: () => void;
  /** Forgets everything added since the last call, and leaves the canvas as it is. */
  skip: () => void;
  /** Frees the canvas memory until the next setup. */
  release: () => void;
  dispose: () => void;
};

/** Numbers per streak, in the order `add` takes them. */
const STRIDE = 7;
const MAX_COLOURS = 16;
/** Sharper than this isn't visible on squares this small, but the cost is. */
const MAX_DENSITY = 2;

const VERTEX = `#version 300 es
layout(location = 0) in vec4 move;
layout(location = 1) in vec3 look;
uniform vec2 stage;
uniform vec3 colours[${MAX_COLOURS}];
out vec2 at;
flat out vec2 reach;
flat out vec4 paint;
void main() {
  float tail = length(move.zw);
  vec2 along = tail > 0.01 ? -move.zw / tail : vec2(1.0, 0.0);
  reach = vec2(tail + look.x, look.x) * 0.5;
  // One px more on every side, for the smooth edge.
  at = (vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0) * (reach + 1.0);
  vec2 p = move.xy + move.zw * 0.5 + along * at.x + vec2(-along.y, along.x) * at.y;
  gl_Position = vec4((p / stage * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
  paint = vec4(colours[int(look.z)], 1.0) * look.y;
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
flat in vec2 reach;
flat in vec4 paint;
uniform float density;
out vec4 colour;
void main() {
  vec2 over = abs(at) - reach;
  float edge = clamp(0.5 - max(over.x, over.y) * density, 0.0, 1.0);
  // Full strength over the head, then fading to nothing at the tail. A square at rest has no tail.
  float head = 2.0 * reach.y;
  float fade = clamp((at.x + reach.x) / max(2.0 * reach.x - head, 0.001), 0.0, 1.0);
  colour = paint * edge * (reach.x - reach.y < 0.25 ? 1.0 : fade);
}`;

/** Any CSS colours as red, green and blue from 0 to 1, in one list. Read back together: every read makes the page wait. */
function toRgb(colours: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = colours.length;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return colours.flatMap(() => [1, 1, 1]);
  colours.forEach((colour, i) => {
    ctx.fillStyle = colour;
    ctx.fillRect(i, 0, 1, 1);
  });
  return Array.from(ctx.getImageData(0, 0, colours.length, 1).data, (v) => v / 255).filter((_, i) => i % 4 < 3);
}

/** Null where WebGL 2 isn't available. */
export function createParticleRenderer(capacity: number): ParticleRenderer | null {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  const bytes = STRIDE * Float32Array.BYTES_PER_ELEMENT;
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, bytes, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, bytes, 4 * Float32Array.BYTES_PER_ELEMENT);
  for (const location of [0, 1]) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribDivisor(location, 1);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const streaks = new Float32Array(capacity * STRIDE);
  let used = 0;
  const resize = (width: number, height: number) => {
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  };

  return {
    canvas,
    setup(width, height, colours) {
      const density = Math.min(devicePixelRatio || 1, MAX_DENSITY);
      resize(Math.round(width * density), Math.round(height * density));
      gl.uniform2f(gl.getUniformLocation(program, "stage"), width, height);
      gl.uniform1f(gl.getUniformLocation(program, "density"), density);
      gl.uniform3fv(gl.getUniformLocation(program, "colours"), toRgb(colours.slice(0, MAX_COLOURS)));
    },
    add(x, y, tailX, tailY, size, alpha, colour) {
      if (used + STRIDE > streaks.length) return;
      streaks[used] = x;
      streaks[used + 1] = y;
      streaks[used + 2] = tailX;
      streaks[used + 3] = tailY;
      streaks[used + 4] = size;
      streaks[used + 5] = alpha;
      streaks[used + 6] = colour;
      used += STRIDE;
    },
    draw() {
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, streaks.subarray(0, used), gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, used / STRIDE);
      used = 0;
    },
    skip() {
      used = 0;
    },
    release: () => resize(1, 1),
    dispose: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
