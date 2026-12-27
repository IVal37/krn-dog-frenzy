import type { Dog } from '../logic/dog';
import type { Order } from '../logic/shift';
import { at, oval, rod, rr, stamp } from './art';
import { clamp, noise } from './draw';
import type { Ctx, Point, Rect } from './draw';
import { drawDog, roomFor } from './dog';
import { solid } from './solid';

/** A white china plate, seen from the side it is reached for. */
export function drawPlate(ctx: Ctx, x: number, y: number, s = 1): void {
  stamp(ctx, 'plate', x, y, s, (c) => {
    const china = { gloss: 0.5, tight: 30, tone: 0.03, grain: 0.05, dusk: '#6a74b4', ink: '#5c649c' };
    c.fillStyle = 'rgba(24,14,44,.2)'; c.fill(oval(5, 11, 101, 33)); c.fillStyle = 'rgba(24,14,44,.32)'; c.fill(oval(3, 9, 95, 31));
    solid(c, oval(0, 5, 97, 33), '#c9cfe8', { ...china, round: 5, line: 1.6 });
    solid(c, oval(0, 0, 98, 34), '#f6f7ff', { ...china, round: 7, tall: 0.5, line: 1.3 });
    solid(c, oval(0, 0.6, 73, 22.4), '#e6eafa', { ...china, round: 9, tall: -0.45, gloss: 0.3, line: 0.5 });
    // A thin glazed band, and the light along the far rim.
    c.strokeStyle = 'rgba(255,79,154,.5)'; c.lineWidth = 1.6; c.stroke(oval(0, 0.2, 86, 28));
    rod(c, 'M-86-10Q-58-29-8-31', 'rgba(255,255,255,.95)', 2);
  }, 110, { tall: 48, glow: false, most: 4 });
}

/** A steel tray lined with baking paper. */
export function drawTray(ctx: Ctx, r: Rect): void {
  const { w, h } = r;
  stamp(ctx, `tray:${Math.round(w)}x${Math.round(h)}`, r.x + w / 2, r.y + h / 2, 1, (c) => {
    const left = -w / 2, top = -h / 2, k = c.getTransform().a;
    const edge = rr(left, top, w, h, 13);
    c.save(); c.shadowColor = 'rgba(16,12,40,.6)'; c.shadowBlur = 8 * k; c.shadowOffsetX = 2 * k; c.shadowOffsetY = 5 * k; c.fillStyle = '#aab2cc'; c.fill(edge); c.restore();
    solid(c, edge, '#c6cde2', { round: 5, gloss: 0.7, tight: 14, line: 1.6, ink: '#2a2850', dusk: '#1c1c46', inside: (g) => { const f = g.createLinearGradient(left, top, -left, -top); for (const [p, q] of [[0, 'rgba(255,255,255,.5)'], [0.35, 'rgba(90,98,150,.25)'], [0.6, 'rgba(255,255,255,.35)'], [1, 'rgba(70,78,130,.3)']] as const) f.addColorStop(p, q); g.fillStyle = f; g.fillRect(left, top, w, h); } });
    const sheet = rr(left + 7, top + 7, w - 14, h - 14, 6);
    // Paper that has been folded flat again, with a few spots of oil soaked in.
    const folds = (g: Ctx, tone: string, width: number) => { for (let i = 1; i < 4; i++) { const x = left + (w * i) / 4 + noise(i) * 8 - 4; rod(g, `M${x} ${top}Q${x + 5} 0 ${x - 3} ${-top}`, tone, width); } for (let i = 1; i < h / 90; i++) { const y = top + i * 90 + noise(i + 8) * 10; rod(g, `M${left} ${y}Q0 ${y + 5} ${-left} ${y - 2}`, tone, width); } };
    // The paper is soft, so it is painted small and stretched. That keeps it quick.
    stamp(c, `paper:${Math.round(w)}x${Math.round(h)}`, 0, 0, 1, (p) => solid(p, sheet, '#f0e2c2', {
      round: 2, tall: 0.4, bump: 0.5, grain: 0.07, tone: 0.08, gloss: 0.05, line: 0, dusk: '#7a4a24', depth: 0.8,
      inside: (g) => { for (let i = 0; i < (w * h) / 2200; i++) { const s = 4 + noise(i + 20) * 9; g.fillStyle = 'rgba(176,128,58,.13)'; g.fill(oval(left + 12 + noise(i * 3) * (w - 24), top + 12 + noise(i * 3 + 1) * (h - 24), s, s * 0.8)); } folds(g, 'rgba(255,252,236,.5)', 2.4); },
      carve: (g) => folds(g, 'rgba(255,255,255,.7)', 1),
    }), Math.ceil(w / 2), { tall: Math.ceil(h / 2), glow: false, most: 1 });
    c.strokeStyle = '#8d7650'; c.lineWidth = 0.9; c.stroke(sheet);
    const shade = c.createLinearGradient(0, top + 7, 0, top + 20);
    shade.addColorStop(0, 'rgba(40,24,50,.3)'); shade.addColorStop(1, 'rgba(40,24,50,0)');
    c.save(); c.clip(sheet); c.fillStyle = shade; c.fillRect(left, top, w, 22); c.restore();
  }, Math.ceil(w / 2) + 14, { tall: Math.ceil(h / 2) + 16, glow: false, most: 2 });
}

/** What a dog travels on: a plate to the counter, a tray to the fryers, or nothing. */
export type Carrier = 'plate' | 'tray' | 'none';
export interface Landing { at: Point; scale: number }

/** Where a dog lies on its carrier, and its size, for a carrier at scale 1. */
const SEATS: Record<Carrier, { x: number; y: number; size: number }> = {
  plate: { x: -20, y: -8, size: 0.36 }, tray: { x: -11, y: 0, size: 0.4 }, none: { x: 0, y: 0, size: 1 },
};
export const seat = (c: Carrier, { at, scale }: Landing) => ({ at: { x: at.x + SEATS[c].x * scale, y: at.y + SEATS[c].y * scale }, size: SEATS[c].size * scale });

export function drawCarrier(ctx: Ctx, c: Carrier, spot: Landing, dog: Dog | null): void {
  const { at: { x, y }, scale: s } = spot;
  if (c === 'plate') drawPlate(ctx, x, y, s);
  else if (c === 'tray') at(ctx, x, y, s, 0, () => drawTray(ctx, { x: -99, y: -34, w: 198, h: 68 }));
  if (!dog) return;
  const on = seat(c, spot);
  drawDog(ctx, dog, on.at.x, on.at.y, on.size * roomFor(dog));
}

const SETTLE = 0.2;
const FLY = 0.42;
const LAND = 0.16;

/** A dog on its way to where it goes next: it settles, flies over, and lands with a bounce. */
export class Flight {
  private t: number;
  private total = SETTLE + FLY + LAND;

  /** `to` is only for one that leaves the station. Otherwise that knows where it lands. */
  constructor(readonly o: Order, private on: Carrier, private from: Landing, readonly to?: Landing) { this.t = on === 'none' ? SETTLE : 0; }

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
