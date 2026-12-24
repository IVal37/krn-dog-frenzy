import type { App, Station } from '../app';
import { BALANCE } from '../data/balance';
import type { StepId } from '../data/lessons';
import { falloff } from '../logic/scoring';
import type { Order, Shift } from '../logic/shift';
import { AMBER, box, clamp, CREAM, ease, ellipse, INK, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { drawCustomer, heightOf } from '../render/customer';
import type { Mood } from '../render/customer';
import { drawDog } from '../render/dog';
import { drawIcon } from '../render/food';
import { drawCarrier } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawPicture } from '../render/icons';
import type { Cue } from '../render/pointers';
import { drawUmbrella, festivalBehind, festivalCounter } from '../render/festival';
import { backdrop, COUNTER_Y } from '../render/scene';
import { bitesBy, chewing, drawHeld, drawTin, drawToss, mouthOf, TOSS } from '../render/eating';
import type { Grip } from '../render/eating';
import { drawReceipt } from '../render/receipt';
import { drawLevels } from './common';

/** How long a customer stays once they have eaten. */
const LINGER = 2.4;
const STAY = BALANCE.eatSeconds + LINGER;
/** Longest it takes to walk off, from the far end of the counter. */
const WALK = 2.8;
/** Where people let go of their stick as they walk past the tin. */
const LET_GO = 185;

export class OrderStation implements Station {
  private spots = new Map<number, number>();
  private carry: { o: Order; from: Point; at: Point } | null = null;
  private size = 1;
  /** Seconds since each customer was tapped, for their little jump. */
  private hops = new Map<number, number>();
  /** Bites each customer has taken, and seconds since each receipt was put down. */
  private bites = new Map<number, number>();
  private slips = new Map<number, number>();
  /** Where each receipt is, as they slide along when one is picked up. */
  private slipX = new Map<number, number>();
  /** How each stick is held, and seconds since it was thrown at the tin. */
  private grips = new Map<number, Grip>();
  private tosses = new Map<number, number>();
  private jolt = 1;
  private day: Shift | null = null;

  constructor(private app: App) {}

  enter(): void { this.carry = null; }

  /** How far through their dog a customer is, or null when they aren't eating. */
  private meal(o: Order): number | null {
    return o.stage === 'served' && !o.eaten ? clamp((this.app.shift.time - o.servedAt) / BALANCE.eatSeconds, 0, 1) : null;
  }

  /** Receipts lie between the plates and the buddy, closing up when there are many. */
  private slipPos(i: number): Point {
    const n = this.app.receipts.length;
    return { x: 862 - i * Math.min(62, 190 / Math.max(1, n - 1)), y: 590 };
  }

  private slipNow(o: Order, i: number): Point {
    const to = this.slipPos(i);
    return { x: this.slipX.get(o.id) ?? to.x, y: to.y };
  }
  private tilt(o: Order): number { return ((o.id * 37) % 7 - 3) * 0.035; }

  private leaving(o: Order): boolean {
    return o.stage === 'served' && this.app.shift.time - o.servedAt >= STAY;
  }
  private shown(): Order[] {
    return this.app.shift.orders.filter((o) => o.stage !== 'served' || this.app.shift.time - o.servedAt < STAY + WALK);
  }
  /** Plates close up when there are many, to leave the buddy its corner. */
  private platePos(i: number): Point {
    const n = this.app.shift.at('ready').length;
    return { x: 120 + i * Math.min(205, (this.app.receipts.length ? 440 : 700) / Math.max(1, n - 1)), y: 588 };
  }

  landing(o: Order): Landing { return { at: this.platePos(this.app.shift.at('ready').indexOf(o)), scale: 1 }; }

  private at(p: Point): Order | undefined {
    if (p.y > COUNTER_Y + 10 || p.y < 200) return undefined;
    let best: Order | undefined;
    let near = 82 * this.size;
    for (const o of this.app.shift.open) {
      const d = Math.abs((this.spots.get(o.id) ?? -200) - p.x);
      if (d < near) { near = d; best = o; }
    }
    return best;
  }

  private slipAt(p: Point): { o: Order; at: Point } | undefined {
    if (Math.abs(p.y - 590) > 48) return undefined;
    const near = this.app.receipts.map((o, i) => { const at = this.slipNow(o, i); return { o, at, d: Math.abs(p.x - at.x) }; }).sort((a, b) => a.d - b.d)[0];
    return near && near.d < 36 ? near : undefined;
  }

  down(p: Point): void {
    const ready = this.app.shift.at('ready');
    const i = ready.findIndex((_, n) => { const s = this.platePos(n); return Math.abs(p.x - s.x) < 98 && Math.abs(p.y - s.y) < 48; });
    if (i >= 0) {
      this.app.select(ready[i]);
      this.carry = { o: ready[i], from: p, at: p };
      this.app.sound.tap();
      return;
    }
    const slip = this.slipAt(p);
    if (slip) { this.app.read(slip.o, slip.at, this.tilt(slip.o)); return; }
    const o = this.at(p);
    // A second tap only hurries the order along.
    const talking = this.app.writing?.o;
    this.app.finishWriting();
    if (!o || o === talking) return;
    if (this.app.shift.take(o)) {
      this.hops.set(o.id, 0);
      this.app.tell(o);
    } else {
      this.app.select(o);
      if (o.stage === 'ready') this.app.toast(`Drag the dog from its plate to ${o.who.name}`);
    }
  }

  move(p: Point): void { if (this.carry) this.carry.at = p; }

  up(p: Point): void {
    const { carry } = this;
    this.carry = null;
    if (!carry) return;
    if (Math.hypot(p.x - carry.from.x, p.y - carry.from.y) < 14) this.app.toast(`Drag it to ${carry.o.who.name}`);
    const to = this.at(p);
    if (!to) return;
    if (to === carry.o) this.app.serve(to);
    else { this.app.toast(`That is order #${carry.o.id}, for ${carry.o.who.name}`); this.app.sound.no(); }
  }

  /** Sticks already in the tin, counting those from anyone who left while you were elsewhere. */
  private get sticks(): number {
    const { orders, time } = this.app.shift;
    return orders.filter((o) => o.stage === 'served' && ((this.tosses.get(o.id) ?? 0) >= TOSS || time - o.servedAt >= STAY + WALK)).length;
  }

  update(dt: number): void {
    if (this.day !== this.app.shift) {
      // Order numbers start again each day.
      this.day = this.app.shift;
      for (const m of [this.spots, this.hops, this.bites, this.slips, this.slipX, this.grips, this.tosses]) m.clear();
    }
    this.jolt += dt;
    for (const [id, t] of this.tosses) {
      this.tosses.set(id, t + dt);
      if (t < TOSS && t + dt >= TOSS) { this.jolt = 0; this.app.sound.plink(); }
    }
    for (const [id, t] of this.hops) if (t > 0.5) this.hops.delete(id); else this.hops.set(id, t + dt);
    this.app.receipts.forEach((o, i) => {
      this.slips.set(o.id, (this.slips.get(o.id) ?? 0) + dt);
      const { x } = this.slipPos(i);
      this.slipX.set(o.id, this.app.fx.calm ? x : ease(this.slipX.get(o.id) ?? x, x, dt, 12));
    });
    for (const o of this.app.shift.eating) {
      const bite = bitesBy(this.meal(o)!);
      if (bite <= (this.bites.get(o.id) ?? 0)) continue;
      this.bites.set(o.id, bite);
      this.app.sound.munch();
      const m = mouthOf(o.who.look, this.spots.get(o.id) ?? -200, this.size);
      for (let i = 0; i < 5; i++) this.app.fx.crumb(m.x, m.y + 6, '#e0a04a');
    }
    const shown = this.shown();
    const staying = shown.filter((o) => !this.leaving(o));
    const gap = Math.min(178, 800 / Math.max(1, staying.length));
    this.size = ease(this.size, Math.min(1, gap / 135), dt, 5);
    staying.forEach((o, i) => this.spots.set(o.id, ease(this.spots.get(o.id) ?? 1120, 150 + i * gap, dt, 5)));
    for (const o of shown) {
      if (!this.leaving(o)) continue;
      const x = (this.spots.get(o.id) ?? 0) - 420 * dt;
      this.spots.set(o.id, x);
      if (x < LET_GO && this.grips.has(o.id) && !this.tosses.has(o.id)) this.tosses.set(o.id, 0);
    }
  }

  hint(): string | null {
    const { shift } = this.app;
    if (shift.at('ready').length) return 'Drag the finished dog from its plate to its customer.';
    if (shift.at('queue').length) return 'Tap a waiting customer to take their order.';
    if (this.app.receipts.length) return 'Tap a receipt on the counter to see how that order went.';
    return null;
  }

  cue(step: StepId, o: Order): Cue | null {
    const x = this.spots.get(o.id) ?? 1120;
    const person = { x: x - 78, y: 166, w: 156, h: COUNTER_Y - 166 };
    if (step === 'take') return { kind: 'tap', at: { x: x + 18, y: 400 }, rings: [person] };
    if (step === 'serve') return { kind: 'drag', from: this.platePos(this.app.shift.at('ready').indexOf(o)), to: { x, y: 390 }, rings: [person] };
    return null;
  }

  draw(ctx: Ctx, scale: number): void {
    const { shift, clock } = this.app;
    backdrop(ctx, 'street', scale);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 1010, COUNTER_Y); ctx.clip();
    festivalBehind(ctx, shift.festival, this.app.fx.calm ? 3 : clock);
    for (const o of this.shown()) {
      const x = this.spots.get(o.id);
      if (x === undefined) continue;
      const hop = Math.sin(Math.min(1, (this.hops.get(o.id) ?? 1) / 0.35) * Math.PI) * 0.07;
      const bob = this.app.fx.calm ? 0 : Math.sin(clock * 2 + o.id * 1.7) * 2.5;
      const score = o.result?.total ?? 0;
      const meal = this.meal(o);
      const mood: Mood = meal !== null ? 'calm' : o.stage === 'served' ? (score >= 80 ? 'happy' : score < 50 ? 'sad' : 'calm') : o === this.app.writing?.o ? 'happy' : this.patience(o) < 50 ? 'waiting' : 'calm';
      drawCustomer(ctx, o.who.look, x, COUNTER_Y + 4 + bob, this.size * (1 + hop), mood, (clock + o.id * 1.3) % 4 < 0.13, meal === null ? null : this.app.fx.calm ? 0.4 : chewing(meal));
      if (shift.festival === 'rain') drawUmbrella(ctx, x, COUNTER_Y - (heightOf(o.who.look) + 6) * this.size + bob, this.size * 0.95, o.id);
    }
    // Food goes in front of everyone, or the next customer along would hide it.
    for (const o of this.shown()) {
      const x = this.spots.get(o.id);
      if (x === undefined || o.stage !== 'served' || this.tosses.has(o.id)) continue;
      const after = Math.max(0, shift.time - o.servedAt - BALANCE.eatSeconds);
      this.grips.set(o.id, drawHeld(ctx, o.who.look, o.dog, x, this.size, this.meal(o) ?? 1, after, this.app.fx.calm));
    }
    ctx.restore();
    ctx.fillStyle = '#ffd394';
    ctx.fillRect(0, COUNTER_Y, 1010, 5);
    festivalCounter(ctx, shift.festival);
    drawTin(ctx, this.sticks, this.app.fx.calm ? 1 : this.jolt);
    for (const [id, t] of this.tosses) if (t < TOSS) drawToss(ctx, this.grips.get(id)!, t, this.app.fx.calm);

    for (const o of shift.open) if (o !== this.app.writing?.o) this.label(ctx, o);
    for (const o of shift.open) if (o === this.app.writing?.o) { this.label(ctx, o); this.speech(ctx, o); }

    const ready = shift.at('ready');
    ready.forEach((o, i) => {
      const s = this.platePos(i);
      if (this.app.flying === o) return;
      drawCarrier(ctx, 'plate', this.landing(o), this.carry?.o === o ? null : o.dog);
      ellipse(ctx, s.x - 84, s.y - 26, 16, 16, o === this.app.active ? AMBER : CREAM);
      text(ctx, String(o.id), s.x - 84, s.y - 25, 18, INK, { weight: 700 });
    });
    this.app.receipts.forEach((o, i) => {
      const s = this.slipNow(o, i);
      const t = this.app.fx.calm ? 1 : clamp((this.slips.get(o.id) ?? 0) / 0.35, 0, 1);
      const glow = this.app.fx.calm ? 0.6 : 0.45 + Math.sin(clock * 4 + i) * 0.35;
      drawReceipt(ctx, s.x, s.y - (1 - t) ** 2 * 120, o.id, o.result!.total, { scale: 1 + Math.sin(t * Math.PI) * 0.15, tilt: this.tilt(o), glow });
    });
    if (!shift.open.length && !shift.eating.length && shift.toCome) {
      const dots = this.app.fx.calm ? 3 : Math.floor(clock * 2.5) % 4;
      drawPicture(ctx, 'person', 470, 420, 1);
      for (let i = 0; i < dots; i++) ellipse(ctx, 512 + i * 18, 430, 5, 5, CREAM);
    }
    if (this.carry) drawDog(ctx, this.carry.o.dog, this.carry.at.x, this.carry.at.y, 0.5);
  }

  /** How much of the current speed score is left. */
  private patience(o: Order): number {
    if (o.guided) return 100;
    const { wait, queue } = this.app.shift.perks;
    const { take, fulfil } = BALANCE.speed;
    const now = this.app.shift.time;
    return o.stage === 'queue'
      ? falloff(now - o.arrivedAt, take.full * wait * queue, take.zero * wait * queue)
      : falloff(now - o.takenAt, fulfil.full * wait, fulfil.zero * wait);
  }

  /** What the customer has said so far, one picture per ticket line. */
  private speech(ctx: Ctx, o: Order): void {
    const x = this.spots.get(o.id);
    const { writing, fx } = this.app;
    if (x === undefined || !writing) return;
    const t = o.ticket;
    const all = [t.top, t.bottom, t.batter, t.coating, 'fry', ...t.finish];
    const perRow = Math.min(5, all.length);
    // The bubble grows as they talk.
    const w = Math.min(perRow, writing.lines) * 50 + 20;
    const h = Math.ceil(writing.lines / perRow) * 50 + 16;
    const head = COUNTER_Y - (heightOf(o.who.look) + 8) * this.size;
    const left = clamp(x - 40, 10, 1000 - w);
    const top = Math.max(102, head - h - 14);
    ctx.beginPath();
    ctx.moveTo(x - 4, top + h - 6); ctx.lineTo(x + 26, top + h - 6); ctx.lineTo(x + 2, top + h + 20); ctx.closePath();
    ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.stroke();
    box(ctx, { x: left, y: top, w, h }, 20, '#ffffff', INK, 4);
    ctx.beginPath();
    ctx.moveTo(x - 2, top + h - 4); ctx.lineTo(x + 24, top + h - 4); ctx.lineTo(x + 3, top + h + 17); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill();
    all.slice(0, writing.lines).forEach((id, i) => {
      const cx = left + 35 + (i % perRow) * 50;
      const cy = top + 33 + Math.floor(i / perRow) * 50;
      const s = i === writing.lines - 1 && !fx.calm ? 1.22 : 1;
      ellipse(ctx, cx, cy, 22 * s, 22 * s, '#d9d2f0');
      if (id === 'fry') drawLevels(ctx, cx, cy, 33 * s, 22 * s, t.fry);
      else drawIcon(ctx, id, cx, cy, 0.78 * s);
    });
  }

  private label(ctx: Ctx, o: Order): void {
    const x = this.spots.get(o.id);
    if (x === undefined) return;
    const waiting = o.stage === 'queue';
    const top = COUNTER_Y - (heightOf(o.who.look) + 8) * this.size - 8;
    const y = Math.max(108, top - 22);
    if (waiting) {
      const pulse = this.app.fx.calm ? 0 : Math.sin(this.app.clock * 6) * 2.5;
      const cy = y + 2 - pulse;
      ctx.beginPath(); ctx.moveTo(x - 10, cy + 20); ctx.lineTo(x + 10, cy + 20); ctx.lineTo(x, cy + 34); ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      box(ctx, { x: x - 32, y: cy - 24, w: 64, h: 48 }, 16, AMBER, INK, 3);
      drawPicture(ctx, 'order', x, cy + 1, 0.85);
    } else if (o !== this.app.writing?.o) {
      const on = o === this.app.active;
      box(ctx, { x: x - 27, y: y - 6, w: 54, h: 34 }, 11, on ? AMBER : CREAM, INK, 3);
      text(ctx, `#${o.id}`, x, y + 12, 19, INK, { weight: 700 });
    }
    const left = this.patience(o) / 100;
    const by = COUNTER_Y + 16;
    ctx.font = '700 17px "IBM Plex Sans KR"';
    const plate = ctx.measureText(o.who.name).width + (o.exact ? 44 : 18);
    box(ctx, { x: x - plate / 2, y: by + 13, w: plate, h: 23 }, 11, 'rgba(20,15,46,.62)');
    text(ctx, o.who.name, x + (o.exact ? 12 : 0), by + 25, 17, '#fff7e6', { weight: 700 });
    if (o.exact) drawPicture(ctx, o.critic ? 'pen' : 'crown', x - plate / 2 + 16, by + 24, 0.44);
    box(ctx, { x: x - 45, y: by, w: 90, h: 10 }, 5, INK);
    if (left > 0.02) box(ctx, { x: x - 43, y: by + 2, w: 86 * left, h: 6 }, 3, left > 0.5 ? TEAL : left > 0.2 ? AMBER : mix(PINK, '#ffffff', 0.1));
  }
}
