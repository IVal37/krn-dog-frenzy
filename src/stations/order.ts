import type { App, Station } from '../app';
import type { StepId } from '../data/lessons';
import { Chatter, verdict } from '../logic/chatter';
import type { Saying } from '../logic/chatter';
import { eatTime, isLead, leadOf, orderOf, verdictOf } from '../logic/shift';
import type { Order, Shift } from '../logic/shift';
import { drinkLines } from '../data/drinks';
import { fillingsOn } from '../logic/tickets';
import { at } from '../render/art';
import { AMBER, box, clamp, CREAM, DISPLAY, ease, ellipse, INK, inside, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { BALANCE } from '../data/balance';
import { drawBubble, placeBubble, rowsOf } from '../render/bubble';
import { drawCustomer, heightOf, voiceOf } from '../render/customer';
import type { Mood } from '../render/customer';
import { drawMade } from '../render/drinks';
import type { Made } from '../render/drinks';
import { drawIcon } from '../render/food';
import { drawCarrier } from '../render/drops';
import type { Landing } from '../render/drops';
import { drawPicture, drawSymbol } from '../render/icons';
import type { Cue } from '../render/pointers';
import { drawUmbrella, festivalBehind, festivalCounter } from '../render/festival';
import { streetAir } from '../render/room';
import { backdrop, COUNTER_Y, roomNow } from '../render/scene';
import { bitesBy, chewing, drawHeld, drawTin, drawToss, mouthOf, TOSS } from '../render/eating';
import type { Grip } from '../render/eating';
import { drawReceipt } from '../render/receipt';
import { drawLevels } from './common';
import { Caller, PUT_DOWN } from './caller';
import { drawNapkin } from './napkin';
import { customer } from '../data/customers';
import { CAPTIONS, PARTS, REVIEW, STRANGER, USUAL } from '../data/stories';
import type { KeepsakeId } from '../data/stories';
import type { CutsceneId } from '../data/cutscenes';
import { hummer, playsTonight, teaTonight } from '../logic/tale';
import { bandAcross, clue, fiveStars, instrument, signatures, teaLady, tornPhoto, wholePhoto } from '../render/tales';
import { drawKeepsake, drawNote } from '../render/keepsake';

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

/** Seconds that something takes to go from the counter to whoever is given it. */
const GIVE = 0.4;
const SIGN = 0.7;
/** What to do with something that has been picked up. */

/** What stands on the counter: a dog on its plate, or a finished drink. */
interface Placed { o: Order; drink: Made | null; at: Point }

/** Where a photo of the thief goes to be looked at properly, over the strip that it came from. */
const LARGE: Rect = { x: 362, y: 134, w: 452, h: 384 };

export class OrderStation implements Station {
  private spots = new Map<number, number>();
  private size = 1;
  /** How much of the counter each customer has to themselves. */
  private room = 178;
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
  /** Seconds until the stranger is silent again, out loud. */
  private dots = 0;
  /** Whoever was last giving their order, and how much longer than usual each customer stays to say something. */
  private ordering: Order | null = null;
  private extra = new Map<number, number>();
  /** Where the line being said is shown, next to whoever says it. */
  private bubble: { of: string; rows: string[]; dx: number; y: number; w: number; h: number } | null = null;

  /** Who hums as they wait, since a story that is over, and whether they have been heard tonight. */
  private hums: string | null = null;
  private hummed = false;
  /** The player has yet to be told that the thief has been. */
  private missed = false;
  /** Whoever is there before the stall opens. */
  private caller: Caller | null = null;
  /** Seconds until somebody who has a scene of their own turns up. */
  private arrives = 0;
  /** What a story has left on the counter, where each thing is now, and the one the player has picked up to look at. */
  private kept = new Map<KeepsakeId, Point>();
  private lifted: KeepsakeId | null = null;
  /** Photos of the thief: the one that the mouse is over, one that was tapped and stays up, and one that was just put away while the mouse is still over it. */
  private over: number | null = null;
  private pinned: number | null = null;
  private away: number | null = null;
  /** Something on its way to a customer. */
  /** Whoever has something to tell, and how long until they do. */
  private telling: { o: Order; in: number } | null = null;
  private given: { id: KeepsakeId; o: Order; from: Point; t: number; scene?: CutsceneId; blamed?: boolean } | null = null;
  /** Somebody's name, on its way to the petition, and how many are on it already. */
  private signing: { o: Order; t: number } | null = null;
  private names = 0;
  /** Seconds that the pointing hand has been showing that these can be picked up. */
  private hinted = 0;

  constructor(private app: App) {}

  enter(): void { this.chatter?.again(); this.lifted = this.pinned = this.over = null; }

  // What a story leaves on the counter

  private get items(): KeepsakeId[] { return this.app.shift.tale?.items ?? []; }
  private keepAt(i: number): Point { return { x: 846 - i * 104, y: 586 }; }
  /** How much of the right end of the counter it takes up. */
  private get taken(): number { return this.items.length * 104; }

  /** Picks something up, puts it down again, or gives it to whoever was tapped. */
  private keepsake(p: Point): boolean {
    if (this.lookCloser(p)) return true;
    const hit = this.items.find((id) => { const at = this.kept.get(id); return at && Math.abs(p.x - at.x) < 50 && Math.abs(p.y - at.y) < 48; });
    const { lifted, app } = this;
    if (hit) {
      if (hit === lifted) { this.lifted = null; app.sound.tap(); } else this.pickUp(hit);
      return true;
    }
    if (!lifted) return false;
    this.lifted = null;
    const o = this.at(p);
    if (!o) return false;
    const { took, lines, scene, joined, blamed } = app.shift.tale!.give(lifted, o);
    if (took) {
      this.given = { id: lifted, o, from: this.kept.get(lifted)!, t: 0, scene, blamed };
      this.kept.delete(lifted);
      app.sound.pop();
    } else if (joined) { app.sound.cash(); app.fx.burst(this.spots.get(o.id) ?? 0, 400, 14); } else app.sound.tap();
    if (lines.length && o !== this.talking) this.chatter?.speak(o, lines);
    return true;
  }

  /** Takes something off the counter to look at, or to hold out to somebody. */
  pickUp(id: KeepsakeId): void {
    if (!this.items.includes(id)) return;
    this.lifted = id;
    this.hinted = 99;
    this.app.shift.tale!.look(id);
    this.app.unflag();
    if (id === 'parcel') this.app.sound.boxHum(); else this.app.sound.tap();
  }

  private keep(dt: number): void {
    const { telling } = this;
    if (telling && (telling.in -= dt) <= 0) {
      this.telling = null;
      this.chatter?.hush();
      const { telling: all } = this.app.shift.tale!, id = all.get(telling.o)!;
      all.delete(telling.o);
      this.app.cutscene(id, () => this.app.fx.burst(this.spots.get(telling.o.id) ?? 0, 400, 14));
    }
    const { items, given } = this;
    const { signed } = this.app.shift.tale ?? { signed: [] };
    if (signed.length > this.names) { const o = this.app.shift.orders.find((x) => x.who.id === signed[signed.length - 1]); this.signing = o ? { o, t: 0 } : null; this.names = signed.length; this.app.sound.ticket(); }
    if (this.signing && (this.signing.t += dt) >= SIGN) { const at = this.kept.get('street'); if (at) this.app.fx.burst(at.x, at.y, 12); this.signing = null; }
    items.forEach((id, i) => {
      const to = this.keepAt(i);
      const now = this.kept.get(id) ?? (this.app.fx.calm ? to : PUT_DOWN);
      this.kept.set(id, this.app.fx.calm ? to : { x: ease(now.x, to.x, dt, 7), y: ease(now.y, to.y, dt, 7) });
    });
    // Whatever has been settled since is gone, with a flourish.
    for (const [id, at] of this.kept) if (!items.includes(id)) {
      this.kept.delete(id);
      if (this.lifted === id) this.lifted = null;
      this.app.fx.burst(at.x, at.y, 16);
      this.app.sound.cash();
    }
    if (!given || (given.t += dt) < GIVE) return;
    this.given = null;
    const thanks = () => this.app.fx.burst(this.spots.get(given.o.id) ?? 0, 400, 14);
    if (given.blamed) { this.app.sound.sad(); return; }
    if (given.scene) this.chatter?.hush();
    // His name is up from the moment he has told it.
    if (given.scene === 'napkin') this.app.shift.tale!.introduce(given.o);
    if (given.scene) this.app.cutscene(given.scene, thanks); else thanks();
  }

  /** The pointing hand shows that something new can be picked up, until it has been, or for a little while. */
  prompt(): Cue | null {
    const at = this.items.length && !this.app.calling && this.hinted < 7 ? this.kept.get(this.items[this.items.length - 1]) : null;
    return at ? { kind: 'tap', at } : null;
  }

  private drawKept(ctx: Ctx): void {
    const { clock, fx } = this.app;
    for (const [id, { x, y }] of this.kept) {
      const up = this.lifted === id;
      ellipse(ctx, x, y + 32, up ? 34 : 42, 8, 'rgba(50,15,20,.35)');
      // The parcel shivers now and then, and hums all the time.
      const shiver = id === 'parcel' && !fx.calm && clock % 2.4 < 0.5 ? Math.sin(clock * 60) * 1.6 : 0;
      ctx.save();
      if (up) { ctx.shadowColor = AMBER; ctx.shadowBlur = 26; }
      drawKeepsake(ctx, this.app.shift.tale?.art(id) ?? id, x + shiver, y - (up ? 12 : 0), up ? 1.12 : 1);
      ctx.restore();
      if (id === 'parcel') for (const n of [0, 1]) {
        const k = fx.calm ? 0.4 : (clock * 0.45 + n * 0.5) % 1;
        drawNote(ctx, x - 14 + n * 34 + Math.sin(k * 7 + n) * 5, y - 44 - k * 30, Math.sin(k * Math.PI), n ? PINK : TEAL);
      }
    }
    const { given, signing } = this;
    const pad = this.kept.get('street');
    if (signing && pad) {
      const k = fx.calm ? 1 : clamp(signing.t / SIGN, 0, 1), from = this.spots.get(signing.o.id) ?? 0;
      signatures(ctx, [signing.o.who.id], 1, from + (pad.x - from) * k - 34, 400 + (pad.y - 400) * k - Math.sin(k * Math.PI) * 90, 68);
    }
    if (given) {
      const k = fx.calm ? 1 : clamp(given.t / GIVE, 0, 1);
      const to = this.spots.get(given.o.id) ?? 0;
      drawKeepsake(ctx, given.id, given.from.x + (to - given.from.x) * k, given.from.y + (400 - given.from.y) * k - Math.sin(k * Math.PI) * 60, 1.12 - k * 0.5);
    }
    if (this.lifted) this.look(ctx, this.lifted);
    if (this.enlarged !== null) this.drawLarge(ctx, this.enlarged);
  }

  private panel(id: KeepsakeId, at: Point): Rect { const w = id === 'napkin' ? 420 : 372; return { x: at.x - 72 - w, y: 536, w, h: 112 }; }

  /** The torn photo, and a closer look at that sleeve. */
  private lookHalf(ctx: Ctx, r: Rect, mid: number): void {
    at(ctx, r.x + 84, mid, 2.3, -0.03, () => tornPhoto(ctx));
    ctx.save(); ctx.beginPath(); ctx.arc(r.x + 218, mid, 39, 0, 7); ctx.clip();
    at(ctx, r.x + 200, mid - 26, 6, 0, () => tornPhoto(ctx)); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(r.x + 218, mid, 39, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(r.x + 246, mid + 28); ctx.lineTo(r.x + 262, mid + 41); ctx.lineWidth = 11; ctx.stroke();
    text(ctx, '?', r.x + 318, mid + 2, 70, '#7e3f8f', { font: DISPLAY, weight: 400 });
  }
  /** Both of them, and who they are looking for. */
  private lookWhole(ctx: Ctx, r: Rect, mid: number): void {
    at(ctx, r.x + 96, mid, 2.15, -0.02, () => wholePhoto(ctx, 3));
    drawSymbol(ctx, 'arrow', r.x + 192, mid, 26, INK);
    signatures(ctx, ['halmoni', 'stranger'], 2, r.x + 214, mid, 146);
  }
  private lookLetter(ctx: Ctx, r: Rect, mid: number): void {
    fiveStars(ctx, r.x + r.w / 2, mid - 28, 3.2);
    rowsOf(`“${REVIEW}”`, 2).forEach((row, i) => text(ctx, row, r.x + r.w / 2 - 14, mid + 4 + i * 24, 19, INK, { weight: 700 }));
    text(ctx, 'O.', r.x + r.w - 26, mid + 30, 24, '#3f55c8', { font: DISPLAY, weight: 400 });
  }
  /** Every photo so far, and room for the rest. */
  private lookThief(ctx: Ctx, r: Rect): void {
    const { photos } = this.app.shift.tale!, big = this.enlarged;
    for (const n of [0, 1, 2]) {
      const seen = n < photos, x = r.x + 22 + n * 117, y = r.y + 11;
      if (n === big) box(ctx, { x: x - 9, y: y - 9, w: 110, h: 95 }, 6, AMBER);
      at(ctx, x, y, 0.95, 0, () => clue(ctx, n, seen));
      // It can be looked at more closely.
      if (seen) { ellipse(ctx, x + 85, y + 64, 11.5, 11.5, INK); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x + 83.5, y + 62.5, 4.6, 0, 7); ctx.moveTo(x + 87, y + 66); ctx.lineTo(x + 91, y + 70); ctx.stroke(); }
    }
  }
  /** Which photo is under `p`, if they are out. */
  private photoAt(p: Point): number | null {
    const spot = this.lifted === 'thief' && this.kept.get('thief');
    if (!spot) return null;
    const r = this.panel('thief', spot), n = Math.floor((p.x - r.x - 12) / 117);
    return p.y > r.y && p.y < r.y + r.h - 22 && n >= 0 && n < this.app.shift.tale!.photos && p.x < r.x + 12 + n * 117 + 112 ? n : null;
  }
  /** The one that is shown large. */
  private get enlarged(): number | null { return this.lifted !== 'thief' ? null : this.pinned ?? (this.over === this.away ? null : this.over); }
  /** A tap on a photo keeps it up, and another, or one on the large one, puts it away. */
  private lookCloser(p: Point): boolean {
    const n = this.photoAt(p), up = this.pinned;
    this.pinned = null;
    // A tap on the strip itself, such as on a photo that hasn't been taken yet, doesn't put the jar down.
    if (n === null) { const spot = this.lifted === 'thief' && this.kept.get('thief'); return (up !== null && inside(p, LARGE)) || (!!spot && inside(p, this.panel('thief', spot))); }
    if (n === up) this.away = n; else { this.pinned = n; this.away = null; }
    this.app.sound.tap();
    return true;
  }
  private drawLarge(ctx: Ctx, n: number): void {
    ctx.save(); ctx.shadowColor = 'rgba(8,4,30,.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 12; box(ctx, LARGE, 8, '#fffaf0'); ctx.restore();
    const s = LARGE.w / 106;
    at(ctx, LARGE.x + 5 * s, LARGE.y + 5 * s, s, 0, () => clue(ctx, n, true));
    text(ctx, CAPTIONS[n], LARGE.x + LARGE.w / 2, LARGE.y + 83.6 * s, 27, INK, { font: DISPLAY, weight: 400 });
  }
  /** Who is in the band, and what they are still missing. */
  private lookBand(ctx: Ctx, r: Rect, mid: number): void {
    const { band, sought } = this.app.shift.tale!;
    [{ id: 'guitar' as const, who: ['bex'] }, ...PARTS].forEach(({ id, who }, i) => {
      const x = r.x + 52 + i * 89, found = i ? who.find((w) => band.includes(w)) : 'bex';
      box(ctx, { x: x - 38, y: mid - 41, w: 76, h: 82 }, 12, found ? '#ffd9ea' : '#d9d2c4', INK, 3);
      if (found) { ctx.save(); ctx.beginPath(); ctx.roundRect(x - 36, mid - 39, 72, 78, 10); ctx.clip(); drawCustomer(ctx, customer(found).look, x - 4, mid + 44, 0.32, 'happy'); ctx.restore(); }
      // Not one for tonight.
      const later = !found && id !== 'guitar' && !sought.includes(id);
      ctx.globalAlpha = later ? 0.28 : 1;
      at(ctx, found ? x + 22 : x, found ? mid + 22 : mid, found ? 0.72 : 1.35, 0, () => instrument(ctx, id));
      ctx.globalAlpha = 1;
      if (!found && !later) text(ctx, '?', x + 25, mid - 24, 26, PINK, { font: DISPLAY, weight: 400 });
    });
  }

  /** What there is to see on something once it has been picked up, over the counter beside it. */
  private look(ctx: Ctx, id: KeepsakeId): void {
    const at = this.kept.get(id);
    if (!at) return;
    const r = this.panel(id, at), { w } = r;
    ctx.beginPath(); ctx.moveTo(r.x + w - 4, at.y - 14); ctx.lineTo(r.x + w + 18, at.y); ctx.lineTo(r.x + w - 4, at.y + 14); ctx.closePath();
    ctx.fillStyle = INK; ctx.fill();
    box(ctx, r, 14, id === 'napkin' ? '#fbf6ea' : CREAM, INK, 4);
    // What to do with it goes along the bottom, where it covers nobody's name.
    const h = r.h - 24;
    const mid = r.y + h / 2 + 2;
    if (id === 'napkin') {
      ctx.save(); ctx.beginPath(); ctx.roundRect(r.x + 3, r.y + 3, w - 6, r.h - 6, 11); ctx.clip(); ctx.translate(r.x, r.y);
      drawNapkin(ctx, USUAL, w, h, true);
      ctx.restore();
    } else if (id === 'half') { if (this.app.shift.tale!.joined) this.lookWhole(ctx, r, mid); else this.lookHalf(ctx, r, mid); }
    else if (id === 'street') signatures(ctx, this.app.shift.tale!.signed, BALANCE.stories.names, r.x + 10, mid, w - 20);
    else if (id === 'letter') this.lookLetter(ctx, r, mid);
    else if (id === 'band') this.lookBand(ctx, r, mid);
    else if (id === 'thief') this.lookThief(ctx, r);
    else if (id === 'parcel') {
      text(ctx, 'For the one who’s', r.x + w / 2, mid - 16, 26, INK, { font: DISPLAY, weight: 400 });
      text(ctx, 'always listening', r.x + w / 2, mid + 16, 26, '#c22a6b', { font: DISPLAY, weight: 400 });
    } else {
      ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y + 3, w, h - 3); ctx.clip();
      drawCustomer(ctx, customer('viktor').look, r.x + 66, r.y + h + 1, 0.29, 'calm');
      ctx.restore();
      drawSymbol(ctx, 'arrow', r.x + 130, mid, 28, INK);
      drawPicture(ctx, 'crispy', r.x + 190, mid, 1.15);
      drawSymbol(ctx, 'arrow', r.x + 250, mid, 28, INK);
      text(ctx, '$30', r.x + 312, mid + 2, 40, '#1f8a4c', { font: DISPLAY, weight: 400 });
    }
    box(ctx, { x: r.x + 2, y: r.y + h, w: w - 4, h: 22 }, 0, INK);
    text(ctx, this.app.shift.tale!.task(id), r.x + w / 2, r.y + h + 11, 16, AMBER, { weight: 700 });
  }

  /** Their food is still in the air. */
  private fetching(o: Order): boolean { const { flying } = this.app; return !!flying && leadOf(flying) === o; }

  /** How far through their food a customer is, or null when they aren't eating. */
  private meal(o: Order): number | null {
    return o.stage === 'served' && !o.eaten && !this.fetching(o) ? clamp((this.app.shift.time - o.servedAt) / eatTime(o), 0, 1) : null;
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
    return { x: 862 - this.taken - i * Math.min(62, 190 / Math.max(1, n - 1)), y: 590 };
  }

  private slipNow(o: Order, i: number): Point {
    const to = this.slipPos(i);
    return { x: this.slipX.get(o.id) ?? to.x, y: to.y };
  }
  private tilt(o: Order): number { return ((o.id * 37) % 7 - 3) * 0.035; }

  /** Seconds from being served to walking off. */
  private stay(o: Order): number {
    // Nobody with something to tell leaves before they have.
    const { tale } = this.app.shift;
    if (tale?.telling.has(o) || tale?.lingers(o)) return Infinity;
    return eatTime(o) + LINGER + (this.extra.get(leadOf(o).id) ?? 0);
  }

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
      // Two dogs for one customer stand together, with any drink beside them.
      const dogs = orderOf(lead).filter((o) => o.stage === 'ready');
      for (const o of dogs) { list.push({ o, drink: null, at: { x: end + 98, y: 588 } }); end += 205; }
      const { drink } = lead;
      if (!drink || drink.score === null) continue;
      if (!dogs.length) end += 24;
      list.push({ o: lead, drink, at: { x: end + 28, y: 578 } });
      end += 74;
    }
    const most = this.app.receipts.length ? 640 - this.taken : this.taken ? 880 - this.taken : 900;
    const k = Math.min(1, most / Math.max(1, end - 22));
    for (const { at } of list) at.x = 22 + (at.x - 22) * k;
    return list;
  }
  private plateOf(o: Order): Point { return this.placed.find((x) => x.o === o && !x.drink)?.at ?? { x: 120, y: 588 }; }

  standing(o: Order): number | undefined { return this.spots.get(leadOf(o).id); }

  /** On its plate, or straight into the hand of whoever it is for. */
  landing(o: Order): Landing {
    if (o.stage !== 'served') return { at: this.plateOf(o), scale: 1 };
    const x = this.spots.get(leadOf(o).id) ?? 150;
    return { at: { x: x + 20, y: mouthOf(o.who.look, x, this.size).y + 40 }, scale: 0.36 * this.size };
  }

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
    if (this.caller) { this.caller.tap(); return; }
    if (this.keepsake(p)) return;
    // A drink stands in front of its plate, so look there first.
    const hit = this.placed.sort((a, b) => Number(!!b.drink) - Number(!!a.drink))
      .find(({ drink, at }) => Math.abs(p.x - at.x) < (drink ? 30 : 98) && Math.abs(p.y - at.y) < (drink ? 42 : 48));
    if (hit) { this.app.select(hit.o); this.app.waitsFor(hit.o); return; }
    const slip = this.slipAt(p);
    if (slip) { this.app.read(slip.o, slip.at, this.tilt(slip.o)); return; }
    const o = this.at(p);
    if (!o) return;
    if (this.app.shift.take(o)) {
      this.hops.set(o.id, 0);
      this.app.tell(o);
    } else {
      if (o.secret === 'unread') { this.chatter?.hush(); this.chatter?.speak(o, STRANGER.silent); }
      const all = orderOf(o);
      this.app.select(all.find((x) => x === this.app.active) ?? all.find((x) => x.stage !== 'ready') ?? o);
      if (all.some((x) => x.stage === 'ready')) this.app.waitsFor(o);
    }
  }

  move(p: Point): void { this.over = this.photoAt(p); if (this.over !== this.away) this.away = null; }
  up(): void {}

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
      for (const m of [this.spots, this.hops, this.bites, this.slips, this.slipX, this.grips, this.tosses, this.extra, this.kept]) m.clear();
      this.caller = this.lifted = this.given = this.telling = this.signing = null;
      this.names = this.day.tale?.signed.length ?? 0;
      this.missed = !!this.day.tale?.stolen;
      this.hinted = this.dots = 0;
      this.arrives = 0.7;
      this.hums = this.day.tale && hummer(this.day.save);
      this.hummed = false;
      this.ordering = null;
      this.chatter = new Chatter(this.day);
      this.chatter.onSay = ({ by }) => this.app.sound.mumble(voiceOf(by.who.look));
    }
    this.jolt += dt;
    const { tale } = this.app.shift;
    if (this.app.calling && tale?.opening) {
      const { scene } = tale.opening;
      if (scene) {
        if ((this.arrives -= dt) <= 0) this.app.cutscene(scene, () => tale.begin());
        return;
      }
      this.caller ??= new Caller(this.app, tale.opening);
      this.caller.update(dt);
      if (!this.caller.done) return;
      this.caller = null;
      tale.begin();
    }
    if (this.missed && !this.app.calling && this.app.shift.time > 0.8) {
      this.missed = false;
      this.app.sign('Tips are missing from the jar', { picture: 'jar' }, { text: `−$${tale!.stolen}` });
      this.app.sound.no();
    }
    this.keep(dt);
    if (this.items.length) this.hinted += dt;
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
    for (const o of this.app.shift.eating.filter((x) => isLead(x) && !this.fetching(x))) {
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
    this.room = gap;
    this.size = ease(this.size, Math.min(1, gap / 135), dt, 5);
    staying.forEach((o, i) => this.spots.set(o.id, ease(this.spots.get(o.id) ?? 1120, 150 + i * gap, dt, 5)));
    // Nobody talks over an order, or while the tutorial is explaining things.
    const { talking, chatter } = this;
    if (talking) chatter?.again();
    else if (chatter && !this.app.shift.orders.some((o) => o.guided && !o.eaten)) {
      const aside = this.ordering && tale?.ordered(this.ordering);
      if (aside) chatter.speak(this.ordering!, aside); else if (this.ordering && !this.ordering.guided) chatter.ordered(this.ordering);
      for (const o of staying) {
        if (!o.eaten || o.guided || this.extra.has(o.id)) continue;
        // They stay until they have said it.
        const gone = this.app.shift.time - o.servedAt - eatTime(o);
        const news = tale?.after(o);
        const needs = news ? chatter.speak(o, news) : tale?.telling.has(o) ? 0 : chatter.ate(o, verdictOf(o).total);
        this.extra.set(o.id, needs && Math.max(0, gone + needs + 0.4 - LINGER));
        // Then there may be something else that they want to tell you.
        if (tale?.telling.has(o)) this.telling = { o, in: needs || 0.7 };
      }
      // All that he says until he has ordered.
      const him = staying.find((o) => o.stage === 'queue' && tale?.quietly(o) && (this.spots.get(o.id) ?? 1120) < 990);
      if (him && (this.dots -= dt) <= 0 && !chatter.saying) { chatter.speak(him, STRANGER.silent); this.dots = 5; }
      chatter.update(dt, staying.map((o) => (o.stage === 'served' || (this.spots.get(o.id) ?? 1120) > 990 ? null : o)), (o) => this.hidden(o));
    }
    this.ordering = talking;
    if (!this.hummed && staying.some((o) => o.who.id === this.hums && (this.spots.get(o.id) ?? 1120) < 990)) { this.hummed = true; this.app.sound.boxHum(); }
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
    return null;
  }

  draw(ctx: Ctx, scale: number): void {
    const { shift, clock } = this.app;
    backdrop(ctx, 'street', scale);
    if (!this.app.fx.calm) streetAir(ctx, clock, roomNow());
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, 1010, COUNTER_Y); ctx.clip();
    festivalBehind(ctx, shift.festival, this.app.fx.calm ? 3 : clock);
    const voice = shift.tale && playsTonight(shift.save);
    if (voice) bandAcross(ctx, voice, clock, this.app.fx.calm);
    // Behind everybody, by the post.
    if (shift.tale && teaTonight(shift.save)) teaLady(ctx, 936, COUNTER_Y + 4, 0.8, clock, this.app.fx.calm);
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
      if (o.who.id === this.hums && o.stage !== 'served') for (const n of [0, 1]) {
        // Whoever took the box home never stops humming.
        const k = this.app.fx.calm ? 0.4 : (clock * 0.4 + n * 0.5) % 1;
        drawNote(ctx, x + (n ? 58 : -58) * this.size + Math.sin(k * 7 + n) * 5, COUNTER_Y - (110 + k * 44) * this.size, Math.sin(k * Math.PI), n ? PINK : TEAL);
      }
      if (shift.festival === 'rain') drawUmbrella(ctx, x, COUNTER_Y - (heightOf(o.who.look) + 6) * this.size + bob, this.size * 0.95, o.id);
    }
    // Food goes in front of everyone, or the next customer along would hide it.
    for (const o of this.shown()) {
      const x = this.spots.get(o.id);
      if (x === undefined || o.stage !== 'served' || this.tosses.has(o.id) || this.fetching(o)) continue;
      const after = Math.max(0, shift.time - o.servedAt - eatTime(o));
      const { dog, part } = this.course(o);
      this.grips.set(o.id, drawHeld(ctx, o.who.look, dog.dog, x, this.size, part, after, this.app.fx.calm));
    }
    this.caller?.draw(ctx);
    ctx.restore();
    ctx.fillStyle = '#ffd394';
    ctx.fillRect(0, COUNTER_Y, 1010, 5);
    festivalCounter(ctx, shift.festival);
    drawTin(ctx, this.sticks, this.app.fx.calm ? 1 : this.jolt);
    for (const [id, t] of this.tosses) if (t < TOSS) drawToss(ctx, this.grips.get(id)!, t, this.app.fx.calm);

    // A drink stands in front of whoever is having it.
    for (const o of this.shown()) {
      if (o.stage !== 'served' || this.leaving(o) || this.fetching(o)) continue;
      if (o.drink) this.drawDrink(ctx, o.drink, { x: (this.spots.get(o.id) ?? -200) + 34, y: COUNTER_Y + 24 }, 0.95);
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
    for (const { o, drink, at } of placed) {
      if (drink || this.app.flying === o) continue;
      drawCarrier(ctx, 'plate', { at, scale: 1 }, o.dog);
    }
    for (const { drink, at } of placed) if (drink) this.drawDrink(ctx, drink, at, 1.3);
    // Numbers go on last, so nothing hides them. A drink with no plate beside it has its own.
    placed.forEach(({ o, drink, at }, i) => {
      if (!drink) { if (this.app.flying !== o) badge(o, at.x - 84, at.y - 26); } else if (!i || leadOf(placed[i - 1].o) !== o) badge(o, at.x - 30, at.y - 22);
    });
    this.app.receipts.forEach((o, i) => {
      const s = this.slipNow(o, i);
      const t = this.app.fx.calm ? 1 : clamp((this.slips.get(o.id) ?? 0) / 0.35, 0, 1);
      const glow = this.app.fx.calm ? 0.6 : 0.45 + Math.sin(clock * 4 + i) * 0.35;
      drawReceipt(ctx, s.x, s.y - (1 - t) ** 2 * 120, o.id, verdictOf(o).total, { scale: 1 + Math.sin(t * Math.PI) * 0.15, tilt: this.tilt(o), glow });
    });
    this.drawKept(ctx);
    if (this.caller) { this.caller.drawOver(ctx); return; }
    if (!shift.open.length && !shift.eating.length && shift.toCome && !this.app.calling) {
      const dots = this.app.fx.calm ? 3 : Math.floor(clock * 2.5) % 4;
      drawPicture(ctx, 'person', 470, 420, 1);
      for (let i = 0; i < dots; i++) ellipse(ctx, 512 + i * 18, 430, 5, 5, CREAM);
    }
  }

  private drawDrink(ctx: Ctx, drink: Made, { x, y }: Point, scale: number): void {
    ellipse(ctx, x + 2, y + 25 * scale, 21 * scale, 6 * scale, 'rgba(50,15,20,.4)');
    drawMade(ctx, drink, x, y, scale);
  }

  /** What the customer has said so far, one picture per ticket line. */
  private speech(ctx: Ctx, o: Order): void {
    const x = this.spots.get(o.id);
    const { writing, fx } = this.app;
    if (x === undefined || !writing) return;
    if (o.secret) {
      const top = COUNTER_Y - (heightOf(o.who.look) + 8) * this.size;
      const r = { x: clamp(x - 40, 10, 748), y: Math.max(102, top - 70), w: 160, h: 54 };
      drawBubble(ctx, r, x + 11, { x: x + 2, y: r.y + r.h + 20 });
      text(ctx, STRANGER.order, r.x + r.w / 2, r.y + 28, 24, INK, { weight: 700 });
      return;
    }
    // The second of two dogs is said by the same customer.
    const t = writing.o.ticket;
    const all = [...fillingsOn(t), t.batter, t.coating, 'fry', ...t.finish, ...(writing.o.drink ? drinkLines(writing.o.drink.want).map((l) => l.id) : [])];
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
      // In a crowd, long names get shorter, and then smaller, to keep off the ones next to them.
      const most = this.room - 22;
      const name = ctx.measureText(o.who.name).width <= most ? o.who.name : o.who.name.split(' ')[0];
      const wide = ctx.measureText(name).width;
      const k = clamp(most / wide, 0.7, 1);
      const plate = wide * k + 18;
      box(ctx, { x: x - plate / 2, y: by + 13, w: plate, h: 23 }, 11, 'rgba(20,15,46,.62)');
      text(ctx, name, x, by + 25, 17 * k, '#fff7e6', { weight: 700 });
    }
    if (patience === null) return;
    const bar = Math.min(90, this.room - 12);
    box(ctx, { x: x - bar / 2, y: by, w: bar, h: 10 }, 5, INK);
    if (left > 0.02) box(ctx, { x: x - bar / 2 + 2, y: by + 2, w: (bar - 4) * left, h: 6 }, 3, left > 0.5 ? TEAL : left > 0.2 ? AMBER : mix(PINK, '#ffffff', 0.1));
  }
}
