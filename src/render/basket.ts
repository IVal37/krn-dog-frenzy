import { box, INK, mix } from './draw';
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

/** Two strips of caution tape crossed over a fryer that has not been bought yet. */
export function drawTape(ctx: Ctx, r: Rect): void {
  const W = 40;
  const half = Math.hypot(r.w, r.h) / 2 + W;
  ctx.save();
  // It wraps round the edges of the fryer.
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 18); ctx.clip();
  ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
  for (const way of [-1, 1]) {
    ctx.save();
    ctx.rotate(way * Math.atan2(r.h, r.w));
    ctx.fillStyle = 'rgba(20,15,46,.38)'; ctx.fillRect(-half, -W / 2 + 7, half * 2, W);
    ctx.fillStyle = '#ffd21f'; ctx.fillRect(-half, -W / 2, half * 2, W);
    ctx.fillStyle = '#17141f';
    for (let x = -half - W; x < half; x += 46) { ctx.beginPath(); ctx.moveTo(x, W / 2); ctx.lineTo(x + 23, W / 2); ctx.lineTo(x + 23 + W * 0.7, -W / 2); ctx.lineTo(x + W * 0.7, -W / 2); ctx.fill(); }
    // The light on it, and its edges.
    const shine = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    shine.addColorStop(0, 'rgba(255,255,255,.42)'); shine.addColorStop(0.4, 'rgba(255,255,255,0)'); shine.addColorStop(1, 'rgba(60,20,10,.28)');
    ctx.fillStyle = shine; ctx.fillRect(-half, -W / 2, half * 2, W);
    ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.strokeRect(-half, -W / 2, half * 2, W);
    ctx.restore();
  }
  ctx.restore();
}
