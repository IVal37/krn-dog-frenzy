import type { App, Station } from '../app';
import { item } from '../data/ingredients';
import { HOW } from '../data/lessons';
import type { StepId } from '../data/lessons';
import { unlockedIn } from '../data/unlocks';
import { coated } from '../logic/dog';
import { begun, FINISH_THIS } from '../logic/bench';
import type { Order } from '../logic/shift';
import { box, ease, INK, inside, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { drawDog, roomFor } from '../render/dog';
import { seat } from '../render/drops';
import type { Landing } from '../render/drops';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { drawOnTable, row, ROWS, standing } from '../render/table';
import { Board } from './board';
import { areaAt, AREAS, BINS, DONE, doneAt, doneLanding, drawAreas, drawBinArea, drawDone, drawEmpty, LEAVES, mapRect, shortName, SPOT } from './common';
import type { Bin } from './common';

const RACK = DONE.finish;
/** The board lies in the middle of the table, and its map hangs on the wall above. */
const CX = 590;
const CY = 410;
const MAP_Y = 98;
const SCALE = 0.96;
/** Size of a dog in the hand. */
const IN_HAND = 0.5;
/** Letting go of a dog anywhere around here puts it on the board. */
const NEAR: Rect = { x: 330, y: 310, w: 560, h: 200 };

export class FinishStation implements Station {
  private board: Board;
  private bins: Bin[] = [];
  private orderId = -1;
  /** A dog under the pointer, on its way between the rack and the board. It is lifted once `moved`; until then letting go is a tap.
   *  `off` is set for one lifted off the board, which may also go straight to the plate. */
  private carry: { o: Order; from: Point; at: Point; moved: boolean; off: boolean; pos: Point; size: number } | null = null;

  constructor(private app: App) { this.board = new Board(app, CX, CY, SCALE, 'serve'); }

  get tool(): string | null { return this.board.tool; }

  /** The dog on the board. The rack is up while there is none. */
  private get dog() {
    const o = this.app.bench.held('finish');
    return o && o === this.app.active ? o.dog : null;
  }

  enter(): void {
    this.board.reset();
    this.carry = null;
    const { rank } = this.app.shift.save;
    // Tins of dusting and shakers of topping stand along the back, and bottles of sauce along the front.
    const dustings = unlockedIn(rank, 'dusting');
    this.bins = [...row({ ...ROWS.back, most: 112 }, [...dustings, ...unlockedIn(rank, 'topping')], dustings.length, dustings.length ? 12 : 0), ...row({ ...ROWS.front, most: 112 }, unlockedIn(rank, 'sauce'))];
  }

  private sync(): void {
    const id = this.app.active?.id ?? -1;
    if (id !== this.orderId) { this.orderId = id; this.board.reset(); }
  }

  down(p: Point): void {
    this.sync();
    if (this.app.flying) return;
    const { dog } = this;
    const { bench } = this.app;
    if (!dog) {
      const o = bench.open ? doneAt(this.app, RACK, p) : undefined;
      if (o) {
        this.app.select(o);
        this.app.sound.tap();
        this.carry = { o, from: p, at: p, moved: false, off: false, pos: p, size: IN_HAND };
      } else if (this.shelf.some((b) => inside(p, b.r, 3))) this.app.toast(bench.toServe ? `Serve #${bench.toServe.id} first` : 'Drag a dog onto the board first');
      return;
    }
    const hit = this.bins.find((b) => inside(p, b.r, 3));
    if (hit) {
      if (!this.app.guard({ do: 'pick', id: hit.id })) return;
      if (item(hit.id).category === 'dusting') {
        if (this.board.tool === hit.id) this.app.toast('That is already under the dog');
        else this.board.lay(hit.id);
        return;
      }
      // Tapping the empty place of one that is floating puts it back.
      if (this.board.tool === hit.id) this.board.putAway(); else this.board.grab(hit.id, p, standing(hit.id, hit.r));
      return;
    }
    this.board.down(p, dog);
  }

  /** What can be seen. The rack stands in front of whatever is at that end of the table. */
  private get shelf(): Bin[] { return this.app.bench.open ? this.bins.filter(({ r }) => r.x + r.w / 2 > RACK.x + RACK.w + 34) : this.bins; }

  move(p: Point): void {
    const { carry } = this;
    if (carry) {
      carry.at = p;
      if (Math.hypot(p.x - carry.from.x, p.y - carry.from.y) > 14) carry.moved = true;
      return;
    }
    const { dog, board, app } = this;
    if (!dog) return;
    const before = board.lifted;
    board.move(p, dog);
    // The pointer is sent far away when the game takes over in the middle of a drag.
    if (before || !board.lifted || p.x < -100) return;
    const o = app.active!;
    if (begun(o)) { if (!this.ready) app.toast(FINISH_THIS); return; }
    // With nothing on it yet the rack comes back, and it can be swapped for another.
    if (!app.bench.putBack()) return;
    board.reset();
    this.carry = { o, from: p, at: p, moved: true, off: true, pos: { x: CX, y: CY }, size: SCALE / roomFor(o.dog) };
  }
  up(p: Point): void {
    const { carry, app } = this;
    if (carry) {
      this.carry = null;
      app.trash.hover = false;
      if (!carry.moved) return;
      if (areaAt(p) === 'trash') app.drop(carry.o, 'trash');
      else if (carry.off && areaAt(p) === 'on') app.drop(carry.o, 'on');
      else if (inside(p, NEAR) && app.bench.pull(carry.o)) {
        app.select(carry.o);
        app.sound.pop();
        app.fly(carry.o, 'none', { at: p, scale: IN_HAND * roomFor(carry.o.dog) });
      } else if (carry.off) app.fly(carry.o, 'none', { at: p, scale: IN_HAND * roomFor(carry.o.dog) });
      return;
    }
    const { lifted } = this.board;
    const area = this.board.up(p);
    if (lifted && !area && this.ready && inside(p, RACK)) app.toast(FINISH_THIS);
    if (area && this.dog) this.app.drop(this.app.active!, area);
  }

  landing(o: Order): Landing | null {
    // XL dogs are drawn at full size on the board, so undo what carrying takes off.
    return this.app.bench.held('finish') === o ? { at: { x: CX, y: CY }, scale: SCALE / roomFor(o.dog) } : doneLanding(this.app, RACK, o);
  }

  /** Everything on the ticket has been used. */
  private get ready(): boolean {
    const { dog } = this;
    return !!dog && !this.app.locked && this.app.active!.ticket.finish.every((id) => coated(dog, id));
  }

  update(dt: number): void {
    this.sync();
    const { carry } = this;
    if (carry) {
      // Over the plate it settles onto it, so it is clear where it will land.
      const on = carry.off && !this.app.locked && areaAt(carry.at) === 'on' ? seat(LEAVES.serve.on, SPOT) : null;
      const to = on?.at ?? carry.at;
      const glide = (from: number, end: number) => (this.app.fx.calm ? end : ease(from, end, dt, 24));
      carry.pos = { x: glide(carry.pos.x, to.x), y: glide(carry.pos.y, to.y) };
      carry.size = glide(carry.size, on?.size ?? IN_HAND);
    }
    this.board.update(dt, this.dog);
    if (carry?.moved && areaAt(carry.at) === 'trash') this.app.trash.hover = true;
  }

  hint(): string | null {
    const { tool } = this.board;
    const { bench } = this.app;
    if (bench.toServe && !this.dog) return `Serve #${bench.toServe.id} at the Order station. Then you can pick the next dog.`;
    if (this.carry?.moved) return this.carry.off ? 'Put it on the rack to choose another, or back on the board.' : 'Drop it on the board, or in the trash to start again.';
    if (!this.dog) return bench.rack.length ? 'Drag a dog from the rack onto the board. Tap one to see its ticket.' : null;
    if (this.board.fetching) return HOW.place;
    if (this.ready) return 'Drag the dog by its stick to the plate under the ticket.';
    if (!tool) return null;
    switch (item(tool).category) {
      case 'dusting': return HOW.rub;
      case 'sauce': return `${HOW.line} ${HOW.more}`;
      default: return `${HOW.shake} ${HOW.more}`;
    }
  }

  prompt(): Cue | null { return this.dog && this.board.prompt(); }

  cue(step: StepId, o: Order): Cue | null {
    const { cx, cy } = this.board;
    if (step === 'choose') { const at = doneLanding(this.app, RACK, o)?.at; return at ? { kind: 'drag', from: at, to: { x: cx, y: cy }, rings: [RACK] } : null; }
    if (step === 'drizzle') return { kind: 'line', from: { x: cx - 182, y: cy }, to: { x: cx + 182, y: cy }, rings: [mapRect(cx, MAP_Y)] };
    if (step === 'plate') return { kind: 'drag', from: middle(this.board.stick), to: middle(AREAS.on), rings: [AREAS.on] };
    if (step !== 'sauce') return null;
    const r = this.bins.find((b) => b.id === o.ticket.finish[0])!.r;
    return { kind: 'drag', from: middle(r), to: { x: cx - 182, y: cy }, rings: [r] };
  }

  draw(ctx: Ctx, scale: number): void {
    backdrop(ctx, 'table', scale);
    const { open } = this.app.bench;
    for (const { id, r } of this.shelf) drawOnTable(ctx, id, shortName(id), r, this.board.tool === id, this.board.out(id));
    const { dog } = this;
    if (open) this.drawChoice(ctx);
    else if (dog && this.app.flying) {
      this.board.drawBare(ctx, dog);
      drawAreas(ctx, this.app, { to: 'serve', can: false, ready: false, held: false, over: null, pulse: 0 });
    } else if (dog) {
      this.board.draw(ctx, dog, { slots: false, ready: this.ready, can: !this.app.locked });
      this.board.drawMap(ctx, dog, MAP_Y);
      this.board.drawTool(ctx);
    } else {
      drawEmpty(ctx, this.app.active, this.board.cx, this.board.cy);
      drawBinArea(ctx, this.app, BINS.table, false);
    }
  }

  /** Before a dog is pulled: the rack from the Fry station, and a board waiting for whichever is picked. */
  private drawChoice(ctx: Ctx): void {
    const { app, carry } = this;
    ctx.fillStyle = 'rgba(16,13,46,.55)';
    ctx.fillRect(0, 95, 1010, 557);
    const lifted = carry?.moved ? carry : null;
    const over = !!lifted && inside(lifted.at, NEAR);
    this.board.drawBare(ctx);
    if (app.bench.rack.length) {
      ctx.save();
      if (over) { ctx.shadowColor = TEAL; ctx.shadowBlur = 22; }
      ctx.setLineDash([12, 9]);
      box(ctx, { x: CX - 182, y: CY - 46, w: 364, h: 92 }, 46, lifted ? 'rgba(46,230,214,.55)' : 'rgba(255,243,220,.45)', INK, 3);
      ctx.restore();
      text(ctx, 'Drag a dog here', CX, CY + 1, 22, INK, { weight: 700 });
    } else drawEmpty(ctx, app.active, CX, CY);
    drawAreas(ctx, app, { to: 'serve', can: !!lifted?.off && !app.locked, ready: false, held: !!lifted, over: lifted?.off ? areaAt(lifted.at) : null, pulse: 0 });
    drawDone(ctx, app, RACK, lifted?.o ?? null);
    if (lifted) drawDog(ctx, lifted.o.dog, lifted.pos.x, lifted.pos.y, lifted.size * roomFor(lifted.o.dog) * app.trash.fit);
  }

  drawHeld(ctx: Ctx): void { if (this.dog) this.board.drawHeld(ctx, this.dog); }
}
