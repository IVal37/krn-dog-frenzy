import type { App, Station } from '../app';
import { FLAVORS, partsOn, servesDrinks, TOPS } from '../data/drinks';
import type { NewsSpot } from '../data/lessons';
import { begun, isOver, isRipe, redo, tapFlavor, tapIce, tapTop } from '../logic/drinks';
import type { Drink } from '../logic/drinks';
import { leadOf } from '../logic/shift';
import type { Order } from '../logic/shift';
import { ALERT, box, clamp, ellipse, INK, inside, TEAL } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { cupAt, cupY, CUP, drawFlavor, drawMachine, drawMade, drawSpout, drawTub, STOP } from '../render/drinks';
import type { Landing } from '../render/drops';
import { drawPicture, drawSymbol } from '../render/icons';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { kitchenAir } from '../render/room';
import { backdrop, roomNow } from '../render/scene';
import { drawMat } from '../render/table';
import { BINS, drawBinArea, drawEmpty, drawNumber } from './common';
import type { Bin } from './common';

/** The trash is let into the table at the left. The tanks stand along the back, with the cup under the spout in the middle, toppings on its left and ice on its right. */
const BIN = BINS.table;
const TANKS: Rect = { x: 192, y: 100, w: 810, h: 162 };
const STAND: Rect = { x: 449, y: 250, w: 296, h: 386 };
const SPOUT: Point = { x: 580, y: 300 };
/** The middle of the cup's base, and its size. */
const FOOT: Point = { x: SPOUT.x, y: 600 };
const SIZE = 0.93;
/** The button at the green line. */
const CHECK = { x: FOOT.x + (STOP.x - CUP.x) * SIZE, y: FOOT.y - (CUP.floor - STOP.y) * SIZE };
/** Where a finished drink is picked up from. */
export const SERVED: Landing = { at: { x: FOOT.x, y: FOOT.y - 118 }, scale: 3.4 };
/** Both mats have their middle level with the middle of the cup. */
const MIDDLE = 452;
const TUBS = { x: 192, w: 244, row: 126 };
const ICE: Rect = { x: 758, y: MIDDLE - 126, w: 244, h: 252 };
const DRAG = 14;
/** A second tap this soon is taken for a slip of the finger. */
const SLIP = 0.25;
/** Seconds for a scoop to fall in, and for the lid to go on. */
const FALL = 0.32;

/** The cup in the hand. Until it has `moved` it is still on its stand. `on` is whether it was filling when it was touched. */
interface Held { d: Drink; from: Point; at: Point; on: boolean; moved: boolean }

const tankRect = (i: number): Rect => { const w = (TANKS.w - 20) / FLAVORS.length; return { x: TANKS.x + 10 + i * w, y: TANKS.y + 8, w, h: TANKS.h - 18 }; };
/** The mat is only as deep as it needs to be. */
const tubsMat = (count: number): Rect => { const h = Math.ceil(count / 2) * TUBS.row; return { x: TUBS.x, y: MIDDLE - h / 2, w: TUBS.w, h }; };
const tubsOn = (day: number): Bin[] => {
  const all = partsOn(day, TOPS), mat = tubsMat(all.length);
  return all.map(({ id }, i) => ({ id, r: { x: mat.x + 8 + (i % 2) * 114, y: mat.y + Math.floor(i / 2) * TUBS.row, w: 114, h: TUBS.row } }));
};
const TUB = 1.18, ICEBOX = 2.3;

/** Everything here that is slow to paint, for doing ahead of time. */
export function drinksArt(ctx: Ctx, day: number): (() => void)[] {
  if (!servesDrinks(day)) return [];
  const full = (top: string | null): Drink => ({ want: { flavor: 'banana_milk', top, ice: true }, flavor: 'banana_milk', fill: 0.8, flowing: false, top, ice: true, score: 100 });
  return [
    () => drawMachine(ctx, TANKS, STAND), () => drawSpout(ctx, 0, 0, null), () => drawTub(ctx, 'ice', 0, 0, ICEBOX), () => cupAt(ctx, full(null), 0, 0, SIZE),
    ...FLAVORS.map(({ id, day: from }, i) => () => drawFlavor(ctx, tankRect(i), from <= day ? id : null)),
    ...partsOn(day, TOPS).flatMap(({ id }) => [() => drawTub(ctx, id, 0, 0, TUB), () => cupAt(ctx, full(id), 0, 0, SIZE)]),
  ];
}

/**
 * Drinks, made in one big cup. Everything is a tap: a flavour starts it, and the check at the line stops it. So does a tap
 * anywhere else but on the toppings and the ice. With the Auto-fill cup it stops at the line by itself instead. A scoop of those goes in, and the same tap takes it out again. The big button under the ticket puts the lid on.
 */
export class DrinksStation implements Station {
  private tubs: Bin[] = [];
  private flavors: { id: string | null; r: Rect }[] = [];
  private held: Held | null = null;
  /** When the topping, the ice and the lid last went in or on. */
  private since = { drop: -9, fall: -9, lid: -9 };
  private tapped = { what: '', at: -9 };
  private orderId = -1;
  /** The cup that was filling itself a moment ago. */
  private filling: Drink | null = null;

  constructor(private app: App) {}

  /** The one on the big ticket, if they want a drink. */
  private get order(): Order | null {
    const o = this.app.active;
    const lead = o && o.stage !== 'queue' && o.stage !== 'served' ? leadOf(o) : null;
    return lead?.drink ? lead : null;
  }
  private get auto(): boolean { return this.app.has('autofill'); }
  private get drink(): Drink | null { return this.order?.drink ?? null; }

  enter(): void {
    const { day } = this.app.shift.save;
    this.tubs = tubsOn(day);
    this.flavors = FLAVORS.map((f, i) => ({ id: f.day <= day ? f.id : null, r: tankRect(i) }));
    this.held = null;
    this.since = { drop: -9, fall: -9, lid: -9 };
    this.app.trash.hover = false;
  }

  /** What a lesson about drinks or their toppings lights up. */
  areas(at: NewsSpot): Rect[] { return at === 'tops' ? [tubsMat(this.tubs.length)] : [TANKS, STAND]; }

  /** The lid goes on. */
  close(): void {
    this.held = null;
    this.since.lid = this.app.clock;
    this.app.sound.clink();
    this.app.fx.burst(FOOT.x, FOOT.y - 250, 12);
  }

  /** Another ticket brings another cup, and nothing runs into the one that is put aside. */
  private sync(): void {
    const id = this.order?.id ?? -1;
    if (id === this.orderId) return;
    this.orderId = id;
    this.held = null;
    this.since = { drop: -9, fall: -9, lid: -9 };
    if (!this.auto) for (const o of this.app.shift.tickets) if (o.drink && o !== this.order) o.drink.flowing = false;
  }

  private get cup(): Rect { return { x: FOOT.x - 88, y: FOOT.y - 262, w: 176, h: 278 }; }

  down(p: Point): void {
    this.sync();
    const flavor = this.flavors.find((f) => inside(p, f.r));
    const tub = this.tubs.find((b) => inside(p, b.r));
    const ice = inside(p, ICE);
    const cup = inside(p, this.cup);
    const { drink: d } = this;
    const what = flavor?.id ?? tub?.id ?? (ice ? 'ice' : cup ? 'cup' : '');
    const slip = !!what && this.tapped.what === what && this.app.clock - this.tapped.at < SLIP;
    if (what) this.tapped = { what, at: this.app.clock };
    if (slip) return;
    // It shuts off at the first touch, so that it stops right where the player meant it to.
    if (d?.flowing && !tub && !ice && this.auto) {
      // Nothing to stop, but the wrong drink can still be thrown out.
      if (cup) this.held = { d, from: p, at: p, on: true, moved: false };
      return;
    }
    if (d?.flowing && !tub && !ice) {
      d.flowing = false;
      this.app.sound.tap();
      if (isRipe(d) && !isOver(d)) this.app.fx.burst(CHECK.x, CHECK.y, 10);
      if (cup) this.held = { d, from: p, at: p, on: true, moved: false };
      return;
    }
    if (!what) return;
    if (!d) { this.app.refuse(); return; }
    if (cup && !flavor && !tub && !ice) { this.held = { d, from: p, at: p, on: false, moved: false }; this.app.sound.tap(); return; }
    // With the lid on, it can only be handed over or thrown away.
    if (d.score !== null) { this.app.refuse(); return; }
    if (flavor?.id) this.pour(d, flavor.id);
    else if (tub) {
      tapTop(d, tub.id);
      this.since.drop = this.app.clock;
      if (d.top) this.app.sound.plink(); else this.app.sound.pop();
    } else if (ice) {
      tapIce(d);
      this.since.fall = this.app.clock;
      if (d.ice) this.app.sound.clink(); else this.app.sound.pop();
    }
  }

  private pour(d: Drink, id: string): void {
    const did = tapFlavor(d, id, this.auto);
    if (did === 'other' || did === 'full') this.app.refuse(); else this.app.sound.tap();
  }

  move(p: Point): void {
    const { held } = this;
    if (!held) return;
    held.at = p;
    if (Math.hypot(p.x - held.from.x, p.y - held.from.y) > DRAG && begun(held.d)) { held.moved = true; held.d.flowing = false; }
    this.app.trash.hover = held.moved && inside(p, BIN, 6);
  }

  up(p: Point): void {
    const { held } = this;
    this.held = null;
    this.app.trash.hover = false;
    if (!held) return;
    const { d, on, moved } = held;
    if (moved && inside(p, BIN, 6)) {
      this.app.trash.toss({ drink: { flavor: d.flavor, top: d.top, ice: d.ice } });
      redo(d);
      return;
    }
    // Put back down, it goes on filling itself.
    if (moved && this.auto && d.flavor && !isRipe(d)) d.flowing = true;
    // Way off the stage means it was cut short, such as by pausing.
    if (moved || p.x < -100 || d.score !== null) return;
    // A tap on the cup does the same as one on its flavour.
    if (d.flavor && !on && (this.auto ? !isRipe(d) : d.fill < 1)) d.flowing = true;
  }

  update(): void {
    this.sync();
    const { drink: d } = this;
    this.app.sound.setLoop('pour', d?.flowing ? 0.13 : 0);
    if (!this.auto) return;
    if (d && d === this.filling && !d.flowing && isRipe(d)) { this.app.sound.plink(); this.app.fx.burst(CHECK.x, CHECK.y, 10); }
    this.filling = d?.flowing ? d : null;
  }

  prompt(): Cue | null {
    const { drink: d } = this;
    if (!d || this.held || d.score !== null) return null;
    const { want } = d;
    const tap = (r: Rect | undefined): Cue | null => (r ? { kind: 'tap', at: middle(r) } : null);
    const tank = this.flavors.find((f) => f.id === want.flavor)?.r;
    if ((d.flavor && d.flavor !== want.flavor) || (isOver(d) && !d.flowing)) return { kind: 'drag', from: { x: FOOT.x, y: FOOT.y - 110 }, to: middle(BIN) };
    if (d.flowing) return isRipe(d) && !this.auto ? { kind: 'tap', at: CHECK } : null;
    if (!isRipe(d)) return tap(tank);
    if (d.top !== want.top) return tap(this.tubs.find((b) => b.id === (want.top ?? d.top))?.r);
    return d.ice !== want.ice ? tap(ICE) : null;
  }

  cue(): Cue | null { return null; }

  /** From 0 to 1 as something goes in. */
  private far(at: number, lasts: number): number { return this.app.fx.calm ? 1 : clamp((this.app.clock - at) / lasts, 0, 1); }

  draw(ctx: Ctx, scale: number): void {
    const { app, held, drink: d, order } = this;
    const { calm } = app.fx;
    const wave = calm ? 0 : Math.sin(app.clock * 5);
    backdrop(ctx, 'table', scale);
    if (!this.app.fx.calm) kitchenAir(ctx, this.app.clock, roomNow());
    drawBinArea(ctx, app, BIN, !!held?.moved);
    drawMachine(ctx, TANKS, STAND);
    for (const { id, r } of this.flavors) drawFlavor(ctx, r, id, !!d?.flowing && d.flavor === id);
    // What is in the cup is lit up in its tin, as another tap takes it out.
    const glow = (x: number, y: number, w: number, h: number) => { ctx.save(); ctx.shadowColor = TEAL; ctx.shadowBlur = 26; for (let i = 0; i < 2; i++) box(ctx, { x: x - w / 2, y: y - h / 2, w, h }, 20, 'rgba(46,230,214,.75)'); ctx.restore(); };
    if (this.tubs.length) drawMat(ctx, tubsMat(this.tubs.length), 'drink');
    for (const { id, r } of this.tubs) {
      const m = middle(r);
      if (d?.top === id) glow(m.x, m.y, 104 * TUB, 70 * TUB);
      drawTub(ctx, id, m.x, m.y - 5 * TUB, TUB);
    }
    drawMat(ctx, ICE, 'drink');
    const m = middle(ICE);
    if (d?.ice) glow(m.x, m.y, 100 * ICEBOX, 66 * ICEBOX);
    drawTub(ctx, 'ice', m.x, m.y - 5 * ICEBOX, ICEBOX);

    const away = !!held?.moved;
    drawSpout(ctx, SPOUT.x, SPOUT.y, d?.flowing ? { id: d.flavor!, to: FOOT.y - (CUP.floor - cupY(d.fill)) * SIZE } : null);
    if (!d || !order) { drawEmpty(ctx, app.active, STAND.x + STAND.w / 2 + app.sway, FOOT.y - 120); return; }
    if (away || (app.flying && leadOf(app.flying) === leadOf(order))) return;
    const lid = d.score === null ? 0 : this.far(this.since.lid, FALL);
    cupAt(ctx, d, FOOT.x + app.sway, FOOT.y, SIZE, { glow: 0.5 + wave / 2, sway: d.flowing ? wave * 2 : 0, drop: this.far(this.since.drop, FALL), fall: this.far(this.since.fall, FALL + 0.1), lid, auto: this.auto });
    drawNumber(ctx, app, order, STAND.x + 36, STAND.y + STAND.h - 36);
    if (d.score === null || lid < 1) return;
    // Where the button at the line was.
    const at = CHECK;
    if (d.score >= 70) drawPicture(ctx, 'check', at.x, at.y, 1.5);
    else { ellipse(ctx, at.x, at.y, 27, 27, INK); ellipse(ctx, at.x, at.y, 23, 23, ALERT); drawSymbol(ctx, 'close', at.x, at.y, 25, '#ffffff'); }
  }

  drawHeld(ctx: Ctx): void {
    const { held } = this;
    if (!held?.moved) return;
    const { d, at } = held;
    if (this.app.trash.hover) drawMade(ctx, d, at.x, at.y, 1.8); else cupAt(ctx, d, at.x, at.y + 100, 0.7, { bare: true });
  }
}
