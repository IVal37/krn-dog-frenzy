import { fillingsOn } from '../logic/tickets';
import type { Ticket } from '../logic/tickets';
import type { Ctx } from '../render/draw';
import { drawDog } from '../render/dog';
import { drawIcon } from '../render/food';
import { madeDog } from '../render/made';
import { drawLevels } from './common';

/** The drawing on the napkin: the dog, and everything that goes on it, in order but without a word. `wide` puts the two side by side. */
export function drawNapkin(ctx: Ctx, t: Ticket, w: number, h: number, wide: boolean): void {
  ctx.fillStyle = '#fbf6ea'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#e4dac6'; ctx.lineWidth = 1.5;
  ctx.beginPath(); if (wide) { ctx.moveTo(w * 0.45, 0); ctx.lineTo(w * 0.45, h); } else { ctx.moveTo(0, h * 0.34); ctx.lineTo(w, h * 0.34); } ctx.stroke();
  // Where somebody put a cup down.
  ctx.strokeStyle = 'rgba(150,98,48,.2)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(w * (wide ? 0.4 : 0.86), h * (wide ? 0.95 : 0.3), 36, 0.4, 5.4); ctx.stroke();
  const [dw, dh] = wide ? [w * 0.45, h] : [w, h * 0.34];
  drawDog(ctx, madeDog(t), dw * 0.46, dh / 2, dw / 520);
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
}
