import { box, clamp, INK } from './draw';
import type { Ctx, Point, Rect } from './draw';

/** A speech bubble. Its tail leaves the bottom edge at `x` and ends at `tip`. */
export function drawBubble(ctx: Ctx, r: Rect, x: number, tip: Point, { radius = 20, fill = '#ffffff', line = 4, tail = 15 } = {}): void {
  const foot = r.y + r.h;
  const point = (by: number, inset: number) => { ctx.beginPath(); ctx.moveTo(x - tail + inset, foot - by); ctx.lineTo(x + tail - inset, foot - by); ctx.lineTo(tip.x, tip.y - inset * 1.5); ctx.closePath(); };
  point(6, 0);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = line * 1.75; ctx.lineJoin = 'round'; ctx.stroke();
  box(ctx, r, radius, fill, INK, line);
  point(4, 1.5);
  ctx.fillStyle = fill; ctx.fill();
}

/** Splits text into at most this many rows of about the same length. */
export function rowsOf(text: string, rows: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let left = text.length;
  while (words.length) {
    const aim = left / Math.max(1, rows - out.length);
    let row = words.shift()!;
    while (words.length && (out.length === rows - 1 || Math.abs(row.length + 1 + words[0].length - aim) <= Math.abs(row.length - aim))) row += ` ${words.shift()}`;
    out.push(row);
    left -= row.length + 1;
  }
  return out;
}

/** Something a bubble should keep off, and how much that matters. */
export interface Obstacle { r: Rect; matters: number }
const overlap = (a: Rect, b: Rect): number =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/** Finds the best place for one of these sizes: as clear of everything as it can be, and near `to`. Returns which size, and where. */
export function placeBubble(sizes: { w: number; h: number }[], to: Point, room: Rect, obstacles: Obstacle[]): { n: number; r: Rect } {
  let best = { n: 0, r: { x: room.x, y: room.y, ...sizes[0] }, cost: Infinity };
  sizes.forEach(({ w, h }, n) => {
    const last = Math.max(room.y, Math.min(room.y + room.h, to.y) - h);
    for (let y = last; y >= room.y; y -= 6) for (let dx = -w / 2 + 14; dx <= w / 2 - 14; dx += 12) {
      const r = { x: clamp(to.x + dx - w / 2, room.x, room.x + room.w - w), y, w, h };
      const cost = obstacles.reduce((sum, o) => sum + overlap(r, o.r) * o.matters, 0) + Math.abs(r.x + w / 2 - to.x) * 0.6 + (to.y - y - h) + n * 12;
      if (cost < best.cost) best = { n, r, cost };
    }
  });
  return { n: best.n, r: best.r };
}
