import type { App, Station } from '../app';
import { item } from '../data/ingredients';
import type { Category } from '../data/ingredients';
import type { StepId } from '../data/lessons';
import { sectionOf } from '../data/sections';
import { unlockedIn } from '../data/unlocks';
import { hasFillings, slotsOf } from '../logic/dog';
import type { Dog, Slot } from '../logic/dog';
import type { BoardId } from '../logic/bench';
import type { Order } from '../logic/shift';
import { ease, inside } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { FILL_HL, halfOf, HL, paintFilling, R } from '../render/dog';
import type { Landing } from '../render/drops';
import { IN_PILE } from '../render/food';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { kitchenAir } from '../render/room';
import { backdrop, roomNow } from '../render/scene';
import { Board } from './board';
import { drawMat, drawOnTable, drawScoop, row, ROWS, standing } from '../render/table';
import { areaAt, BINS, drawBinArea, drawEmpty, drawGap, drawWarmer, mapRect, warmAt, warmLanding } from './common';
import type { Bin } from './common';

/** The board lies in the middle of the table, and its map hangs on the wall above. */
const CX = 590;
const CY = 410;
const MAP_Y = 104;
/** How long a filling takes to hop from its pile to the skewer. */
const HOP = 0.2;

/** Things of one kind, on a mat in the colour of their part of the ticket. */
interface Mat { r: Rect; category: Category }

/** Where a dog lies on the board. */
export const ON_BOARD: Landing = { at: { x: CX, y: CY }, scale: 1 };

/**
 * A table with a board on it. There are two: Build, with fillings, batters and coatings for a raw dog, and Finish, with
 * dustings, sauces and toppings for a fried one and a shelf where those wait. They work alike, so what is learnt at one goes for both.
 */
export class TableStation implements Station {
  private board: Board;
  /** A piece of filling in the hand, taken from its pile, or off the skewer if it has a `home`. It is `off` this far from
   *  the pointer. `back` is set while it flies to its pile, once it is let go of anywhere but the skewer. */
  private carry: { id: string; from: Point; at: Point; off: Point; size: number; back: boolean; home: { dog: Dog; slot: Slot } | null } | null = null;
  /** Fillings that were tapped, on their way to the skewer. */
  private hops: { id: string; dog: Dog; slot: Slot; from: Point; t: number }[] = [];
  /** A batter or coating being dragged over from its tin. Its tray is already under the dog. */
  private scoop: { id: string; from: Point; at: Point } | null = null;
  private bins: Bin[] = [];
  private mats: Mat[] = [];
  /** The order the table is laid for. */
  private laid = '';

  constructor(private app: App, private at: BoardId) { this.board = new Board(app, CX, CY, 1); }

  get tool(): string | null { return this.board.tool; }

  private get order(): Order | null {
    const { active: o, bench, flying } = this.app;
    // The table stays as it is until a finished dog has left.
    return o && (bench.held(this.at) === o || (this.fried && flying === o && o.stage === 'ready')) ? o : null;
  }
  private get dog(): Dog | null { return this.order?.dog ?? null; }
  /** Fried dogs are waiting, and it is up to the player which one comes onto the board. */
  private get choosing(): boolean { return this.fried && !this.order && this.app.bench.rack.length > 0; }
  /** The dogs here have been fried. */
  private get fried(): boolean { return this.at === 'finish'; }

  enter(): void {
    this.laid = '';
    this.sync();
  }

  /** Clears up and lays the table again when another dog comes onto the board. */
  private sync(): void {
    const o = this.order;
    const now = String(o?.id);
    if (now === this.laid) return;
    this.settle();
    this.laid = now;
    this.board.reset();
    this.carry = this.scoop = null;
    const { rank } = this.app.shift.save;
    const lay = (where: Rect & { most: number }, kinds: Category[]) => {
      const groups = kinds.map((c) => ({ category: c, ids: unlockedIn(rank, c).filter((id) => id !== 'plain') })).filter((g) => g.ids.length);
      const bins = row(where, groups.map((g) => g.ids), 24);
      this.bins.push(...bins.flat());
      groups.forEach(({ category }, i) => {
        const a = bins[i][0].r, b = bins[i][bins[i].length - 1].r;
        this.mats.push({ category, r: { x: a.x - 5, y: a.y + 2, w: b.x + b.w - a.x + 10, h: a.h } });
      });
    };
    this.bins = [];
    this.mats = [];
    if (this.fried) {
      lay({ ...ROWS.back, most: 112 }, ['dusting', 'topping']);
      lay({ ...ROWS.front, most: 112 }, ['sauce']);
    } else {
      lay({ ...ROWS.back, most: 152 }, ['filling']);
      lay({ ...ROWS.front, most: 112 }, ['batter', 'coating']);
    }
  }

  /** Shows what has to go on first. */
  private need(id: string): void { this.app.sign(`${item(id).name} first`, { item: id }); this.app.refuse(); }

  down(p: Point): void {
    this.sync();
    if (this.app.flying) return;
    this.settle();
    const { dog, board, app } = this;
    const waiting = this.fried ? warmAt(app, p) : undefined;
    if (waiting) {
      const from = warmLanding(app, waiting);
      if (!app.bench.put(waiting)) app.refuse(); else { app.select(waiting); app.sound.pop(); this.sync(); if (from) app.fly(waiting, 'none', from); }
      return;
    }
    const hit = this.bins.find((b) => inside(p, b.r, 3));
    if (!dog) { if (hit) app.refuse(); return; }
    if (hit) { this.pick(hit, p, dog); return; }
    if (this.lift(p, dog)) return;
    board.down(p, dog);
  }

  private pick({ id, r }: Bin, p: Point, dog: Dog): void {
    const { app, board } = this;
    if (!app.guard({ do: 'pick', id })) return;
    const { category } = item(id);
    if (category === 'filling') {
      if (dog.batter) { app.refuse(); return; }
      board.putAway();
      board.tool = null;
      this.carry = { id, from: p, at: p, off: { x: 0, y: 0 }, size: app.fx.calm ? 1 : IN_PILE, back: false, home: null };
      app.sound.tap();
      return;
    }
    if (category === 'sauce' || category === 'topping') {
      // Tapping the empty place of the one that is out puts it back.
      if (board.tool === id) board.putAway(); else board.grab(id, p, standing(id, r));
      return;
    }
    if (category === 'dusting') { if (board.tool !== id) board.lay(id); return; }
    const { ticket } = this.order!;
    if (!hasFillings(dog)) { this.need(dog.top ? ticket.bottom : ticket.top); return; }
    if (category === 'coating' && !dog.batter) { this.need(ticket.batter); return; }
    const slot = category as 'batter' | 'coating';
    if ((dog[slot] && dog[slot] !== id) || (category === 'batter' && dog.coating)) { app.refuse(); return; }
    // A tap lays its tray out. It can also be dragged to the dog, and goes straight on.
    if (board.tool !== id) board.lay(id);
    this.scoop = { id, from: p, at: p };
  }

  /** The half of the skewer, or the third of an XL one, at a point along it. */
  private slotAt(p: Point, dog: Dog): Slot {
    const slots = slotsOf(dog);
    const half = halfOf(dog);
    return slots[Math.min(slots.length - 1, Math.max(0, Math.floor(((p.x - CX + half) / (half * 2)) * slots.length)))];
  }
  private middleOf(slot: Slot, dog: Dog): Point {
    const slots = slotsOf(dog);
    const half = halfOf(dog);
    return { x: CX - half + ((slots.indexOf(slot) + 0.5) * half * 2) / slots.length, y: CY };
  }

  /** Takes a filling off the skewer, which can be done until the batter goes on. The stick still lifts the whole dog. */
  private lift(p: Point, dog: Dog): boolean {
    if (this.fried || dog.batter || this.board.tool || Math.abs(p.x - CX) > halfOf(dog) || Math.abs(p.y - CY) > R + 6) return false;
    const slot = this.slotAt(p, dog);
    const id = dog[slot];
    if (!id) return false;
    const mid = this.middleOf(slot, dog);
    dog[slot] = null;
    this.carry = { id, from: p, at: mid, off: { x: mid.x - p.x, y: mid.y - p.y }, size: 1, back: false, home: { dog, slot } };
    this.app.sound.tap();
    return true;
  }

  move(p: Point): void {
    const { carry } = this;
    if (carry && !carry.back) {
      carry.at = { x: p.x + carry.off.x, y: p.y + carry.off.y };
      return;
    }
    const { dog, scoop } = this;
    if (!dog) return;
    if (scoop) {
      scoop.at = p;
      if (this.board.join(p, dog)) this.scoop = null;
      return;
    }
    this.board.move(p, dog);
  }

  up(p: Point): void {
    const { carry, dog } = this;
    this.scoop = null;
    const area = this.board.up(p);
    if (area && dog) { this.app.drop(this.app.active!, area); return; }
    if (!carry || carry.back) return;
    this.carry = null;
    const tapped = Math.hypot(p.x - carry.from.x, p.y - carry.from.y) < 14;
    const { home } = carry;
    if (home) {
      this.app.trash.hover = false;
      // Way off the stage means the drag was cut short, such as by pausing.
      if (p.x < -100 || home.dog !== dog) { home.dog[home.slot] = carry.id; return; }
      if (tapped) { this.putBack(carry); this.app.sound.pop(); return; }
      if (areaAt(p) === 'trash') { this.app.trash.toss(carry.id); return; }
    }
    if (!dog || p.x < -100) return;
    if (tapped) { this.add(carry.id, dog); return; }
    const half = halfOf(dog);
    // The fillings are close behind the board, so it takes a real move to count.
    const overDog = Math.abs(p.x - CX) < half + 60 && p.y > CY - 82 && p.y < CY + 110;
    if (overDog) {
      const slot = this.slotAt(p, dog);
      if (slot !== home?.slot && !this.app.guard({ do: 'slot', slot })) { if (home) dog[home.slot] = carry.id; else this.putBack(carry); return; }
      // One moved along the skewer changes places with whatever was there.
      if (home) dog[home.slot] = dog[slot];
      dog[slot] = carry.id;
      this.app.sound.pop();
    } else {
      this.putBack(carry);
      if (home) this.app.sound.pop();
    }
  }

  /** A filling that was tapped hops onto the first free part of the skewer. */
  private add(id: string, dog: Dog): void {
    const slot = slotsOf(dog).find((s) => !dog[s]);
    if (!slot) { this.app.refuse(); return; }
    const pile = this.bins.find((b) => b.id === id)!;
    this.hops.push({ id, dog, slot, from: standing(id, pile.r), t: 0 });
    if (this.app.fx.calm) this.settle();
  }

  /** Lands every filling that is in the air. */
  private settle(): void {
    for (const { id, dog, slot } of this.hops) { dog[slot] ??= id; this.app.sound.pop(); }
    this.hops = [];
  }

  private putBack(carry: NonNullable<TableStation['carry']>): void {
    if (this.app.fx.calm || carry.at.x < -100) return;
    const pile = this.bins.find((b) => b.id === carry.id);
    this.carry = { ...carry, from: carry.home && pile ? standing(carry.id, pile.r) : carry.from, back: true };
  }

  /** Where things of one kind lie on the table. */
  matOf(category: Category): Rect | null { return this.mats.find((m) => m.category === category)?.r ?? null; }

  landing(o: Order): Landing | null {
    return this.app.bench.held(this.at) === o ? { at: { x: CX, y: CY }, scale: 1 } : warmLanding(this.app, o);
  }

  update(dt: number): void {
    this.sync();
    this.board.update(dt, this.dog);
    for (const h of this.hops) h.t += dt;
    if (this.hops.some((h) => h.t >= HOP)) this.settle();
    const { carry } = this;
    if (!carry) return;
    if (carry.home && !carry.back && areaAt({ x: carry.at.x - carry.off.x, y: carry.at.y - carry.off.y }) === 'trash') this.app.trash.hover = true;
    // Pieces grow to full size as they come off the pile.
    if (!this.app.fx.calm) carry.size = ease(carry.size, carry.back ? IN_PILE : 1, dt, 14);
    if (!carry.back) return;
    carry.at = { x: ease(carry.at.x, carry.from.x, dt, 14), y: ease(carry.at.y, carry.from.y, dt, 14) };
    if (Math.hypot(carry.at.x - carry.from.x, carry.at.y - carry.from.y) < 6) this.carry = null;
  }

  /** Points at the shelf while a dog has to be picked from it. */
  private get pickOne(): Cue | null {
    const { bench } = this.app;
    const first = this.choosing && warmLanding(this.app, bench.rack.reduce((a, b) => (b.id < a.id ? b : a)));
    return first ? { kind: 'tap', at: first.at } : null;
  }

  prompt(): Cue | null { return this.dog ? this.board.prompt() : this.pickOne; }

  cue(step: StepId, o: Order): Cue | null {
    const map = [mapRect(CX, MAP_Y)];
    const t = o.ticket;
    const tap = (id: string): Cue | null => { const b = this.bins.find((x) => x.id === id); return b ? { kind: 'tap', at: middle(b.r), rings: [b.r] } : null; };
    switch (step) {
      case 'top': return tap(t.top);
      case 'bottom': return tap(t.bottom);
      case 'batter': return tap(t.batter);
      case 'coating': return tap(t.coating);
      case 'board': return this.pickOne;
      case 'sauce': return tap(t.finish[0]);
      case 'swirl': return { kind: 'swirl', at: { x: CX, y: CY }, rings: map };
      case 'roll': return { kind: 'rub', at: { x: CX, y: CY }, rings: map };
      case 'drizzle': return { kind: 'line', from: { x: CX - HL, y: CY }, to: { x: CX + HL, y: CY }, rings: map };
      default: return null;
    }
  }

  draw(ctx: Ctx, scale: number): void {
    // Another ticket may have been picked since the last update.
    this.sync();
    backdrop(ctx, 'table', scale);
    if (!this.app.fx.calm) kitchenAir(ctx, this.app.clock, roomNow());
    for (const { r, category } of this.mats) drawMat(ctx, r, sectionOf(category));
    const { carry } = this;
    for (const { id, r } of this.bins) drawOnTable(ctx, id, r, this.board.tool === id || (carry?.id === id && !carry.back), (carry?.id === id && !carry.home) || this.board.out(id));
    const { dog } = this;
    if (this.fried) drawWarmer(ctx, this.app, this.choosing);
    ctx.save();
    ctx.translate(this.app.sway, 0);
    if (dog && this.app.flying === this.order) { this.board.drawBare(ctx, dog); drawBinArea(ctx, this.app, BINS.table, false); } else if (dog) {
      this.board.draw(ctx, dog, { slots: !this.fried, loose: !!carry?.home && !carry.back });
      this.board.drawMap(ctx, dog, MAP_Y);
      this.board.drawTool(ctx);
    } else {
      this.board.drawBare(ctx);
      if (this.choosing) drawGap(ctx, CX, CY); else drawEmpty(ctx, this.app.active, CX, CY);
      drawBinArea(ctx, this.app, BINS.table, false);
    }
    ctx.restore();
    const { scoop } = this;
    if (scoop && Math.hypot(scoop.at.x - scoop.from.x, scoop.at.y - scoop.from.y) > 14) drawScoop(ctx, scoop.id, scoop.at.x, scoop.at.y);
    const piece = (id: string, x: number, y: number, size: number) => {
      ctx.save();
      ctx.translate(x, y); ctx.scale(size, size);
      paintFilling(ctx, id, -FILL_HL, FILL_HL);
      ctx.restore();
    };
    for (const { id, dog: on, slot, from, t } of this.hops) {
      const to = this.middleOf(slot, on);
      const k = Math.min(1, t / HOP);
      piece(id, from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 46, IN_PILE + (1 - IN_PILE) * k);
    }
    if (carry) piece(carry.id, carry.at.x, carry.at.y, carry.size * (carry.home ? this.app.trash.fit : 1));
  }

  drawHeld(ctx: Ctx): void { if (this.dog) this.board.drawHeld(ctx, this.dog); }
}
