import { AMBER, box, CREAM, DISPLAY, ellipse, INK, mix, text } from './draw';
import type { Ctx, Rect } from './draw';

const WIRE = '#e6eaf8';
const SHADE = '#59608c';
/** How far the basket hangs above the oil when nothing is frying. */
export const LIFT = 13;

/** The steel tank that a basket hangs in, full of hot oil or drained. */
export function drawTank(ctx: Ctx, r: Rect, drained = false): void {
  const steel = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  steel.addColorStop(0, '#dfe4f5'); steel.addColorStop(0.5, '#aab1d0'); steel.addColorStop(1, '#7f87ae');
  box(ctx, r, 12, steel, INK, 2);
  const well = { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h - 12 };
  if (drained) {
    const bare = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    bare.addColorStop(0, '#2b3050'); bare.addColorStop(0.45, '#4f5778'); bare.addColorStop(1, '#6d7596');
    box(ctx, well, 8, bare, '#23273f', 2);
    return;
  }
  const oil = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  oil.addColorStop(0, '#b56c1f'); oil.addColorStop(0.3, '#eaa93a'); oil.addColorStop(1, '#b06a20');
  box(ctx, well, 8, oil, '#5b3413', 2);
}

/** Wires across the floor, and up the four sloping sides to the rim. */
function mesh(ctx: Ctx, rim: Rect, floor: Rect): void {
  const across = 15;
  const down = 5;
  ctx.beginPath();
  for (let i = 0; i <= across; i++) {
    const top = rim.x + (rim.w * i) / across;
    const low = floor.x + (floor.w * i) / across;
    ctx.moveTo(top, rim.y); ctx.lineTo(low, floor.y);
    ctx.lineTo(low, floor.y + floor.h); ctx.lineTo(top, rim.y + rim.h);
  }
  for (let i = 0; i <= down; i++) {
    const top = rim.y + (rim.h * i) / down;
    const low = floor.y + (floor.h * i) / down;
    ctx.moveTo(rim.x, top); ctx.lineTo(floor.x, low);
    ctx.lineTo(floor.x + floor.w, low); ctx.lineTo(rim.x + rim.w, top);
  }
  // One more ring halfway up the sides.
  ctx.rect((rim.x + floor.x) / 2, (rim.y + floor.y) / 2, (rim.w + floor.w) / 2, (rim.h + floor.h) / 2);
}

/**
 * A wire fryer basket seen from above.
 * `r` is the rim when the basket is down in the oil; `up` goes from 0 (in the oil) to 1 (hanging above it).
 */
export function drawBasket(ctx: Ctx, r: Rect, up: number): void {
  const rim = { ...r, y: r.y - up * LIFT };
  const floor = { x: rim.x + 13, y: rim.y + 15, w: rim.w - 26, h: rim.h - 25 };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (up > 0.02) {
    ctx.globalAlpha = up * 0.32;
    box(ctx, { x: r.x + 8, y: r.y + 10, w: r.w - 16, h: r.h - 10 }, 8, '#3d1c08');
    ctx.globalAlpha = 1;
  }

  mesh(ctx, rim, floor);
  ctx.strokeStyle = 'rgba(66,34,14,.6)'; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.strokeStyle = mix('#c79a5c', WIRE, 0.35 + up * 0.65); ctx.lineWidth = 1.7; ctx.stroke();

  for (const [color, w] of [[INK, 9], [SHADE, 6.5], [WIRE, 3.5]] as const) {
    ctx.beginPath(); ctx.roundRect(rim.x, rim.y, rim.w, rim.h, 10);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  ctx.restore();
}

/** A card hung over a fryer that has not been bought yet. `x` is its middle, and `rim` where its strings are tied. */
export function drawClosedSign(ctx: Ctx, x: number, y: number, rim: number): void {
  const w = 212;
  const h = 92;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  for (const [color, line] of [[INK, 5], ['#e8d9b8', 2.4]] as const) {
    ctx.strokeStyle = color; ctx.lineWidth = line;
    for (const d of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d * 66, rim - y); ctx.lineTo(d * 78, 9); ctx.stroke(); }
  }
  ctx.rotate(-0.018);
  box(ctx, { x: -w / 2 + 4, y: 7, w, h }, 10, 'rgba(20,15,46,.4)');
  box(ctx, { x: -w / 2, y: 0, w, h }, 10, CREAM, INK, 3);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-w / 2 + 1.5, 1.5, w - 3, 17, [8, 8, 0, 0]); ctx.clip();
  ctx.fillStyle = AMBER; ctx.fillRect(-w / 2, 0, w, 19);
  ctx.fillStyle = INK;
  for (let i = -w / 2 - 10; i < w / 2; i += 24) { ctx.beginPath(); ctx.moveTo(i, 19); ctx.lineTo(i + 12, 0); ctx.lineTo(i + 24, 0); ctx.lineTo(i + 12, 19); ctx.fill(); }
  ctx.restore();
  for (const d of [-1, 1]) { ellipse(ctx, d * 78, 9, 6, 6, INK); ellipse(ctx, d * 78, 9, 3.4, 3.4, '#c3c9e4'); }
  text(ctx, 'OUT OF SERVICE', 0, 42, 22.5, '#c22a4b', { font: DISPLAY, weight: 400 });
  text(ctx, 'Get it in the shop', 0, 71, 17, INK, { weight: 700 });
  ctx.restore();
}
