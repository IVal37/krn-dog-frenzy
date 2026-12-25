import { PINK, TEAL } from './draw';
import type { Ctx } from './draw';
import { part, path } from './people/brush';

/**
 * Icons are painted with the same brush as the customers: shapes outlined in a dark shade of their own colour,
 * soft shading, and light from the neon signs along the edges. Each is drawn in a 48 by 48 box round 0, 0.
 */
const HALF = 32;
const sprites = new Map<string, HTMLCanvasElement>();
/** Lettering is painted with whatever font is loaded, so this runs again once the real one is. */
export const clearSprites = (): void => sprites.clear();

function sheet(res: number, half: number, tall: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = half * 2 * res; canvas.height = tall * 2 * res;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(res, res); ctx.translate(half, tall);
  return [canvas, ctx];
}
const lay = (ctx: Ctx, img: HTMLCanvasElement, half: number, tall: number, dx = 0): void => ctx.drawImage(img, dx - half, -tall, half * 2, tall * 2);

/** Pink light down the left edge, teal down the right. */
function edgeLight(art: HTMLCanvasElement, ctx: Ctx, res: number, half: number, tall: number): void {
  const rims = ([[PINK, 1.3], [TEAL, -1.3]] as const).map(([color, dx]) => {
    const [rim, r] = sheet(res, half, tall);
    lay(r, art, half, tall);
    r.globalCompositeOperation = 'destination-out'; lay(r, art, half, tall, (dx * half) / HALF);
    r.globalCompositeOperation = 'source-in'; r.fillStyle = color; r.fillRect(-half, -tall, half * 2, tall * 2);
    return rim;
  });
  ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.5;
  for (const rim of rims) lay(ctx, rim, half, tall);
}

interface Size { tall?: number; glow?: boolean; most?: number }
/** A painted icon at the size it is needed, kept so it is only painted once for each. */
export function sprite(ctx: Ctx, key: string, scale: number, draw: (ctx: Ctx) => void, half = HALF, { tall = half, glow = true, most = 8 }: Size = {}): HTMLCanvasElement {
  const now = ctx.getTransform();
  const need = Math.hypot(now.a, now.b) * scale;
  const res = Math.min(most, need <= 1 ? 1 : need <= 2 ? 2 : need <= 4 ? 4 : 8);
  const id = `${key}@${res}`;
  let art = sprites.get(id);
  if (!art) {
    const made = sheet(res, half, tall);
    made[1].save(); draw(made[1]); made[1].restore();
    if (glow) edgeLight(made[0], made[1], res, half, tall);
    sprites.set(id, art = made[0]);
  }
  return art;
}
/** Draws a painted icon. `half` is how far it reaches from its middle, and `tall` how far up and down. */
export function stamp(ctx: Ctx, key: string, x: number, y: number, scale: number, draw: (ctx: Ctx) => void, half = HALF, size: Size = {}): void {
  const { tall = half } = size;
  const art = sprite(ctx, key, scale, draw, half, size);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(art, x - half * scale, y - tall * scale, half * 2 * scale, tall * 2 * scale);
}

// Shapes

export const rr = (x: number, y: number, w: number, h: number, r: number): Path2D => path((p) => p.roundRect(x, y, w, h, r));
export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): Path2D => path((p) => p.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2));

export interface Form { line?: number; shade?: number; unit?: number; warm?: boolean; inside?: () => void }
/** One solid part of an icon. */
export const form = (ctx: Ctx, p: Path2D | string, fill: string, { line = 1.8, ...rest }: Form = {}): void =>
  part(ctx, typeof p === 'string' ? new Path2D(p) : p, fill, { line, unit: 0.3, ...rest });

/** A line with round ends. With an outline, it is a rod, wire or stalk. */
export function rod(ctx: Ctx, d: string, color: string, width: number, outline?: string): void {
  const p = new Path2D(d);
  ctx.lineCap = ctx.lineJoin = 'round';
  if (outline) { ctx.strokeStyle = outline; ctx.lineWidth = width + 3; ctx.stroke(p); }
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(p);
}
/** Soft light behind something bright. */
export function halo(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},.75)`); g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export const shine = (ctx: Ctx, d: string, width = 2, strength = 0.65): void => rod(ctx, d, `rgba(255,255,255,${strength})`, width);

/** Draws something moved, turned and scaled. */
export function at(ctx: Ctx, x: number, y: number, scale: number, turn: number, draw: () => void): void {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.scale(scale, scale); draw(); ctx.restore();
}
