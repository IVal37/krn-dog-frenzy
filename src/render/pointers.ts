import { AMBER, box, INK, PINK } from './draw';
import type { Ctx, Point, Rect } from './draw';

/** What to point at, and how the player should move. */
export type Cue = { rings?: Rect[] } & (
  | { kind: 'look' }
  | { kind: 'tap' | 'swirl' | 'rub'; at: Point; reach?: number }
  | { kind: 'drag' | 'line'; from: Point; to: Point }
);

export interface CueStyle { calm: boolean; hand?: number; scale?: number }

export const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** A pointing hand with its fingertip at p. Near the bottom of the stage it points down instead of up. */
function drawHand(ctx: Ctx, p: Point, down: boolean, alpha: number, scale: number, flip: boolean): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(p.x, p.y);
  if (down) {
    // A ripple where the finger presses.
    ctx.strokeStyle = AMBER; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 19 * scale, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.rotate(flip ? Math.PI - 0.3 : -0.3);
  const s = scale * (down ? 0.94 : 1.06);
  ctx.scale(s, s);
  const parts: [number, number, number, number, number][] = [
    [-8, 0, 17, 50, 8.5], [7, 27, 14, 28, 7], [19, 30, 13, 26, 6.5], [30, 34, 12, 22, 6], [-8, 36, 50, 34, 13], [-19, 40, 22, 15, 7.5],
  ];
  for (const [x, y, w, h, r] of parts) box(ctx, { x, y, w, h }, r, INK, INK, 7);
  for (const [x, y, w, h, r] of parts) box(ctx, { x, y, w, h }, r, '#ffffff');
  ctx.strokeStyle = 'rgba(20,15,46,.35)'; ctx.lineWidth = 2;
  for (const x of [8, 20, 31]) { ctx.beginPath(); ctx.moveTo(x, 38); ctx.lineTo(x, 52); ctx.stroke(); }
  box(ctx, { x: -5, y: 70, w: 44, h: 14 }, 5, PINK, INK, 3);
  ctx.restore();
}

function drawArrow(ctx: Ctx, from: Point, to: Point, scale: number, both = false): void {
  const a = Math.atan2(to.y - from.y, to.x - from.x);
  const head = 26 * scale;
  const end = { x: to.x - Math.cos(a) * head * 0.8, y: to.y - Math.sin(a) * head * 0.8 };
  const start = both ? { x: from.x + Math.cos(a) * head * 0.8, y: from.y + Math.sin(a) * head * 0.8 } : from;
  const tip = (p: Point, dir: number) => {
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    for (const side of [0.55, -0.55]) ctx.lineTo(p.x - Math.cos(dir + side) * head, p.y - Math.sin(dir + side) * head);
    ctx.closePath();
  };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [color, extra] of [[INK, 8 * scale], [AMBER, 0]] as const) {
    ctx.strokeStyle = ctx.fillStyle = color;
    ctx.lineWidth = 9 * scale + extra;
    ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(end.x, end.y); ctx.stroke();
    ctx.lineWidth = Math.max(1, extra);
    tip(to, a); ctx.fill(); if (extra) ctx.stroke();
    if (both) { tip(from, a + Math.PI); ctx.fill(); if (extra) ctx.stroke(); }
  }
  ctx.restore();
}

function drawPath(ctx: Ctx, from: Point, to: Point, scale: number): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (const [color, width] of [[INK, 8], [AMBER, 4]] as const) {
    ctx.setLineDash([2, 15 * scale]);
    ctx.strokeStyle = color; ctx.lineWidth = width * scale;
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(to.x, to.y); ctx.stroke();
  }
  ctx.restore();
}

const smooth = (v: number) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };

/** `t` is seconds. With `calm` set nothing moves and arrows stand in for the hand. */
export function drawCue(ctx: Ctx, cue: Cue, t: number, { calm, hand = 1, scale = 1 }: CueStyle): void {
  for (const r of cue.rings ?? []) {
    const grow = calm ? 3 : 3 + (Math.sin(t * 5) + 1) * 3;
    const ring = { x: r.x - grow, y: r.y - grow, w: r.w + grow * 2, h: r.h + grow * 2 };
    const radius = Math.min(18, ring.w / 2, ring.h / 2);
    box(ctx, ring, radius, undefined, INK, 9 * scale);
    box(ctx, ring, radius, undefined, AMBER, 5 * scale);
  }
  if (cue.kind === 'look') return;
  const reach = ('reach' in cue && cue.reach) || 145;

  if (calm) {
    ctx.save();
    ctx.globalAlpha *= hand;
    if (cue.kind === 'tap') drawArrow(ctx, { x: cue.at.x, y: cue.at.y - 78 * scale }, { x: cue.at.x, y: cue.at.y - 12 * scale }, scale);
    else if ('from' in cue) drawArrow(ctx, cue.from, cue.to, scale);
    else drawArrow(ctx, { x: cue.at.x - reach, y: cue.at.y }, { x: cue.at.x + reach, y: cue.at.y }, scale, true);
    ctx.restore();
    return;
  }

  switch (cue.kind) {
    case 'tap': {
      const k = (t / 1.3) % 1;
      const down = k > 0.45 && k < 0.68;
      drawHand(ctx, { x: cue.at.x, y: cue.at.y + (down ? 0 : 9 * scale) }, down, hand, scale, cue.at.y > 640);
      break;
    }
    case 'drag': case 'line': {
      const k = (t / (cue.kind === 'line' ? 3.4 : 2.3)) % 1;
      const go = cue.kind === 'line' ? Math.min(1, Math.max(0, (k - 0.1) / 0.75)) : smooth((k - 0.15) / 0.6);
      const p = { x: cue.from.x + (cue.to.x - cue.from.x) * go, y: cue.from.y + (cue.to.y - cue.from.y) * go };
      if (hand > 0.01) {
        ctx.save(); ctx.globalAlpha *= hand; drawPath(ctx, cue.from, cue.to, scale); ctx.restore();
      }
      drawHand(ctx, p, k > 0.08 && k < 0.86, hand * Math.min(1, k * 12, (1 - k) * 9), scale, false);
      break;
    }
    case 'swirl': {
      const along = Math.sin(t * 0.9) * reach * 0.8;
      const r = reach * 0.24;
      drawHand(ctx, { x: cue.at.x + along + Math.cos(t * 6) * r, y: cue.at.y + Math.sin(t * 6) * r }, true, hand, scale, false);
      break;
    }
    case 'rub': {
      const along = Math.sin(t * 0.9) * reach * 0.7;
      drawHand(ctx, { x: cue.at.x + along + Math.sin(t * 7) * reach * 0.3, y: cue.at.y }, true, hand, scale, false);
      break;
    }
  }
}
