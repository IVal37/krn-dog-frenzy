import { mix } from './draw';
import type { Ctx } from './draw';
import { edge } from './people/brush';

/**
 * Paints food and metal as lit, solid things: a shape is puffed up from its edges, roughened and dented, then lit
 * from the upper left. It works pixel by pixel, so only use it inside `stamp`, which keeps the finished picture.
 */
export interface Solid {
  /** How far in from the edge the surface curves before it is flat. */
  round?: number;
  /** How tall it stands, next to how round it is. */
  tall?: number;
  /** Roughness: how high the bumps are, and how many there are per unit. */
  bump?: number; grain?: number;
  /** Patchy colour, 0 to 1. */
  tone?: number;
  /** Shine, 0 to 1, and how tight the highlight is. */
  gloss?: number; tight?: number;
  /** Outline, in a dark shade of its own colour unless `ink` is given. */
  line?: number; ink?: string;
  /** What it is coloured with, kept within its edges. */
  inside?: (ctx: Ctx) => void;
  /** Anything drawn here is pressed into it, `depth` deep. */
  carve?: (ctx: Ctx) => void; depth?: number;
  /** Paints the outline of the path as a tube this wide, instead of filling it. */
  tube?: number;
  /** Soft shadow on whatever is already painted underneath. */
  drop?: number;
  /** How far it can reach from 0, 0. Small pieces are much quicker with this. */
  reach?: number;
  seed?: number;
  /** Colour of its shaded side. */
  dusk?: string;
}

const LIGHT = [-0.46, -0.68, 0.571];
/** Halfway between the light and the eye, where the shine is. */
const HALFWAY = (() => { const v = [LIGHT[0], LIGHT[1], LIGHT[2] + 1]; const n = Math.hypot(...v); return v.map((x) => x / n); })();

const hash = (x: number, y: number, s: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
/** Smooth noise from 0 to 1. */
function smoothNoise(x: number, y: number, s: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const rough = (x: number, y: number, s: number): number => smoothNoise(x, y, s) * 0.55 + smoothNoise(x * 2.1, y * 2.1, s + 1) * 0.3 + smoothNoise(x * 4.3, y * 4.3, s + 2) * 0.15;

/** Spare canvases, as something painted `inside` may be solid too. */
const spare: Ctx[] = [];
let deep = 0;
function borrow(w: number, h: number): Ctx {
  const ctx = (spare[deep] ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true })!);
  deep++;
  if (ctx.canvas.width < w || ctx.canvas.height < h) { ctx.canvas.width = Math.max(w, ctx.canvas.width); ctx.canvas.height = Math.max(h, ctx.canvas.height); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

function blur(a: Float32Array, w: number, h: number, r: number): void {
  if (r < 1) return;
  const b = new Float32Array(a.length);
  const pass = (from: Float32Array, to: Float32Array, n: number, m: number, step: number, row: number) => {
    for (let j = 0; j < m; j++) {
      const at = j * row;
      let sum = 0;
      for (let i = -r; i <= r; i++) sum += i < 0 || i >= n ? 0 : from[at + i * step];
      for (let i = 0; i < n; i++) {
        to[at + i * step] = sum / (r * 2 + 1);
        sum += (i + r + 1 < n ? from[at + (i + r + 1) * step] : 0) - (i - r >= 0 ? from[at + (i - r) * step] : 0);
      }
    }
  };
  pass(a, b, w, h, 1, w); pass(b, a, h, w, w, 1);
}

const channels = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function solid(ctx: Ctx, shape: Path2D | string, color: string, o: Solid = {}): void {
  const { round = 8, tall = 1, bump = 0, grain = 0.3, tone = 0, gloss = 0.25, tight = 26, line = 1, depth = 1, tube, drop = 0, seed = 7, dusk = '#4a1640' } = o;
  const p = typeof shape === 'string' ? new Path2D(shape) : shape;
  const m = ctx.getTransform();
  const k = Math.hypot(m.a, m.b);
  const { canvas } = ctx;
  // The part of the sheet it can cover.
  const far = o.reach ? o.reach * k + 3 : Infinity;
  let x0 = Math.max(0, Math.floor(m.e - far)), y0 = Math.max(0, Math.floor(m.f - far));
  let w = Math.min(canvas.width, Math.ceil(m.e + far)) - x0, h = Math.min(canvas.height, Math.ceil(m.f + far)) - y0;
  if (w <= 2 || h <= 2) return;
  const left = x0, top = y0;
  const place = (c: Ctx) => c.setTransform(m.a, m.b, m.c, m.d, m.e - left, m.f - top);

  const art = borrow(w, h);
  art.save();
  place(art);
  art.lineCap = art.lineJoin = 'round';
  if (tube) { art.strokeStyle = color; art.lineWidth = tube; art.stroke(p); } else { art.fillStyle = color; art.fill(p); }
  if (o.inside) { art.globalCompositeOperation = 'source-atop'; o.inside(art); }
  art.restore();
  // From here on, only the part it really covers.
  const seen = new Uint32Array(art.getImageData(0, 0, w, h).data.buffer);
  let l0 = w, r0 = -1, t0 = h, b0 = -1;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (seen[i]) { if (x < l0) l0 = x; if (x > r0) r0 = x; if (y < t0) t0 = y; b0 = y; }
  if (r0 < 0) { deep--; return; }
  const fullW = w, fullH = h;
  l0 = Math.max(0, l0 - 1); t0 = Math.max(0, t0 - 1);
  w = Math.min(w, r0 + 2) - l0; h = Math.min(h, b0 + 2) - t0;
  x0 += l0; y0 += t0;
  const img = art.getImageData(l0, t0, w, h);
  const px = img.data;

  let dents: Uint8ClampedArray | null = null;
  if (o.carve) {
    const c = borrow(fullW, fullH);
    c.save(); place(c); c.fillStyle = c.strokeStyle = '#ffffff'; c.lineCap = c.lineJoin = 'round'; o.carve(c); c.restore();
    dents = c.getImageData(l0, t0, w, h).data;
    deep--;
  }

  // How far in from the edge each pixel is.
  const size = w * h;
  const inset = new Float32Array(size);
  for (let i = 0; i < size; i++) inset[i] = px[i * 4 + 3] > 127 ? 1e4 : 0;
  const D = Math.SQRT2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!inset[i]) continue;
    // Past the edge of the sheet counts as outside.
    const up = y ? inset[i - w] : 0, left = x ? inset[i - 1] : 0;
    inset[i] = Math.min(inset[i], up + 1, left + 1, (x && y ? inset[i - w - 1] : 0) + D, (y && x < w - 1 ? inset[i - w + 1] : 0) + D);
  }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
    const i = y * w + x;
    if (!inset[i]) continue;
    const down = y < h - 1 ? inset[i + w] : 0, right = x < w - 1 ? inset[i + 1] : 0;
    inset[i] = Math.min(inset[i], down + 1, right + 1, (x < w - 1 && y < h - 1 ? inset[i + w + 1] : 0) + D, (y < h - 1 && x ? inset[i + w - 1] : 0) + D);
  }
  const R = Math.max(1, round * k);
  const high = new Float32Array(size);
  for (let i = 0; i < size; i++) if (inset[i]) { const t = Math.min(1, inset[i] / R); high[i] = R * tall * Math.sqrt(1 - (1 - t) ** 2); }
  blur(high, w, h, Math.round(R * 0.16));
  // Roughness is fixed to the thing itself, so it turns with it.
  const inv = m.inverse();
  const patch = new Float32Array(size);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!inset[i]) continue;
    const X = x + x0, Y = y + y0;
    const u = inv.a * X + inv.c * Y + inv.e, v = inv.b * X + inv.d * Y + inv.f;
    if (bump) high[i] += (rough(u * grain + 50, v * grain + 50, seed) - 0.5) * bump * k * 2;
    if (tone) patch[i] = (rough(u * grain * 0.5 + 90, v * grain * 0.5 + 90, seed + 9) - 0.5) * tone * 1.6;
    if (dents) high[i] -= (dents[i * 4 + 3] / 255) * depth * k;
  }

  const [dr, dg, db] = channels(dusk).map((c) => c / 255);
  const [lx, ly, lz] = LIGHT, [hx, hy, hz] = HALFWAY;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, q = i * 4;
    if (!px[q + 3]) continue;
    const here = high[i];
    const l = x && inset[i - 1] ? high[i - 1] : here, r = x < w - 1 && inset[i + 1] ? high[i + 1] : here;
    const t = y && inset[i - w] ? high[i - w] : here, b = y < h - 1 && inset[i + w] ? high[i + w] : here;
    let nx = (l - r) / 2, ny = (t - b) / 2;
    const n = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    nx *= n; ny *= n;
    const lit = Math.max(0, nx * lx + ny * ly + n * lz) / lz;
    const rim = Math.min(1, inset[i] / (R * 0.4 + 1));
    let light = (0.36 + 0.64 * lit) * (0.74 + 0.26 * rim) * (1 + patch[i]);
    const shine = gloss * Math.max(0, nx * hx + ny * hy + n * hz) ** tight * 235;
    // A little light comes back up off the counter on the far side.
    const back = Math.max(0, nx * 0.62 + ny * 0.6) * 26;
    const over = Math.max(0, Math.min(0.5, (light - 1) * 0.62));
    light = Math.min(1, light);
    const s = 1 - light;
    px[q] = px[q] * (light + s * dr) * (1 - over) + 255 * over + shine + back * 0.75;
    px[q + 1] = px[q + 1] * (light + s * dg) * (1 - over) + 246 * over + shine + back * 0.8;
    px[q + 2] = px[q + 2] * (light + s * db) * (1 - over) + 226 * over + shine + back;
  }
  art.putImageData(img, l0, t0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const put = () => ctx.drawImage(art.canvas, l0, t0, w, h, x0, y0, w, h);
  if (drop) {
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.shadowColor = 'rgba(38,10,34,.75)'; ctx.shadowBlur = drop * k * 1.6; ctx.shadowOffsetX = drop * k * 0.35; ctx.shadowOffsetY = drop * k * 0.8;
    put();
    ctx.restore();
  }
  put();
  ctx.restore();
  deep--;
  if (!line) return;
  const ink = o.ink ?? mix(edge(color), color, 0.12);
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = ink; ctx.lineWidth = line;
  if (!tube) ctx.stroke(p);
  ctx.restore();
}

/** A round strand, wire or stalk. */
export function strand(ctx: Ctx, d: Path2D | string, color: string, width: number, { line = 0.9, ink, ...o }: Solid = {}): void {
  const p = typeof d === 'string' ? new Path2D(d) : d;
  if (line) {
    ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
    ctx.strokeStyle = ink ?? edge(color); ctx.lineWidth = width + line * 2; ctx.stroke(p); ctx.restore();
  }
  solid(ctx, p, color, { round: width / 2, tube: width, line: 0, ...o });
}
