/** Small drawing helpers and the shared palette. */
export type Ctx = CanvasRenderingContext2D;

export const W = 1280;
export const H = 720;
/** The part of the stage the stations draw in; the ticket panel sits to its right. */
export const WORK = { x: 0, y: 100, w: 1010, h: 550 };

export const INK = '#140f2e';
export const CREAM = '#fff3dc';
export const PINK = '#ff4f9a';
export const TEAL = '#2ee6d6';
export const AMBER = '#ffc24b';
export const DISPLAY = '"Black Han Sans", "Malgun Gothic", sans-serif';
export const BODY = '"IBM Plex Sans KR", "Malgun Gothic", system-ui, sans-serif';

export interface Rect { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }

export const inside = (p: Point, r: Rect, pad = 0): boolean =>
  p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;

export function box(ctx: Ctx, r: Rect, radius: number, fill?: string | CanvasGradient, stroke?: string, line = 3): void {
  ctx.beginPath();
  ctx.roundRect(r.x, r.y, r.w, r.h, radius);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = line; ctx.stroke(); }
}

export function text(
  ctx: Ctx, s: string, x: number, y: number, size: number, color = CREAM,
  opts: { align?: CanvasTextAlign; font?: string; weight?: number } = {},
): void {
  ctx.font = `${opts.weight ?? 500} ${size}px ${opts.font ?? BODY}`;
  ctx.textAlign = opts.align ?? 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function wrapText(ctx: Ctx, s: string, x: number, y: number, size: number, width: number, color = CREAM, weight = 500, middle = false): void {
  ctx.font = `${weight} ${size}px ${BODY}`;
  const lines: string[] = [];
  for (const word of s.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const up = middle ? (lines.length - 1) / 2 : 0;
  lines.forEach((l, i) => text(ctx, l, x, y + (i - up) * size * 1.15, size, color, { weight }));
}

export function neon(ctx: Ctx, s: string, x: number, y: number, size: number, color: string): void {
  ctx.save();
  ctx.font = `400 ${size}px ${DISPLAY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = color;
  ctx.shadowBlur = size * 0.6;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
  ctx.shadowBlur = size * 0.2;
  ctx.fillStyle = mix(color, '#ffffff', 0.65);
  ctx.fillText(s, x, y);
  ctx.restore();
}

export function ellipse(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

const parsed = new Map<string, [number, number, number]>();
function rgb(hex: string): [number, number, number] {
  let v = parsed.get(hex);
  if (!v) {
    const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
    const n = parseInt(h, 16);
    v = [n >> 16, (n >> 8) & 255, n & 255];
    parsed.set(hex, v);
  }
  return v;
}

export function mix(a: string, b: string, t: number): string {
  const x = rgb(a);
  const y = rgb(b);
  const k = Math.min(1, Math.max(0, t));
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('')}`;
}

/** Repeatable noise, so crumbs stay put from frame to frame. */
const table = (() => {
  let s = 1234567;
  return Float32Array.from({ length: 4096 }, () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  });
})();
export const noise = (i: number): number => table[(i * 131 + (i >> 5) * 17) & 4095];

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const ease = (from: number, to: number, dt: number, rate = 8): number =>
  from + (to - from) * (1 - Math.exp(-rate * dt));
