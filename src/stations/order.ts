import type { App, Station } from '../app';
import type { StepId } from '../data/lessons';
import { Chatter, verdict } from '../logic/chatter';
import type { Saying } from '../logic/chatter';
import { eatTime, isLead, leadOf, orderOf, verdictOf } from '../logic/shift';
import type { Order, Shift } from '../logic/shift';
import type { Extra } from '../logic/extras';
import { fillingsOn } from '../logic/tickets';
import { at } from '../render/art';
import { AMBER, box, clamp, CREAM, DISPLAY, ease, ellipse, INK, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { drawBubble, placeBubble, rowsOf } from '../render/bubble';
import { drawCustomer, heightOf, voiceOf } from '../render/customer';
import type { Mood } from '../render/customer';
import { drawDog, roomFor } from '../render/dog';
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
/** Longest it takes to walk off, from the far end of the counter. */
const WALK = 2.8;
/** Where people let go of their stick as they walk past the tin. */
const LET_GO = 185;

/** Size of what people say to each other, and how far apart its rows are, and how long the bubble's tail is. */
const SAY = { size: 17, row: 21, tail: 13 };
/** What customers tell the player is on a different colour from what they tell each other. */
const TO_YOU = '#c4f5ec';

/** What stands on the counter: a dog on its plate, or a finished drink or side. */
interface Placed { o: Order; extra: Extra | null; at: Point }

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
  private chatter: Chatter | null = null;
  /** Whoever was last giving their order, and how much longer than usual each customer stays to say something. */
  private ordering: Order | null = null;
  private extra = new Map<number, number>();
  /** Where the line being said is shown, next to whoever says it. */
  private bubble: { of: string; rows: string[]; dx: number; y: number; w: number; h: number } | null = null;

  constructor(private app: App) {}

  enter(): void { this.carry = null; this.chatter?.again(); }

  /** How far through their food a customer is, or null when they aren't eating. */
  private meal(o: Order): number | null {
    return o.stage === 'served' && !o.eaten ? clamp((this.app.shift.time - o.servedAt) / eatTime(o), 0, 1) : null;
  }
  /** Which of their dogs a customer is on, and how far through it. */
  private course(o: Order): { dog: Order; part: number; n: number } {
    const all = orderOf(o);
    const through = (this.meal(o) ?? 1) * all.length;
    const n = Math.min(all.length - 1, Math.floor(through));
    return { dog: all[n], part: through - n, n };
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

  /** Seconds from being served to walking off. */
  private stay(o: Order): number { return eatTime(o) + LINGER + (this.extra.get(leadOf(o).id) ?? 0); }

  private leaving(o: Order): boolean {
    return o.stage === 'served' && this.app.shift.time - o.servedAt >= this.stay(o);
  }
  /** One order for each customer at the counter. */
  private shown(): Order[] {
    return this.app.shift.orders.filter((o) => isLead(o) && (o.stage !== 'served' || this.app.shift.time - o.servedAt < this.stay(o) + WALK));
  }
  private get waiting(): Order[] { return this.app.shift.open.filter(isLead); }
  /** Plates close up when there are many, to leave the buddy its corner. */
  private get placed(): Placed[] {
    const list: Placed[] = [];
    let end = 22;
    for (const lead of this.waiting) {
      // Two dogs for one customer stand together, with any drink or side beside them.
      const dogs = orderOf(lead).filter((o) => o.stage === 'ready');
      for (const o of dogs) { list.push({ o, extra: null, at: { x: end + 98, y: 588 } }); end += 205; }
      const extras = lead.stage === 'queue' ? [] : lead.extras.filter((e) => e.score !== null);
      if (extras.length && !dogs.length) end += 24;
      for (const extra of extras) { list.push({ o: lead, extra, at: { x: end + 28, y: 578 } }); end += 62; }
      if (extras.length) end += 12;
    }
    const most = this.app.receipts.length ? 640 : 900;
    const k = Math.min(1, most / Math.max(1, end - 22));
    for (const { at } of list) at.x = 22 + (at.x - 22) * k;
    return list;
  }
  private plateOf(o: Order): Point { return this.placed.find((x) => x.o === o && !x.extra)?.at ?? { x: 120, y: 588 }; }

  standing(o: Order): number | undefined { return this.spots.get(leadOf(o).id); }

  landing(o: Order): Landing { return { at: this.plateOf(o), scale: 1 }; }

  private at(p: Point): Order | undefined {
    if (p.y > COUNTER_Y + 10 || p.y < 200) return undefined;
    let best: Order | undefined;
    let near = 82 * this.size;
    for (const o of this.waiting) {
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
    // A drink stands in front of its plate, so look there first.
    const hit = this.placed.sort((a, b) => Number(!!b.extra) - Number(!!a.extra))
      .find(({ extra, at }) => Math.abs(p.x - at.x) < (extra ? 30 : 98) && Math.abs(p.y - at.y) < (extra ? 42 : 48));
    if (hit) {
      this.app.select(hit.o);
      this.carry = { o: leadOf(hit.o), from: p, at: p };
      this.app.sound.tap();
      return;
    }
    const slip = this.slipAt(p);
    if (slip) { this.app.read(slip.o, slip.at, this.tilt(slip.o)); return; }
    const o = this.at(p);
    if (!o) return;
    if (this.app.shift.take(o)) {
      this.hops.set(o.id, 0);
      this.app.tell(o);
    } else {
      const all = orderOf(o);
      this.app.select(all.find((x) => x === this.app.active) ?? all.find((x) => x.stage !== 'ready') ?? o);
      if (!this.app.shift.missing(o)) this.app.toast('Drag it over from the counter');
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
    else { this.app.toast(`#${carry.o.id} is for ${carry.o.who.name}`); this.app.sound.no(); }
  }

  /** Sticks already in the tin, counting those from anyone who left while you were elsewhere. */
  private get sticks(): number {
    const { orders, time } = this.app.shift;
    return orders.filter((o) => o.stage === 'served' && ((this.tosses.get(leadOf(o).id) ?? 0) >= TOSS || time - o.servedAt >= this.stay(o) + WALK)).length;
  }

  /** Whether a score card is in front of a customer. */
  private hidden(o: Order): boolean {
    const { covered } = this.app;
    const x = this.spots.get(o.id) ?? -200;
    return !!covered && x > covered.x - 30 && x < covered.x + covered.w + 30;
  }

  /** The customer who is saying their order. */
  private get talking(): Order | null { return this.app.writing && leadOf(this.app.writing.o); }

  update(dt: number): void {
    if (this.day !== this.app.shift) {
      // Order numbers start again each day.
      this.day = this.app.shift;
      for (const m of [this.spots, this.hops, this.bites, this.slips, this.slipX, this.grips, this.tosses, this.extra]) m.clear();
      this.ordering = null;
      this.chatter = new Chatter(this.day);
      this.chatter.onSay = ({ by }) => this.app.sound.mumble(voiceOf(by.who.look));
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
    for (const o of this.app.shift.eating.filter(isLead)) {
      const { part, n } = this.course(o);
      const bite = n * 10 + bitesBy(part);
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
    // Nobody talks over an order, or while the tutorial is explaining things.
    const { talking, chatter } = this;
    if (talking) chatter?.again();
    else if (chatter && !this.app.shift.orders.some((o) => o.guided && !o.eaten)) {
      if (this.ordering && !this.ordering.guided) chatter.ordered(this.ordering);
      for (const o of staying) {
        if (!o.eaten || o.guided || this.extra.has(o.id)) continue;
        // They stay until they have said it.
        const gone = this.app.shift.time - o.servedAt - eatTime(o);
        const needs = chatter.ate(o, verdictOf(o).total);
        this.extra.set(o.id, needs && Math.max(0, gone + needs + 0.4 - LINGER));
      }
      chatter.update(dt, staying.map((o) => (o.stage === 'served' || (this.spots.get(o.id) ?? 1120) > 990 ? null : o)), (o) => this.hidden(o));
    }
    this.ordering = talking;
    for (const o of shown) {
      if (!this.leaving(o)) continue;
      const x = (this.spots.get(o.id) ?? 0) - 420 * dt;
      this.spots.set(o.id, x);
      if (x < LET_GO && this.grips.has(o.id) && !this.tosses.has(o.id)) this.tosses.set(o.id, 0);
    }
  }

  cue(step: StepId, o: Order): Cue | null {
    const x = this.spots.get(o.id) ?? 1120;
    const person = { x: x - 78, y: 166, w: 156, h: COUNTER_Y - 166 };
    if (step === 'take') return { kind: 'tap', at: { x: x + 18, y: 400 }, rings: [person] };
    if (step === 'serve') return { kind: 'drag', from: this.plateOf(o), to: { x, y: 390 }, rings: [person] };
    return null;
  }

  draw(ctx: Ctx, scale: number): void {
    const { shift, clock } = this.app;
    backdrop(ctx, 'street', scale);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 1010, COUNTER_Y); ctx.clip();
    festivalBehind(ctx, shift.festival, this.app.fx.calm ? 3 : clock);
    const said = this.app.writing ? null : this.chatter?.saying;
    const saying = said && (said.by.stage === 'served' || !this.hidden(said.by)) ? said : null;
    // Closers and critics stand in a spotlight, behind everybody.
    for (const o of this.waiting) if (o.exact) this.spotlight(ctx, this.spots.get(o.id) ?? -200, o.critic);
    for (const o of this.shown()) {
      const x = this.spots.get(o.id);
      if (x === undefined) continue;
      const hop = Math.sin(Math.min(1, (this.hops.get(o.id) ?? 1) / 0.35) * Math.PI) * 0.07;
      const bob = this.app.fx.calm ? 0 : Math.sin(clock * 2 + o.id * 1.7) * 2.5;
      const score = o.stage === 'served' ? verdictOf(o).total : 0;
      const meal = this.meal(o);
      const mood: Mood = meal !== null ? 'calm' : o.stage === 'served' ? ({ good: 'happy', fine: 'calm', bad: 'sad' } as const)[verdict(score)] : o === this.talking ? 'happy' : (shift.patience(o) ?? 100) < 50 ? 'waiting' : 'calm';
      drawCustomer(ctx, o.who.look, x, COUNTER_Y + 4 + bob, this.size * (1 + hop), mood, (clock + o.id * 1.3) % 4 < 0.13, meal !== null ? (this.app.fx.calm ? 0.4 : chewing(this.course(o).part)) : saying?.by === o && !this.app.fx.calm && saying.t < saying.lasts - 0.9 ? 0.12 + 0.3 * Math.abs(Math.sin(saying.t * 9)) : null);
      if (shift.festival === 'rain') drawUmbrella(ctx, x, COUNTER_Y - (heightOf(o.who.look) + 6) * this.size + bob, this.size * 0.95, o.id);
    }
    // Food goes in front of everyone, or the next customer along would hide it.
    for (const o of this.shown()) {
      const x = this.spots.get(o.id);
      if (x === undefined || o.stage !== 'served' || this.tosses.has(o.id)) continue;
      const after = Math.max(0, shift.time - o.servedAt - eatTime(o));
      const { dog, part } = this.course(o);
      this.grips.set(o.id, drawHeld(ctx, o.who.look, dog.dog, x, this.size, part, after, this.app.fx.calm));
    }
    ctx.restore();
    ctx.fillStyle = '#ffd394';
    ctx.fillRect(0, COUNTER_Y, 1010, 5);
    festivalCounter(ctx, shift.festival);
    drawTin(ctx, this.sticks, this.app.fx.calm ? 1 : this.jolt);
    for (const [id, t] of this.tosses) if (t < TOSS) drawToss(ctx, this.grips.get(id)!, t, this.app.fx.calm);

    // A drink or side stands in front of whoever is having it.
    for (const o of this.shown()) {
      if (o.stage !== 'served' || this.leaving(o)) continue;
      o.extras.forEach((e, i) => this.drawExtra(ctx, e.id, { x: (this.spots.get(o.id) ?? -200) + 34 + i * 48, y: COUNTER_Y + 24 }, 0.9));
    }
    for (const o of this.waiting) if (o !== this.talking) this.label(ctx, o);
    const { talking } = this;
    if (talking) { this.label(ctx, talking); this.speech(ctx, talking); }
    if (saying) this.gossip(ctx, saying);

    const { placed } = this;
    const badge = (o: Order, x: number, y: number) => {
      ellipse(ctx, x, y, 16, 16, o === this.app.active ? AMBER : CREAM);
      text(ctx, String(o.id), x, y + 1, 18, INK, { weight: 700 });
    };
    for (const { o, extra, at } of placed) {
      if (extra || this.app.flying === o) continue;
      drawCarrier(ctx, 'plate', { at, scale: 1 }, this.carry?.o === leadOf(o) ? null : o.dog);
    }
    placed.forEach(({ o, extra, at }) => {
      if (extra && this.carry?.o !== o) this.drawExtra(ctx, extra.id, at, 1.3);
    });
    // Numbers go on last, so nothing hides them. A drink with no plate beside it has its own.
    placed.forEach(({ o, extra, at }, i) => {
      if (!extra) { if (this.app.flying !== o) badge(o, at.x - 84, at.y - 26); } else if (!i || leadOf(placed[i - 1].o) !== o) badge(o, at.x - 30, at.y - 22);
    });
    this.app.receipts.forEach((o, i) => {
      const s = this.slipNow(o, i);
      const t = this.app.fx.calm ? 1 : clamp((this.slips.get(o.id) ?? 0) / 0.35, 0, 1);
      const glow = this.app.fx.calm ? 0.6 : 0.45 + Math.sin(clock * 4 + i) * 0.35;
      drawReceipt(ctx, s.x, s.y - (1 - t) ** 2 * 120, o.id, verdictOf(o).total, { scale: 1 + Math.sin(t * Math.PI) * 0.15, tilt: this.tilt(o), glow });
    });
    if (!shift.open.length && !shift.eating.length && shift.toCome) {
      const dots = this.app.fx.calm ? 3 : Math.floor(clock * 2.5) % 4;
      drawPicture(ctx, 'person', 470, 420, 1);
      for (let i = 0; i < dots; i++) ellipse(ctx, 512 + i * 18, 430, 5, 5, CREAM);
    }
    if (this.carry) {
      const { o, at } = this.carry;
      orderOf(o).filter((x) => x.stage === 'ready').forEach((x, i) => drawDog(ctx, x.dog, at.x, at.y + i * 46, 0.5 * roomFor(x.dog)));
      o.extras.filter((e) => e.score !== null).forEach((e, i) => drawIcon(ctx, e.id, at.x + 128 + i * 50, at.y + 4, 1.2));
    }
  }

  private drawExtra(ctx: Ctx, id: string, { x, y }: Point, scale: number): void {
    ellipse(ctx, x + 2, y + 25 * scale, 21 * scale, 6 * scale, 'rgba(50,15,20,.4)');
    drawIcon(ctx, id, x, y, scale);
  }

  /** What the customer has said so far, one picture per ticket line. */
  private speech(ctx: Ctx, o: Order): void {
    const x = this.spots.get(o.id);
    const { writing, fx } = this.app;
    if (x === undefined || !writing) return;
    // The second of two dogs is said by the same customer.
    const t = writing.o.ticket;
    const all = [...fillingsOn(t), t.batter, t.coating, 'fry', ...t.finish, ...(writing.o.extras.length ? ['extras'] : [])];
    const perRow = Math.min(5, all.length);
    // The bubble grows as they talk.
    const w = Math.min(perRow, writing.lines) * 50 + 20;
    const h = Math.ceil(writing.lines / perRow) * 50 + 16;
    const head = COUNTER_Y - (heightOf(o.who.look) + 8) * this.size;
    const left = clamp(x - 40, 10, 1000 - w);
    const top = Math.max(102, head - h - 14);
    drawBubble(ctx, { x: left, y: top, w, h }, x + 11, { x: x + 2, y: top + h + 20 });
    all.slice(0, writing.lines).forEach((id, i) => {
      const cx = left + 35 + (i % perRow) * 50;
      const cy = top + 33 + Math.floor(i / perRow) * 50;
      const s = i === writing.lines - 1 && !fx.calm ? 1.22 : 1;
      ellipse(ctx, cx, cy, 22 * s, 22 * s, '#d9d2f0');
      if (id === 'fry') drawLevels(ctx, cx, cy, 33 * s, 22 * s, t.fry);
      else if (id === 'extras') writing.o.extras.forEach((e, k, { length }) => drawIcon(ctx, e.id, cx + (k - (length - 1) / 2) * 17, cy, (length > 1 ? 0.58 : 0.8) * s));
      else drawIcon(ctx, id, cx, cy, 0.78 * s);
    });
  }

  /** What somebody at the counter is saying, to the person next to them or to the player. */
  private gossip(ctx: Ctx, { by, text: said, t, lasts, stamps, toYou }: Saying): void {
    const x = this.spots.get(by.id);
    if (x === undefined) return;
    const top = (o: Order) => COUNTER_Y - (heightOf(o.who.look) + 8) * this.size;
    const { covered } = this.app;
    const of = `${by.id}:${said}:${covered?.x}`;
    if (this.bubble?.of !== of) {
      ctx.font = `600 ${SAY.size}px "IBM Plex Sans KR"`;
      const ways = [1, 2, 3].map((n) => rowsOf(said, n)).filter((rows, i, all) => !i || rows.length > all[i - 1].length);
      const sizes = ways.map((rows) => ({ w: Math.max(...rows.map((r) => ctx.measureText(r).width)) + 28, h: rows.length * SAY.row + 14 + SAY.tail }));
      // It keeps off order numbers first, then faces.
      const { n, r } = placeBubble(sizes, { x, y: top(by) - 14 }, { x: 8, y: 99, w: 994, h: 200 }, this.shown().flatMap((o) => {
        const at = this.spots.get(o.id) ?? -200;
        const head = { r: { x: at - 62 * this.size, y: top(o), w: 124 * this.size, h: COUNTER_Y - top(o) }, matters: 1 };
        return o.stage === 'served' ? [head] : [head, { r: this.tag(o, at), matters: 5 }];
      }).concat(covered ? [{ r: covered, matters: 20 }] : []));
      this.bubble = { of, rows: ways[n], dx: r.x - x, y: r.y, w: r.w, h: r.h - SAY.tail };
    }
    const { rows, dx, y, w, h } = this.bubble;
    const r = { x: clamp(x + dx, 8, 1002 - w), y, w, h };
    const from = clamp(x, r.x + 26, r.x + w - 26);
    // The tail is shorter when there is no room above their order number.
    const tip = { x: clamp(x, from - 16, from + 16), y: clamp(this.tag(by, x).y + 5, y + h + 5, y + h + SAY.tail) };
    ctx.save();
    if (!this.app.fx.calm) {
      // It pops up from its tail, and fades at the end.
      const grown = 1 - (1 - clamp(t / 0.16, 0, 1)) ** 3;
      ctx.translate(tip.x, tip.y); ctx.scale(grown, grown); ctx.translate(-tip.x, -tip.y);
    }
    ctx.globalAlpha = clamp((lasts - t) / 0.18, 0, 1);
    drawBubble(ctx, r, from, tip, { radius: 15, fill: toYou ? TO_YOU : CREAM, line: 3, tail: 9 });
    rows.forEach((row, i) => text(ctx, row, r.x + w / 2, y + 8 + SAY.row * (i + 0.5), SAY.size, INK, { weight: 600 }));
    // The same ink as in the stamp book, thumped on the corner.
    const thump = stamps ? clamp((t - 0.7) / 0.22, 0, 1) : 0;
    if (thump) at(ctx, Math.min(r.x + w + 10, 990), Math.max(y + 4, 116), this.app.fx.calm ? 1 : 2 - thump, -0.28, () => {
      ctx.globalAlpha *= thump;
      ellipse(ctx, 0, 0, 17, 17, '#d8203a'); ellipse(ctx, 0, 0, 14.5, 14.5, '#fff3dc');
      text(ctx, 'KRN', 0, 1, 12, '#d8203a', { font: DISPLAY, weight: 400 });
    });
    ctx.restore();
  }

  private spotlight(ctx: Ctx, x: number, critic: boolean): void {
    const tint = critic ? '190,150,255' : '255,205,90';
    const beam = ctx.createLinearGradient(0, 96, 0, COUNTER_Y);
    beam.addColorStop(0, `rgba(${tint},.55)`); beam.addColorStop(1, `rgba(${tint},.12)`);
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(x - 34, 96); ctx.lineTo(x + 34, 96); ctx.lineTo(x + 118 * this.size, COUNTER_Y); ctx.lineTo(x - 118 * this.size, COUNTER_Y); ctx.closePath(); ctx.fill();
  }

  /** Where a customer's order number is, or the sign that they want to order. */
  private tag(o: Order, x: number): Rect {
    const y = this.tagY(o);
    if (o.stage === 'queue') return { x: x - 36, y: y - 27, w: 72, h: 66 };
    const w = orderOf(o).length > 1 ? 96 : 60;
    return { x: x - w / 2, y: y - 9, w, h: 40 };
  }
  private tagY(o: Order): number { return Math.max(108, COUNTER_Y - (heightOf(o.who.look) + 8) * this.size - 30); }

  private label(ctx: Ctx, o: Order): void {
    const x = this.spots.get(o.id);
    if (x === undefined) return;
    const waiting = o.stage === 'queue';
    const y = this.tagY(o);
    if (waiting) {
      const pulse = this.app.fx.calm ? 0 : Math.sin(this.app.clock * 6) * 2.5;
      const cy = y + 2 - pulse;
      ctx.beginPath(); ctx.moveTo(x - 10, cy + 20); ctx.lineTo(x + 10, cy + 20); ctx.lineTo(x, cy + 34); ctx.closePath();
      ctx.fillStyle = INK; ctx.fill();
      box(ctx, { x: x - 32, y: cy - 24, w: 64, h: 48 }, 16, AMBER, INK, 3);
      drawPicture(ctx, 'order', x, cy + 1, 0.85);
    } else if (o !== this.talking) {
      const all = orderOf(o);
      const on = !!this.app.active && all.includes(this.app.active);
      const w = all.length > 1 ? 90 : 54;
      box(ctx, { x: x - w / 2, y: y - 6, w, h: 34 }, 11, on ? AMBER : CREAM, INK, 3);
      text(ctx, all.map((x) => `#${x.id}`).join(' '), x, y + 12, 19, INK, { weight: 700 });
    }
    const patience = this.app.shift.patience(o);
    const left = (patience ?? 0) / 100;
    const by = COUNTER_Y + (patience === null ? 6 : 16);
    ctx.font = '700 17px "IBM Plex Sans KR"';
    if (o.exact) {
      // A gold sign in front of them says who they are.
      const w = Math.max(104, ctx.measureText(o.who.name).width + 50);
      const r = { x: x - w / 2, y: by + 12, w, h: 42 };
      box(ctx, r, 10, o.critic ? '#c3a2ff' : AMBER, INK, 3);
      drawPicture(ctx, o.critic ? 'pen' : 'crown', r.x + 19, r.y + 20, 0.66);
      text(ctx, o.critic ? 'CRITIC' : 'CLOSER', x + 16, r.y + 13, 16, INK, { font: DISPLAY, weight: 400 });
      text(ctx, o.who.name, x + 16, r.y + 30, 15, INK, { weight: 700 });
    } else {
      const plate = ctx.measureText(o.who.name).width + 18;
      box(ctx, { x: x - plate / 2, y: by + 13, w: plate, h: 23 }, 11, 'rgba(20,15,46,.62)');
      text(ctx, o.who.name, x, by + 25, 17, '#fff7e6', { weight: 700 });
    }
    if (patience === null) return;
    box(ctx, { x: x - 45, y: by, w: 90, h: 10 }, 5, INK);
    if (left > 0.02) box(ctx, { x: x - 43, y: by + 2, w: 86 * left, h: 6 }, 3, left > 0.5 ? TEAL : left > 0.2 ? AMBER : mix(PINK, '#ffffff', 0.1));
  }
}
