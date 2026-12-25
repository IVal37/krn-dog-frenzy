import type { App, Station } from '../app';
import { BALANCE } from '../data/balance';
import { fryLevel } from '../data/ingredients';
import type { StepId } from '../data/lessons';
import { fryZones } from '../logic/scoring';
import type { FryZones } from '../logic/scoring';
import type { Order } from '../logic/shift';
import { drawBasket, drawClosedSign, drawTank, LIFT } from '../render/basket';
import { ALERT, AMBER, box, CREAM, ease, ellipse, INK, inside, mix, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { BURNT, drawDog, roomFor } from '../render/dog';
import type { Dog } from '../logic/dog';
import { drawCarrier } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawPicture, drawSymbol } from '../render/icons';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { BINS, DONE as RACKS, doneAt, doneLanding, drawAlert, drawBinArea, drawDone, drawNumber, drawFryBar, drawLevels, flashing, STEEL_EDGE, steelTop } from './common';

const SCALE = 0.5;
/** A flip: how long it takes, and how high the dog hops out of the oil. */
const FLIP = 0.5;
const HOP = 36;
const fryerRect = (i: number): Rect => ({ x: 232 + (i % 2) * 302, y: 112 + Math.floor(i / 2) * 272, w: 292, h: 260 });
const barRect = (i: number, side: number) => { const r = fryerRect(i); return { x: r.x + 14, y: r.y + (side ? 206 : 158), w: r.w - 28 }; };
const vatRect = (r: Rect): Rect => ({ x: r.x + 14, y: r.y + 42, w: r.w - 28, h: 100 });
const basketRect = (vat: Rect): Rect => ({ x: vat.x + 11, y: vat.y + 10, w: vat.w - 22, h: vat.h - 20 });
const BIN = BINS.fry;
const DONE = RACKS.fry;
const RACK: Rect = { x: 14, y: 254, w: 206, h: 390 };
const sizeOf = (dog: Dog): number => SCALE * roomFor(dog);
/** How far into its fryer the middle of a dog lies. */
const inFryer = (dog: Dog): number => (dog.xl ? 128 : 122);

export class FryStation implements Station {
  /** The dog under the pointer. It is lifted out once `moved`; until then letting go is a tap. */
  private carry: { o: Order; from: Point; at: Point; moved: boolean } | null = null;
  /** Dogs in the middle of a flip, and how many seconds of it are left. */
  private flips = new Map<number, number>();
  private flash = new Map<number, number>();
  private steamIn = 0;
  /** How far each basket is out of the oil, 0 to 1. */
  private lifts: number[] = [];

  constructor(private app: App) {}

  enter(): void { this.carry = null; this.flips.clear(); this.app.trash.hover = false; this.lifts = this.app.shift.fryers.map((_, i) => this.raised(i)); }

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
      doneAt(this.app, DONE, p);
    if (picked) {
      this.app.select(picked);
      this.carry = { o: picked, from: p, at: p, moved: false };
    }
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
      const to = moved ? shift.fryers.findIndex((f, i) => !f && inside(p, fryerRect(i), 6)) : -1;
      if (to >= 0 && shift.drop(o, to)) {
        sound.dunk();
        const r = fryerRect(to);
        for (let i = 0; i < 8; i++) fx.steam(r.x + 60 + Math.random() * 170, r.y + 90);
      } else if (!moved) this.app.toast(o.stage === 'rack' ? 'Drag it into a fryer' : 'Drag it to the trash, or back into a fryer');
      else if ([...Array(BALANCE.fryers.max).keys()].some((i) => i >= shift.fryers.length && inside(p, fryerRect(i)))) { this.app.toast('That fryer is out of service'); sound.no(); }
      else if (shift.fryers.some((f, i) => f && inside(p, fryerRect(i)))) { this.app.toast('That fryer is busy'); sound.no(); }
    } else if (o.stage === 'frying') {
      if (!moved) {
        // A second tap while it is in the air would only turn it back.
        if (this.flips.has(o.id) || !this.app.guard({ do: 'flip' })) return;
        shift.flip(o);
        sound.flip();
        if (!fx.calm) { this.flips.set(o.id, FLIP); this.splash(o); }
      }
      else if (inside(p, DONE, 10)) { if (this.app.guard({ do: 'pull' })) { shift.pull(o); sound.pop(); this.app.fly(o, 'none', { at: p, scale: sizeOf(o.dog) }); } }
      else if (inside(p, BIN, 6)) { this.bin(o); return; }
    }
    if ((o.stage === 'rack' || o.stage === 'finish') && moved && inside(p, BIN, 6)) this.bin(o);
  }

  private bin(o: Order): void {
    const { dog } = o;
    if (!this.app.shift.bin(o)) return;
    this.app.trash.toss(dog);
    this.app.toast(`Order #${o.id} binned. Start it again at Prep`);
  }

  landing(o: Order): Landing | null {
    const { shift } = this.app;
    if (o.stage === 'rack') { const s = this.rackSpot(shift.at('rack').indexOf(o)); return { at: { x: s.x + 14, y: s.y }, scale: 0.94 }; }
    return doneLanding(this.app, DONE, o);
  }

  private splash(o: Order): void {
    const r = fryerRect(o.fryer!);
    this.app.fx.splash(r.x + inFryer(o.dog), r.y + 96);
  }

  update(dt: number): void {
    for (const [id, t] of this.flash) if (t - dt <= 0) this.flash.delete(id); else this.flash.set(id, t - dt);
    for (const [id, left] of this.flips) {
      if (left > dt) { this.flips.set(id, left - dt); continue; }
      this.flips.delete(id);
      const o = this.app.shift.fryers.find((f) => f?.id === id);
      if (o) this.splash(o);
    }
    this.steamIn -= dt;
    if (this.steamIn <= 0) {
      this.steamIn = 0.16;
      this.app.shift.fryers.forEach((o, i) => {
        const r = fryerRect(i);
        if (o) this.app.fx.steam(r.x + 40 + Math.random() * 210, r.y + 84, Math.max(...o.dog.cook) > BURNT);
      });
    }
    this.lifts = this.app.shift.fryers.map((_, i) => (this.app.fx.calm ? this.raised(i) : ease(this.lifts[i] ?? 1, this.raised(i), dt, 11)));
    this.app.trash.hover = !!this.carry?.moved && inside(this.carry.at, BIN, 6);
  }

  hint(): string | null {
    const { shift } = this.app;
    if (this.carry?.moved && this.carry.o.stage === 'frying') return 'Drop it on the Finish tray, or in the trash to start again.';
    if (this.carry?.moved && this.carry.o.stage === 'finish') return 'Drop it in the trash to start again, or back into a fryer.';
    if (shift.at('frying').length && shift.festival === 'blackout') return 'The bars are out. Match each side to the colour on the ticket, then tap to flip or drag it out.';
    if (shift.at('frying').length) return 'Tap a dog to flip it when its needle is in the green window. Drag it to the Finish tray when both sides are done.';
    if (shift.at('rack').length) return 'Drag a dog into a fryer.';
    return null;
  }

  cue(step: StepId, o: Order): Cue | null {
    if (step === 'drop') {
      const r = fryerRect(this.app.shift.fryers.findIndex((f) => !f));
      return { kind: 'drag', from: this.rackSpot(this.app.shift.at('rack').indexOf(o)), to: { x: r.x + r.w / 2, y: r.y + 92 }, rings: [r] };
    }
    if (o.fryer === null) return null;
    const r = fryerRect(o.fryer);
    const dog = { x: r.x + 122, y: r.y + 92 };
    if (step === 'flip') return { kind: 'tap', at: dog };
    if (step === 'pull') return { kind: 'drag', from: dog, to: middle(DONE), rings: [DONE] };
    // While it cooks, the green window itself flashes.
    return { kind: 'look' };
  }

  draw(ctx: Ctx, scale: number): void {
    const { shift } = this.app;
    backdrop(ctx, 'kitchen', scale);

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

    for (let i = 0; i < BALANCE.fryers.max; i++) this.drawFryer(ctx, i);

    const pulling = !!this.carry?.moved && this.carry.o.stage === 'frying';
    drawDone(ctx, this.app, DONE, this.carry?.moved ? this.carry.o : null, pulling, pulling && inside(this.carry!.at, DONE, 10));
    drawBinArea(ctx, this.app, BIN, !!this.carry?.moved);

    if (this.carry?.moved) {
      const { o, at } = this.carry;
      drawDog(ctx, o.dog, at.x, at.y, sizeOf(o.dog) * this.app.trash.fit, o.stage === 'frying' && o.dog.side === 0 ? Math.PI : 0);
    }
  }

  /** The switch in the corner of a fryer. */
  private power(ctx: Ctx, r: Rect, on: boolean): void {
    const lamp = { x: r.x + r.w - 66, y: r.y + 22 };
    box(ctx, { x: r.x + r.w - 82, y: r.y + 8, w: 68, h: 28 }, 14, '#23273f', INK, 2);
    ellipse(ctx, lamp.x, lamp.y, 7, 7, INK); ellipse(ctx, lamp.x, lamp.y, 5, 5, on ? '#3fe07f' : '#8c2f45');
    text(ctx, on ? 'ON' : 'OFF', r.x + r.w - 38, r.y + 23, 16, on ? CREAM : '#a9a5cf', { weight: 700 });
  }

  private drawFryer(ctx: Ctx, i: number): void {
    const r = fryerRect(i);
    const { fryers } = this.app.shift;
    if (i >= fryers.length) {
      // The same fryer, switched off and drained, until it is bought.
      steelTop(ctx, r, 0.3);
      box(ctx, r, 18, undefined, STEEL_EDGE, 3);
      const vat = vatRect(r);
      drawTank(ctx, vat, true);
      drawBasket(ctx, basketRect(vat), 1);
      this.power(ctx, r, false);
      drawClosedSign(ctx, r.x + r.w / 2, r.y + 154, vat.y + vat.h - 22);
      return;
    }
    const o = fryers[i];
    const flash = o ? this.flash.get(o.id) ?? 0 : 0;
    const dropHere = !o && !!this.carry?.moved && this.carry.o.stage !== 'frying';
    steelTop(ctx, r);
    // Not while it is in the hand: then it is being seen to.
    const due = !!o && this.app.has('baskets') && this.app.shift.isDue(o) && !(this.carry?.o === o && this.carry.moved);
    box(ctx, r, 18, undefined, due ? ALERT : flash ? AMBER : dropHere ? TEAL : STEEL_EDGE, due || flash || dropHere ? 5 : 3);
    const vat = vatRect(r);
    const up = this.lifts[i] ?? 1;
    drawTank(ctx, vat);
    drawBasket(ctx, basketRect(vat), up);
    this.power(ctx, r, true);
    if (!o) {
      ctx.save();
      ctx.setLineDash([12, 9]);
      box(ctx, { x: r.x + 34, y: vat.y + 27 - up * LIFT, w: 180, h: 46 }, 23, dropHere ? 'rgba(46,230,214,.55)' : 'rgba(255,243,220,.3)', INK, 3);
      ctx.restore();
      const bob = dropHere && !this.app.fx.calm ? Math.sin(this.app.clock * 7) * 5 : 0;
      drawSymbol(ctx, 'arrow', r.x + 124, vat.y + 50 - up * LIFT + bob, 34, INK, Math.PI / 2);
      return;
    }
    const { dog } = o;
    const level = fryLevel(o.ticket.fry);
    drawNumber(ctx, this.app, o, r.x + 28, r.y + 22);
    // On a cream label like the ticket, since fried colours are hard to judge against steel.
    box(ctx, { x: r.x + 48, y: r.y + 7, w: 128, h: 30 }, 9, CREAM, INK, 2);
    drawLevels(ctx, r.x + 81, r.y + 22, 52, 21, level.id);
    text(ctx, level.name, r.x + 114, r.y + 23, 17, INK, { align: 'left', weight: 700 });
    if (due) drawAlert(ctx, r.x + 193, r.y + 11, this.app.fx.calm ? 0 : (1 - Math.cos((this.app.clock * Math.PI * 2) / 0.7)) / 2);
    const dark = this.app.shift.festival === 'blackout';
    const { teaching, fx, clock } = this.app;
    const learning = o.guided && !!teaching && ['cook1', 'flip', 'cook2'].includes(teaching);

    const held = this.carry?.o === o && this.carry.moved;
    if (!held) {
      const y = vat.y + 50 - up * LIFT + (this.app.fx.calm ? 0 : Math.sin(this.app.clock * 5 + i) * 2);
      // From 1 as it leaves the oil to 0 as it lands.
      const flip = (this.flips.get(o.id) ?? 0) / FLIP;
      const hop = Math.sin(flip * Math.PI);
      drawDog(ctx, dog, r.x + inFryer(dog), y - hop * HOP, sizeOf(dog) * (1 + hop * 0.12), (dog.side === 0 ? Math.PI : 0) - flip * flip * (3 - 2 * flip) * Math.PI);
      for (let b = 0; b < 16; b++) {
        const t = (this.app.clock * (0.9 + (b % 5) * 0.2) + b * 0.37) % 1;
        const bx = vat.x + 14 + ((b * 47) % (vat.w - 28));
        ctx.globalAlpha = (1 - t) * 0.8 * (1 - up);
        ellipse(ctx, bx, y + 24 + (b % 3) * 8, 2 + t * 5, 1.5 + t * 3.5, '#ffe3a0');
      }
      ctx.globalAlpha = 1;
    }
    [0, 1].forEach((side) => {
      const b = barRect(i, side);
      // Dark behind the side in the oil, and an edge round the other, so both bars stand out from the counter.
      if (dog.side === side) box(ctx, { x: b.x - 5, y: b.y - 3, w: b.w + 10, h: 45 }, 10, '#2a2560');
      else box(ctx, { x: b.x + 58, y: b.y + 8, w: b.w - 64, h: 24 }, 7, undefined, INK, 5);
      drawFryBar(ctx, b.x, b.y, b.w, side as 0 | 1, dog.cook[side], level.id, dog.side === side, this.zones(o), { dark, flash: learning && dog.side === side ? flashing(clock, fx.calm) : undefined });
    });
  }
}
