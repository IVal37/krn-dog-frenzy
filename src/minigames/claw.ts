import type { Winnings } from '../logic/minigames';
import { CLAW, ClawGame } from '../logic/minigames/claw';
import type { Prize } from '../logic/minigames/claw';
import type { Save } from '../logic/save';
import { BALANCE } from '../data/balance';
import { AMBER, box, CREAM, ellipse, INK, PINK, TEAL, text } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { drawBuddy } from '../render/decor';
import { drawSymbol } from '../render/icons';
import type { Cue } from '../render/pointers';
import { backing, header, Notes, pill } from './common';
import type { Kit, Minigame } from './common';

const CASE = { x: 120, y: 112, w: 1040, h: 500 };
const FLOOR = 582;
const BUTTON = { x: 640, y: 664 };

export class Claw implements Minigame {
  readonly game: ClawGame;
  private notes = new Notes();
  private started = false;
  private held = false;

  constructor(private kit: Kit, save: Save) {
    this.game = new ClawGame(save.decor);
    this.game.onGrab = (got) => { if (got) kit.sound.pop(); else { kit.sound.no(); this.notes.add('Missed', this.game.x, 380, CREAM); } };
    this.game.onSlip = () => { kit.sound.sad(); this.notes.add('It slipped!', this.game.x, 330, CREAM); };
  }

  get done(): boolean { return this.game.done; }
  get winnings(): Winnings {
    const id = this.game.won?.id;
    return id ? { plush: id } : { money: this.game.money };
  }
  cue(): Cue | null { return this.started ? null : { kind: 'tap', at: { x: BUTTON.x + 58, y: BUTTON.y - 26 } }; }

  down(): void {
    this.held = true;
    if (this.game.press()) { this.started = true; this.kit.sound.tap(); }
  }
  move(_: Point): void { /* Only holding matters. */ }
  up(): void { this.held = false; this.game.release(); }
  cancel(): void { this.held = false; this.game.cancel(); }
  update(dt: number): void {
    this.notes.update(dt);
    const before = this.game.won;
    this.game.update(dt);
    if (this.game.won && !before) { this.kit.sound.fanfare(); this.kit.fx.burst(CLAW.home, 560, 36); }
  }

  draw(ctx: Ctx): void {
    const { game } = this;
    backing(ctx);
    header(ctx, 'Claw machine', null);
    box(ctx, { x: CASE.x - 14, y: CASE.y - 12, w: CASE.w + 28, h: CASE.h + 100 }, 26, '#d92f79', INK, 5);
    const g = ctx.createLinearGradient(0, CASE.y, 0, CASE.y + CASE.h);
    g.addColorStop(0, '#2a2470'); g.addColorStop(1, '#4b2c86');
    box(ctx, CASE, 14, g);
    for (let i = 0; i < 26; i++) ellipse(ctx, CASE.x + 20 + i * 40, CASE.y - 5, 4, 4, i % 2 ? AMBER : CREAM);
    // Chute
    box(ctx, { x: 138, y: 540, w: 130, h: 72 }, 10, '#140f2e', TEAL, 4);
    drawSymbol(ctx, 'arrow', 203, 576, 40, TEAL, Math.PI / 2);
    ctx.fillStyle = '#ff9cc6'; ctx.fillRect(288, FLOOR, CASE.x + CASE.w - 288, CASE.y + CASE.h - FLOOR);
    ctx.fillStyle = '#d92f79'; ctx.fillRect(280, 510, 8, 102);

    box(ctx, { x: CASE.x, y: CLAW.rail - 12, w: CASE.w, h: 14 }, 4, '#8d95b8', INK, 3);
    // Where it would land
    if (game.state === 'slide' || game.state === 'ready') {
      ctx.save(); ctx.setLineDash([6, 10]); ctx.strokeStyle = 'rgba(255,243,220,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(game.x, game.y + 66); ctx.lineTo(game.x, FLOOR); ctx.stroke(); ctx.restore();
      ellipse(ctx, game.x, FLOOR + 6, 34, 7, 'rgba(20,15,46,.4)');
    }
    for (const p of game.prizes) if (!p.taken && game.held?.prize !== p && game.loose?.prize !== p) this.prize(ctx, p, p.x, FLOOR);
    if (game.held) this.prize(ctx, game.held.prize, game.x + game.held.off, game.y + 82 + (FLOOR - CLAW.floor - 82), game.held.slips ? 0.12 : 0);
    this.claw(ctx, game.x, game.y, game.state === 'lift' || game.state === 'carry');
    if (game.loose) this.prize(ctx, game.loose.prize, game.loose.x, game.loose.y + 82);
    // Glass shine
    ctx.fillStyle = 'rgba(255,255,255,.05)';
    ctx.beginPath(); ctx.moveTo(900, CASE.y); ctx.lineTo(1000, CASE.y); ctx.lineTo(820, CASE.y + CASE.h); ctx.lineTo(720, CASE.y + CASE.h); ctx.fill();

    const y = BUTTON.y + (this.held ? 6 : 0);
    ellipse(ctx, BUTTON.x, BUTTON.y + 12, 78, 26, INK);
    ellipse(ctx, BUTTON.x, y, 72, 25, this.held ? '#d99a1f' : AMBER);
    text(ctx, 'HOLD', BUTTON.x, y + 2, 25, INK, { font: '"Black Han Sans", sans-serif', weight: 400 });
    for (let i = 0; i < BALANCE.games.claw.tries; i++) { ellipse(ctx, 190 + i * 48, 660, 18, 18, INK); ellipse(ctx, 190 + i * 48, 660, 14, 14, i < game.tries ? TEAL : '#7d2350'); }
    this.notes.draw(ctx);
    if (!this.started) pill(ctx, 'Hold to slide the claw. Let go to drop it.', 330);
  }

  private prize(ctx: Ctx, p: Prize, x: number, y: number, tilt = 0): void {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(tilt);
    if (p.id) drawBuddy(ctx, p.id, 0, 0, 0.86);
    else {
      ellipse(ctx, 0, -38, 40, 40, INK); ellipse(ctx, 0, -38, 37, 37, CREAM);
      ctx.beginPath(); ctx.arc(0, -38, 37, 0, Math.PI); ctx.fillStyle = PINK; ctx.fill();
      ctx.fillStyle = INK; ctx.fillRect(-38, -40, 76, 4);
      text(ctx, `$${BALANCE.games.claw.capsule}`, 0, -55, 24, INK, { font: '"Black Han Sans", sans-serif', weight: 400 });
    }
    ctx.restore();
  }

  private claw(ctx: Ctx, x: number, y: number, shut: boolean): void {
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(x, CLAW.rail); ctx.lineTo(x, y - 20); ctx.stroke();
    ctx.strokeStyle = '#c3c9e4'; ctx.lineWidth = 4; ctx.stroke();
    box(ctx, { x: x - 28, y: CLAW.rail - 18, w: 56, h: 26 }, 8, AMBER, INK, 4);
    ctx.lineCap = ctx.lineJoin = 'round';
    const w = shut ? 30 : 46;
    for (const [c, l] of [[INK, 15], ['#dfe4f7', 8]] as const) {
      ctx.strokeStyle = c; ctx.lineWidth = l; ctx.beginPath();
      for (const d of [-1, 1]) { ctx.moveTo(x + d * 10, y - 8); ctx.lineTo(x + d * w, y + 22); ctx.lineTo(x + d * (w - 14), y + 56); }
      ctx.stroke();
    }
    box(ctx, { x: x - 25, y: y - 26, w: 50, h: 26 }, 9, '#8d95b8', INK, 4);
  }
}
