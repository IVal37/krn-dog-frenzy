import type { App, Station } from '../app';
import { item } from '../data/ingredients';
import type { Category } from '../data/ingredients';
import { HOW } from '../data/lessons';
import type { StepId } from '../data/lessons';
import { unlockedIn } from '../data/unlocks';
import { coated } from '../logic/dog';
import type { Order } from '../logic/shift';
import { CREAM, inside, text } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { middle } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { Board } from './board';
import { AREAS, drawBin, drawEmpty, mapRect, onShelf } from './common';
import type { Bin } from './common';

export class FinishStation implements Station {
  private board: Board;
  private bins: Bin[] = [];
  private orderId = -1;

  constructor(private app: App) { this.board = new Board(app, 480, 366, 0.96, 'serve'); }

  get tool(): string | null { return this.board.tool; }

  private get dog() {
    const o = this.app.active;
    return o && o.stage === 'finish' ? o.dog : null;
  }

  enter(): void {
    this.board.reset();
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
    const { dog } = this;
    const hit = this.bins.find((b) => inside(p, b.r, 3));
    if (!dog) {
      if (hit) this.app.toast('Pick an order that is at Finish first');
      return;
    }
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

  move(p: Point): void {
    if (this.dog) this.board.move(p, this.dog);
  }
  up(p: Point): void {
    const area = this.board.up(p);
    if (area && this.dog) this.app.drop(this.app.active!, area);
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
    if (!this.dog) return null;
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
    label('Dusting', 'dusting', 4, 118);
    label('Sauces', 'sauce', 4, 512);
    label('Toppings', 'topping', 4, 118);
    for (const b of this.bins) drawBin(ctx, b, this.board.tool === b.id, this.board.out(b.id));
    const { dog } = this;
    if (dog) {
      this.board.draw(ctx, dog, { slots: false, ready: this.ready, can: !this.app.locked });
      this.board.drawMap(ctx, dog, 118);
      this.board.drawTool(ctx);
    } else {
      drawEmpty(ctx, this.app.active, this.board.cx, this.board.cy);
    }
  }

  drawHeld(ctx: Ctx): void { if (this.dog) this.board.drawHeld(ctx, this.dog); }
}
