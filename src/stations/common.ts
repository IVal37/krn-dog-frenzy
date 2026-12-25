import type { App, DropArea } from '../app';
import { FRY_LEVELS, item } from '../data/ingredients';
import { COLS, spreadPercent } from '../logic/grid';
import type { Grid } from '../logic/grid';
import type { FryZones } from '../logic/scoring';
import type { Order } from '../logic/shift';
import { HOME } from '../logic/tutorial';
import { BALANCE } from '../data/balance';
import type { FryLevel } from '../data/balance';
import { ALERT, AMBER, box, CREAM, DISPLAY, ellipse, INK, inside, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { BURNT, cookColor, drawDog, roomFor } from '../render/dog';
import { drawCarrier, drawTray } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawPicture, drawSymbol } from '../render/icons';
import { TrashBin } from '../render/trash';
import type { BinSpot } from '../render/trash';

export const shortName = (id: string): string => item(id).name.replace(/ batter| \(no coating\)| powder| flakes| seeds| sugar$/, '').replace('chip crumbs', 'chips');

export interface Bin { id: string; r: Rect }

/** Where the spread map sits for a board centred on cx. */
export const mapRect = (cx: number, y: number): Rect => ({ x: cx - 182, y, w: 364, h: 126 });

/** The trash is always on the left, as far as can be from the way on at the bottom right. It is a bin let into the table, half way up it, or into a counter of its own at Fry. */
export const BINS: Record<'table' | 'fry', Rect> = { table: { x: 12, y: 334, w: 162, h: 184 }, fry: { x: 14, y: 112, w: 206, h: 130 } };

/** The opening of the trash, and its name card. */
export function binAt(r: Rect): BinSpot {
  const x = r.x + r.w / 2;
  return r === BINS.table ? { x, y: r.y + 80, w: 140, h: 132, rise: 58, card: r.y + 166 } : { x, y: r.y + 56, w: 166, h: 84, rise: 17, card: r.y + 113 };
}

export function drawBinArea(ctx: Ctx, { trash, fx, clock }: App, r: Rect, awake: boolean): void {
  if (r !== BINS.table) { steelTop(ctx, r); box(ctx, r, 18, undefined, STEEL_EDGE, 3); }
  trash.draw(ctx, binAt(r), awake, fx.calm ? 0.5 : (Math.sin(clock * 5) + 1) / 2, fx.calm);
}

/** Both sizes of bin, shut and open, for painting ahead of time. */
export const binArt = (ctx: Ctx): (() => void)[] => Object.values(BINS).flatMap((r) => [0, 1].map((open) => () => new TrashBin(open).draw(ctx, binAt(r), false, 0, true)));

/** Where a dog goes from Prep and Finish: on to the next station from under the ticket, or in the trash. */
export const AREAS = { on: { x: 1019, y: 578, w: 255, h: 136 } };
export function areaAt(p: Point): DropArea | null {
  return inside(p, AREAS.on, 8) ? 'on' : inside(p, BINS.table, 8) ? 'trash' : null;
}

/** The rack of fried dogs. It leaves Fry on the right, and lies at the left end of the table at Finish. */
export const DONE: Record<'fry' | 'finish', Rect> = { fry: { x: 846, y: 112, w: 150, h: 532 }, finish: { x: 186, y: 228, w: 148, h: 404 } };
/** Its tray. At Finish that is all there is, lying on the table. */
export const rackTray = (r: Rect): Rect => (r === DONE.finish ? r : { x: r.x + 9, y: r.y + 62, w: r.w - 18, h: r.h - 74 });
/** How many dogs it shows. */
const SHOWN = 9;
const doneSpot = (r: Rect, i: number): Point => (r === DONE.finish ? { x: r.x + 62, y: r.y + 33 + i * 42.5 } : { x: r.x + 62, y: r.y + 96 + i * 48 });
/** Where a dog lies on it, or null past the last place. */
export function doneLanding({ bench }: App, r: Rect, o: Order): Landing | null {
  const i = bench.rack.indexOf(o);
  return i >= 0 && i < SHOWN ? { at: doneSpot(r, i), scale: 0.25 * roomFor(o.dog) } : null;
}
export const doneAt = ({ bench, flying }: App, r: Rect, p: Point): Order | undefined =>
  bench.rack.slice(0, SHOWN).find((o, i) => o !== flying && inside(p, r) && Math.abs(p.y - doneSpot(r, i).y) < (r === DONE.finish ? 21 : 24));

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
export function drawDone(ctx: Ctx, app: App, r: Rect, lifted: Order | null, lit = false, over = false): void {
  if (r === DONE.finish) {
    drawTray(ctx, rackTray(r));
    if (lit) { ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = 18; box(ctx, r, 13, undefined, TEAL, over ? 7 : 4); ctx.restore(); }
  } else {
    box(ctx, r, 18, lit ? '#1d6b62' : 'rgba(24,20,66,.92)', TEAL, lit ? (over ? 7 : 5) : 2);
    drawSymbol(ctx, 'arrow', r.x + 40, r.y + 36, 30, TEAL);
    drawPicture(ctx, 'finish', r.x + 96, r.y + 36, 1.05);
    drawTray(ctx, rackTray(r));
  }
  app.bench.rack.slice(0, SHOWN).forEach((o, i) => {
    if (app.flying === o) return;
    const s = doneSpot(r, i);
    if (lifted !== o) drawDog(ctx, o.dog, s.x, s.y, 0.25 * roomFor(o.dog));
    drawNumber(ctx, app, o, r.x + 20, s.y - 14);
  });
}

/** What a dog leaves on, and where that waits under the ticket. */
export const LEAVES = { fry: { on: 'tray', label: 'To the fryers' }, serve: { on: 'plate', label: 'To the counter' } } as const;
export const SPOT: Landing = { at: { x: AREAS.on.x + AREAS.on.w / 2, y: 654 }, scale: 0.92 };

export interface AreaLook { to: 'fry' | 'serve'; can: boolean; ready: boolean; held: boolean; over: DropArea | null; pulse: number }

/** The end of the counter, with a tray or plate for the next station, and the trash. */
export function drawAreas(ctx: Ctx, app: App, { to, can, ready, held, over, pulse }: AreaLook): void {
  ctx.fillStyle = '#14123f';
  ctx.fillRect(1010, 570, 270, 150);
  ctx.fillStyle = '#4a458f';
  ctx.fillRect(1010, 570, 3, 150);
  steelTop(ctx, AREAS.on);
  box(ctx, AREAS.on, 18, undefined, STEEL_EDGE, 3);
  const { on, label } = LEAVES[to];
  const hot = over === 'on' && can;
  const drop = ready || (held && can);
  ctx.save();
  if (!can) ctx.globalAlpha = 0.45;
  if (drop) { ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = hot ? 34 : 14 + pulse * 14; for (let i = 0; i < 2; i++) drawCarrier(ctx, on, SPOT, null); ctx.restore(); }
  drawCarrier(ctx, on, { ...SPOT, scale: SPOT.scale * (hot ? 1.06 : 1) }, null);
  ctx.restore();
  if (can) {
    const y = 602 + (drop ? pulse * 7 : 0);
    ellipse(ctx, SPOT.at.x, y, 16, 16, INK);
    drawSymbol(ctx, 'arrow', SPOT.at.x, y, 22, TEAL, Math.PI / 2);
  }
  text(ctx, label, SPOT.at.x, 698, 16, INK, { weight: 700 });
  drawBinArea(ctx, app, BINS.table, held);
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

const RAW = '#f5ead3';
const CHARRED = '#2a1218';
const GREEN = '#27c46b';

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

const barLeft = (x: number) => x + 58;
const perSecond = (w: number) => (w - 64) / BALANCE.fry.end;

/** The green window on a doneness bar. It sits on the level that was ordered. */
function greenRect(x: number, y: number, w: number, level: FryLevel, { perfect }: FryZones): Rect {
  const second = perSecond(w);
  return { x: barLeft(x) + (BALANCE.fry.target[level] - perfect) * second, y: y + 3, w: perfect * 2 * second, h: 34 };
}

/** How bright a flashing window is at this moment. It stays lit when things should keep still. */
export const flashing = (t: number, calm: boolean): number => (calm ? 0.8 : (1 - Math.cos(t * 8)) / 2);

/** `flash` lights the green window up, from 0 to 1, to point it out. */
export function drawFryBar(ctx: Ctx, x: number, y: number, w: number, side: 0 | 1, secs: number, level: FryLevel, inOil: boolean, zones: FryZones, { dark = false, flash }: { dark?: boolean; flash?: number } = {}): void {
  if (inOil) box(ctx, { x: x - 5, y: y - 3, w: w + 10, h: 45 }, 10, 'rgba(255,194,75,.2)', AMBER, 2);
  const { target, part, end } = BALANCE.fry;
  const bar = { x: barLeft(x), y: y + 8, w: w - 64, h: 24 };
  const at = (s: number) => bar.x + Math.min(end, Math.max(0, s)) * perSecond(w);

  // A little dog in the colour of this side, with bubbles while it is the side in the oil.
  const dog = { x: x + 4, y: y + 10, w: 44, h: 19 };
  box(ctx, dog, 9.5, cookColor('#fff0c8', secs), INK, 2);
  ctx.save();
  ctx.beginPath(); ctx.rect(dog.x, side ? dog.y : dog.y + dog.h / 2, dog.w, dog.h / 2); ctx.clip();
  box(ctx, dog, 9.5, 'rgba(20,15,46,.45)');
  ctx.restore();
  if (inOil) for (const [bx, by, r] of [[10, 33, 3], [22, 35, 3.5], [35, 33, 2.5]]) ellipse(ctx, x + bx, y + by, r, r, '#ffe3a0');

  if (dark) {
    // Blackout: only the dog itself shows how it is doing.
    box(ctx, bar, 7, '#0c0a24', '#2b2757', 2);
    for (let i = 0; i < 3; i++) text(ctx, '?', bar.x + bar.w * (0.25 + i * 0.25), bar.y + 13, 17, '#4d4890', { font: DISPLAY, weight: 400 });
    return;
  }
  ctx.save();
  ctx.beginPath(); ctx.roundRect(bar.x, bar.y, bar.w, bar.h, 7); ctx.clip();
  const band = (from: number, to: number, color: string) => { ctx.fillStyle = color; ctx.fillRect(at(from), bar.y, at(to) - at(from) + 0.5, bar.h); };
  band(0, end, RAW);
  for (const { id, color } of FRY_LEVELS) band(target[id] - part / 2, target[id] + part / 2, color);
  band(BURNT, end, CHARRED);
  ctx.fillStyle = INK;
  for (const { id } of FRY_LEVELS) ctx.fillRect(at(target[id] - part / 2) - 1, bar.y, 2, bar.h);
  ctx.restore();
  drawPicture(ctx, 'flame', (at(BURNT) + at(end)) / 2, bar.y + bar.h / 2, 0.46);
  const done = Math.abs(secs - target[level]) <= zones.perfect;
  const win = greenRect(x, y, w, level, zones);
  box(ctx, win, 6, undefined, done ? CREAM : INK, 9);
  if (flash === undefined) box(ctx, win, 6, undefined, GREEN, 5);
  else {
    ctx.save(); ctx.globalAlpha *= 0.15 + flash * 0.75; box(ctx, win, 6, GREEN); ctx.restore();
    box(ctx, win, 6, undefined, mix(GREEN, '#c8ffdc', flash), 5 + flash * 2);
  }

  const n = Math.max(bar.x + 3, Math.min(bar.x + bar.w - 3, at(secs)));
  ctx.beginPath();
  ctx.moveTo(n - 8, y - 1); ctx.lineTo(n + 8, y - 1); ctx.lineTo(n + 2.5, y + 9); ctx.lineTo(n + 2.5, y + 37); ctx.lineTo(n - 2.5, y + 37); ctx.lineTo(n - 2.5, y + 9);
  ctx.closePath();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fill();
}

/** The dog's surface laid flat. Shape as well as colour shows what each patch needs. */
export function drawSpreadMap(ctx: Ctx, grid: Grid | null, rows: number, name: string, cx: number, y: number): void {
  const w = 336;
  const h = 58;
  const x = cx - w / 2;
  box(ctx, mapRect(cx, y), 14, 'rgba(16,13,46,.92)', mix(INK, CREAM, 0.3), 2);
  const pct = grid ? Math.round(spreadPercent(grid, rows)) : 0;
  text(ctx, name, x, y + 20, 18, CREAM, { align: 'left', weight: 700 });
  text(ctx, `${pct}% even`, x + w, y + 20, 21, pct >= 80 ? TEAL : CREAM, { align: 'right', font: DISPLAY, weight: 400 });
  const cw = w / COLS;
  const ch = h / rows;
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < COLS; c++) {
      const v = grid ? grid[r * COLS + c] : 0;
      const bx = x + c * cw + 1;
      const by = y + 36 + r * ch + 1;
      const over = v > BALANCE.spread.high;
      const good = v >= BALANCE.spread.low && !over;
      ctx.fillStyle = over ? PINK : good ? TEAL : '#2d2863';
      ctx.fillRect(bx, by, cw - 2, ch - 2);
      if (!good && !over && v > 0) {
        ctx.fillStyle = '#5a63b8';
        ctx.fillRect(bx, by, (cw - 2) * (v / BALANCE.spread.low), ch - 2);
      }
      if (over) {
        ctx.fillStyle = INK;
        ctx.fillRect(bx + 4, by + (ch - 2) / 2 - 1, cw - 10, 2);
      }
    }
  const ly = y + h + 51;
  const key = (kx: number, color: string, label: string, bar = false) => {
    ctx.fillStyle = color;
    ctx.fillRect(kx, ly - 6, 12, 12);
    if (bar) { ctx.fillStyle = INK; ctx.fillRect(kx + 2, ly - 1, 8, 2); }
    text(ctx, label, kx + 18, ly, 15, CREAM, { align: 'left' });
  };
  key(x, '#5a63b8', 'Needs more');
  key(x + 130, TEAL, 'Good');
  key(x + 216, PINK, 'Too much', true);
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
