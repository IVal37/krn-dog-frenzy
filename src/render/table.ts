import { item } from '../data/ingredients';
import { SECTIONS } from '../data/sections';
import type { SectionId } from '../data/sections';
import { at, form, oval, stamp } from './art';
import { box, ellipse, H, INK, mix, noise, TEAL, W } from './draw';
import type { Ctx, Rect } from './draw';
import { paintRaw } from './extras';
import { drawIcon, drawPile, drawShaker, paintBatter, paintFill, SHELF } from './food';
import { solid, strand } from './solid';
import { paintTin } from './tin';

/** Where things stand on it: along the back, and along the front with the board in between. */
export const ROWS = { back: { x: 206, w: 790, y: 222, h: 92 }, front: { x: 184, w: 814, y: 508, h: 124 } };
/** Spaces groups of things out evenly along a row, round its middle and at `most` so far apart, with a `gap` between groups. */
export function row({ x, w, y, h, most }: Rect & { most: number }, groups: string[][], gap: number): { id: string; r: Rect }[][] {
  const count = groups.reduce((n, g) => n + g.length, 0);
  const spare = gap * (groups.length - 1);
  const wide = Math.min(most, (w - spare) / count);
  let at = x + (w - spare - wide * count) / 2;
  return groups.map((ids) => {
    const out = ids.map((id, i) => ({ id, r: { x: at + i * wide, y, w: wide, h } }));
    at += ids.length * wide + gap;
    return out;
  });
}

/** A rubber mat in the colour of its part of the ticket, under everything that goes in that part. */
export function drawMat(ctx: Ctx, r: Rect, section: SectionId): void {
  const { color } = SECTIONS[section];
  box(ctx, { x: r.x + 2, y: r.y + 5, w: r.w, h: r.h }, 18, 'rgba(24,22,56,.35)');
  box(ctx, r, 18, mix(color, '#1a1440', 0.18), INK, 3);
  box(ctx, { x: r.x + 5, y: r.y + 5, w: r.w - 10, h: r.h - 10 }, 14, undefined, mix(color, '#ffffff', 0.38), 2);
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

/** The middle of something standing in its place on the table. */
export function standing(id: string, r: Rect): { x: number; y: number } {
  const { category } = item(id);
  const x = r.x + r.w / 2;
  if (category === 'filling') return { x, y: r.y + 45 };
  if (category === 'sauce' || category === 'topping') return { x, y: r.y + r.h - 18 - SHELF[category].base * SHELF[category].scale };
  return { x, y: category === 'dusting' ? r.y + r.h - 46 : r.y + 62 };
}

/** An ingredient on the table: fillings in a loose pile, batters, coatings and dustings in tins, and bottles and shakers on their feet. `lit` marks the one in use. They have no names on them: they look like their pictures on the ticket. */
export function drawOnTable(ctx: Ctx, id: string, r: Rect, lit: boolean, taken: boolean): void {
  const { category } = item(id);
  const { x, y } = standing(id, r);
  if (category === 'sauce' || category === 'topping') {
    const { scale, base } = SHELF[category];
    const foot = y + base * scale;
    // Its place stays marked while it is away.
    ellipse(ctx, x + 3, foot, 17 * scale, 4.6 * scale, 'rgba(24,22,56,.26)'); ellipse(ctx, x + 1, foot, 12 * scale, 3 * scale, 'rgba(24,22,56,.42)');
    if (!taken) (category === 'sauce' ? drawIcon : drawShaker)(ctx, id, x, y, scale);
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
}

/** A side before it is warmed, in its tin. */
export function drawSideTin(ctx: Ctx, id: string, r: Rect, lit: boolean): void {
  const x = r.x + r.w / 2;
  const y = r.y + 42;
  if (lit) { ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = 26; for (let i = 0; i < 2; i++) ellipse(ctx, x, y + 6, 46, 30, 'rgba(46,230,214,.5)'); ctx.restore(); }
  tin(ctx, x, y);
  stamp(ctx, `filled:${id}`, x, y, 1, (c) => paintRaw(c, id), 52, { tall: 46, glow: false, most: 4 });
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
