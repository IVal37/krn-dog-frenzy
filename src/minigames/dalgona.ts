import { BALANCE } from '../data/balance';
import { freeBoost, roundOf } from '../logic/minigames';
import type { Winnings } from '../logic/minigames';
import { CANDY, DalgonaGame, SHAPES } from '../logic/minigames/dalgona';
import type { CrackWhy } from '../logic/minigames/dalgona';
import type { Save } from '../logic/save';
import { AMBER, ellipse, INK, mix, noise, PINK, TEAL } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import type { Cue } from '../render/pointers';
import { backing, header, Notes, pill } from './common';
import type { Kit, Minigame } from './common';

const WHY: Record<CrackWhy, string> = { stray: 'Off the line', rush: 'Too fast', lift: 'Don’t let go' };

export class Dalgona implements Minigame {
  readonly game: DalgonaGame;
  private pointer: Point = { x: 0, y: 0 };
  private notes = new Notes();
  private ended = 0;

  constructor(private kit: Kit, private save: Save) {
    this.game = new DalgonaGame(SHAPES[roundOf(save) % SHAPES.length]);
    this.game.onCrack = (why) => {
      const { x, y } = this.game.next;
      kit.sound.crack();
      this.notes.add(WHY[why], x, y - 40, '#ffffff');
    };
  }

  get done(): boolean { return this.game.done; }
  get winnings(): Winnings { return this.game.finished ? { boost: freeBoost(this.save) } : { money: BALANCE.games.dalgona.brokenMoney }; }
  cue(): Cue | null {
    if (this.game.started) return null;
    const { path } = this.game;
    const [from, to] = [path[0], path[Math.min(38, path.length - 1)]];
    return { kind: 'line', from, to };
  }

  down(p: Point): void { this.pointer = p; if (this.game.down(p)) this.kit.sound.tap(); }
  move(p: Point, t: number): void { this.pointer = p; this.game.move(p, t); }
  up(): void { this.game.up(); }
  cancel(): void { this.game.cancel(); }
  update(dt: number): void {
    this.notes.update(dt);
    this.game.update(dt);
    if (this.game.done && !this.ended) {
      if (this.game.finished) { this.kit.sound.fanfare(); this.kit.fx.burst(CANDY.x, CANDY.y, 40); } else this.kit.sound.sad();
    }
    if (this.game.done) this.ended += dt;
  }

  draw(ctx: Ctx, t: number): void {
    const { game } = this;
    const { x: cx, y: cy, r } = CANDY;
    backing(ctx);
    header(ctx, 'Dalgona candy', 1 - game.time / BALANCE.games.dalgona.seconds);
    // Greaseproof paper
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.04); ctx.fillStyle = '#f0e2c8'; ctx.fillRect(-300, -272, 600, 560); ctx.restore();

    const apart = game.broken ? Math.min(1, this.ended * 2.5) * 26 : 0;
    for (const half of apart ? [-1, 1] : [0]) {
      ctx.save();
      ctx.translate(half * apart, Math.abs(half) * apart * 0.4);
      if (half) {
        ctx.beginPath();
        ctx.moveTo(half * 900 + cx, 0); ctx.lineTo(cx, 0);
        for (let i = 0; i <= 8; i++) ctx.lineTo(cx + (i % 2 ? 26 : -22), cy - r + (i * r) / 4);
        ctx.lineTo(cx, 720); ctx.lineTo(half * 900 + cx, 720); ctx.clip();
      }
      this.candy(ctx);
      ctx.restore();
    }

    if (!game.done) {
      const { next } = game;
      if (!game.holding) {
        const pulse = 1 + Math.sin(t * 5) * 0.12;
        ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(next.x, next.y, 22 * pulse, 0, 7); ctx.stroke();
        ctx.strokeStyle = TEAL; ctx.lineWidth = 5; ctx.stroke();
      } else {
        // The needle, with a ring that fills up towards too fast.
        const heat = Math.min(1, game.heat);
        const p = this.pointer;
        ctx.strokeStyle = 'rgba(20,15,46,.4)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, 7); ctx.stroke();
        ctx.strokeStyle = heat > 0.8 ? PINK : heat > 0.6 ? AMBER : '#27c46b'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(p.x, p.y, 34, -Math.PI / 2, -Math.PI / 2 + heat * Math.PI * 2); ctx.stroke();
        ctx.lineCap = 'round';
        for (const [c, w] of [[INK, 9], ['#dfe4f7', 4]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 46, p.y - 86); ctx.stroke(); }
      }
    }
    // Whole candies left
    for (let i = 0; i < BALANCE.games.dalgona.cracks; i++) {
      const gone = i >= BALANCE.games.dalgona.cracks - game.cracks.length;
      ellipse(ctx, 1010 + i * 72, 660, 28, 28, INK);
      ellipse(ctx, 1010 + i * 72, 660, 25, 25, gone ? '#3a3566' : '#d9962f');
      if (gone) { ctx.strokeStyle = PINK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(998 + i * 72, 640); ctx.lineTo(1016 + i * 72, 656); ctx.lineTo(1004 + i * 72, 664); ctx.lineTo(1022 + i * 72, 682); ctx.stroke(); }
    }
    this.notes.draw(ctx);
    if (!game.started) pill(ctx, 'Hold and trace the whole shape. Slowly, and don’t let go.', 686);
  }

  private candy(ctx: Ctx): void {
    const { game } = this;
    const { x: cx, y: cy, r } = CANDY;
    ellipse(ctx, cx + 6, cy + 12, r, r, 'rgba(60,30,20,.35)');
    ellipse(ctx, cx, cy, r, r, '#8a5314');
    const g = ctx.createRadialGradient(cx - 80, cy - 90, 30, cx, cy, r);
    g.addColorStop(0, '#f0b850'); g.addColorStop(1, '#c98322');
    ctx.beginPath(); ctx.arc(cx, cy, r - 6, 0, 7); ctx.fillStyle = g; ctx.fill();
    for (let i = 0; i < 40; i++) {
      const a = noise(i * 3) * 6.3;
      const d = Math.sqrt(noise(i * 3 + 1)) * (r - 26);
      ellipse(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3 + noise(i) * 6, 2 + noise(i) * 4, mix('#dfa23c', noise(i + 9) > 0.5 ? '#ffe0a0' : '#a96a18', 0.4));
    }
    const { path } = game;
    ctx.lineCap = ctx.lineJoin = 'round';
    const line = (from: number, to: number, color: string, w: number) => {
      ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
      for (let i = from; i <= to; i++) { const p = path[i % path.length]; if (i === from) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
      ctx.stroke();
    };
    line(0, path.length, 'rgba(110,62,14,.75)', 15);
    line(0, path.length, '#8a5314', 7);
    if (game.at > 1) { line(0, game.at, INK, 13); line(0, game.finished ? path.length : game.at, '#fff3c4', 7); }
    for (const [n, c] of game.cracks.entries()) {
      for (const [color, w] of [['#6b3a0c', 7], ['#fff1cf', 2]] as const) {
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(c.p.x, c.p.y);
        const a = Math.atan2(c.p.y - cy, c.p.x - cx);
        for (let i = 1; i <= 5; i++) {
          const d = Math.hypot(c.p.x - cx, c.p.y - cy) + (i * (r - 8 - Math.hypot(c.p.x - cx, c.p.y - cy))) / 5;
          const wob = i === 5 ? 0 : (noise(n * 11 + i) - 0.5) * 0.28;
          ctx.lineTo(cx + Math.cos(a + wob) * d, cy + Math.sin(a + wob) * d);
        }
        ctx.stroke();
      }
    }
  }
}
