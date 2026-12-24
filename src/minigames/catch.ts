import { BALANCE } from '../data/balance';
import { item } from '../data/ingredients';
import { CATCH_NEWS } from '../data/minigames';
import { catchPrize } from '../logic/minigames';
import { CATCH_FIELD, CatchGame, catchLevel, finishCatch } from '../logic/minigames/catch';
import type { Save } from '../logic/save';
import { drawIcon } from '../render/food';
import { AMBER, box, clamp, CREAM, DISPLAY, ease, ellipse, H, INK, mix, PINK, TEAL, text, W } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import type { Cue } from '../render/pointers';
import { drawPicture, drawSymbol } from '../render/icons';
import { backing, header, Notes, pill } from './common';
import type { Kit, Minigame } from './common';

const Y = CATCH_FIELD.tray;
/** How many items sit on each layer of the tower, from the plate up. */
const LAYERS = [4, 4, 3, 3, 2, 2, 1];
const CHEERS = ['Nice!', 'Yum!', 'Great!', 'Wow!'];
/** Seconds each reaction lasts. */
const BOUNCE = 0.45;
const SHAKE = 0.55;
const SETTLE = 0.32;

/** Something in the tower. `t` is how long ago it landed, and `from` is where, next to its place in the tower. */
interface Piled { id: string; gold: boolean; from: Point; t: number }
/** Something knocked away, tumbling off the screen. */
interface Loose { id: string; x: number; y: number; vx: number; vy: number; spin: number; turn: number; bad: boolean }

/** The place of the nth item in the tower, from the middle of the plate. */
function placeOf(n: number): Point & { layer: number } {
  let layer = 0;
  while (layer < LAYERS.length - 1 && n >= LAYERS[layer]) n -= LAYERS[layer++];
  return { x: (n - (LAYERS[layer] - 1) / 2) * 27, y: -12 - layer * 22, layer };
}

export class Catch implements Minigame {
  readonly game: CatchGame;
  private started = false;
  private aim: number;
  private from: number | null = null;
  private notes = new Notes();
  private tower: Piled[] = [];
  private loose: Loose[] = [];
  private rings: { x: number; t: number; color: string }[] = [];
  /** Caught in a row without a slip. */
  private streak = 0;
  private bounce = 0;
  private shake = 0;
  /** How far the tower leans as the plate moves. */
  private lean = 0;
  private turned = 0;
  private ended = false;
  /** Seconds since each thing on the ticket was last caught. */
  private lit = new Map<string, number>();

  constructor(private kit: Kit, private save: Save) {
    this.game = new CatchGame(Math.random, catchLevel(save));
    this.aim = this.game.tray;
    this.game.onCatch = (f) => (f.wanted ? this.good(f.id, f.gold, f.x) : this.bad(f.id, f.x));
    this.game.onMiss = (f) => {
      this.streak = 0;
      this.notes.add('Missed', f.x, CATCH_FIELD.floor - 26, '#a9a5cf', 24);
      for (let i = 0; i < 8; i++) kit.fx.crumb(f.x, CATCH_FIELD.floor - 8, item(f.id).color);
    };
    this.game.onTurn = () => { this.turned = 2.2; this.lit.clear(); kit.sound.ticket(); kit.sound.chime(); };
  }

  get done(): boolean { return this.game.done; }
  get winnings() { return catchPrize(this.save, this.game.share, this.game.level); }
  finish(): void { finishCatch(this.save, this.game.share); }
  cue(): Cue | null {
    return this.started ? null : { kind: 'drag', from: { x: 380, y: Y + 14 }, to: { x: 680, y: Y + 14 } };
  }

  /** Hops into the tower with a ring and a sparkle, bigger the longer the run. */
  private good(id: string, gold: boolean, x: number): void {
    const { sound, fx } = this.kit;
    const place = placeOf(this.tower.length);
    this.tower.push({ id, gold, from: { x: x - this.game.tray - place.x, y: -place.y }, t: 0 });
    this.streak++;
    this.bounce = BOUNCE;
    this.rings.push({ x, t: 0, color: gold ? AMBER : TEAL });
    this.lit.set(id, 0);
    sound.stack(this.streak);
    fx.burst(x, Y - 10, gold ? 26 : 9);
    this.notes.add(gold ? '+2' : '+1', x, Y - 62, gold ? AMBER : TEAL);
    if (this.streak % 5 === 0) {
      this.notes.add(`${CHEERS[(this.streak / 5 - 1) % CHEERS.length]} ${this.streak} in a row`, this.game.tray, Y - 150, AMBER, 34);
      fx.burst(this.game.tray, Y - 90, 24);
    }
  }

  /** Bounces off, and knocks the top off the tower with it. */
  private bad(id: string, x: number): void {
    const { sound, fx } = this.kit;
    const way = x < this.game.tray ? -1 : 1;
    this.streak = 0;
    this.shake = SHAKE;
    this.rings.push({ x, t: 0, color: PINK });
    const top = this.tower.pop();
    const high = placeOf(this.tower.length);
    this.loose.push({ id, x, y: Y - 20, vx: way * 230, vy: -430, spin: way * 9, turn: 0, bad: true });
    if (top) this.loose.push({ id: top.id, x: this.game.tray + high.x, y: Y + high.y, vx: -way * 170, vy: -330, spin: -way * 7, turn: 0, bad: false });
    sound.no();
    sound.crack();
    for (let i = 0; i < 10; i++) fx.crumb(x, Y - 6, item(id).color);
    this.notes.add('−1', x, Y - 62, PINK);
  }

  /** One last flourish once everything has landed. */
  private end(): void {
    const { sound, fx } = this.kit;
    const { game } = this;
    this.ended = true;
    const perfect = game.score === game.best;
    if (game.share >= BALANCE.games.catch.pass) {
      this.bounce = BOUNCE;
      this.notes.add(perfect ? 'Perfect!' : 'Tasty tower!', W / 2 - 110, 320, perfect ? AMBER : TEAL, 72, 1.6);
      for (const dx of [-180, 0, 180]) fx.burst(W / 2 - 110 + dx, 330, perfect ? 34 : 14);
      if (perfect) sound.fanfare(); else sound.cash();
    } else {
      this.shake = SHAKE;
      this.notes.add('Try again next time', W / 2 - 110, 320, CREAM, 48, 1.6);
      sound.sad();
    }
  }

  down(p: Point): void { this.started = true; this.aim = p.x; }
  move(p: Point): void {
    // A mouse need not press. Its first real movement starts the game.
    this.from ??= p.x;
    if (Math.abs(p.x - this.from) > 60) this.started = true;
    if (this.started) this.aim = p.x;
  }
  up(): void { /* The plate stays where it is. */ }
  cancel(): void { /* Nothing is held. */ }

  update(dt: number): void {
    this.notes.update(dt);
    this.bounce = Math.max(0, this.bounce - dt);
    this.shake = Math.max(0, this.shake - dt);
    this.turned = Math.max(0, this.turned - dt);
    for (const p of this.tower) p.t += dt;
    for (const [id, t] of this.lit) this.lit.set(id, t + dt);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter((r) => r.t < 0.45);
    for (const l of this.loose) { l.vy += 1300 * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.turn += l.spin * dt; }
    this.loose = this.loose.filter((l) => l.y < H + 60);
    if (!this.started) return;
    const before = this.game.tray;
    this.game.slide(ease(before, this.aim, dt, 24));
    const speed = dt > 0 ? (this.game.tray - before) / dt : 0;
    this.lean = ease(this.lean, this.kit.fx.calm ? 0 : clamp(-speed / 1500, -1, 1), dt, 9);
    if (!this.game.done) this.game.update(dt);
    if (this.game.done && !this.ended) this.end();
  }

  draw(ctx: Ctx): void {
    const { game } = this;
    const { calm } = this.kit.fx;
    backing(ctx);
    header(ctx, `Topping catch ${game.level}`, 1 - game.time / game.length);

    for (const f of game.falling) {
      ctx.globalAlpha = f.y > Y ? 0.4 : 1;
      if (f.gold) {
        ellipse(ctx, f.x, f.y, 43, 43, 'rgba(255,194,75,.35)');
        ellipse(ctx, f.x, f.y, 37, 37, AMBER);
        ellipse(ctx, f.x, f.y, 32, 32, '#5a3d12');
      } else ellipse(ctx, f.x, f.y, 37, 37, 'rgba(255,243,220,.16)');
      drawIcon(ctx, f.id, f.x, f.y, 1.35);
      if (f.gold) drawPicture(ctx, 'star', f.x + 27, f.y - 27, 0.62);
      ctx.globalAlpha = 1;
    }

    this.drawPlate(ctx);
    for (const r of this.rings) {
      const k = r.t / 0.45;
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = r.color; ctx.lineWidth = 7 * (1 - k) + 1;
      ctx.beginPath(); ctx.ellipse(r.x, Y, calm ? 70 : 24 + k * 88, calm ? 16 : 7 + k * 24, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (!calm) for (const l of this.loose) {
      ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.turn);
      drawIcon(ctx, l.id, 0, 0, l.bad ? 1.2 : 0.8);
      ctx.restore();
      if (l.bad) drawSymbol(ctx, 'close', l.x, l.y, 44, PINK);
    }
    if (this.shake > 0) {
      // The edges of the screen blush for a moment.
      const glow = ctx.createLinearGradient(0, H, 0, H - 170);
      glow.addColorStop(0, `rgba(255,79,154,${(0.45 * this.shake) / SHAKE})`); glow.addColorStop(1, 'rgba(255,79,154,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, H - 170, W, 170);
    }
    this.drawTicket(ctx);
    this.notes.draw(ctx);
    if (this.turned > 0) pill(ctx, 'New ticket! Look right.', 300);
    if (!this.started) pill(ctx, `Slide the plate. ${CATCH_NEWS[game.level - 1]}`, 500);
  }

  private drawPlate(ctx: Ctx): void {
    const { calm } = this.kit.fx;
    const w = BALANCE.games.catch.tray;
    const hit = this.shake / SHAKE;
    const dip = calm ? 0 : Math.sin((this.bounce / BOUNCE) * Math.PI * 3) * (this.bounce / BOUNCE);
    ctx.save();
    ctx.translate(this.game.tray + (calm ? 0 : Math.sin(this.shake * 60) * 9 * hit), Y + dip * 7);
    if (!calm) ctx.rotate(Math.sin(this.shake * 34) * 0.1 * hit);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2, 2); ctx.quadraticCurveTo(-w / 2 + 16, 24, -30, 26); ctx.lineTo(30, 26); ctx.quadraticCurveTo(w / 2 - 16, 24, w / 2, 2);
    ctx.closePath();
    ctx.fillStyle = mix('#c9cfe8', PINK, hit * 0.8); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
    ellipse(ctx, 0, 2, w / 2 + 2, 11, INK);
    ellipse(ctx, 0, 2, w / 2 - 1, 8.5, mix('#f7f8ff', PINK, hit * 0.7));
    ellipse(ctx, 0, 3, w / 2 - 16, 5, mix('#dfe4f6', PINK, hit * 0.7));

    this.tower.forEach((p, i) => {
      const at = placeOf(i);
      const k = calm ? 1 : Math.min(1, p.t / SETTLE);
      const go = 1 - (1 - k) ** 3;
      // Lands flat, then springs back into shape.
      const squash = calm ? 0 : Math.max(0, 1 - Math.abs(p.t - SETTLE) / 0.16) * 0.35;
      const wobble = calm ? 0 : Math.sin(this.shake * 26 + at.layer) * hit * 7 * at.layer * 0.5;
      const lean = this.lean * (at.layer + 0.4) ** 1.5 * 5;
      ctx.save();
      ctx.translate(at.x + p.from.x * (1 - go) + lean + wobble, at.y + p.from.y * (1 - go) - Math.sin(k * Math.PI) * 34 - Math.abs(dip) * at.layer * 1.5);
      ctx.scale(1 + squash, 1 - squash);
      if (p.gold) ellipse(ctx, 0, 0, 17, 17, 'rgba(255,194,75,.65)');
      drawIcon(ctx, p.id, 0, 0, 0.8);
      ctx.restore();
    });
    ctx.restore();
  }

  private drawTicket(ctx: Ctx): void {
    const { game } = this;
    const flip = this.turned > 1.8 && !this.kit.fx.calm ? Math.abs(Math.cos(((2.2 - this.turned) / 0.4) * Math.PI)) : 1;
    ctx.save();
    ctx.translate(1141, 0); ctx.scale(Math.max(0.03, flip), 1); ctx.translate(-1141, 0);
    const h = 62 + game.wanted.length * 62;
    box(ctx, { x: 1030, y: 118, w: 222, h }, 12, CREAM, this.turned > 0 ? AMBER : undefined, 7);
    text(ctx, 'Catch', 1141, 146, 24, INK, { font: DISPLAY, weight: 400 });
    game.wanted.forEach((id, i) => {
      const lit = Math.max(0, 1 - (this.lit.get(id) ?? 9) / 0.5);
      const y = 194 + i * 62;
      ellipse(ctx, 1068, y, 27 + lit * 3, 27 + lit * 3, mix('#4a4378', TEAL, lit));
      drawIcon(ctx, id, 1068, y, 0.95 + (this.kit.fx.calm ? 0 : lit * 0.25));
      text(ctx, item(id).name.replace(/ (batter|crumbs|sugar)$/, ''), 1102, y + 1, 19, INK, { align: 'left', weight: 700 });
    });
    ctx.restore();
    const y = 118 + h + 58;
    const pop = this.kit.fx.calm ? 0 : this.bounce / BOUNCE;
    text(ctx, `${game.score}`, 1112, y, 64 + pop * 14, mix(TEAL, PINK, this.shake / SHAKE), { font: DISPLAY, weight: 400, align: 'right' });
    text(ctx, `/ ${game.best}`, 1124, y + 10, 34, CREAM, { font: DISPLAY, weight: 400, align: 'left' });
  }
}
