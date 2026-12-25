import type { App, Station } from '../app';
import { item } from '../data/ingredients';
import type { StepId } from '../data/lessons';
import { HOW } from '../data/lessons';
import { unlockedIn } from '../data/unlocks';
import { canFry, coated, hasFillings, slotsOf } from '../logic/dog';
import type { Dog, Slot } from '../logic/dog';
import type { Order } from '../logic/shift';
import { ease, inside } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { FILL_HL, halfOf, HL, paintFilling, R } from '../render/dog';
import { IN_PILE } from '../render/food';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { Board } from './board';
import { drawOnTable, drawScoop, row, ROWS, standing } from '../render/table';
import { areaAt, AREAS, BINS, drawBinArea, drawEmpty, mapRect, shortName } from './common';
import type { Bin } from './common';

/** The board lies in the middle of the table, and its map hangs on the wall above. */
const CX = 590;
const CY = 410;
const MAP_Y = 98;
export class PrepStation implements Station {
  private board: Board;
  /** A piece of filling in the hand, taken from its pile, or off the skewer if it has a `home`. It is `off` this far from
   *  the pointer. `back` is set while it flies to its pile, once it is let go of anywhere but the skewer. */
  private carry: { id: string; from: Point; at: Point; off: Point; size: number; back: boolean; home: { dog: Dog; slot: Slot } | null } | null = null;
  /** A batter or coating being dragged over from its tin. Its tray is already under the dog. */
  private scoop: { id: string; from: Point; at: Point; again: boolean } | null = null;
  private bins: Bin[] = [];
  private orderId = -1;

  constructor(private app: App) { this.board = new Board(app, CX, CY, 1, 'fry'); }

  get tool(): string | null { return this.board.tool; }

  private get dog() {
    const o = this.app.active;
    return o && o.stage === 'prep' ? o.dog : null;
  }

  enter(): void {
    this.board.reset();
    this.carry = this.scoop = null;
    const { rank } = this.app.shift.save;
    const batters = unlockedIn(rank, 'batter');
    const coatings = unlockedIn(rank, 'coating').filter((id) => id !== 'plain');
    this.bins = [...row({ ...ROWS.back, most: 156 }, unlockedIn(rank, 'filling')), ...row({ ...ROWS.front, most: 112 }, [...batters, ...coatings], batters.length, 14)];
  }

  private sync(): void {
    const id = this.app.active?.id ?? -1;
    if (id !== this.orderId) { this.orderId = id; this.board.reset(); this.scoop = null; }
  }

  down(p: Point): void {
    this.sync();
    const { dog } = this;
    const hit = this.bins.find((b) => inside(p, b.r, 3));
    if (hit && !dog) { this.app.toast('Pick an order that is at Prep first'); return; }
    if (!dog) return;
    if (hit) {
      if (!this.app.guard({ do: 'pick', id: hit.id })) return;
      const { category } = item(hit.id);
      if (category === 'filling') {
        if (dog.batter) { this.app.toast('Already battered. Bin it to change the filling'); this.app.sound.no(); return; }
        this.board.tool = null;
        this.carry = { id: hit.id, from: p, at: p, off: { x: 0, y: 0 }, size: this.app.fx.calm ? 1 : IN_PILE, back: false, home: null };
        this.app.sound.tap();
        return;
      }
      if (!hasFillings(dog)) { this.app.toast(dog.xl ? 'An XL dog needs three fillings first' : 'Fill both halves of the skewer first'); this.app.sound.no(); return; }
      if (category === 'coating' && !dog.batter) { this.app.toast('Batter first, or the coating won’t stick'); this.app.sound.no(); return; }
      const slot = category as 'batter' | 'coating';
      if (dog[slot] && dog[slot] !== hit.id) { this.app.toast(`Already has ${item(dog[slot]!).name.toLowerCase()}. Bin it to change`); this.app.sound.no(); return; }
      if (category === 'batter' && dog.coating) { this.app.toast('The coating is already on'); this.app.sound.no(); return; }
      // A tap lays its tray out. It can also be dragged to the dog, and goes straight on.
      const again = this.board.tool === hit.id;
      if (!again) this.board.lay(hit.id);
      this.scoop = { id: hit.id, from: p, at: p, again };
      return;
    }
    if (this.lift(p, dog)) return;
    this.board.down(p, dog);
  }

  /** The half of the skewer, or the third of an XL one, at a point along it. */
  private slotAt(p: Point, dog: Dog): Slot {
    const slots = slotsOf(dog);
    const half = halfOf(dog);
    return slots[Math.min(slots.length - 1, Math.max(0, Math.floor(((p.x - CX + half) / (half * 2)) * slots.length)))];
  }

  /** Takes a filling off the skewer, which can be done until the batter goes on. The stick still lifts the whole dog. */
  private lift(p: Point, dog: Dog): boolean {
    if (dog.batter || this.board.tool || Math.abs(p.x - CX) > halfOf(dog) || Math.abs(p.y - CY) > R + 6) return false;
    const slot = this.slotAt(p, dog);
    const id = dog[slot];
    if (!id) return false;
    const slots = slotsOf(dog);
    const half = halfOf(dog);
    const mid = { x: CX - half + ((slots.indexOf(slot) + 0.5) * half * 2) / slots.length, y: CY };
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
    const { carry, dog, scoop } = this;
    this.scoop = null;
    if (scoop?.again && Math.hypot(p.x - scoop.from.x, p.y - scoop.from.y) < 14) this.app.toast('That is already under the dog');
    const area = this.board.up(p);
    if (area && dog) { this.app.drop(this.app.active!, area); return; }
    if (!carry || carry.back) return;
    this.carry = null;
    const tapped = Math.hypot(p.x - carry.from.x, p.y - carry.from.y) < 14;
    const { home } = carry;
    if (home) {
      this.app.trash.hover = false;
      // Way off the stage means the drag was cut short, such as by pausing.
      if (tapped || p.x < -100 || home.dog !== dog) {
        home.dog[home.slot] = carry.id;
        if (tapped) this.app.toast('Drag it back to its pile to take it off');
        return;
      }
      if (areaAt(p) === 'trash') { this.app.trash.toss(carry.id); return; }
    }
    if (!dog) return;
    const half = halfOf(dog);
    // The fillings are close behind the board, so it takes a real move to count.
    const overDog = Math.abs(p.x - CX) < half + 60 && p.y > CY - 82 && p.y < CY + 110;
    const slot = overDog && !tapped ? this.slotAt(p, dog) : null;
    if (slot) {
      if (slot !== home?.slot && !this.app.guard({ do: 'slot', slot })) { if (home) dog[home.slot] = carry.id; else this.putBack(carry); return; }
      // One moved along the skewer changes places with whatever was there.
      if (home) dog[home.slot] = dog[slot];
      dog[slot] = carry.id;
      this.app.sound.pop();
    } else if (tapped) this.app.toast('Drag it onto the skewer');
    else {
      this.putBack(carry);
      if (home) this.app.sound.pop();
    }
  }

  private putBack(carry: NonNullable<PrepStation['carry']>): void {
    if (this.app.fx.calm || carry.at.x < -100) return;
    const pile = this.bins.find((b) => b.id === carry.id);
    this.carry = { ...carry, from: carry.home && pile ? standing(carry.id, pile.r) : carry.from, back: true };
  }

  update(dt: number): void {
    this.sync();
    this.board.update(dt, this.dog);
    const { carry } = this;
    if (!carry) return;
    if (carry.home && !carry.back && areaAt({ x: carry.at.x - carry.off.x, y: carry.at.y - carry.off.y }) === 'trash') this.app.trash.hover = true;
    // Pieces grow to full size as they come off the pile.
    if (!this.app.fx.calm) carry.size = ease(carry.size, carry.back ? IN_PILE : 1, dt, 14);
    if (!carry.back) return;
    carry.at = { x: ease(carry.at.x, carry.from.x, dt, 14), y: ease(carry.at.y, carry.from.y, dt, 14) };
    if (Math.hypot(carry.at.x - carry.from.x, carry.at.y - carry.from.y) < 6) this.carry = null;
  }

  hint(): string | null {
    const { tool } = this.board;
    if (!this.dog) return null;
    if (this.ready) return 'Drag the dog by its stick to the tray under the ticket.';
    if (!tool) return null;
    return item(tool).category === 'batter'
      ? HOW.swirl
      : HOW.rub;
  }

  prompt(): Cue | null { return this.dog && this.board.prompt(); }

  cue(step: StepId, o: Order): Cue | null {
    const { cx, cy } = this.board;
    const bin = (id: string) => this.bins.find((b) => b.id === id)!.r;
    const map = [mapRect(cx, MAP_Y)];
    const t = o.ticket;
    switch (step) {
      case 'top': return { kind: 'drag', from: middle(bin(t.top)), to: { x: cx - HL / 2, y: cy }, rings: [bin(t.top)] };
      case 'bottom': return { kind: 'drag', from: middle(bin(t.bottom)), to: { x: cx + HL / 2, y: cy }, rings: [bin(t.bottom)] };
      case 'batter': return { kind: 'tap', at: middle(bin(t.batter)), rings: [bin(t.batter)] };
      case 'coating': return { kind: 'tap', at: middle(bin(t.coating)), rings: [bin(t.coating)] };
      case 'swirl': return { kind: 'swirl', at: { x: cx, y: cy }, rings: map };
      case 'roll': return { kind: 'rub', at: { x: cx, y: cy }, rings: map };
      case 'send': return { kind: 'drag', from: middle(this.board.stick), to: middle(AREAS.on), rings: [AREAS.on] };
      default: return null;
    }
  }

  /** Everything the ticket asks of this station is on. */
  private get ready(): boolean {
    const { dog } = this;
    if (!dog || this.app.locked || !canFry(dog)) return false;
    return this.app.active!.ticket.coating === 'plain' || (!!dog.coating && coated(dog, dog.coating));
  }

  draw(ctx: Ctx, scale: number): void {
    backdrop(ctx, 'table', scale);
    for (const { id, r } of this.bins) drawOnTable(ctx, id, shortName(id), r, this.board.tool === id || (this.carry?.id === id && !this.carry.back), this.carry?.id === id && !this.carry.home);
    const { dog } = this;
    if (dog) {
      this.board.draw(ctx, dog, { slots: true, ready: this.ready, can: !this.app.locked && canFry(dog), loose: !!this.carry?.home && !this.carry.back });
      this.board.drawMap(ctx, dog, MAP_Y);
      this.board.drawTool(ctx);
    } else {
      drawEmpty(ctx, this.app.active, this.board.cx, this.board.cy);
      drawBinArea(ctx, this.app, BINS.table, false);
    }
    const { scoop } = this;
    if (scoop && Math.hypot(scoop.at.x - scoop.from.x, scoop.at.y - scoop.from.y) > 14) drawScoop(ctx, scoop.id, scoop.at.x, scoop.at.y);
    if (this.carry) {
      const { id, at, home } = this.carry;
      const size = this.carry.size * (home ? this.app.trash.fit : 1);
      ctx.save();
      ctx.translate(at.x, at.y); ctx.scale(size, size);
      paintFilling(ctx, id, -FILL_HL, FILL_HL);
      ctx.restore();
    }
  }

  drawHeld(ctx: Ctx): void { if (this.dog) this.board.drawHeld(ctx, this.dog); }
}
