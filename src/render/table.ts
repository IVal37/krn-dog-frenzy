import { item } from '../data/ingredients';
import { at, form, oval, stamp } from './art';
import { box, CREAM, ellipse, H, INK, mix, noise, TEAL, text, W } from './draw';
import type { Ctx, Rect } from './draw';
import { paintRaw } from './extras';
import { drawIcon, drawPile, drawShaker, paintBatter, paintFill, SHELF } from './food';
import { solid, strand } from './solid';
import { paintTin } from './tin';

/** Where things stand on it: along the back, and along the front with the board in between. */
export const ROWS = { back: { x: 206, w: 796, y: 222, h: 92 }, front: { x: 176, w: 830, y: 512, h: 122 } };
/** Spaces things out evenly along a row, round its middle and at `most` so far apart. `gap` is extra room before the one at `after`. */
export function row({ x, w, y, h, most }: Rect & { most: number }, ids: string[], after = -1, gap = 0): { id: string; r: Rect }[] {
  const wide = Math.min(most, (w - gap) / ids.length);
  const from = x + (w - gap - wide * ids.length) / 2;
  return ids.map((id, i) => ({ id, r: { x: from + i * wide + (after >= 0 && i >= after ? gap : 0), y, w: wide, h } }));
}

/** The table top, from the wall to the front edge. It runs the whole width of the stall, and on under the ticket. */
const BACK = 224;
const FRONT = 638;

/** A long steel table against the wall that `wall` paints. */
export function drawTable(ctx: Ctx, wall: (ctx: Ctx) => void): void {
  wall(ctx);
  // Its shadow on the wall, then the top: brushed steel with a thick front edge.
  const shade = ctx.createLinearGradient(0, BACK - 16, 0, BACK);
  shade.addColorStop(0, 'rgba(8,6,30,0)'); shade.addColorStop(1, 'rgba(8,6,30,.6)');
  ctx.fillStyle = shade; ctx.fillRect(0, BACK - 16, W, 16);
  ctx.fillStyle = '#343a58'; ctx.fillRect(0, BACK, W, FRONT - BACK + 14);
  const steel = ctx.createLinearGradient(0, BACK, 0, FRONT);
  steel.addColorStop(0, '#7e87a4'); steel.addColorStop(0.45, '#8f98b3'); steel.addColorStop(1, '#a2abc4');
  ctx.fillStyle = steel; ctx.fillRect(0, BACK, W, FRONT - BACK);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, BACK, W, FRONT - BACK); ctx.clip();
  for (let i = 0; i < 58; i++) {
    ctx.fillStyle = `rgba(${i % 2 ? '255,255,255' : '40,46,80'},${0.03 + noise(i) * 0.04})`;
    ctx.fillRect(noise(i + 60) * 760 - 100, BACK + noise(i + 7) * (FRONT - BACK), 260 + noise(i + 30) * 420, 2);
  }
  const lamp = ctx.createRadialGradient(590, 410, 40, 590, 410, 460);
  lamp.addColorStop(0, 'rgba(235,240,255,.3)'); lamp.addColorStop(1, 'rgba(235,240,255,0)');
  ctx.fillStyle = lamp; ctx.fillRect(0, BACK, W, H);
  ctx.restore();
  ctx.fillStyle = 'rgba(240,244,255,.75)'; ctx.fillRect(0, FRONT - 2, W, 2.5);
  ctx.fillStyle = INK; ctx.fillRect(0, BACK - 1.5, W, 3);
}

/** An empty tin standing on the table. */
export const tin = (ctx: Ctx, x: number, y: number): void => stamp(ctx, 'tin', x, y, 1, (c) => {
  form(c, oval(3, 34, 48, 8), 'rgba(24,22,56,.32)', { line: 0, shade: 0 }); form(c, oval(2, 33, 42, 5), 'rgba(24,22,56,.32)', { line: 0, shade: 0 });
  paintTin(c);
}, 56, { tall: 46, glow: false });

/** A name card, standing in front of what it names. */
export function card(ctx: Ctx, name: string, x: number, y: number, room: number, lit: boolean, size: number): void {
  const wide = () => { ctx.font = `700 ${size}px "IBM Plex Sans KR"`; return ctx.measureText(name).width; };
  while (size > 12 && wide() > room - 11) size -= 0.5;
  const w = wide() + 11;
  box(ctx, { x: x - w / 2 + 2, y: y - 9, w, h: 24 }, 5, 'rgba(24,22,56,.4)');
  box(ctx, { x: x - w / 2, y: y - 12, w, h: 24 }, 5, lit ? '#c8f7ee' : CREAM, lit ? '#12a99c' : INK, lit ? 3 : 1.5);
  text(ctx, name, x, y + 1, size, INK, { weight: 700 });
}

/** The middle of something standing in its place on the table. */
export function standing(id: string, r: Rect): { x: number; y: number } {
  const { category } = item(id);
  const x = r.x + r.w / 2;
  if (category === 'filling') return { x, y: r.y + 34 };
  if (category === 'sauce' || category === 'topping') return { x, y: r.y + r.h - 29 - SHELF[category].base * SHELF[category].scale };
  return { x, y: category === 'dusting' ? r.y + r.h - 57 : r.y + 54 };
}

/** An ingredient on the table: fillings in a loose pile, batters, coatings and dustings in tins, and bottles and shakers on their feet. `lit` marks the one in use. */
export function drawOnTable(ctx: Ctx, id: string, name: string, r: Rect, lit: boolean, taken: boolean): void {
  const { category } = item(id);
  const { x, y } = standing(id, r);
  if (category === 'sauce' || category === 'topping') {
    const { scale, base } = SHELF[category];
    const foot = y + base * scale;
    // Its place stays marked while it is away.
    ellipse(ctx, x + 3, foot, 17 * scale, 4.6 * scale, 'rgba(24,22,56,.26)'); ellipse(ctx, x + 1, foot, 12 * scale, 3 * scale, 'rgba(24,22,56,.42)');
    if (!taken) (category === 'sauce' ? drawIcon : drawShaker)(ctx, id, x, y, scale);
    card(ctx, name, x, r.y + r.h - 13, r.w - 4, lit, 14);
    return;
  }
  if (lit) {
    ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = 26;
    for (let i = 0; i < 2; i++) ellipse(ctx, x, y + 8, category === 'filling' ? 70 : 48, 34, 'rgba(46,230,214,.5)');
    ctx.restore();
  }
  if (category === 'filling') drawPile(ctx, id, x, y, taken);
  else at(ctx, x, y, category === 'dusting' ? 0.86 : 1, 0, () => {
    tin(ctx, 0, 0);
    stamp(ctx, `filled:${id}`, 0, 0, 1, (c) => (category === 'batter' ? paintBatter : paintFill)(c, id), 52, { tall: 46, glow: false, most: 4 });
  });
  card(ctx, name, x, r.y + r.h - 13, r.w - 4, lit, category === 'filling' ? 16 : 14);
}

/** A side before it is warmed, in its tin. */
export function drawSideTin(ctx: Ctx, id: string, name: string, r: Rect, lit: boolean): void {
  const x = r.x + r.w / 2;
  const y = r.y + 30;
  if (lit) { ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = 26; for (let i = 0; i < 2; i++) ellipse(ctx, x, y + 6, 46, 30, 'rgba(46,230,214,.5)'); ctx.restore(); }
  tin(ctx, x, y);
  stamp(ctx, `filled:${id}`, x, y, 1, (c) => paintRaw(c, id), 52, { tall: 46, glow: false, most: 4 });
  card(ctx, name, x, y + 41, r.w - 6, lit, 14);
}

/** What comes along when a batter or coating is dragged to the dog: a ladle of it, or a handful. */
export function drawScoop(ctx: Ctx, id: string, x: number, y: number): void {
  const { category, color } = item(id);
  if (category === 'coating') { drawIcon(ctx, id, x, y, 1); return; }
  const steel = { gloss: 0.9, tight: 20, dusk: '#1c1c46', ink: '#33335a' };
  stamp(ctx, `ladle:${id}`, x, y, 1, (c) => {
    strand(c, 'M16-6L44-46', '#c3c9e4', 5, steel);
    solid(c, 'M-22-6C-21 12-10 18 0 18C10 18 21 12 22-6z', '#c3c9e4', { ...steel, round: 12, line: 1.3 });
    solid(c, oval(0, -6, 22, 8), mix('#c3c9e4', '#ffffff', 0.4), { ...steel, round: 2, line: 1.1 });
    solid(c, oval(0, -5, 18, 5.6), color, { round: 4, tall: 0.5, gloss: 0.7, tight: 14, line: 0.8 });
    solid(c, 'M-15-1C-13 6-14 9-12 11C-10 12-9 9-9 6C-8 3-7 2-6 1z', color, { round: 2.4, gloss: 0.7, line: 0.7 });
  }, 54);
}
