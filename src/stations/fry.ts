import type { App, Station } from '../app';
import { BALANCE } from '../data/balance';
import type { StepId } from '../data/lessons';
import { fryZones } from '../logic/scoring';
import type { FryZones } from '../logic/scoring';
import type { Order } from '../logic/shift';
import { drawBasket, drawTank, drawTape, LIFT } from '../render/basket';
import { ALERT, AMBER, box, CREAM, ease, ellipse, INK, inside, mix, TEAL } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { BURNT, drawDog, halfOf, R, roomFor } from '../render/dog';
import type { Dog } from '../logic/dog';
import { drawCarrier } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawPicture, drawSymbol } from '../render/icons';
import type { Cue } from '../render/pointers';
import { kitchenAir } from '../render/room';
import { backdrop, roomNow } from '../render/scene';
import { BINS, DONE, doneAt, doneLanding, drawAlert, drawBinArea, drawBar, drawDone, drawNumber, flashing, GREEN, STEEL_EDGE, steelTop } from './common';
import type { FryAct } from './common';

const SCALE = 0.52;
/** A flip: how long it takes, and how high the dog hops out of the oil. */
const FLIP = 0.5;
const HOP = 36;
/** How long a dog takes to get from the rack into the oil. */
const DIVE = 0.3;
const fryerRect = (i: number): Rect => ({ x: 232 + (i % 2) * 302, y: 112 + Math.floor(i / 2) * 272, w: 292, h: 260 });
/** The oil has the top half, and the bar that says how it is doing the bottom. */
const vatRect = (r: Rect): Rect => ({ x: r.x + 14, y: r.y + 20, w: r.w - 28, h: 124 });
const barRect = (r: Rect): Rect => ({ x: r.x + 18, y: r.y + 206, w: r.w - 36, h: 24 });
/** The height at which a dog lies in the oil. */
const oilY = (r: Rect): number => r.y + 83;
/** It lies with the side that is cooking up, so that its colour shows how done it is. */
const rollOf = (dog: Dog): number => (dog.side === 1 ? Math.PI : 0);
const basketRect = (vat: Rect): Rect => ({ x: vat.x + 11, y: vat.y + 10, w: vat.w - 22, h: vat.h - 20 });
const BIN = BINS.fry;
const RACK: Rect = { x: 14, y: 254, w: 206, h: 390 };
const sizeOf = (dog: Dog): number => SCALE * roomFor(dog);
/** How far into its fryer the middle of a dog lies. */
const inFryer = (dog: Dog): number => (dog.xl ? 130 : 127);

export class FryStation implements Station {
  /** The dog under the pointer. It is lifted out once `moved`; until then letting go is a tap. */
  private carry: { o: Order; from: Point; at: Point; moved: boolean } | null = null;
  /** Dogs in the middle of a flip, and how many seconds of it are left. */
  private flips = new Map<number, number>();
  private flash = new Map<number, number>();
  /** Dogs hopping off the rack into the oil. */
  private dives = new Map<number, { from: Point; t: number }>();
  private steamIn = 0;
  /** How far each basket is out of the oil, 0 to 1. */
  private lifts: number[] = [];

  constructor(private app: App) {}

  enter(): void { this.carry = null; this.flips.clear(); this.dives.clear(); this.app.trash.hover = false; this.lifts = this.app.shift.fryers.map((_, i) => this.raised(i)); }

  ding(o: Order): void { this.flash.set(o.id, 1.2); }

  /** A basket hangs above the oil until a dog is in it. */
  private raised(i: number): number {
    const o = this.app.shift.fryers[i];
    return o && !(this.carry?.o === o && this.carry.moved) ? 0 : 1;
  }

  private zones(o: Order): FryZones { return fryZones(o.exact, o.perks.green); }

  private rackSpot(i: number): Point { const n = this.app.shift.at('rack').length; return { x: RACK.x + 86, y: RACK.y + 92 + i * Math.min(72, (RACK.h - 132) / Math.max(1, n - 1)) }; }

  down(p: Point): void {
    const { shift } = this.app;
    const waiting = shift.at('rack');
    const picked =
      waiting.find((_, i) => { const s = this.rackSpot(i); return Math.abs(p.y - s.y) < 34 && inside(p, RACK); }) ??
      shift.fryers.find((o, i) => o && inside(p, fryerRect(i))) ??
      doneAt(this.app, p);
    if (picked) {
      this.app.select(picked);
      this.carry = { o: picked, from: p, at: p, moved: false };
      return;
    }
    // Tapping an empty fryer fills it with whoever is first in line.
    const free = shift.fryers.findIndex((o, i) => !o && inside(p, fryerRect(i)));
    if (free >= 0 && waiting[0]) this.dunk(waiting[0], free, waiting.indexOf(waiting[0]));
  }

  /** Drops a dog into a fryer. */
  private dunk(o: Order, to: number, place = -1): boolean {
    const { shift, sound, fx } = this.app;
    const from = place < 0 ? null : this.rackSpot(place);
    if (!shift.drop(o, to)) return false;
    this.app.select(o);
    sound.dunk();
    const r = fryerRect(to);
    for (let i = 0; i < 8; i++) fx.steam(r.x + 60 + Math.random() * 170, oilY(r) + 10);
    if (from && !fx.calm) this.dives.set(o.id, { from, t: 0 });
    return true;
  }

  /** What a tap does: flips the dog until both sides have reached the green, and then takes it out. */
  private next(o: Order): FryAct { const green = this.app.shift.greenFrom(o); return o.dog.cook.every((s) => s >= green) ? 'out' : 'flip'; }

  /** Out of the oil and onto the rack. */
  private take(o: Order, at: Point): void {
    if (!this.app.guard({ do: 'pull' })) return;
    this.app.shift.pull(o);
    this.app.sound.pop();
    this.app.fly(o, 'none', { at, scale: sizeOf(o.dog) });
  }

  move(p: Point): void {
    if (!this.carry) return;
    this.carry.at = p;
    if (Math.hypot(p.x - this.carry.from.x, p.y - this.carry.from.y) > 14) this.carry.moved = true;
    if (this.carry.moved) this.flips.delete(this.carry.o.id);
  }

  up(p: Point): void {
    const { carry } = this;
    const { shift, sound, fx } = this.app;
    this.carry = null;
    if (!carry) return;
    const { o, moved } = carry;
    if (o.stage === 'rack' || o.stage === 'finish') {
      // A tap sends it to the first free fryer.
      const to = shift.fryers.findIndex((f, i) => !f && (!moved || inside(p, fryerRect(i), 6)));
      if (!moved && o.stage === 'finish') return;
      if (to >= 0) this.dunk(o, to, moved ? -1 : shift.at('rack').indexOf(o));
      else if (!moved || shift.fryers.some((f, i) => f && inside(p, fryerRect(i)))) this.app.refuse();
    } else if (o.stage === 'frying') {
      if (!moved) {
        // A second tap while it is in the air would only turn it back.
        if (this.flips.has(o.id)) return;
        if (this.next(o) === 'out') { const r = fryerRect(o.fryer!); this.take(o, { x: r.x + inFryer(o.dog), y: oilY(r) }); return; }
        if (!this.app.guard({ do: 'flip' })) return;
        shift.flip(o);
        sound.flip();
        if (!fx.calm) { this.flips.set(o.id, FLIP); this.splash(o); }
      }
      else if (inside(p, DONE, 10)) this.take(o, p);
      else if (inside(p, BIN, 6)) { this.bin(o); return; }
    }
    if ((o.stage === 'rack' || o.stage === 'finish') && moved && inside(p, BIN, 6)) this.bin(o);
  }

  private bin(o: Order): void {
    const { dog } = o;
    if (!this.app.shift.bin(o)) return;
    this.app.trash.toss(dog);
  }

  landing(o: Order): Landing | null {
    const { shift } = this.app;
    if (o.stage === 'rack') { const s = this.rackSpot(shift.at('rack').indexOf(o)); return { at: { x: s.x + 14, y: s.y }, scale: 0.94 }; }
    return doneLanding(this.app, o);
  }

  private splash(o: Order): void {
    const r = fryerRect(o.fryer!);
    this.app.fx.splash(r.x + inFryer(o.dog), oilY(r) + 4);
  }

  update(dt: number): void {
    for (const [id, t] of this.flash) if (t - dt <= 0) this.flash.delete(id); else this.flash.set(id, t - dt);
    for (const [id, left] of this.flips) {
      if (left > dt) { this.flips.set(id, left - dt); continue; }
      this.flips.delete(id);
      const o = this.app.shift.fryers.find((f) => f?.id === id);
      if (o) this.splash(o);
    }
    for (const [id, d] of this.dives) if ((d.t += dt) >= DIVE) this.dives.delete(id);
    this.steamIn -= dt;
    if (this.steamIn <= 0) {
      this.steamIn = 0.16;
      this.app.shift.fryers.forEach((o, i) => {
        const r = fryerRect(i);
        if (o) this.app.fx.steam(r.x + 40 + Math.random() * 210, oilY(r) - 14, Math.max(...o.dog.cook) > BURNT);
      });
    }
    this.lifts = this.app.shift.fryers.map((_, i) => (this.app.fx.calm ? this.raised(i) : ease(this.lifts[i] ?? 1, this.raised(i), dt, 11)));
    this.app.trash.hover = !!this.carry?.moved && inside(this.carry.at, BIN, 6);
  }

  cue(step: StepId, o: Order): Cue | null {
    if (step === 'drop') return { kind: 'tap', at: this.rackSpot(this.app.shift.at('rack').indexOf(o)) };
    if (o.fryer === null) return null;
    if (step === 'flip' || step === 'pull') { const r = fryerRect(o.fryer); return { kind: 'tap', at: { x: r.x + inFryer(o.dog), y: oilY(r) + 12 } }; }
    // While it cooks, the green on the bar flashes.
    return { kind: 'look' };
  }

  draw(ctx: Ctx, scale: number): void {
    const { shift } = this.app;
    backdrop(ctx, 'kitchen', scale);
    if (!this.app.fx.calm) kitchenAir(ctx, this.app.clock, roomNow());

    box(ctx, RACK, 18, 'rgba(24,20,66,.92)', mix(INK, CREAM, 0.3), 2);
    drawPicture(ctx, 'prep', RACK.x + 78, RACK.y + 34, 0.95);
    drawSymbol(ctx, 'arrow', RACK.x + 130, RACK.y + 34, 30, AMBER);
    const rack = shift.at('rack');
    rack.forEach((o, i) => {
      if (this.app.flying === o) return;
      const s = this.rackSpot(i);
      drawCarrier(ctx, 'tray', this.landing(o)!, this.carry?.o === o && this.carry.moved ? null : o.dog);
      drawNumber(ctx, this.app, o, RACK.x + 24, s.y - 22);
    });

    // They are what is in the way when a dog can't go in.
    ctx.save();
    ctx.translate(this.app.sway, 0);
    for (let i = 0; i < BALANCE.fryers.max; i++) this.drawFryer(ctx, i);
    ctx.restore();

    const pulling = !!this.carry?.moved && this.carry.o.stage === 'frying';
    drawDone(ctx, this.app, this.carry?.moved ? this.carry.o : null, pulling, pulling && inside(this.carry!.at, DONE, 10));
    drawBinArea(ctx, this.app, BIN, !!this.carry?.moved);

    if (this.carry?.moved) {
      const { o, at } = this.carry;
      drawDog(ctx, o.dog, at.x, at.y, sizeOf(o.dog) * this.app.trash.fit, o.stage === 'frying' ? rollOf(o.dog) : 0);
    }
  }

  private drawFryer(ctx: Ctx, i: number): void {
    const r = fryerRect(i);
    const { fryers } = this.app.shift;
    if (i >= fryers.length) {
      // The same fryer, switched off and drained, until it is bought.
      steelTop(ctx, r, 0.3);
      const vat = vatRect(r);
      drawTank(ctx, vat, true);
      drawBasket(ctx, basketRect(vat), 1);
      drawTape(ctx, r);
      box(ctx, r, 18, undefined, STEEL_EDGE, 3);
      return;
    }
    const o = fryers[i];
    const dropHere = !o && !!this.carry?.moved && this.carry.o.stage !== 'frying';
    const { shift, fx, clock, teaching } = this.app;
    const held = !!o && this.carry?.o === o && this.carry.moved;
    const dark = shift.festival === 'blackout';
    const level = o?.ticket.fry;
    const zones = o && this.zones(o);
    const now = o ? o.dog.cook[o.dog.side] : 0;
    // The whole fryer says how it is doing: green when it is time, and red when it is late.
    const due = !!o && !dark && !held && shift.isDue(o);
    const late = due && now > BALANCE.fry.target[level!] + zones!.perfect;
    const beat = fx.calm ? 0.5 : (1 + Math.sin(clock * 8)) / 2;
    steelTop(ctx, r);
    if (due) { ctx.save(); ctx.globalAlpha = 0.16 + beat * 0.14; box(ctx, r, 18, late ? ALERT : GREEN); ctx.restore(); }
    const dinged = o ? this.flash.get(o.id) ?? 0 : 0;
    box(ctx, r, 18, undefined, late ? ALERT : due ? GREEN : dinged ? AMBER : dropHere ? TEAL : STEEL_EDGE, due || dinged || dropHere ? 7 : 3);
    const vat = vatRect(r);
    const up = this.lifts[i] ?? 1;
    drawTank(ctx, vat);
    drawBasket(ctx, basketRect(vat), up);
    if (!o || !level || !zones) {
      const ready = dropHere || shift.at('rack').length > 0;
      ctx.save();
      ctx.setLineDash([12, 9]);
      box(ctx, { x: r.x + 34, y: oilY(r) - 23 - up * LIFT, w: 180, h: 46 }, 23, dropHere ? 'rgba(46,230,214,.55)' : 'rgba(255,243,220,.3)', INK, 3);
      ctx.restore();
      const bob = ready && !fx.calm ? Math.sin(clock * 7) * 5 : 0;
      if (ready) drawSymbol(ctx, 'arrow', r.x + 124, oilY(r) - up * LIFT + bob, 34, INK, Math.PI / 2);
      return;
    }
    const { dog } = o;
    if (!held) {
      // From 1 as it leaves the oil to 0 as it lands.
      const flip = (this.flips.get(o.id) ?? 0) / FLIP;
      const hop = Math.sin(flip * Math.PI);
      const dive = this.dives.get(o.id);
      const k = dive ? Math.min(1, dive.t / DIVE) : 1;
      const at = { x: r.x + inFryer(dog), y: oilY(r) - up * LIFT + (fx.calm ? 0 : Math.sin(clock * 5 + i) * 2) - hop * HOP };
      if (dive) { at.x = dive.from.x + (at.x - dive.from.x) * k; at.y = dive.from.y + (at.y - dive.from.y) * k - Math.sin(k * Math.PI) * 60; }
      // It rocks from side to side when it wants turning.
      const rock = due && !flip && !fx.calm ? Math.sin(clock * 9) * 0.055 : 0;
      // Pale foam round it, so that its colour stands out from the oil.
      if (k === 1 && !hop) {
        const [hw, hh] = [halfOf(dog) * sizeOf(dog), R * sizeOf(dog)];
        for (const [out, a] of [[13, 0.22], [7, 0.5]]) box(ctx, { x: at.x - hw - out, y: at.y - hh - out, w: (hw + out) * 2, h: (hh + out) * 2 }, hh + out, `rgba(255,240,196,${a * (1 - up)})`);
      }
      // All of it goes by the side that is cooking. The other one is only seen as it turns over.
      const cook: Dog['cook'] = [now, now];
      cook[dog.side ? 0 : 1] += (dog.cook[dog.side ? 0 : 1] - now) * Math.sqrt(flip);
      drawDog(ctx, { ...dog, cook }, at.x, at.y, sizeOf(dog) * (1 + hop * 0.12), rollOf(dog) * k - flip * flip * (3 - 2 * flip) * Math.PI + rock * 5);
      if (k === 1) for (let b = 0; b < 16; b++) {
        const t = (clock * (0.9 + (b % 5) * 0.2) + b * 0.37) % 1;
        const bx = vat.x + 14 + ((b * 47) % (vat.w - 28));
        ctx.globalAlpha = (1 - t) * 0.8 * (1 - up);
        ellipse(ctx, bx, at.y + 24 + (b % 3) * 8, 2 + t * 5, 1.5 + t * 3.5, '#ffe3a0');
      }
      ctx.globalAlpha = 1;
    }
    drawNumber(ctx, this.app, o, r.x + 20, r.y + 20);
    if (due && this.app.has('baskets')) drawAlert(ctx, r.x + r.w - 14, r.y + 12, fx.calm ? 0 : beat);

    const learning = o.guided && !!teaching && ['cook1', 'cook2'].includes(teaching);
    drawBar(ctx, barRect(r), { cook: dog.cook, side: dog.side, level, zones, dark, flash: learning ? flashing(clock, fx.calm) : undefined, pulse: beat });
  }
}
