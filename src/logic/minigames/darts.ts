import { BALANCE } from '../../data/balance';
import type { Rng } from '../tickets';

export interface Balloon { gold: boolean; lane: number; x: number; y: number; r: number; speed: number; sway: number }
export interface Dart { x: number; y: number; t: number; hit: boolean | null }

const G = BALANCE.games.darts;
export const BOARD = { x: 110, y: 120, w: 1060, h: 500 };
export const FLIGHT = 0.16;

export class DartsGame {
  time = 0;
  left = G.darts;
  won = 0;
  balloons: Balloon[] = [];
  darts: Dart[] = [];
  onHit: (b: Balloon) => void = () => {};
  onMiss: () => void = () => {};

  constructor(private rng: Rng = Math.random) {
    // Each balloon keeps to its own lane, so they never cover one another.
    const lanes = G.normal.count + G.gold.count;
    for (let lane = 0; lane < lanes; lane++) {
      const gold = lane === 2 || lane === 5;
      const { r, speed } = gold ? G.gold : G.normal;
      this.balloons.push({ gold, lane, x: 0, y: BOARD.y + 80 + rng() * (BOARD.h - 120), r, speed: speed * (0.9 + rng() * 0.2), sway: rng() * 6 });
    }
    this.update(0);
  }

  get flying(): boolean { return this.darts.some((d) => d.hit === null); }
  get done(): boolean { return !this.flying && (this.left === 0 || this.time >= G.seconds); }
  get money(): number { return Math.min(G.most, Math.max(G.least, this.won)); }

  throw(x: number, y: number): boolean {
    if (!this.left || this.time >= G.seconds) return false;
    this.left--;
    this.darts.push({ x, y, t: 0, hit: null });
    return true;
  }

  update(dt: number): void {
    this.time += dt;
    const wide = BOARD.w / this.balloons.length;
    for (const b of this.balloons) {
      b.y -= b.speed * dt;
      if (b.y < BOARD.y - 70) this.again(b);
      b.x = BOARD.x + (b.lane + 0.5) * wide + Math.sin(this.time * (b.gold ? 2.2 : 1.1) + b.sway) * (wide / 2 - b.r) * 0.9;
    }
    for (const d of this.darts) {
      if (d.hit !== null) continue;
      d.t += dt;
      if (d.t < FLIGHT) continue;
      const b = this.balloons.find((o) => Math.hypot((o.x - d.x), (o.y - d.y) * 0.85) <= o.r + 4);
      d.hit = !!b;
      if (b) {
        this.won += b.gold ? G.gold.pays : G.normal.pays;
        this.onHit({ ...b });
        this.again(b);
      } else this.onMiss();
    }
  }

  private again(b: Balloon): void {
    b.y = BOARD.y + BOARD.h + 60 + this.rng() * 60;
    b.sway = this.rng() * 6;
  }
}
