import { at, form, rod } from './art';
import { H, mix, W } from './draw';
import type { Ctx } from './draw';

/**
 * What the alley and the shop are painted with. Everything is painted as if by day, then a sheet of light decides how much
 * of it can be seen, and whatever glows goes on top.
 */
export function sheet(k: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
  const x = c.getContext('2d')!;
  x.scale(k, k);
  return [c, x];
}
/** A blurred copy, by shrinking it and letting it be stretched again. */
export function soften(from: HTMLCanvasElement, size: number): HTMLCanvasElement {
  let now = from;
  for (let k = 0.5; ; k *= 0.5) {
    const to = Math.max(size, k), c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W * to)); c.height = Math.max(2, Math.round(H * to));
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(now, 0, 0, c.width, c.height);
    now = c;
    if (to === size) return now;
  }
}
let grit: HTMLCanvasElement | null = null;
/** Grain and stains, so that nothing is one flat colour. */
export function texture(ctx: Ctx, x: number, y: number, w: number, h: number, strength: number, size: number): void {
  if (!grit) {
    grit = document.createElement('canvas'); grit.width = grit.height = 256;
    const c = grit.getContext('2d')!, img = c.createImageData(256, 256);
    let s = 9; const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const coarse = [8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, next) }));
    const smooth = (t: number) => t * t * (3 - 2 * t);
    for (let i = 0; i < 65536; i++) {
      const px = i % 256, py = i >> 8;
      let v = next() * 0.3;
      for (const { n, v: grid } of coarse) { const u = (px / 256) * n, w2 = (py / 256) * n, a = Math.floor(u), b = Math.floor(w2), p = smooth(u - a), q = smooth(w2 - b); const G = (ii: number, jj: number) => grid[(jj % n) * n + (ii % n)]; v += ((G(a, b) * (1 - p) + G(a + 1, b) * p) * (1 - q) + (G(a, b + 1) * (1 - p) + G(a + 1, b + 1) * p) * q) * 0.175; }
      const o = Math.max(0, Math.min(255, 128 + (v - 0.5) * 380));
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = o; img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = strength;
  const p = ctx.createPattern(grit, 'repeat')!; p.setTransform(new DOMMatrix().scale(size)); ctx.fillStyle = p;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}
export const down = (ctx: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient => { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
export const across = (ctx: Ctx, x0: number, x1: number, ...stops: string[]): CanvasGradient => { const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
/** A shape with hardly any outline: the light has to show where it ends. */
export const mass = (ctx: Ctx, p: Path2D | string, fill: string, unit = 0.6, inside?: () => void): void => form(ctx, p, fill, { line: 1.1, unit, shade: 1.5, inside });
export function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, a = 0.75): void {
  at(ctx, x, y, 1, 0, () => { ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx); g.addColorStop(0, `rgba(8,5,26,${a})`); g.addColorStop(0.6, `rgba(8,5,26,${a * 0.62})`); g.addColorStop(1, 'rgba(8,5,26,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); });
}
/** A glass tube of light: wide and coloured outside, thin and nearly white inside. */
export function glow(ctx: Ctx, d: string, color: string, width = 4): void {
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  const p = new Path2D(d);
  ctx.shadowColor = color; ctx.shadowBlur = 9; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(p);
  ctx.shadowBlur = 0; ctx.strokeStyle = mix(color, '#ffffff', 0.72); ctx.lineWidth = width * 0.42; ctx.stroke(p);
  ctx.restore();
}

/** The same glass with nothing in it. */
export function unlit(ctx: Ctx, d: string, color: string, width = 4): void { rod(ctx, d, mix(color, '#5c5674', 0.78), width); rod(ctx, d, 'rgba(214,218,245,.3)', width * 0.25); }
