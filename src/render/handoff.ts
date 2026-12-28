import type { Order } from '../logic/shift';
import { AMBER, clamp } from './draw';
import type { Ctx, Point } from './draw';
import { drawDog, roomFor } from './dog';
import { drawMade } from './drinks';
import type { Made } from './drinks';
import { drawPlate, drawTray, seat } from './drops';
import type { Landing } from './drops';

/** Seconds for everything to come together, to sit there for a moment, to fly off, and to land. */
const GATHER = 0.6;
const HOLD = 0.1;
const FLY = 0.5;
const LAND = 0.16;
/** All of it goes this much faster than that, so that nobody is kept waiting. */
const HURRY = 2;
/** Where it all comes together, and the tray it goes on. */
const MIDDLE: Point = { x: 590, y: 420 };
const TRAY = { x: -186, y: -74, w: 372, h: 148 };
/** How far from the middle anything on the tray gets. */
const REACH = { x: 206, y: 112 };

/** Pictures to paint before they are needed. */
export const handoffArt = (ctx: Ctx): (() => void)[] => [() => drawTray(ctx, TRAY), () => drawPlate(ctx, 0, 0, 1.24), () => drawPlate(ctx, 0, 0, 0.4)];

/** A ticket being taken along: the paper itself, its size, and the middle of where it hung. */
export interface Paper { el: HTMLElement; w: number; h: number; from: Point; scale: number }
/** A dog and where it comes from. One that is `plated` was finished earlier, and brings its plate along. */
export interface Dish { o: Order; from: Landing; plated: boolean }

/** Whatever was finished somewhere else turns up out of thin air beside the tray: food on the left, and a drink on the right. */
const BESIDE = { dish: (i: number): Landing => ({ at: { x: 300, y: 400 + i * 96 }, scale: 1.24 }), drink: { at: { x: 868, y: 470 }, scale: 2.5 } };
/** How long it takes to turn up, and how much slower everything goes so that it is seen. */
const TURN_UP = 0.2;
const SEEN = 0.75;

const glide = (k: number): number => k * k * (3 - 2 * k);
const part = (t: number, from: number, to: number): number => glide(clamp((t - from) / (to - from), 0, 1));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/** A finished order on its way out: its food and its ticket come together on a tray, and the tray goes to the customer. */
export class Handoff {
  private t = 0;
  /** Where the tray is off to. It waits in the middle until then. */
  private to: (() => Landing) | null = null;
  private photo: HTMLCanvasElement | null = null;

  /** `pace` is how much faster than usual it goes. */
  constructor(readonly o: Order, private dishes: Dish[], private drink: { made: Made; from: Landing | null } | null, private papers: Paper[], private pace = 1) {
    if (dishes.some((d) => d.plated) || (drink && !drink.from)) this.pace *= SEEN;
    this.place();
  }

  /** Still coming together, so nothing else can be done yet. */
  get gathering(): boolean { return !this.to; }
  get packed(): boolean { return this.t >= GATHER + HOLD; }
  get done(): boolean { return !!this.to && this.t >= GATHER + HOLD + FLY + LAND; }

  leave(to: () => Landing): void { this.to = to; }

  /** Moves on, and says what happened just now: everything is on the tray, or it has arrived. */
  update(dt: number): 'joined' | 'landed' | null {
    const before = this.t;
    this.t += dt * HURRY * this.pace;
    if (!this.to) this.t = Math.min(this.t, GATHER + HOLD);
    const passed = (at: number) => before < at && this.t >= at;
    const now = passed(GATHER) ? 'joined' : passed(GATHER + HOLD + FLY) ? 'landed' : null;
    this.place();
    return now;
  }

  /** Lets go of the tickets, wherever they are. */
  drop(): void { for (const p of this.papers) p.el.remove(); }

  /** The tray as a whole: where it is, its size, and how squashed. */
  private get tray(): Landing & { squash: number } {
    const k = glide(clamp((this.t - GATHER - HOLD) / FLY, 0, 1));
    const to = this.to?.() ?? { at: MIDDLE, scale: 1 };
    const press = (from: number, long: number) => Math.sin(clamp((this.t - from) / long, 0, 1) * Math.PI);
    return {
      at: { x: mix(MIDDLE.x, to.at.x, k), y: mix(MIDDLE.y, to.at.y, k) - Math.sin(k * Math.PI) * 70 },
      scale: mix(1, to.scale, k),
      squash: press(GATHER - 0.02, HOLD) * 0.1 + press(GATHER + HOLD + FLY, LAND) * 0.16,
    };
  }

  /** The tickets are real ones, so they are moved about rather than drawn. They stand at the back of the tray. */
  private place(): void {
    const { at: mid, scale } = this.tray;
    const joined = part(this.t, 0.1, GATHER);
    this.papers.forEach((p, i) => {
      const size = 176 / p.h;
      const small = Math.min(size, 0.9);
      const end = { x: mid.x + (118 - i * 128) * scale, y: mid.y - (p.h * small * 0.5 + 6) * scale };
      const x = mix(p.from.x, end.x, joined), y = mix(p.from.y, end.y, joined) - Math.sin(joined * Math.PI) * 34;
      p.el.style.transform = `translate(${x - p.w / 2}px, ${y - p.h / 2}px) rotate(${joined * (i ? -0.07 : 0.07)}rad) scale(${mix(p.scale, small * scale, joined)})`;
      p.el.style.opacity = String(1 - clamp((this.t - GATHER - HOLD - FLY * 0.8) / (FLY * 0.2 + LAND), 0, 1));
    });
  }

  draw(ctx: Ctx): void {
    const { at: mid, scale, squash } = this.tray;
    ctx.save();
    ctx.globalAlpha = 1 - clamp((this.t - GATHER - HOLD - FLY) / LAND, 0, 1) ** 2;
    ctx.translate(mid.x, mid.y + squash * 40 * scale);
    ctx.scale(scale, scale * (1 - squash));
    if (this.t < GATHER) this.paint(ctx);
    else {
      this.photo ??= this.take(ctx);
      ctx.drawImage(this.photo, -REACH.x, -REACH.y, REACH.x * 2, REACH.y * 2);
    }
    ctx.restore();
  }

  /** Once everything is on the tray it no longer changes, so it is painted once and moved about as a picture. */
  private take(ctx: Ctx): HTMLCanvasElement {
    const { a } = ctx.getTransform();
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(REACH.x * 2 * a); canvas.height = Math.ceil(REACH.y * 2 * a);
    const c = canvas.getContext('2d')!;
    c.scale(a, a); c.translate(REACH.x, REACH.y);
    this.paint(c);
    return canvas;
  }

  private paint(ctx: Ctx): void {
    const shown = part(this.t, 0, 0.3);
    ctx.save();
    ctx.globalAlpha *= shown;
    ctx.translate(0, 20 + (1 - shown) * 90);
    drawTray(ctx, TRAY);
    ctx.restore();
    const two = this.dishes.length > 1;
    this.dishes.forEach(({ o, from: here, plated }, i) => {
      const from = plated ? this.turnUp(ctx, BESIDE.dish(i)) : here;
      const end: Landing = { at: two ? { x: i ? -32 : -66, y: i ? 40 : -8 } : { x: this.drink ? -52 : 0, y: 16 }, scale: two ? 1.02 : 1.24 };
      const k = plated ? part(this.t, TURN_UP, 0.52 + i * 0.05) : part(this.t, i * 0.06, 0.46 + i * 0.06);
      const hop = Math.sin(k * Math.PI) * 44;
      const move = (to: Landing): Landing => ({ at: { x: mix(from.at.x - MIDDLE.x, to.at.x, k), y: mix(from.at.y - MIDDLE.y, to.at.y, k) - hop }, scale: mix(from.scale, to.scale, k) });
      const plate = plated ? move(end) : end;
      ctx.save();
      if (!plated) ctx.globalAlpha *= shown;
      drawPlate(ctx, plate.at.x, plate.at.y, plate.scale);
      ctx.restore();
      const on = seat('plate', plate);
      const dog = plated ? { at: on.at, scale: on.size } : move({ at: on.at, scale: on.size * roomFor(o.dog) });
      drawDog(ctx, o.dog, dog.at.x, dog.at.y, dog.scale * (plated ? roomFor(o.dog) : 1));
    });
    if (!this.drink) return;
    const { made, from: here } = this.drink;
    const from = here ?? this.turnUp(ctx, BESIDE.drink);
    const k = part(this.t, here ? 0.06 : TURN_UP, 0.54);
    if (from.scale > 0) drawMade(ctx, made, mix(from.at.x - MIDDLE.x, 134, k), mix(from.at.y - MIDDLE.y, 4, k) - Math.sin(k * Math.PI) * 60, mix(from.scale, 2, k));
  }

  /** Pops up a little too big and settles, in a ring of sparks. Returns where it is by now. */
  private turnUp(ctx: Ctx, { at, scale }: Landing): Landing {
    const k = clamp(this.t / TURN_UP, 0, 1), c = k - 1;
    const x = at.x - MIDDLE.x, y = at.y - MIDDLE.y, out = clamp(this.t / 0.34, 0, 1);
    if (out < 1) {
      ctx.save(); ctx.globalAlpha *= 1 - out;
      ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = AMBER;
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = 62 + out * 64; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.lineTo(x + Math.cos(a) * (r + 22), y + Math.sin(a) * (r + 22)); ctx.stroke(); }
      ctx.restore();
    }
    return { at, scale: scale * Math.max(0.01, 1 + 2.7 * c ** 3 + 1.7 * c ** 2) };
  }
}
