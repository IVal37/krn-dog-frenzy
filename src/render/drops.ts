import type { Dog } from '../logic/dog';
import type { Order } from '../logic/shift';
import { box, clamp, ease, ellipse, INK, mix, PINK } from './draw';
import type { Ctx, Point, Rect } from './draw';
import { drawDog, roomFor } from './dog';
import { drawIcon } from './food';

export function drawPlate(ctx: Ctx, x: number, y: number, s = 1): void {
  ellipse(ctx, x, y + 7 * s, 98 * s, 34 * s, 'rgba(50,15,20,.35)');
  ellipse(ctx, x, y, 98 * s, 34 * s, '#e9ecfa');
  ellipse(ctx, x, y, 82 * s, 25 * s, '#cdd3ec');
}

/** A steel tray lined with baking paper. */
export function drawTray(ctx: Ctx, r: Rect): void {
  box(ctx, { x: r.x + 3, y: r.y + 6, w: r.w, h: r.h }, 13, 'rgba(20,10,30,.35)');
  const steel = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  steel.addColorStop(0, '#f1f4ff'); steel.addColorStop(0.5, '#aab2cc'); steel.addColorStop(1, '#d5daec');
  box(ctx, r, 13, steel, INK, 2.5);
  const paper = { x: r.x + 7, y: r.y + 7, w: r.w - 14, h: r.h - 14 };
  box(ctx, paper, 6, '#f3e6c9', '#b9a57d', 1.5);
  ctx.save();
  ctx.beginPath(); ctx.rect(paper.x, paper.y, paper.w, paper.h); ctx.clip();
  ctx.strokeStyle = 'rgba(160,130,80,.28)'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 1; i < 5; i++) { const x = paper.x + (paper.w * i) / 5; ctx.moveTo(x, paper.y); ctx.quadraticCurveTo(x + 5, paper.y + paper.h / 2, x - 3, paper.y + paper.h); }
  ctx.stroke();
  ctx.restore();
}

/** What a dog travels on: a plate to the counter, a tray to the fryers, or nothing. */
export type Carrier = 'plate' | 'tray' | 'none';
export interface Landing { at: Point; scale: number }

/** Where a dog lies on its carrier, and its size, for a carrier at scale 1. */
const SEATS: Record<Carrier, { x: number; y: number; size: number }> = {
  plate: { x: -20, y: -8, size: 0.36 }, tray: { x: -11, y: 0, size: 0.4 }, none: { x: 0, y: 0, size: 1 },
};
export const seat = (c: Carrier, { at, scale }: Landing) => ({ at: { x: at.x + SEATS[c].x * scale, y: at.y + SEATS[c].y * scale }, size: SEATS[c].size * scale });

export function drawCarrier(ctx: Ctx, c: Carrier, { at, scale: s }: Landing, dog: Dog | null): void {
  if (c === 'plate') drawPlate(ctx, at.x, at.y, s);
  else if (c === 'tray') drawTray(ctx, { x: at.x - 99 * s, y: at.y - 34 * s, w: 198 * s, h: 68 * s });
  if (!dog) return;
  const on = seat(c, { at, scale: s });
  drawDog(ctx, dog, on.at.x, on.at.y, on.size * roomFor(dog));
}

const SETTLE = 0.2;
const FLY = 0.42;
const LAND = 0.16;

/** A dog on its way to where it goes next: it settles, flies over, and lands with a bounce. */
export class Flight {
  private t: number;
  private total = SETTLE + FLY + LAND;

  constructor(readonly o: Order, private on: Carrier, private from: Landing) { this.t = on === 'none' ? SETTLE : 0; }

  /** Moves on, and says whether it touched down just now. */
  update(dt: number): boolean {
    const before = this.t;
    this.t += dt;
    return before < SETTLE + FLY && this.t >= SETTLE + FLY;
  }

  get done(): boolean { return this.t >= this.total; }

  draw(ctx: Ctx, to: Landing): void {
    const k = clamp((this.t - SETTLE) / FLY, 0, 1);
    const glide = k * k * (3 - 2 * k);
    const at = {
      x: this.from.at.x + (to.at.x - this.from.at.x) * glide,
      y: this.from.at.y + (to.at.y - this.from.at.y) * glide - Math.sin(k * Math.PI) * 80,
    };
    const scale = this.from.scale + (to.scale - this.from.scale) * glide + Math.sin(k * Math.PI) * 0.08;
    // Squashes as the dog drops on, and again as it lands.
    const press = this.t < SETTLE ? this.t / SETTLE : k === 1 ? (this.t - SETTLE - FLY) / LAND : 0;
    const squash = Math.sin(clamp(press, 0, 1) * Math.PI) * 0.16;
    ctx.save();
    ctx.translate(at.x, at.y + squash * 20);
    ctx.scale(1 + squash * 0.6, 1 - squash);
    drawCarrier(ctx, this.on, { at: { x: 0, y: 0 }, scale }, this.o.dog);
    ctx.restore();
  }
}

/** How long a dog takes to drop into the can, and when the lid bangs shut. */
const FALL = 0.32;
const SLAM = 0.46;

/** The trash can. It opens for a dog held over it, swallows it, and bangs shut. */
export class TrashCan {
  /** True while a dog is held over it. */
  hover = false;
  private open = 0;
  private falling: { what: Dog | string; t: number } | null = null;
  private jolt = 1;

  /** A dog, or the name of a drink or side. */
  toss(what: Dog | string): void { this.falling = { what, t: 0 }; this.open = 1; }

  /** Says whether the lid banged shut just now. */
  update(dt: number): boolean {
    this.jolt += dt;
    const { falling } = this;
    if (falling) falling.t += dt;
    const slam = !!falling && falling.t >= SLAM;
    if (slam) { this.falling = null; this.jolt = 0; }
    const up = this.hover || (falling && falling.t < FALL);
    this.open = ease(this.open, up ? 1 : 0, dt, up ? 14 : 22);
    return slam;
  }

  /** `x` and `y` are the middle of the rim. */
  draw(ctx: Ctx, x: number, y: number, scale: number, calm: boolean): void {
    const shake = calm ? 0 : clamp(1 - this.jolt / 0.4, 0, 1);
    const metal = mix('#8d96b6', PINK, this.hover ? 0.28 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ellipse(ctx, 3, 73, 32, 7, 'rgba(20,10,30,.4)');
    ctx.translate(0, 74); ctx.rotate(Math.sin(this.jolt * 42) * 0.07 * shake); ctx.scale(1 + shake * 0.05, 1 - shake * 0.06); ctx.translate(0, -74);
    ctx.lineJoin = 'round';
    // The far side and the inside.
    ellipse(ctx, 0, 0, 32.5, 9.5, INK); ellipse(ctx, 0, 0, 30, 7.6, mix(metal, '#ffffff', 0.2)); ellipse(ctx, 0, 1.5, 26.5, 5.8, '#191430');
    if (this.falling && this.falling.t < FALL) {
      const k = this.falling.t / FALL;
      ctx.save();
      ctx.translate(-6 * (1 - k), -30 + k * k * 78); ctx.rotate(0.5 + k * 1);
      const { what } = this.falling;
      if (typeof what === 'string') drawIcon(ctx, what, 0, 0, 0.8); else drawDog(ctx, what, 0, 0, (0.17 - k * 0.02) * roomFor(what));
      ctx.restore();
    }
    // The near side, which hides whatever has gone in.
    const body = new Path2D();
    body.moveTo(-31, 1); body.bezierCurveTo(-26, 11, 26, 11, 31, 1); body.lineTo(25, 68); body.quadraticCurveTo(0, 79, -25, 68); body.closePath();
    const sheen = ctx.createLinearGradient(-31, 0, 31, 0);
    sheen.addColorStop(0, mix(metal, INK, 0.25)); sheen.addColorStop(0.28, mix(metal, '#ffffff', 0.45)); sheen.addColorStop(0.55, metal); sheen.addColorStop(1, mix(metal, INK, 0.5));
    ctx.fillStyle = sheen; ctx.fill(body);
    ctx.save(); ctx.clip(body);
    ctx.lineWidth = 2.4;
    for (const [color, d] of [['rgba(20,15,46,.4)', 0], ['rgba(255,255,255,.3)', 2.4]] as const) {
      ctx.strokeStyle = color; ctx.beginPath();
      for (const v of [-19, -9.5, 0, 9.5, 19]) { ctx.moveTo(v + d, 14 + Math.cos(v / 15) * 4); ctx.lineTo(v * 0.82 + d, 62 + Math.cos(v / 15) * 4); }
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(body);
    ctx.lineCap = 'round';
    for (const [color, w] of [[INK, 7.5], [mix(metal, '#ffffff', 0.35), 3.4]] as const) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-31, 2); ctx.bezierCurveTo(-26, 12, 26, 12, 31, 2); ctx.stroke(); }
    // The lid swings up from the right.
    ctx.translate(32, 1); ctx.rotate(this.open * 1.08); ctx.translate(-32, -1);
    ctx.lineWidth = 7.5; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(0, -14, 8, Math.PI, 0); ctx.stroke();
    ctx.lineWidth = 3.4; ctx.strokeStyle = mix(metal, '#ffffff', 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-34, 1); ctx.bezierCurveTo(-28, -20, 28, -20, 34, 1); ctx.bezierCurveTo(26, 11, -26, 11, -34, 1); ctx.closePath();
    const top = ctx.createLinearGradient(-34, 0, 34, 0);
    top.addColorStop(0, mix(metal, INK, 0.1)); top.addColorStop(0.32, mix(metal, '#ffffff', 0.6)); top.addColorStop(1, mix(metal, INK, 0.35));
    ctx.fillStyle = top; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(20,15,46,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-25, -3); ctx.bezierCurveTo(-18, -13, 18, -13, 25, -3); ctx.stroke();
    ctx.restore();
  }
}
