import type { App, DropArea } from '../app';
import { FRY_LEVELS } from '../data/ingredients';
import { SECTIONS } from '../data/sections';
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

/** Where a dog goes from its board: on to where it is needed next, over the big button under the ticket, or in the trash. */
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
  const i = bench.cooked.indexOf(o);
  return i >= 0 && i < SHOWN ? { at: doneSpot(i), scale: 0.25 * roomFor(o.dog) } : null;
}
export const doneAt = ({ bench, flying }: App, p: Point): Order | undefined =>
  bench.cooked.slice(0, SHOWN).find((o, i) => o !== flying && inside(p, DONE) && Math.abs(p.y - doneSpot(i).y) < 24);

/** The same dogs at Finish, keeping warm on a shelf on the wall until they are tapped. */
const WARMER: Rect = { x: 14, y: 104, w: 384, h: 112 };
/** Where each of `n` dogs lies on it, and its size. They are bigger while there are only a few. */
const warmSpot = (i: number, n: number): Landing => (n <= 4
  ? { at: { x: WARMER.x + 98 + (i % 2) * 186, y: WARMER.y + 32 + Math.floor(i / 2) * 48 }, scale: 0.28 }
  : { at: { x: WARMER.x + 76 + (i % 3) * 122, y: WARMER.y + 30 + Math.floor(i / 3) * 34 }, scale: 0.2 });
export function warmLanding({ bench }: App, o: Order): Landing | null {
  const i = bench.rack.indexOf(o);
  if (i < 0 || i >= SHOWN) return null;
  const { at, scale } = warmSpot(i, bench.rack.length);
  return { at, scale: scale * roomFor(o.dog) };
}
export const warmAt = ({ bench, flying }: App, p: Point): Order | undefined =>
  bench.rack.slice(0, SHOWN).find((o, i, { length }) => { const { at, scale } = warmSpot(i, length); return o !== flying && Math.abs(p.x - at.x + 8) < scale * 300 && Math.abs(p.y - at.y) < scale * 85; });
/** The shelf is always there, and its lamp is on while there is something on it. Dogs that can't come onto the board yet are faint. It is lit up while one has to be picked. */
export function drawWarmer(ctx: Ctx, app: App, lit: boolean): void {
  const dogs = app.bench.rack.slice(0, SHOWN);
  steelTop(ctx, WARMER, dogs.length ? 0.45 : 0.6);
  box(ctx, WARMER, 16, undefined, lit ? TEAL : STEEL_EDGE, lit ? 5 : 3);
  const glow = ctx.createLinearGradient(0, WARMER.y, 0, WARMER.y + WARMER.h);
  const lamp = dogs.length ? 1 : 0.3;
  glow.addColorStop(0, `rgba(255,150,50,${0.5 * lamp})`); glow.addColorStop(1, `rgba(255,150,50,${0.08 * lamp})`);
  box(ctx, { x: WARMER.x + 5, y: WARMER.y + 5, w: WARMER.w - 10, h: WARMER.h - 10 }, 12, glow);
  // What comes here, and where from.
  if (!dogs.length) {
    const mid = { x: WARMER.x + WARMER.w / 2, y: WARMER.y + WARMER.h / 2 };
    ctx.save(); ctx.globalAlpha = 0.45;
    drawPicture(ctx, 'fry', mid.x - 38, mid.y, 1.15); drawSymbol(ctx, 'arrow', mid.x + 34, mid.y, 34, CREAM);
    ctx.restore();
  }
  dogs.forEach((o, i) => {
    if (app.flying === o) return;
    const { at: s, scale } = warmSpot(i, dogs.length);
    ctx.save();
    if (app.bench.shut(o)) ctx.globalAlpha = 0.45;
    drawDog(ctx, o.dog, s.x, s.y, scale * roomFor(o.dog));
    drawNumber(ctx, app, o, s.x - 12 - scale * 210, s.y);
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
  box(ctx, DONE, 18, lit ? '#1d6b62' : 'rgba(24,20,66,.92)', lit ? TEAL : SECTIONS.finish.color, lit ? (over ? 7 : 5) : 3);
  drawSymbol(ctx, 'arrow', DONE.x + 40, DONE.y + 36, 30, lit ? TEAL : SECTIONS.finish.color);
  drawPicture(ctx, 'finish', DONE.x + 96, DONE.y + 36, 1.05);
  drawTray(ctx, rackTray);
  app.bench.cooked.slice(0, SHOWN).forEach((o, i) => {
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
/** What tapping a fryer does next. */
export type FryAct = 'flip' | 'out';
export interface BarLook {
  /** How long each side has had, and which one is in the oil. */
  cook: [number, number]; side: 0 | 1;
  level: FryLevel; zones: FryZones;
  /** With the lights out it only shows what was ordered, and the colour of each side. */
  dark?: boolean;
  /** Lights the green up, from 0 to 1, to point it out. */
  flash?: number;
  /** Swells the mark for what to do now. */
  pulse?: number;
  /** Leaves the marks out, where there is no room for them. */
  bare?: boolean;
  /** Leaves out the pointer. */
  still?: boolean;
}
const RAW = '#fff0c8';

/** Where the green of one side is on a bar. The side that goes in first has the left half. */
export function barSpot(r: Rect, side: 0 | 1, secs: number): number {
  const half = (r.w - 6) / 2;
  return r.x + (side ? 0 : half + 6) + (Math.min(BALANCE.fry.end, Math.max(0, secs)) / BALANCE.fry.end) * half;
}

/** A white tick for a round mark of this size. */
export function drawTick(ctx: Ctx, x: number, y: number, size: number): void {
  ctx.beginPath(); ctx.moveTo(x - size * 0.46, y + size * 0.04); ctx.lineTo(x - size * 0.1, y + size * 0.4); ctx.lineTo(x + size * 0.5, y - size * 0.36);
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = size * 0.3; ctx.stroke();
}
/** The pointer on a bar, `u` being how big everything on it is. */
function drawPin(ctx: Ctx, r: Rect, x: number, u: number): void {
  const pin = new Path2D(`M${x - 1.8 * u} ${r.y - 8 * u}h${3.6 * u}V${r.y + r.h + 4 * u}l${8.4 * u} ${13 * u}h${-20.4 * u}l${8.4 * u} ${-13 * u}z`);
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3.6 * u; ctx.stroke(pin); ctx.fillStyle = '#ffffff'; ctx.fill(pin);
}

/**
 * The one thing to watch on a fryer. It runs from left to right: the first side as far as the flip, then the second as
 * far as done. What is filled is the very colour the dog has reached, and the green is where they ordered it.
 */
export function drawBar(ctx: Ctx, r: Rect, { cook, side: now, level, zones, dark = false, flash, pulse = 0, bare = false, still = false }: BarLook): void {
  const { target, end } = BALANCE.fry;
  const u = r.h / 24;
  const half = (r.w - 6) / 2;
  const [from, to] = [target[level] - zones.perfect, target[level] + zones.perfect];
  ctx.save();
  box(ctx, { x: r.x - 5 * u, y: r.y - 5 * u, w: r.w + 10 * u, h: r.h + 12 * u }, 13 * u, 'rgba(20,15,46,.4)');
  box(ctx, { x: r.x - 4 * u, y: r.y - 4 * u, w: r.w + 8 * u, h: r.h + 8 * u }, 11 * u, INK);
  for (const side of [1, 0] as const) {
    const x = barSpot(r, side, 0);
    const shape = { x, y: r.y, w: half, h: r.h };
    const corners = side ? [8 * u, 2 * u, 2 * u, 8 * u] : [2 * u, 8 * u, 8 * u, 2 * u];
    ctx.save();
    ctx.beginPath(); ctx.roundRect(shape.x, shape.y, shape.w, shape.h, corners); ctx.clip();
    ctx.fillStyle = dark ? cookColor(RAW, cook[side]) : '#2a1f3c'; ctx.fillRect(x, r.y, half, r.h);
    if (!dark) {
      const run = ctx.createLinearGradient(x, 0, x + half, 0);
      for (let i = 0; i <= 12; i++) run.addColorStop(i / 12, cookColor(RAW, (i / 12) * end));
      ctx.fillStyle = run;
      // What is still to come is faint, and red where it burns.
      ctx.globalAlpha = 0.5; ctx.fillRect(x, r.y, half, r.h);
      const burn = barSpot(r, side, BURNT);
      ctx.globalAlpha = 0.85; ctx.fillStyle = '#b3213a'; ctx.fillRect(burn, r.y, x + half - burn, r.h);
      ctx.globalAlpha = 1; ctx.fillStyle = cookColor(RAW, cook[side]); ctx.fillRect(x, r.y, barSpot(r, side, cook[side]) - x, r.h);
      ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, r.y + 3 * u, half, 4 * u);
    }
    ctx.restore();
  }
  if (dark) { drawLevels(ctx, r.x + r.w / 2, r.y + r.h / 2, r.h * 4, r.h * 1.5, level); ctx.restore(); return; }
  for (const side of [1, 0] as const) {
    const other = side ? 0 : 1;
    const inOil = side === now;
    const due = inOil && cook[side] >= from;
    const late = cook[side] > to;
    const good = !late && cook[side] >= from;
    const [a, b] = [barSpot(r, side, from), barSpot(r, side, to)];
    const mid = (a + b) / 2;
    const up = r.y - 25 * u;
    const lit = inOil && flash !== undefined ? mix('#1c7d45', '#8dffb9', flash) : GREEN;
    box(ctx, { x: a - 2.5 * u, y: r.y - 6 * u, w: b - a + 5 * u, h: r.h + 12 * u }, 4 * u, INK);
    if (!bare) box(ctx, { x: mid - 4 * u, y: up, w: 8 * u, h: 22 * u }, 0, INK);
    box(ctx, { x: a, y: r.y - 3.5 * u, w: b - a, h: r.h + 7 * u }, 2.5 * u, lit);
    if (bare) continue;
    // Flip first, then done. It is the other way round for someone who turns it back to finish the first side.
    const last = inOil ? cook[other] >= target[level] - zones.perfect : side === 0;
    const size = 16 * u * (1 + (due ? pulse * 0.14 : 0));
    ellipse(ctx, mid, up, size + 3 * u, size + 3 * u, INK);
    ellipse(ctx, mid, up, size, size, due && late ? ALERT : due || good ? GREEN : flash !== undefined && inOil ? mix('#443e8f', GREEN, flash) : '#554dab');
    if (last) drawTick(ctx, mid, up, size);
    else drawSymbol(ctx, 'flip', mid, up, size * 1.5, '#ffffff');
    if (!inOil && cook[side] > BURNT) drawPicture(ctx, 'flame', mid + 14 * u, up - 8 * u, 0.5 * u);
    else if (!inOil && good && !last) drawPicture(ctx, 'check', mid + 14 * u, up - 8 * u, 0.46 * u);
  }
  if (still) { ctx.restore(); return; }
  // Where it has got to.
  drawPin(ctx, r, barSpot(r, now, cook[now]), u);
  ctx.restore();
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
/** Room on the board for a dog from the shelf above. */
export function drawGap(ctx: Ctx, cx: number, cy: number): void {
  ctx.save();
  ctx.setLineDash([12, 9]);
  box(ctx, { x: cx - 150, y: cy - 46, w: 300, h: 92 }, 46, 'rgba(20,15,46,.62)', TEAL, 3);
  ctx.restore();
  drawSymbol(ctx, 'arrow', cx, cy, 52, AMBER, -Math.PI * 0.75);
}

export function drawEmpty(ctx: Ctx, o: Order | null, cx: number, cy: number): void {
  const w = o ? 270 : 150;
  box(ctx, { x: cx - w / 2, y: cy - 52, w, h: 104 }, 22, 'rgba(16,13,46,.88)', mix(INK, CREAM, 0.35), 2);
  if (!o) { drawPicture(ctx, 'order', cx, cy, 1.5); return; }
  text(ctx, `#${o.id}`, cx - 82, cy + 2, 38, CREAM, { font: DISPLAY, weight: 400 });
  drawSymbol(ctx, 'arrow', cx - 8, cy, 34, AMBER);
  drawPicture(ctx, HOME[o.stage], cx + 76, cy, 1.5);
}
