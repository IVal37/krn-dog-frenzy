import { mix } from '../draw';
import type { Ctx } from '../draw';

export const path = (draw: (p: Path2D) => void): Path2D => { const p = new Path2D(); draw(p); return p; };
/** Outlines are a dark shade of the part's own colour, never plain black. */
export const edge = (color: string): string => mix(color, '#1c0f2b', 0.66);
/** The same for pale food, which would turn grey: browned instead. */
export const crust = (color: string): string => mix(mix(color, '#b8641f', 0.55), '#2a0d1c', 0.52);

const SHADES = [[-10, -8, 34, '40,12,80', 0.13], [-6, -5, 17, '40,12,80', 0.15], [8, 8, 13, '255,244,225', 0.17]] as const;

/** Fills a part, paints soft shading along its far side, then outlines it. `inside` draws on it, kept within its edges. `unit` shrinks the shading for small things, and `warm` browns it for pale food. */
export function part(ctx: Ctx, p: Path2D, fill: string, { line = 4.5, shade = 1, unit = 1, warm = false, inside }: { line?: number; shade?: number; unit?: number; warm?: boolean; inside?: () => void } = {}): void {
  ctx.fillStyle = fill;
  ctx.fill(p);
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.clip(p);
  if (inside) { ctx.save(); inside(); ctx.restore(); }
  if (shade) for (const [x, y, w, c, a] of SHADES) {
    ctx.save();
    ctx.translate(x * unit, y * unit);
    ctx.strokeStyle = `rgba(${warm && c === '40,12,80' ? '150,70,10' : c},${a * shade})`; ctx.lineWidth = w * unit;
    ctx.stroke(p);
    ctx.restore();
  }
  ctx.restore();
  if (line) { ctx.strokeStyle = (warm ? crust : edge)(fill); ctx.lineWidth = line; ctx.stroke(p); }
}

/** Curved strokes, each as start, bend and end points. */
export function strokes(ctx: Ctx, color: string, width: number, rows: number[][]): void {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  for (const [x0, y0, cx, cy, x1, y1] of rows) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke(); }
}

/** An oval with a bumpy edge, for curls and fur. */
export const fluffy = (cx: number, cy: number, rx: number, ry: number, bumps: number, out: number): Path2D => path((p) => {
  const at = (a: number, k: number): [number, number] => [cx + Math.cos(a) * (rx + k), cy + Math.sin(a) * (ry + k)];
  p.moveTo(...at(0, 0));
  for (let i = 0; i < bumps; i++) {
    const a = (i / bumps) * Math.PI * 2;
    const b = ((i + 1) / bumps) * Math.PI * 2;
    p.quadraticCurveTo(...at((a + b) / 2, out), ...at(b, 0));
  }
  p.closePath();
});

export const star = (ctx: Ctx, x: number, y: number, r: number, color = '#ffffff'): void => {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - r);
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) ctx.quadraticCurveTo(x, y, x + dx * r, y + dy * r);
  ctx.fill();
};
