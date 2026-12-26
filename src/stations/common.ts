import type { App, DropArea } from '../app';
import { FRY_LEVELS } from '../data/ingredients';
import { COLS, spreadPercent, tooMuch } from '../logic/grid';
import type { Grid } from '../logic/grid';
import type { FryZones } from '../logic/scoring';
import type { Order } from '../logic/shift';
import { HOME } from '../logic/tutorial';
import { BALANCE } from '../data/balance';
import type { FryLevel } from '../data/balance';
import { ALERT, AMBER, box, CREAM, DISPLAY, ellipse, INK, inside, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { BURNT, cookColor, drawDog, roomFor } from '../render/dog';
import { drawTray } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawIcon } from '../render/food';
import { drawPicture, drawSymbol } from '../render/icons';
import { TrashBin } from '../render/trash';
import type { BinSpot } from '../render/trash';

export interface Bin { id: string; r: Rect }

/** Where the spread map sits for a board centred on cx. */
export const mapRect = (cx: number, y: number): Rect => ({ x: cx - 182, y, w: 364, h: 100 });

/** The trash is always on the left, as far as can be from the way on at the bottom right. It is a bin let into the table, half way up it, or into a counter of its own at Fry. */
export const BINS: Record<'table' | 'fry', Rect> = { table: { x: 12, y: 350, w: 162, h: 162 }, fry: { x: 14, y: 112, w: 206, h: 130 } };

/** The opening of the trash, in the middle of its place. */
export function binAt(r: Rect): BinSpot {
  const mid = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  return r === BINS.table ? { ...mid, w: 140, h: 132, rise: 58 } : { ...mid, y: mid.y + 3, w: 170, h: 102, rise: 16 };
}

export function drawBinArea(ctx: Ctx, { trash, fx, clock }: App, r: Rect, awake: boolean): void {
  if (r !== BINS.table) { steelTop(ctx, r); box(ctx, r, 18, undefined, STEEL_EDGE, 3); }
  trash.draw(ctx, binAt(r), awake, fx.calm ? 0.5 : (Math.sin(clock * 5) + 1) / 2, fx.calm);
}

/** Both sizes of bin, shut and open, for painting ahead of time. */
export const binArt = (ctx: Ctx): (() => void)[] => Object.values(BINS).flatMap((r) => [0, 1].map((open) => () => new TrashBin(open).draw(ctx, binAt(r), false, 0, true)));

/** Where a dog goes from the Build station: on to where it is needed next, over the big button under the ticket, or in the trash. */
export const AREAS = { on: { x: 1026, y: 612, w: 240, h: 96 } };
export function areaAt(p: Point): DropArea | null {
  return inside(p, AREAS.on, 8) ? 'on' : inside(p, BINS.table, 8) ? 'trash' : null;
}
/** The middle of that button, where a dog sets off from on its tray or plate. */
export const SPOT: Landing = { at: { x: AREAS.on.x + AREAS.on.w / 2, y: AREAS.on.y + AREAS.on.h / 2 }, scale: 0.92 };

/** The rack of fried dogs, on the right at Fry, and its tray. */
export const DONE: Rect = { x: 846, y: 112, w: 150, h: 532 };
export const rackTray: Rect = { x: DONE.x + 9, y: DONE.y + 62, w: DONE.w - 18, h: DONE.h - 74 };
/** How many dogs it shows. */
const SHOWN = 9;
const doneSpot = (i: number): Point => ({ x: DONE.x + 62, y: DONE.y + 96 + i * 48 });
/** Where a dog lies on it, or null past the last place. */
export function doneLanding({ bench }: App, o: Order): Landing | null {
  const i = bench.rack.indexOf(o);
  return i >= 0 && i < SHOWN ? { at: doneSpot(i), scale: 0.25 * roomFor(o.dog) } : null;
}
export const doneAt = ({ bench, flying }: App, p: Point): Order | undefined =>
  bench.rack.slice(0, SHOWN).find((o, i) => o !== flying && inside(p, DONE) && Math.abs(p.y - doneSpot(i).y) < 24);

/** The same dogs at the Build station, keeping warm on a shelf on the wall until they are tapped. */
const WARMER: Rect = { x: 14, y: 104, w: 384, h: 112 };
const warmSpot = (i: number): Point => ({ x: WARMER.x + 76 + (i % 3) * 122, y: WARMER.y + 30 + Math.floor(i / 3) * 34 });
export function warmLanding({ bench }: App, o: Order): Landing | null {
  const i = bench.rack.indexOf(o);
  return i >= 0 && i < SHOWN ? { at: warmSpot(i), scale: 0.2 * roomFor(o.dog) } : null;
}
export const warmAt = ({ bench, flying }: App, p: Point): Order | undefined =>
  bench.rack.slice(0, SHOWN).find((o, i) => { const s = warmSpot(i); return o !== flying && Math.abs(p.x - s.x + 8) < 60 && Math.abs(p.y - s.y) < 17; });
/** It is only there while something is on it. Dogs that can't come onto the board yet are faint. */
export function drawWarmer(ctx: Ctx, app: App): void {
  const dogs = app.bench.rack.slice(0, SHOWN);
  if (!dogs.length) return;
  steelTop(ctx, WARMER, 0.45);
  box(ctx, WARMER, 16, undefined, STEEL_EDGE, 3);
  const glow = ctx.createLinearGradient(0, WARMER.y, 0, WARMER.y + WARMER.h);
  glow.addColorStop(0, 'rgba(255,150,50,.5)'); glow.addColorStop(1, 'rgba(255,150,50,.08)');
  box(ctx, { x: WARMER.x + 5, y: WARMER.y + 5, w: WARMER.w - 10, h: WARMER.h - 10 }, 12, glow);
  dogs.forEach((o, i) => {
    if (app.flying === o) return;
    const s = warmSpot(i);
    ctx.save();
    if (app.bench.why(o)) ctx.globalAlpha = 0.45;
    drawDog(ctx, o.dog, s.x, s.y, 0.2 * roomFor(o.dog));
    drawNumber(ctx, app, o, s.x - 50, s.y);
    ctx.restore();
  });
}

/** An order's number, lit up when its ticket is the one showing. */
export function drawNumber(ctx: Ctx, { active }: App, o: Order, x: number, y: number): void {
  ellipse(ctx, x, y, 15, 15, o === active ? AMBER : CREAM);
  text(ctx, String(o.id), x, y + 1, 17, INK, { weight: 700 });
}

/** The same red ! as on the station tabs. `pulse` swells its ring, from 0 to 1. */
export function drawAlert(ctx: Ctx, x: number, y: number, pulse: number): void {
  if (pulse) ellipse(ctx, x, y, 18 + pulse * 8, 18 + pulse * 8, 'rgba(255,75,85,.5)');
  ellipse(ctx, x, y, 18, 18, INK); ellipse(ctx, x, y, 16, 16, ALERT);
  text(ctx, '!', x, y + 1, 25, '#ffffff', { weight: 700 });
}

/** `lifted` is a dog in the player's hand. `lit` is set while one can be dropped here, and `over` once it is held above. */
export function drawDone(ctx: Ctx, app: App, lifted: Order | null, lit = false, over = false): void {
  box(ctx, DONE, 18, lit ? '#1d6b62' : 'rgba(24,20,66,.92)', TEAL, lit ? (over ? 7 : 5) : 2);
  drawSymbol(ctx, 'arrow', DONE.x + 40, DONE.y + 36, 30, TEAL);
  drawPicture(ctx, 'finish', DONE.x + 96, DONE.y + 36, 1.05);
  drawTray(ctx, rackTray);
  app.bench.rack.slice(0, SHOWN).forEach((o, i) => {
    if (app.flying === o) return;
    const s = doneSpot(i);
    if (lifted !== o) drawDog(ctx, o.dog, s.x, s.y, 0.25 * roomFor(o.dog));
    drawNumber(ctx, app, o, DONE.x + 20, s.y - 14);
  });
}

/** The counters are stainless steel, a colour no dog has. */
const STEEL = '#8a93ae';
export const STEEL_EDGE = '#343a58';

/** A steel panel with a soft sheen from corner to corner. */
export function steelTop(ctx: Ctx, r: Rect, dim = 0): void {
  const c = (light: number) => mix(mix(STEEL, '#ffffff', light), STEEL_EDGE, dim);
  const sheen = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  for (const [at, light] of [[0, 0.06], [0.3, 0.2], [0.55, 0], [0.8, 0.12], [1, 0]]) sheen.addColorStop(at, c(light));
  box(ctx, r, 18, sheen);
}

/** The three levels in a row, lightest first, with the one that was ordered standing out. */
export function drawLevels(ctx: Ctx, cx: number, cy: number, w: number, h: number, level: FryLevel): void {
  const part = w / 3;
  FRY_LEVELS.forEach(({ id, color }, i) => {
    if (id === level) return;
    ctx.save();
    ctx.globalAlpha *= 0.5;
    box(ctx, { x: cx - w / 2 + i * part + 1, y: cy - h * 0.26, w: part - 2, h: h * 0.52 }, 3, color, INK, 1.5);
    ctx.restore();
  });
  const i = FRY_LEVELS.findIndex((l) => l.id === level);
  box(ctx, { x: cx - w / 2 + i * part - 1, y: cy - h / 2, w: part + 2, h }, 4, FRY_LEVELS[i].color, INK, 2.5);
}

/** How bright a flashing window is at this moment. It stays lit when things should keep still. */
export const flashing = (t: number, calm: boolean): number => (calm ? 0.8 : (1 - Math.cos(t * 8)) / 2);

export const GREEN = '#2fc56d';
const FROM = Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;

/** What tapping a fryer does next. */
export type FryAct = 'flip' | 'out';
export interface DialLook { secs: number; level: FryLevel; zones: FryZones; act: FryAct; dark?: boolean; flash?: number; pulse?: number }

/**
 * The one thing to watch on a fryer. The white marker runs round to the green, which sits where they ordered it, and the
 * middle is a button for the next thing to do. It lights up green in time, and red once it is late. `flash` lights the
 * green part up, from 0 to 1, to point it out, and `pulse` swells the button.
 */
export function drawDial(ctx: Ctx, x: number, y: number, r: number, { secs, level, zones, act, dark = false, flash, pulse = 0 }: DialLook): void {
  const { target, end } = BALANCE.fry;
  const at = (s: number) => FROM + (Math.min(end, Math.max(0, s)) / end) * SWEEP;
  const wide = r * 0.27;
  const mid = r - wide / 2 - r * 0.05;
  const arc = (from: number, to: number, color: string, line: number) => { ctx.beginPath(); ctx.arc(x, y, mid, at(from), at(to)); ctx.strokeStyle = color; ctx.lineWidth = line; ctx.stroke(); };
  ctx.save();
  ctx.lineCap = 'butt';
  ellipse(ctx, x, y + r * 0.06, r + 5, r + 5, 'rgba(20,15,46,.35)');
  ellipse(ctx, x, y, r + 4, r + 4, INK);
  ellipse(ctx, x, y, r, r, '#2a2560');
  const from = target[level] - zones.perfect, to = target[level] + zones.perfect;
  const due = !dark && secs >= from;
  const late = !dark && secs > to;
  arc(0, end, '#5a54a3', wide);
  if (!dark) {
    arc(BURNT, end, '#b3213a', wide);
    arc(from, to, INK, wide + 7);
    arc(from + 0.35, to - 0.35, flash === undefined ? GREEN : mix('#1c7d45', '#8dffb9', flash), wide + 3 + (flash ?? 0) * 4);
    const a = at(secs);
    ctx.lineCap = 'round';
    for (const [color, line] of [[INK, r * 0.2], ['#ffffff', r * 0.1]] as const) {
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * (mid - wide * 0.62), y + Math.sin(a) * (mid - wide * 0.62)); ctx.lineTo(x + Math.cos(a) * (mid + wide * 0.72), y + Math.sin(a) * (mid + wide * 0.72));
      ctx.strokeStyle = color; ctx.lineWidth = line; ctx.stroke();
    }
  }
  const button = r * 0.62 * (1 + (due ? pulse * 0.1 : 0));
  ellipse(ctx, x, y, button + 3, button + 3, INK);
  ellipse(ctx, x, y, button, button, late ? ALERT : due ? GREEN : '#443e8f');
  drawSymbol(ctx, act === 'flip' ? 'flip' : 'arrow', x, y, button * (act === 'flip' ? 1.45 : 1.2), due || dark ? '#ffffff' : '#a7a1de', act === 'flip' ? 0 : -Math.PI / 2);
  ctx.restore();
}

/** One side of a dog, in the colour it has reached. It gets a check once it is just as they ordered it, and bubbles while it is in the oil. */
export function drawSide(ctx: Ctx, x: number, y: number, secs: number, inOil: boolean, good: boolean, t: number): void {
  const s = inOil ? 1.12 : 0.92;
  if (inOil) for (let i = 0; i < 5; i++) { const k = (t * 0.9 + i * 0.37) % 1; ctx.globalAlpha = 1 - k; ellipse(ctx, x - 24 + i * 12, y + 24 - k * 8, 2.5 + k * 2, 2.5 + k * 2, '#ffe3a0'); }
  ctx.globalAlpha = 1;
  box(ctx, { x: x - 33 * s, y: y - 14 * s, w: 66 * s, h: 28 * s }, 14 * s, cookColor('#fff0c8', secs), INK, 3);
  box(ctx, { x: x - 22 * s, y: y - 9 * s, w: 36 * s, h: 4.5 * s }, 2.2 * s, 'rgba(255,255,255,.35)');
  if (good) drawPicture(ctx, 'check', x + 26 * s, y - 13 * s, 0.56);
  else if (secs > BURNT) drawPicture(ctx, 'flame', x + 26 * s, y - 13 * s, 0.56);
}

/** The dog's surface laid flat: dark is bare, teal is covered, and pink with a line is too much. `id` is what is going on. */
export function drawSpreadMap(ctx: Ctx, grid: Grid | null, rows: number, id: string, cx: number, y: number): void {
  const w = 280;
  const h = 76;
  const r = mapRect(cx, y);
  const x = r.x + 74;
  const pct = grid ? Math.round(spreadPercent(grid, rows)) : 0;
  const good = pct >= 80;
  box(ctx, r, 14, 'rgba(16,13,46,.92)', good ? GREEN : mix(INK, CREAM, 0.3), good ? 4 : 2);
  drawIcon(ctx, id, r.x + 38, y + 33, 1.05);
  text(ctx, `${pct}%`, r.x + 38, y + 78, 21, good ? '#7df0a8' : CREAM, { font: DISPLAY, weight: 400 });
  if (good) drawPicture(ctx, 'check', r.x + 58, y + 18, 0.62);
  const cw = w / COLS;
  const ch = h / rows;
  const most = tooMuch(rows);
  for (let i = 0; i < rows; i++)
    for (let c = 0; c < COLS; c++) {
      const v = grid ? grid[i * COLS + c] : 0;
      const bx = x + c * cw + 1;
      const by = y + 12 + i * ch + 1;
      const over = v > most;
      const fine = v >= BALANCE.spread.low && !over;
      ctx.fillStyle = over ? PINK : fine ? TEAL : '#2d2863';
      ctx.fillRect(bx, by, cw - 2, ch - 2);
      if (!fine && !over && v > 0) {
        ctx.fillStyle = '#5a63b8';
        ctx.fillRect(bx, by, (cw - 2) * (v / BALANCE.spread.low), ch - 2);
      }
      if (over) {
        ctx.fillStyle = INK;
        ctx.fillRect(bx + 4, by + (ch - 2) / 2 - 1, cw - 10, 2);
      }
    }
}

/** Shown when the selected order is not at this station: its number and a picture of where it is. */
export function drawEmpty(ctx: Ctx, o: Order | null, cx: number, cy: number): void {
  const w = o ? 270 : 150;
  box(ctx, { x: cx - w / 2, y: cy - 52, w, h: 104 }, 22, 'rgba(16,13,46,.88)', mix(INK, CREAM, 0.35), 2);
  if (!o) { drawPicture(ctx, 'order', cx, cy, 1.5); return; }
  text(ctx, `#${o.id}`, cx - 82, cy + 2, 38, CREAM, { font: DISPLAY, weight: 400 });
  drawSymbol(ctx, 'arrow', cx - 8, cy, 34, AMBER);
  drawPicture(ctx, HOME[o.stage], cx + 76, cy, 1.5);
}
