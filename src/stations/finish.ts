import type { App, Station } from '../app';
import { item } from '../data/ingredients';
import type { Category } from '../data/ingredients';
import { HOW } from '../data/lessons';
import type { StepId } from '../data/lessons';
import { unlockedIn } from '../data/unlocks';
import { coated } from '../logic/dog';
import type { Order } from '../logic/shift';
import { box, CREAM, INK, inside, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { drawDog, roomFor } from '../render/dog';
import type { Landing } from '../render/drops';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { Board } from './board';
import { areaAt, AREAS, DONE, doneAt, doneLanding, drawAreas, drawBin, drawDone, drawEmpty, mapRect, onShelf } from './common';
import type { Bin } from './common';

const RACK = DONE.finish;
const CX = 480;
const CY = 366;
const SCALE = 0.96;
/** Letting go of a dog anywhere around here puts it on the board. */
const NEAR: Rect = { x: 200, y: 250, w: 580, h: 260 };

export class FinishStation implements Station {
  private board: Board;
  private bins: Bin[] = [];
  private orderId = -1;
  /** A dog off the rack, under the pointer. It is lifted once `moved`; until then letting go is a tap. */
  private carry: { o: Order; from: Point; at: Point; moved: boolean } | null = null;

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
    const of = (c: Category) => unlockedIn(rank, c);
    this.bins = [
      ...of('dusting').map((id, i) => ({ id, r: { x: 18, y: 134 + i * 106, w: 146, h: 98 } })),
      ...of('sauce').map((id, i) => ({ id, r: { x: 186 + i * 94, y: 526, w: 88, h: 118 } })),
      ...of('topping').map((id, i) => ({ id, r: { x: 860, y: 134 + i * 102, w: 134, h: 96 } })),
    ];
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
        this.carry = { o, from: p, at: p, moved: false };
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
      if (this.board.tool === hit.id) this.board.putAway(); else this.board.grab(hit.id, p, onShelf(hit));
      return;
    }
    this.board.down(p, dog);
  }

  /** What is within reach. The rack stands in front of the dustings. */
  private get shelf(): Bin[] { return this.app.bench.open ? this.bins.filter((b) => item(b.id).category !== 'dusting') : this.bins; }

  move(p: Point): void {
    const { carry } = this;
    if (carry) {
      carry.at = p;
      if (Math.hypot(p.x - carry.from.x, p.y - carry.from.y) > 14) carry.moved = true;
      this.app.trash.hover = carry.moved && areaAt(p) === 'trash';
      return;
    }
    if (this.dog) this.board.move(p, this.dog);
  }
  up(p: Point): void {
    const { carry, app } = this;
    if (carry) {
      this.carry = null;
      app.trash.hover = false;
      if (!carry.moved) return;
      if (areaAt(p) === 'trash') app.drop(carry.o, 'trash');
      else if (inside(p, NEAR) && app.bench.pull(carry.o)) {
        app.select(carry.o);
        app.sound.pop();
        app.fly(carry.o, 'none', { at: p, scale: 0.5 * roomFor(carry.o.dog) });
      }
      return;
    }
    const area = this.board.up(p);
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
    this.board.update(dt, this.dog);
  }

  hint(): string | null {
    const { tool } = this.board;
    const { bench } = this.app;
    if (bench.toServe && !this.dog) return `Serve #${bench.toServe.id} at the Order station. Then you can pick the next dog.`;
    if (this.carry?.moved) return 'Drop it on the board, or in the trash to start again.';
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
    if (step === 'drizzle') return { kind: 'line', from: { x: cx - 182, y: cy }, to: { x: cx + 182, y: cy }, rings: [mapRect(cx, 118)] };
    if (step === 'plate') return { kind: 'drag', from: middle(this.board.stick), to: middle(AREAS.on), rings: [AREAS.on] };
    if (step !== 'sauce') return null;
    const r = this.bins.find((b) => b.id === o.ticket.finish[0])!.r;
    return { kind: 'drag', from: middle(r), to: { x: cx - 182, y: cy }, rings: [r] };
  }

  draw(ctx: Ctx, scale: number): void {
    backdrop(ctx, 'kitchen', scale);
    const label = (s: string, c: Category, dx: number, y: number) => {
      const first = this.bins.find((b) => item(b.id).category === c);
      if (first) text(ctx, s, first.r.x + dx, y, 17, CREAM, { align: 'left', weight: 700 });
    };
    label('Sauces', 'sauce', 4, 512);
    const { bench } = this.app;
    const { open } = bench;
    if (!open) label('Dusting', 'dusting', 4, 118);
    label('Toppings', 'topping', 4, 118);
    for (const b of this.shelf) drawBin(ctx, b, this.board.tool === b.id, this.board.out(b.id));
    const { dog } = this;
    if (open) this.drawChoice(ctx);
    else if (dog && this.app.flying) {
      this.board.drawBare(ctx, dog);
      drawAreas(ctx, this.app, { to: 'serve', can: false, ready: false, held: false, over: null, pulse: 0 });
    } else if (dog) {
      this.board.draw(ctx, dog, { slots: false, ready: this.ready, can: !this.app.locked });
      this.board.drawMap(ctx, dog, 118);
      this.board.drawTool(ctx);
    } else {
      drawEmpty(ctx, this.app.active, this.board.cx, this.board.cy);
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
    drawAreas(ctx, app, { to: 'serve', can: false, ready: false, held: !!lifted, over: null, pulse: 0 });
    drawDone(ctx, app, RACK, lifted?.o ?? null);
    if (lifted) drawDog(ctx, lifted.o.dog, lifted.at.x, lifted.at.y, 0.5 * roomFor(lifted.o.dog));
  }

  drawHeld(ctx: Ctx): void { if (this.dog) this.board.drawHeld(ctx, this.dog); }
}
