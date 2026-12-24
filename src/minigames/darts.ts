import { BALANCE } from '../data/balance';
import { BOARD, DartsGame, FLIGHT } from '../logic/minigames/darts';
import { AMBER, box, CREAM, ellipse, INK, inside, mix, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import type { Cue } from '../render/pointers';
import { backing, header, Notes, pill } from './common';
import type { Kit, Minigame } from './common';

function dart(ctx: Ctx, x: number, y: number, scale: number, angle: number): void {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle); ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  for (const [c, w] of [[INK, 11], ['#c3c9e4', 6]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 40); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(15, 50); ctx.lineTo(15, 72); ctx.lineTo(0, 58); ctx.lineTo(-15, 72); ctx.lineTo(-15, 50); ctx.closePath();
  ctx.fillStyle = TEAL; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

export class Darts implements Minigame {
  readonly game = new DartsGame();
  private started = false;
  private notes = new Notes();
  private pointer: Point = { x: 640, y: 400 };

  constructor(private kit: Kit) {
    this.game.onHit = (b) => {
      kit.sound.bell(); kit.fx.burst(b.x, b.y, b.gold ? 26 : 14);
      const pays = BALANCE.games.darts[b.gold ? 'gold' : 'normal'].pays;
      this.notes.add(`+$${pays}`, b.x, b.y, b.gold ? AMBER : CREAM);
    };
    this.game.onMiss = () => kit.sound.no();
  }

  get done(): boolean { return this.game.done; }
  get winnings() { return { money: this.game.money }; }
  cue(): Cue | null {
    if (this.started) return null;
    const b = this.game.balloons[3];
    return { kind: 'tap', at: { x: b.x, y: Math.min(560, Math.max(190, b.y)) } };
  }

  down(p: Point): void {
    this.pointer = p;
    if (!inside(p, BOARD)) return;
    this.started = true;
    if (this.game.throw(p.x, p.y)) this.kit.sound.tap();
  }
  move(p: Point): void { this.pointer = p; }
  up(): void { /* Darts fly on the press. */ }
  cancel(): void { /* Nothing is held. */ }

  update(dt: number): void {
    this.notes.update(dt);
    const before = this.game.time;
    this.game.update(dt);
    // The balloons drift from the start, but the clock waits for the first dart.
    if (!this.started) this.game.time = Math.min(before, 0);
  }

  draw(ctx: Ctx, t: number): void {
    const { game } = this;
    backing(ctx);
    header(ctx, 'Balloon darts', 1 - game.time / BALANCE.games.darts.seconds);
    box(ctx, { x: BOARD.x - 12, y: BOARD.y - 12, w: BOARD.w + 24, h: BOARD.h + 24 }, 22, '#8a4a32', INK, 5);
    box(ctx, BOARD, 14, '#241d5e');
    ctx.save();
    ctx.beginPath(); ctx.roundRect(BOARD.x, BOARD.y, BOARD.w, BOARD.h, 14); ctx.clip();
    for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.025)' : 'rgba(255,79,154,.06)'; ctx.fillRect(BOARD.x + i * 90, BOARD.y, 90, BOARD.h); }
    for (const b of game.balloons) {
      const color = b.gold ? '#ffcf3f' : [PINK, TEAL, '#8f7bff', '#ff8a4c'][b.lane % 4];
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.quadraticCurveTo(b.x + Math.sin(t * 3 + b.lane) * 8, b.y + b.r + 22, b.x, b.y + b.r + 44); ctx.stroke();
      ellipse(ctx, b.x, b.y, b.r + 2.5, b.r * 1.15 + 2.5, INK);
      ellipse(ctx, b.x, b.y, b.r, b.r * 1.15, color);
      ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r * 1.1); ctx.lineTo(b.x - 6, b.y + b.r * 1.15 + 8); ctx.lineTo(b.x + 6, b.y + b.r * 1.15 + 8); ctx.fillStyle = mix(color, INK, 0.2); ctx.fill();
      ellipse(ctx, b.x - b.r * 0.35, b.y - b.r * 0.45, b.r * 0.2, b.r * 0.32, 'rgba(255,255,255,.65)', 0.4);
      if (b.gold) text(ctx, '$2', b.x, b.y + 3, 23, INK, { font: '"Black Han Sans", sans-serif', weight: 400 });
    }
    ctx.restore();
    for (const d of game.darts) {
      if (d.hit) continue;
      const k = Math.min(1, d.t / FLIGHT);
      const from = { x: 640, y: 740 };
      dart(ctx, from.x + (d.x - from.x) * k, from.y + (d.y - from.y) * k, 1.5 - 0.85 * k, Math.atan2(d.x - from.x, from.y - d.y) * 0.6);
    }
    if (game.left && inside(this.pointer, BOARD) && this.started) {
      ctx.strokeStyle = CREAM; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.pointer.x, this.pointer.y, 15, 0, 7); ctx.stroke();
      ellipse(ctx, this.pointer.x, this.pointer.y, 2.5, 2.5, CREAM);
    }
    for (let i = 0; i < game.left; i++) dart(ctx, 128 + i * 40, 648, 0.72, 0.2);
    text(ctx, `$${Math.min(BALANCE.games.darts.most, game.won)}`, 1160, 676, 52, AMBER, { font: '"Black Han Sans", sans-serif', weight: 400, align: 'right' });
    this.notes.draw(ctx);
    if (!this.started) pill(ctx, 'Tap a balloon to throw. Gold ones pay double.', 676);
  }
}
