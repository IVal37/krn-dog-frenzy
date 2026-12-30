import { fillingsOn } from '../logic/tickets';
import type { Ticket } from '../logic/tickets';
import type { Ctx } from '../render/draw';
import { drawDog } from '../render/dog';
import { drawIcon } from '../render/food';
import { madeDog } from '../render/made';
import { drawHat } from '../render/room';
import { mass, texture } from '../render/paint';
import { noise } from '../render/draw';
import { rod } from '../render/art';
import { drawLevels } from './common';

/** What fifteen years in the ground do to paper: yellow, brown at the edges, creased, and stained. */
function age(ctx: Ctx, w: number, h: number): void {
  const small = Math.min(w, h);
  ctx.fillStyle = '#f6ecd2'; ctx.fillRect(0, 0, w, h);
  texture(ctx, 0, 0, w, h, 0.42, small / 150);
  const edge = small * 0.2;
  for (const [x0, y0, x1, y1] of [[0, 0, edge, 0], [w, 0, w - edge, 0], [0, 0, 0, edge], [0, h, 0, h - edge]]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(122,72,30,.36)'); g.addColorStop(0.35, 'rgba(150,96,44,.14)'); g.addColorStop(1, 'rgba(150,96,44,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  // Damp got into it, and so did some dirt.
  for (const [x, y, s] of [[0.96, 0.04, 0.3], [0.06, 0.97, 0.34], [0.62, 0.55, 0.16]]) {
    const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, s * small); g.addColorStop(0, 'rgba(134,84,36,.3)'); g.addColorStop(0.82, 'rgba(134,84,36,.2)'); g.addColorStop(0.93, 'rgba(112,64,26,.36)'); g.addColorStop(1, 'rgba(134,84,36,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  ctx.fillStyle = 'rgba(74,44,26,.42)';
  for (let i = 0; i < 38; i++) { const s = small * (0.002 + noise(i + 90) * 0.006); ctx.beginPath(); ctx.ellipse(noise(i + 10) * w, noise(i + 50) * h, s * 1.5, s, i, 0, 7); ctx.fill(); }
}
/** Where it was folded and screwed up. They go over the drawing too, which has rubbed off along them. */
function creases(ctx: Ctx, w: number, h: number): void {
  const k = Math.min(w, h) / 223;
  ctx.save(); ctx.lineCap = 'round';
  for (const [x0, y0, x1, y1, a] of [[0, 0.335, 1, 0.345, 1], [0, 0.672, 1, 0.66, 1], [0.505, 0, 0.495, 1, 0.9], [0, 0.12, 0.3, 0, 0.6], [1, 0.8, 0.7, 1, 0.6], [0.5, 0.34, 0.86, 0.12, 0.5], [0.5, 0.66, 0.14, 0.86, 0.5]]) {
    const mid = `${(x0 + x1) / 2 * w + 3 * k} ${(y0 + y1) / 2 * h - 2 * k}`;
    rod(ctx, `M${x0 * w} ${y0 * h}L${mid}L${x1 * w} ${y1 * h}`, `rgba(104,62,30,${0.42 * a})`, 1.5 * k);
    rod(ctx, `M${x0 * w} ${y0 * h + 1.7 * k}L${(x0 + x1) / 2 * w + 3 * k} ${(y0 + y1) / 2 * h - 0.3 * k}L${x1 * w} ${y1 * h + 1.7 * k}`, `rgba(255,248,224,${0.75 * a})`, 1.4 * k);
  }
  ctx.restore();
}
/** The whole of it, with ragged edges, a tear, and a corner gone. */
export function drawScrap(ctx: Ctx, w: number, h: number): void {
  const at: [number, number][] = [], step = 11, bite = (i: number): number => 0.6 + noise(i) * 3.6 + (noise(i + 300) > 0.88 ? 4 : 0);
  for (let x = 6; x < w - 30; x += step) at.push([x, bite(x)]);
  at.push([w - 31, 3], [w - 25, 13], [w - 15, 15], [w - 12, 25], [w - 3, 30]);
  for (let y = 41; y < h - 6; y += step) { if (Math.abs(y - h * 0.58) < step / 2) at.push([w - 3, y - 3], [w - 19, y + 1], [w - 4, y + 4]); else at.push([w - bite(y + 40), y]); }
  for (let x = w - 6; x > 6; x -= step) at.push([x, h - bite(x + 80)]);
  for (let y = h - 6; y > 6; y -= step) at.push([bite(y + 120), y]);
  mass(ctx, `M${at.map((p) => p.join(' ')).join('L')}z`, '#f6ecd2', 0.5, () => { age(ctx, w, h); });
}

/** The drawing on the napkin: the dog, and everything that goes on it, in order but without a word. `wide` puts the two side by side. `on` is what it is drawn on: the napkin as it is now, as it was when it was new, or nothing at all. */
export function drawNapkin(ctx: Ctx, t: Ticket, w: number, h: number, wide: boolean, on: 'old' | 'new' | 'scrap' = 'old'): void {
  if (on === 'new') { ctx.fillStyle = '#fbf6ea'; ctx.fillRect(0, 0, w, h); } else if (on === 'old') age(ctx, w, h);
  ctx.strokeStyle = '#e4dac6'; ctx.lineWidth = 1.5;
  ctx.beginPath(); if (wide) { ctx.moveTo(w * 0.45, 0); ctx.lineTo(w * 0.45, h); } else { ctx.moveTo(0, h * 0.34); ctx.lineTo(w, h * 0.34); } ctx.stroke();
  // Where somebody put a cup down.
  ctx.strokeStyle = 'rgba(150,98,48,.2)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(w * (wide ? 0.4 : 0.86), h * (wide ? 0.95 : 0.3), 36, 0.4, 5.4); ctx.stroke();
  const [dw, dh] = wide ? [w * 0.45, h] : [w, h * 0.34];
  drawDog(ctx, madeDog(t), dw * 0.46, dh / 2, dw / 520);
  // Whoever drew it signed it, in a way.
  drawHat(ctx, wide ? w * 0.065 : w * 0.12, wide ? h * 0.15 : h * 0.07, wide ? h / 330 : w / 330);
  const things = [...fillingsOn(t), t.batter, t.coating, 'fry', ...t.finish];
  const cols = wide ? 4 : 3;
  const rows = Math.ceil(things.length / cols);
  const [x0, y0] = wide ? [w * 0.47, 4] : [6, dh + 6];
  const [cw, ch] = [(w - x0 - 6) / cols, (h - y0 - 4) / rows];
  things.forEach((id, i) => {
    const x = x0 + (i % cols + 0.5) * cw;
    const y = y0 + (Math.floor(i / cols) + 0.5) * ch;
    const s = Math.min(cw, ch) / 52;
    if (id === 'fry') drawLevels(ctx, x, y, 40 * s, 27 * s, t.fry); else drawIcon(ctx, id, x, y, s);
  });
  if (on !== 'new') creases(ctx, w, h);
}
