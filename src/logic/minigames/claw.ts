import { BALANCE } from '../../data/balance';
import { PLUSHIES } from '../../data/decor';

const G = BALANCE.games.claw;
export const CLAW = { home: 200, right: 1090, rail: 150, rest: 210, floor: 500 };

/** `id` is null for a capsule with money in it. */
export interface Prize { id: string | null; x: number; taken: boolean }
type State = 'ready' | 'slide' | 'drop' | 'lift' | 'carry' | 'back';

export class ClawGame {
  prizes: Prize[];
  x = CLAW.home;
  y = CLAW.rest;
  tries = G.tries;
  state: State = 'ready';
  /** What it is holding, and whether that is about to slip. */
  held: { prize: Prize; slips: boolean; off: number } | null = null;
  /** Where a slipped or delivered prize is falling. */
  loose: { prize: Prize; x: number; y: number; to: number } | null = null;
  won: Prize | null = null;
  onGrab: (held: boolean) => void = () => {};
  onSlip: () => void = () => {};
  private way = 1;

  constructor(owned: string[]) {
    this.prizes = PLUSHIES.map((id, i) => ({ id: owned.includes(id) ? null : id, x: 380 + i * 165, taken: false }));
  }

  get done(): boolean { return !this.loose && (!!this.won || (this.tries === 0 && this.state === 'ready')); }
  get money(): number { return this.won ? (this.won.id ? 0 : G.capsule) : G.missMoney; }

  press(): boolean {
    if (this.state !== 'ready' || !this.tries || this.won || this.loose) return false;
    this.state = 'slide';
    this.way = 1;
    return true;
  }
  /** Stops sliding without using a try, for a pause. */
  cancel(): void { if (this.state === 'slide') this.state = 'ready'; }
  release(): void {
    if (this.state !== 'slide') return;
    this.tries--;
    this.state = 'drop';
  }

  update(dt: number): void {
    if (this.loose) {
      this.loose.y += 620 * dt;
      if (this.loose.y >= this.loose.to) {
        const { prize } = this.loose;
        if (prize.taken) this.won = prize;
        this.loose = null;
      }
    }
    switch (this.state) {
      case 'slide':
        this.x += G.speed * dt * this.way;
        if (this.x > CLAW.right) { this.x = CLAW.right; this.way = -1; }
        if (this.x < CLAW.home) { this.x = CLAW.home; this.way = 1; }
        break;
      case 'drop':
        this.y = Math.min(CLAW.floor, this.y + 430 * dt);
        if (this.y >= CLAW.floor) this.grab();
        break;
      case 'lift':
        this.y = Math.max(CLAW.rest, this.y - 300 * dt);
        if (this.held?.slips && this.y < CLAW.floor - 110) {
          const { prize, off } = this.held;
          this.loose = { prize, x: this.x + off, y: this.y, to: CLAW.floor };
          prize.x = this.x + off;
          this.held = null;
          this.onSlip();
        }
        if (this.y <= CLAW.rest) this.state = this.held ? 'carry' : 'back';
        break;
      case 'carry': case 'back':
        this.x = Math.max(CLAW.home, this.x - 520 * dt);
        if (this.x > CLAW.home) break;
        if (this.held) {
          this.held.prize.taken = true;
          this.loose = { prize: this.held.prize, x: this.x, y: this.y, to: 640 };
          this.held = null;
        }
        this.state = 'ready';
        break;
    }
  }

  private grab(): void {
    const near = this.prizes.filter((p) => !p.taken).sort((a, b) => Math.abs(a.x - this.x) - Math.abs(b.x - this.x))[0];
    const off = near.x - this.x;
    const touch = Math.abs(off) <= G.slips;
    if (touch) this.held = { prize: near, slips: Math.abs(off) > G.holds, off };
    this.onGrab(touch);
    this.state = 'lift';
  }
}
