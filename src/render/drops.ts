import type { Dog } from '../logic/dog';
import type { Order } from '../logic/shift';
import { at, oval, rod, rr, stamp } from './art';
import { clamp, ease, ellipse, mix, noise, PINK } from './draw';
import type { Ctx, Point, Rect } from './draw';
import { drawDog, roomFor } from './dog';
import { drawIcon } from './food';
import { solid, strand } from './solid';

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

const DUSK = '#1a1740';
/** Bands of light and dark across something round and shiny, `w` either side of the middle. */
function sheen(c: Ctx, w: number, y: number, h: number): void {
  const g = c.createLinearGradient(-w, 0, w, 0);
  for (const [p, q] of [[0, 'rgba(16,14,50,.5)'], [0.16, 'rgba(255,255,255,.08)'], [0.27, 'rgba(255,255,255,.5)'], [0.36, 'rgba(255,255,255,.1)'], [0.58, 'rgba(20,18,60,.12)'], [0.8, 'rgba(20,18,60,.42)'], [0.92, 'rgba(120,150,210,.16)'], [1, 'rgba(12,10,44,.5)']] as const) g.addColorStop(p, q);
  c.fillStyle = g; c.fillRect(-w, y, w * 2, h);
}
/** Zinc has a frosted, patchy look, and an old can has scratches and a little dirt. */
function wear(c: Ctx, w: number, y: number, h: number, seed: number): void {
  for (let i = 0; i < 130; i++) { const n = noise(seed + i * 3); c.fillStyle = n > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(30,30,80,.09)'; at(c, (noise(seed + i * 3 + 1) - 0.5) * w * 2, y + noise(seed + i * 3 + 2) * h, 1, n * 6, () => c.fillRect(-2, -1.2, 2 + n * 4, 2.4)); }
  for (let i = 0; i < 16; i++) { const n = noise(seed + i * 5 + 400); at(c, (noise(seed + i * 5 + 401) - 0.5) * w * 1.7, y + noise(seed + i * 5 + 402) * h, 1, n * 2 - 1, () => rod(c, `M0 0h${2 + n * 7}`, i % 2 ? 'rgba(255,255,255,.35)' : 'rgba(24,20,60,.35)', 0.35)); }
}

/** The far side of the rim and the dark inside. */
function canBack(c: Ctx, metal: string): void {
  solid(c, oval(0, 0, 32, 9.2), metal, { round: 2.6, gloss: 0.8, line: 1.2, ink: '#1d1a40', dusk: DUSK, inside: (g) => sheen(g, 32, -12, 24) });
  const dark = c.createLinearGradient(0, -5, 0, 8);
  dark.addColorStop(0, '#0c0a20'); dark.addColorStop(1, '#2c2850');
  c.fillStyle = dark; c.fill(oval(0, 1.2, 27.5, 6.3));
  rod(c, 'M-22 5Q0 9.6 22 5', 'rgba(170,180,220,.25)', 0.8);
}

function canFront(c: Ctx, metal: string): void {
  const body = 'M-31 1C-26 11 26 11 31 1L25.4 67Q0 79-25.4 67z';
  const ribs = [-24.5, -18.6, -12, -4.3, 4.3, 12, 18.6, 24.5];
  const rib = (g: Ctx, color: string, w: number, dx = 0) => { for (const v of ribs) rod(g, `M${v + dx} ${19 + Math.cos(v / 17) * 4}L${v * 0.87 + dx} ${58 + Math.cos(v / 17) * 4.4}`, color, w); };
  solid(c, body, metal, {
    round: 20, tall: 0.9, bump: 0.22, grain: 0.12, tone: 0.14, gloss: 0.4, tight: 12, line: 1.4, ink: '#1d1a40', dusk: DUSK, depth: 1.5,
    inside: (g) => {
      sheen(g, 31, 0, 80);
      wear(g, 30, 8, 64, 3);
      // Grime round the foot, and streaks running down from the rim.
      const f = g.createLinearGradient(0, 56, 0, 76); f.addColorStop(0, 'rgba(70,40,30,0)'); f.addColorStop(1, 'rgba(70,36,26,.5)'); g.fillStyle = f; g.fillRect(-32, 56, 64, 22);
      for (const [x, l] of [[-15, 15], [-8.4, 9], [8, 18], [21, 11]]) { const s = g.createLinearGradient(0, 9, 0, 11 + l); s.addColorStop(0, 'rgba(96,52,30,.4)'); s.addColorStop(1, 'rgba(96,52,30,0)'); g.fillStyle = s; g.fillRect(x, 9, 1.6, l + 2); }
      for (const [x, y, r] of [[-20, 66, 1.8], [-16.5, 68.5, 1.1], [14, 69.5, 1.5], [19, 66, 1]]) { g.fillStyle = 'rgba(150,74,34,.55)'; g.fill(oval(x, y, r * 1.5, r * 0.8)); }
    },
    // Pressed ribs, and a knock or two.
    carve: (g) => { rib(g, 'rgba(255,255,255,.35)', 4.6); rib(g, '#ffffff', 2.4); for (const [x, y, r] of [[9, 47, 7], [-20, 30, 4.5]]) { const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, 'rgba(255,255,255,.75)'); d.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2); } },
  });
  // Two hoops hold it together, and the rim is rolled over a wire.
  const hoop = (d: string, w: number, width: number) => strand(c, d, metal, width, { gloss: 0.75, tight: 14, line: 0.8, ink: '#26234a', dusk: DUSK, drop: 0.8, inside: (g) => sheen(g, w, -5, 90) });
  hoop('M-29.6 15.6C-22 23 22 23 29.6 15.6', 30, 2.3);
  hoop('M-26 60.6C-19 68 19 68 26 60.6', 26, 2.3);
  hoop('M-31.4 1.6C-26 11.6 26 11.6 31.4 1.6', 32, 3.4);
  // A handle on each side.
  for (const s of [-1, 1]) {
    solid(c, rr(s * 27.8 - 2.6, 25, 5.2, 5, 1.2), metal, { round: 1.4, gloss: 0.7, line: 0.7, ink: '#26234a', dusk: DUSK, drop: 0.6 });
    strand(c, `M${s * 28.4} 28q${s * 6} 0.5 ${s * 5.6} 7t${s * -7.4} 6.4`, mix(metal, '#ffffff', 0.1), 1.9, { gloss: 0.9, line: 0.7, ink: '#26234a', dusk: DUSK });
  }
}

function canLid(c: Ctx, metal: string): void {
  strand(c, 'M-8.4-13.6C-8.6-24 8.6-24 8.4-13.6', mix(metal, '#ffffff', 0.12), 3.2, { gloss: 0.9, line: 1, ink: '#1d1a40', dusk: DUSK });
  solid(c, 'M-34 1C-28-20 28-20 34 1C26 11-26 11-34 1z', metal, {
    round: 13, tall: 0.62, bump: 0.18, grain: 0.12, tone: 0.12, gloss: 0.55, tight: 12, line: 1.4, ink: '#1d1a40', dusk: DUSK, depth: 1.1,
    inside: (g) => { sheen(g, 34, -20, 34); wear(g, 32, -16, 24, 700); rod(g, 'M-33 2.6C-25 11.6 25 11.6 33 2.6', 'rgba(255,255,255,.4)', 0.8); },
    // Rings pressed into it, for stiffness.
    carve: (g) => { rod(g, 'M-26.5-1.4C-20-14 20-14 26.5-1.4C19 5.6-19 5.6-26.5-1.4z', '#ffffff', 1.7); rod(g, 'M-15-5.6C-11-12 11-12 15-5.6C10-2-10-2-15-5.6z', 'rgba(255,255,255,.8)', 1.4); rod(g, 'M-32 3.6C-25 12 25 12 32 3.6', '#ffffff', 0.9); },
  });
  for (const x of [-8.6, 8.6]) solid(c, oval(x, -12.6, 2.9, 1.9), metal, { round: 1.6, gloss: 0.9, line: 0.7, ink: '#26234a', dusk: DUSK, drop: 0.5, reach: 90 });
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
    const lit = this.hover ? 1 : 0;
    // The sprites reach further down than up, so they are centred on the middle of the can.
    const paint = (name: string, draw: (c: Ctx) => void) => stamp(ctx, `can:${name}:${lit}`, 0, 26, 1, (c) => { c.translate(0, -26); draw(c); }, 46, { tall: 60, most: 4 });
    const metal = mix('#99a1b8', PINK, this.hover ? 0.3 : 0);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ellipse(ctx, 4, 73, 36, 8, 'rgba(12,6,26,.28)'); ellipse(ctx, 3, 73, 29, 5.5, 'rgba(12,6,26,.45)');
    ctx.translate(0, 74); ctx.rotate(Math.sin(this.jolt * 42) * 0.07 * shake); ctx.scale(1 + shake * 0.05, 1 - shake * 0.06); ctx.translate(0, -74);
    paint('back', (c) => canBack(c, metal));
    if (this.falling && this.falling.t < FALL) {
      const k = this.falling.t / FALL;
      ctx.save();
      ctx.translate(-6 * (1 - k), -30 + k * k * 78); ctx.rotate(0.5 + k * 1);
      const { what } = this.falling;
      if (typeof what === 'string') drawIcon(ctx, what, 0, 0, 0.8); else drawDog(ctx, what, 0, 0, (0.17 - k * 0.02) * roomFor(what));
      ctx.restore();
    }
    // The near side, which hides whatever has gone in.
    paint('front', (c) => canFront(c, metal));
    // The lid swings up from the right.
    ctx.translate(32, 1); ctx.rotate(this.open * 1.08); ctx.translate(-32, -1);
    paint('lid', (c) => canLid(c, metal));
    ctx.restore();
  }
}
