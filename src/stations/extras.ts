import type { App, Station } from '../app';
import { BALANCE } from '../data/balance';
import { EXTRAS, extraItem, extrasOn, shortExtra, stepsFor } from '../data/extras';
import type { ExtraKind } from '../data/extras';
import { BURNERS, cooking, evenOf, ICE, isHot, letGo, newExtra, pouring, putDown, remake, shake, started, stepOf } from '../logic/extras';
import type { Extra } from '../logic/extras';
import { leadOf } from '../logic/shift';
import type { Order } from '../logic/shift';
import { AMBER, box, clamp, CREAM, DISPLAY, ease, ellipse, INK, inside, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { cupAt, cupY, CUP, drawBarMat, drawBay, drawBurner, drawFreshCup, drawHeat, drawHob, drawMachine, drawSkillet, drawTopper, halfAt, panAt, PANR } from '../render/extras';
import { drawIcon } from '../render/food';
import { drawPicture, drawSymbol } from '../render/icons';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { card, drawSideTin } from '../render/table';
import { BINS, drawBinArea, drawEmpty, flashing, STEEL_EDGE, steelTop } from './common';
import type { Bin } from './common';

/** The trash is let into the table at the left, and finished things leave at the bottom right. Everything else stands on the table:
 *  the cup, the machine and the tins of sides along the back, and the mat and the stove in front. */
const BIN = BINS.table;
const FRESH: Rect = { x: 200, y: 232, w: 104, h: 162 };
const MACHINE: Rect = { x: 310, y: 104, w: 480, h: 280 };
const SHELF: Rect = { x: 798, y: 226, w: 208, h: 172 };
const MAT: Rect = { x: 192, y: 402, w: 382, h: 230 };
const STOVE: Rect = { x: 586, y: 402, w: 416, h: 230 };
const PASS: Rect = { x: 1019, y: 580, w: 255, h: 60 };
/** Sizes of a cup under the machine and on the mat, and of a pan on the stove and on the mat. */
const CUP_SIZE = { bay: 0.44, mat: 0.62 };
const PAN_SIZE = { stove: 0.38, mat: 0.5 };
const ON_MAT = { drink: { x: 266, y: 614 }, side: { x: 430, y: 534 } };
const DRAG = 8;
const FLY = 0.4;

type From = 'new' | 'spot' | 'mat' | 'done';
/** Something in the hand. Until it has `moved` it is still where it was. */
interface Held { e: Extra; o: Order; from: Point; at: Point; src: From; spot: string | null; moved: boolean }

const isDrink = (e: Extra): boolean => extraItem(e.id).kind === 'drink';
const nameOf = (e: Extra): string => extraItem(e.id).name.toLowerCase();

/** Everything here that is slow to paint, for doing ahead of time. */
export function extrasArt(ctx: Ctx, day: number): (() => void)[] {
  if (!extrasOn(day).length) return [];
  const w = (MACHINE.w - 16) / (extrasOn(day, 'drink').length + (stepsFor('drink', day).includes('ice') ? 1 : 0) || 1);
  const each = (kind: ExtraKind, draw: (e: Extra, i: number) => void) => extrasOn(day, kind).map((x, i) => () => draw(newExtra(x.id, day), i));
  const bay = (id: string | null, lit = false) => () => drawBay(ctx, { x: 0, y: 0, w, h: MACHINE.h - 12 }, id, { lit });
  return [
    () => drawMachine(ctx, MACHINE), () => drawBarMat(ctx, MAT), () => drawFreshCup(ctx, 0, 0, CUP_SIZE.bay, false), bay(null), bay(ICE), bay(ICE, true), () => cupAt(ctx, { ...newExtra('banana_milk', day), ice: 1 }, 0, 0, CUP_SIZE.mat), ...each('drink', (e) => drawTopper(ctx, e.id, 0, 0, 1, 1.25)),
    ...(extrasOn(day, 'side').length ? [() => { ctx.save(); ctx.scale(PAN_SIZE.mat, PAN_SIZE.mat); drawSkillet(ctx); ctx.restore(); }, () => drawHob(ctx, STOVE, false), () => drawHob(ctx, STOVE, true), () => drawBurner(ctx, 0, 0, false, false, 0), () => drawBurner(ctx, 0, 0, false, true, 0)] : []),
    ...each('side', (e) => drawSideTin(ctx, e.id, '', { x: 0, y: 0, w: 104, h: 86 }, false)), ...each('side', (e) => panAt(ctx, e, 0, 0, PAN_SIZE.stove)), ...each('side', (e) => drawTopper(ctx, e.id, 0, 0, 1, 1.25)),
  ];
}

/** Drinks and sides. Both get on with it by themselves, whatever else is going on in the stall. */
export class ExtrasStation implements Station {
  private shelf: Bin[] = [];
  private bays: { id: string | null; r: Rect }[] = [];
  private orderId = -1;
  private held: Held | null = null;
  /** The one on the mat that the topping is being shaken over. */
  private topping: Extra | null = null;
  private p: Point = { x: 0, y: 0 };
  private shaken = 0;
  private shookAt = 0;
  private iced = new Map<Extra, number>();
  private flies: { id: string; from: Point; t: number }[] = [];
  private steamIn = 0;

  constructor(private app: App) {}

  private get order(): Order | null {
    const o = this.app.active;
    return o && o.stage !== 'queue' && o.stage !== 'served' ? leadOf(o) : null;
  }
  private get wanted(): Extra[] { return this.order?.extras ?? []; }
  private get sides(): boolean { return this.shelf.length > 0; }
  /** Begun, and standing on the mat. */
  private get onMat(): Extra[] { return this.wanted.filter((e) => e.score === null && !e.spot && started(e) && !(this.held?.e === e && this.held.moved)); }
  private get finished(): Extra[] { return this.wanted.filter((e) => e.score !== null && !(this.held?.e === e && this.held.moved)); }
  private find(spot: string): { o: Order; e: Extra } | undefined { return this.app.shift.making.find(({ e }) => e.spot === spot); }

  enter(): void {
    const { day } = this.app.shift.save;
    const open = extrasOn(day);
    const ids = [...(stepsFor('drink', day).includes('ice') ? [ICE] : []), ...EXTRAS.filter((e) => e.kind === 'drink').map((e) => (open.includes(e) ? e.id : null))];
    const w = (MACHINE.w - 16) / ids.length;
    this.bays = ids.map((id, i) => ({ id, r: { x: MACHINE.x + 8 + i * w, y: MACHINE.y + 6, w, h: MACHINE.h - 12 } }));
    this.shelf = extrasOn(day, 'side').map(({ id }, i) => ({ id, r: { x: SHELF.x + (i % 2) * 104, y: SHELF.y + Math.floor(i / 2) * 86, w: 104, h: 86 } }));
    this.held = this.topping = null;
    this.flies = [];
    this.app.trash.hover = false;
    this.iced.clear();
  }

  private sync(): void {
    const id = this.order?.id ?? -1;
    if (id !== this.orderId) { this.orderId = id; this.topping = null; }
  }

  private burner(i: number): Point { return { x: STOVE.x + 100 + i * 198, y: STOVE.y + 96 }; }
  private burnerRect(i: number): Rect { return { x: STOVE.x + 6 + i * 202, y: STOVE.y + 6, w: 202, h: STOVE.h - 12 }; }
  private cupUnder(r: Rect): Point { return { x: r.x + r.w / 2, y: r.y + r.h - 24 }; }
  private passSpot(i: number): Point { return { x: PASS.x + 48 + i * 104, y: PASS.y + 30 }; }
  private matRect(e: Extra): Rect { const m = ON_MAT[extraItem(e.id).kind]; return isDrink(e) ? { x: m.x - 72, y: MAT.y + 8, w: 144, h: MAT.h - 16 } : { x: m.x - 130, y: MAT.y + 8, w: 240, h: MAT.h - 16 }; }

  private ask(kind: ExtraKind, id?: string): Extra | null {
    const { order, wanted } = this;
    if (!order) { this.app.toast('Pick an order first'); return null; }
    const e = wanted.find((x) => (id ? x.id === id : extraItem(x.id).kind === kind));
    const what = id ? extraItem(id).name.toLowerCase() : 'a drink';
    if (!e) this.app.toast(`${order.who.name} didn’t ask for ${what}`);
    else if (e.score !== null) this.app.toast(`The ${nameOf(e)} is done. Drag it to the trash to make it again`);
    else if (started(e)) this.app.toast(`The ${nameOf(e)} is already on its way`);
    else return e;
    this.app.sound.no();
    return null;
  }

  private grab(e: Extra, o: Order, p: Point, src: From): void {
    this.held = { e, o, from: p, at: p, src, spot: e.spot, moved: false };
    this.app.sound.tap();
  }

  down(p: Point): void {
    this.sync();
    this.p = p;
    const { order } = this;
    const done = this.finished.findIndex((_, i) => Math.hypot(p.x - this.passSpot(i).x, p.y - this.passSpot(i).y) < 46);
    if (done >= 0) { this.grab(this.finished[done], order!, p, 'done'); return; }
    const spot = this.bays.find((b) => inside(p, b.r))?.id ?? BURNERS.find((_, i) => inside(p, this.burnerRect(i)));
    const there = spot ? this.find(spot) : undefined;
    if (there) {
      this.app.select(there.o);
      this.sync();
      this.grab(there.e, there.o, p, 'spot');
      return;
    }
    const on = this.onMat.find((e) => inside(p, this.matRect(e)));
    if (on) {
      if (stepOf(on) === 'shake') { this.topping = on; this.shaken = 0; } else this.grab(on, order!, p, 'mat');
      return;
    }
    if (inside(p, FRESH, 3)) { const e = this.ask('drink'); if (e) this.grab(e, order!, p, 'new'); return; }
    const bin = this.shelf.find((b) => inside(p, b.r, 3));
    if (bin) { const e = this.ask('side', bin.id); if (e) this.grab(e, order!, p, 'new'); return; }
    if (spot && order) this.app.toast(BURNERS.includes(spot) ? 'Drag a side onto the stove' : 'Drag a cup under it');
  }

  move(p: Point): void {
    const from = this.p;
    this.p = p;
    const { held, topping } = this;
    if (held) {
      held.at = p;
      if (!held.moved && Math.hypot(p.x - held.from.x, p.y - held.from.y) > DRAG) {
        held.moved = true;
        // It stops the moment it leaves the machine or the stove.
        held.e.spot = null;
      }
      this.app.trash.hover = held.moved && held.src !== 'new' && inside(p, BIN, 6);
      return;
    }
    if (!topping || !inside(p, this.matRect(topping), 40)) return;
    const t = BALANCE.extras.shake;
    const { x, y, half } = this.surface(topping);
    const far = Math.hypot(p.x - from.x, p.y - from.y);
    const across = (at: number) => (at - (x - half)) / (half * 2);
    shake(topping, across(from.x), across(p.x), far / (half * 2), Math.random);
    this.shaken += far;
    if (this.shaken < t.travel || this.app.clock - this.shookAt < t.gap) return;
    this.shaken = 0;
    this.shookAt = this.app.clock;
    if (across(p.x) < -0.25 || across(p.x) > 1.25) return;
    this.app.sound.shake();
    for (let i = 0; i < 2; i++) this.app.fx.crumb(clamp(p.x, x - half + 6, x + half - 6), y - 22, extraItem(topping.id).top.color);
  }

  /** The top of what is on the mat, and how far it reaches to each side. */
  private surface(e: Extra): { x: number; y: number; half: number } {
    const m = ON_MAT[extraItem(e.id).kind];
    return isDrink(e)
      ? { x: m.x, y: m.y - (CUP.floor - cupY(e.fill)) * CUP_SIZE.mat, half: halfAt(cupY(e.fill)) * CUP_SIZE.mat }
      : { x: m.x, y: m.y - 26, half: PANR.rx * PAN_SIZE.mat };
  }

  up(p: Point): void {
    const { held, topping } = this;
    this.held = this.topping = null;
    this.app.trash.hover = false;
    if (topping) {
      if (letGo(topping)) this.finish(topping, { x: this.surface(topping).x, y: this.surface(topping).y });
      return;
    }
    if (held) this.drop(held, p);
  }

  private drop({ e, src, spot, moved }: Held, p: Point): void {
    const { app } = this;
    // Way off the stage means the drag was cut short, such as by pausing.
    if (p.x < -100) { if (spot && !this.find(spot)) e.spot = spot; return; }
    if (!moved) {
      app.toast(src === 'new' ? (isDrink(e) ? 'Drag the cup under a tap' : 'Drag it onto the stove') : src === 'done' ? 'Drag it to the trash to make it again' : src === 'spot' ? 'Drag it off when it is ready' : isDrink(e) ? 'Drag the cup under a tap' : 'Drag it back onto the stove');
      return;
    }
    if (src !== 'new' && inside(p, BIN, 6)) {
      app.trash.toss(e.id);
      remake(e);
      app.toast(`Make the ${nameOf(e)} again`);
      return;
    }
    if (src === 'done') return;
    const bay = this.bays.find((b) => inside(p, b.r));
    const hob = BURNERS.find((_, i) => inside(p, this.burnerRect(i)));
    const to = bay?.id ?? hob;
    if (to && this.fits(e, to)) {
      e.spot = to;
      if (hob) { app.sound.dunk(); } else app.sound.clink();
      return;
    }
    if (src === 'new') return;
    const step = stepOf(e);
    if (!putDown(e)) {
      if (step === 'cook') app.toast('Still cold. Put it back on the stove');
      else if (step === 'pour' && e.fill > 0) app.toast('Not enough in it. Put it back under the tap');
    } else if (e.score !== null) this.finish(e, p);
    else app.sound.pop();
  }

  /** Whether it can go there now. Says why if it can't. */
  private fits(e: Extra, to: string): boolean {
    const step = stepOf(e);
    const hob = BURNERS.includes(to);
    const why = this.find(to) ? (hob ? 'That burner is busy' : 'There is a cup there already')
      : isDrink(e) === hob ? (hob ? 'Drinks go under the machine' : 'Sides go on the stove')
      : step === 'shake' ? `Shake on the ${extraItem(e.id).top.name.toLowerCase()} next`
      : hob ? null
      : to === ICE ? (step === 'ice' ? null : 'It has its ice')
      : step === 'ice' ? 'Ice goes in first'
      : to !== e.id ? `${this.order?.who.name ?? 'They'} asked for ${nameOf(e)}` : null;
    if (!why) return true;
    this.app.toast(why);
    this.app.sound.no();
    return false;
  }

  private finish(e: Extra, from: Point): void {
    this.app.sound.clink();
    this.app.fx.burst(Math.min(from.x, 980), from.y, 10);
    this.app.toast(e.score! >= 90 ? 'Perfect!' : e.score! >= 70 ? 'Good' : e.score! >= 45 ? 'It will do' : 'Oh dear. Drag it to the trash to try again');
    if (!this.app.fx.calm) this.flies.push({ id: e.id, from, t: 0 });
  }

  update(dt: number): void {
    this.sync();
    const { making } = this.app.shift;
    for (const { e } of making) {
      if (e.ice > (this.iced.get(e) ?? e.ice)) this.app.sound.plink();
      this.iced.set(e, e.ice);
    }
    for (const f of this.flies) f.t += dt;
    this.flies = this.flies.filter((f) => f.t < FLY);
    this.steamIn -= dt;
    if (this.steamIn <= 0) {
      this.steamIn = 0.2;
      BURNERS.forEach((id, i) => {
        const e = this.find(id)?.e;
        const { target, window } = BALANCE.extras.cook;
        const at = this.burner(i);
        if (e && e.cook > target * 0.4) this.app.fx.steam(at.x - 50 + Math.random() * 100, at.y - 20, e.cook > target + window);
      });
    }
    this.app.sound.setLoop('pour', making.some(({ e }) => pouring(e) && e.fill < 1) ? 0.13 : 0);
  }

  hint(): string | null {
    const { wanted, order } = this;
    if (!order || !wanted.length) return null;
    const { held } = this;
    if (held?.moved) {
      if (held.src === 'done') return 'Drop it in the trash to make it again.';
      const step = stepOf(held.e);
      return step === 'ice' ? 'Put it under the ice chute.' : step === 'pour' && held.e.fill < BALANCE.extras.pour.least ? `Put it under the ${nameOf(held.e)} tap.` : step === 'cook' && held.e.cook < BALANCE.extras.cook.least ? 'Put it on a burner.' : 'Let go to put it down.';
    }
    if (wanted.some((e) => stepOf(e) === 'shake' && !e.spot)) return 'Hold and shake back and forth until it is covered.';
    if (wanted.some(isHot)) return 'It is hot! Drag it off the stove while the needle is in the green.';
    if (wanted.some(pouring)) return 'Drag the cup away when it is full to the green line.';
    if (wanted.some((e) => stepOf(e) === 'pour' && e.ice > 0)) return 'Ice is in. Now drag it under its tap.';
    const next = wanted.find((e) => e.score === null && !e.spot);
    if (next) return isDrink(next) ? (stepOf(next) === 'ice' ? 'Drag a cup under the ice chute.' : `Drag a cup under the ${nameOf(next)} tap.`) : `Drag the ${nameOf(next)} onto the stove.`;
    return wanted.some(cooking) ? 'It warms up by itself, so carry on with something else and come back.' : 'All done. It goes over with the dog.';
  }

  prompt(): Cue | null {
    if (this.held || this.topping) return null;
    const { wanted } = this;
    const shaking = this.onMat.find((e) => stepOf(e) === 'shake');
    if (shaking) { const { x, y, half } = this.surface(shaking); return { kind: 'rub', at: { x, y: y - 30 }, reach: half }; }
    const hot = wanted.find(isHot);
    if (hot) return { kind: 'drag', from: this.burner(BURNERS.indexOf(hot.spot!)), to: middle(MAT) };
    const next = wanted.find((e) => e.score === null && !e.spot);
    if (!next) return null;
    if (isDrink(next)) {
      const bay = this.bays.find((b) => b.id === (stepOf(next) === 'ice' ? ICE : next.id));
      return bay ? { kind: 'drag', from: started(next) ? { x: ON_MAT.drink.x, y: 560 } : middle(FRESH), to: this.cupUnder(bay.r) } : null;
    }
    const bin = this.shelf.find((b) => b.id === next.id);
    const free = BURNERS.findIndex((id) => !this.find(id));
    return bin && free >= 0 ? { kind: 'drag', from: middle(bin.r), to: this.burner(free) } : null;
  }

  cue(): Cue | null { return null; }

  draw(ctx: Ctx, scale: number): void {
    const { app, held } = this;
    const { calm } = app.fx;
    backdrop(ctx, 'table', scale);
    drawBinArea(ctx, app, BIN, !!held?.moved && held.src !== 'new');
    const cup = held?.moved && isDrink(held.e) && held.src !== 'done';
    const pan = held?.moved && !isDrink(held.e) && held.src !== 'done';

    const fresh = held?.src === 'new' && held.moved;
    drawFreshCup(ctx, FRESH.x + FRESH.w / 2, FRESH.y + FRESH.h - 38, CUP_SIZE.bay, fresh && !!cup);
    card(ctx, 'Cup', FRESH.x + FRESH.w / 2, FRESH.y + FRESH.h - 12, FRESH.w, fresh && !!cup, 15);

    drawMachine(ctx, MACHINE);
    for (const { id, r } of this.bays) {
      const e = id ? this.find(id)?.e : undefined;
      const at = this.cupUnder(r);
      const flow = !!e && pouring(e) && e.fill < 1;
      const surface = e ? at.y - (CUP.floor - cupY(e.fill)) * CUP_SIZE.bay : 0;
      drawBay(ctx, r, id, { name: id ? (id === ICE ? 'Ice' : shortExtra(id)) : '', flow, to: surface, lit: !!cup && !!id && !e });
      if (!e) continue;
      const wave = calm ? 0 : Math.sin(app.clock * 5);
      cupAt(ctx, e, at.x, at.y, CUP_SIZE.bay, { pouring: flow, glow: 0.5 + wave / 2, sway: flow ? wave * 2 : 0, fall: calm || id !== ICE ? 1 : clamp(e.cooled / 0.25, 0, 1) });
      this.tag(ctx, this.find(id!)!.o, at.x - 30, at.y - 6);
    }

    if (this.sides) {
      for (const { id, r } of this.shelf) drawSideTin(ctx, id, shortExtra(id), r, fresh && held.e.id === id);
      drawHob(ctx, STOVE, !!pan);
      BURNERS.forEach((id, i) => this.drawStove(ctx, id, i, !!pan));
    }
    this.drawMat(ctx);
    this.drawSide(ctx);
  }

  private tag(ctx: Ctx, o: Order, x: number, y: number): void {
    ellipse(ctx, x, y, 14, 14, INK); ellipse(ctx, x, y, 12, 12, o === this.order ? AMBER : CREAM);
    text(ctx, String(o.id), x, y + 1, 15, INK, { weight: 700 });
  }

  private drawStove(ctx: Ctx, id: string, i: number, lit: boolean): void {
    const { calm } = this.app.fx;
    const there = this.find(id);
    const at = this.burner(i);
    drawBurner(ctx, at.x, at.y, !!there, lit && !there, calm ? 0 : this.app.clock);
    if (!there) return;
    const { o, e } = there;
    const { cook } = BALANCE.extras;
    panAt(ctx, e, at.x, at.y, PAN_SIZE.stove, !calm && e.cook > cook.target * 0.5 ? this.app.clock : 0);
    const hot = isHot(e) && e.cook <= cook.target + cook.window;
    drawHeat(ctx, { x: at.x - 80, y: at.y + 92, w: 178, h: 22 }, e.cook, hot ? flashing(this.app.clock, calm) : 0);
    this.tag(ctx, o, at.x - 70, at.y - 62);
  }

  /** The middle of the counter: what is waiting for its topping, or else what this customer wants. */
  private drawMat(ctx: Ctx): void {
    const { app, order, onMat, held } = this;
    const put = held?.moved && held.src !== 'new' && held.src !== 'done';
    drawBarMat(ctx, MAT);
    if (put) box(ctx, MAT, 16, undefined, TEAL, 5);
    const mid = middle(MAT);
    if (!order || !order.extras.length) { drawEmpty(ctx, order && app.active, mid.x, mid.y); return; }
    if (!onMat.length) { this.drawAsk(ctx, order); return; }
    const wave = app.fx.calm ? 0 : Math.sin(app.clock * 5);
    const active = this.topping ?? onMat.find((e) => stepOf(e) === 'shake');
    for (const e of onMat) {
      const m = ON_MAT[extraItem(e.id).kind];
      if (isDrink(e)) cupAt(ctx, e, m.x, m.y, CUP_SIZE.mat); else panAt(ctx, e, m.x, m.y, PAN_SIZE.mat);
      if (stepOf(e) !== 'shake' || e !== active) continue;
      const { x, y, half } = this.surface(e);
      const used = this.topping === e && inside(this.p, this.matRect(e), 40);
      const jolt = used && !app.fx.calm && app.clock - this.shookAt < 0.15 ? Math.sin(app.clock * 50) * 5 : 0;
      ctx.save();
      if (!used) { ctx.shadowColor = TEAL; ctx.shadowBlur = 20 + wave * 6; }
      drawTopper(ctx, e.id, used ? clamp(this.p.x, x - half, x + half) : x, Math.max(MAT.y + 34, y - 44) + (used ? 0 : wave * 4) + jolt, 1, 1.25);
      ctx.restore();
      const even = Math.round(evenOf(e)!);
      const label = `${even}% even`;
      ctx.font = `400 19px ${DISPLAY}`;
      const w = ctx.measureText(label).width + 26;
      const lx = isDrink(e) ? x + 118 : MAT.x + 74;
      box(ctx, { x: lx - w / 2, y: MAT.y + 14, w, h: 34 }, 12, 'rgba(16,13,46,.95)', even >= 80 ? TEAL : mix(INK, CREAM, 0.35), 3);
      text(ctx, label, lx, MAT.y + 32, 19, even >= 80 ? TEAL : CREAM, { font: DISPLAY, weight: 400 });
    }
  }

  /** What this customer wants, and what is being seen to. */
  private drawAsk(ctx: Ctx, o: Order): void {
    const { x, y } = middle(MAT);
    const list = o.extras;
    const all = list.every((e) => e.score !== null);
    const w = 110 + list.length * 104;
    text(ctx, `#${o.id}`, x - w / 2 + 40, y + 2, 38, CREAM, { font: DISPLAY, weight: 400 });
    list.forEach((e, i) => {
      const at = { x: x - w / 2 + 142 + i * 104, y };
      ctx.save();
      if (e.spot) ctx.globalAlpha = 0.45;
      drawIcon(ctx, e.id, at.x, at.y, 1.7);
      ctx.restore();
      if (e.score !== null) drawPicture(ctx, 'check', at.x + 30, at.y + 30, 0.62);
      else if (e.spot) drawPicture(ctx, 'clock', at.x + 30, at.y + 30, 0.72);
    });
    if (all) text(ctx, 'All done', x, MAT.y + MAT.h - 30, 20, TEAL, { font: DISPLAY, weight: 400 });
  }

  /** The end of the counter, under the ticket, where finished things wait to go over with the dog. */
  private drawSide(ctx: Ctx): void {
    if (!this.wanted.length) return;
    ctx.fillStyle = '#14123f'; ctx.fillRect(1010, 576, 270, 144);
    ctx.fillStyle = '#4a458f'; ctx.fillRect(1010, 576, 3, 144);
    steelTop(ctx, PASS);
    box(ctx, PASS, 16, undefined, this.held?.moved && this.held.src !== 'new' && this.held.src !== 'done' ? TEAL : STEEL_EDGE, 3);
    const { finished } = this;
    if (!finished.length) {
      drawSymbol(ctx, 'arrow', PASS.x + 34, PASS.y + 30, 26, INK);
      drawPicture(ctx, 'serve', PASS.x + 78, PASS.y + 29, 0.85);
      text(ctx, 'To the counter', PASS.x + 176, PASS.y + 31, 16, INK, { weight: 700 });
      return;
    }
    finished.forEach((e, i) => {
      const at = this.passSpot(i);
      if (this.flies.some((f) => f.id === e.id)) return;
      drawIcon(ctx, e.id, at.x - 8, at.y, 1.1);
      const good = e.score! >= 70;
      box(ctx, { x: at.x + 18, y: at.y - 16, w: 40, h: 32 }, 10, CREAM, good ? '#0d7a45' : PINK, 3);
      text(ctx, String(Math.round(e.score!)), at.x + 38, at.y + 1, 18, good ? '#0d7a45' : '#b3245c', { font: DISPLAY, weight: 400 });
    });
  }

  drawHeld(ctx: Ctx): void {
    for (const f of this.flies) {
      const k = ease(0, 1, f.t, 9);
      const to = this.passSpot(Math.max(0, this.finished.findIndex((e) => e.id === f.id)));
      drawIcon(ctx, f.id, f.from.x + (to.x - 8 - f.from.x) * k, f.from.y + (to.y - f.from.y) * k - Math.sin(k * Math.PI) * 60, 1.5 - k * 0.4);
    }
    const { held } = this;
    if (!held?.moved) return;
    const { e, at } = held;
    if (held.src === 'done' || this.app.trash.hover) drawIcon(ctx, e.id, at.x, at.y, 1.4);
    else if (isDrink(e)) cupAt(ctx, e, at.x, at.y + 66, CUP_SIZE.bay);
    else panAt(ctx, e, at.x, at.y, PAN_SIZE.stove);
  }
}
