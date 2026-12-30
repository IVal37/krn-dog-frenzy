import { BALANCE } from '../data/balance';
import { CHATTER } from '../data/chatter';
import { CUSTOMERS } from '../data/customers';
import type { Customer } from '../data/customers';
import type { ModeId } from '../data/modes';
import { UNLOCKS } from '../data/unlocks';
import { newSave } from './save';
import type { Save } from './save';
import { Shift } from './shift';
import type { Order, Result } from './shift';
import type { Rng } from './tickets';

/** The stall that a mode is played in. It is never stored, and the player's own stall isn't touched. */
export function stallFor(mode: ModeId): Save {
  const { day, upgrades } = BALANCE.modes;
  return {
    ...newSave(), day, rank: BALANCE.modes[mode].rank, upgrades: [...upgrades],
    // Everyone has been before, and all the gossip is old news, so it can't earn a stamp here.
    stars: Object.fromEntries(CUSTOMERS.map((c) => [c.id, 3])),
    heard: Object.fromEntries(CHATTER.map((c) => [c.id, 1])),
  };
}

/** Why a run ended: the clock, a customer who gave up waiting, or a dog that wasn't good enough. */
export type End = { why: 'time' } | { why: 'left' | 'poor'; o: Order };

export interface RunReport { mode: ModeId; score: number; served: number; average: number; end: End }

const mix = (from: number, to: number, t: number): number => from + (to - from) * t;

/** A game with no end to the customers: time attack or arcade. */
export class Run extends Shift {
  /** Dogs that counted, and what they scored between them. */
  served = 0;
  points = 0;
  over: End | null = null;
  /** The ingredient that the last dog brought to the menu, if it did. */
  fresh: string | null = null;
  private deck: Customer[] = [];

  /** `best` is the score to beat. */
  constructor(readonly mode: ModeId, readonly best = 0, rng: Rng = Math.random) { super(stallFor(mode), rng, []); this.started = true; }

  get score(): number { return this.mode === 'time' ? this.served : this.points; }
  /** Seconds left, or null when there is no clock. */
  get left(): number | null { return this.mode === 'time' ? Math.max(0, BALANCE.modes.time.seconds - this.time) : null; }
  /** How far an arcade run has come, from 0 for just started to 1 for as hard as it gets. */
  get pace(): number { return this.mode === 'arcade' ? Math.min(1, this.served / BALANCE.modes.arcade.hardest) : 0; }
  /** Customers who will soon leave. */
  get late(): Order[] { return this.open.filter((o) => (this.patience(o) ?? 100) < BALANCE.modes.arcade.warn); }
  get report(): RunReport {
    return { mode: this.mode, score: this.score, served: this.served, average: this.served ? Math.round(this.points / this.served) : 0, end: this.over! };
  }
  override get done(): boolean { return !!this.over; }

  override update(dt: number): void {
    if (this.over) return;
    if (!this.visits.length && this.open.length < BALANCE.modes.crowd) {
      const { time, arcade } = BALANCE.modes;
      // The second and third come sooner, as in the stall, so that it gets going.
      const gap = this.mode === 'time' ? time.gap : mix(arcade.gap[0], arcade.gap[1], this.pace) * (BALANCE.day.start[this.orders.length - 1] ?? 1);
      this.visits.push({ who: this.draw(), closer: false, gap });
      this.nextIn = this.orders.length ? gap : BALANCE.day.firstArrival;
    }
    super.update(dt);
    if (this.over) return;
    if (this.left === 0) this.end({ why: 'time' });
    const gone = this.open.find((o) => this.patience(o) === 0);
    if (gone) this.end({ why: 'left', o: gone });
  }

  /** Nobody comes back until everybody has been, or while they might still be at the counter. */
  private draw(): Customer {
    const lately = new Set(this.orders.slice(-BALANCE.modes.crowd * 2).map((o) => o.who.id));
    const next = () => this.deck.findIndex((c) => !lately.has(c.id));
    if (next() < 0) this.deck = CUSTOMERS.map((c) => ({ c, sort: this.rng() })).sort((a, b) => a.sort - b.sort).map((x) => x.c);
    return this.deck.splice(next(), 1)[0];
  }

  protected override arrive(): void {
    super.arrive();
    const o = this.orders[this.orders.length - 1];
    o.perks = { ...o.perks, wait: o.perks.wait * mix(1, BALANCE.modes.arcade.wait, this.pace) };
  }

  override patience(o: Order): number | null { return this.mode === 'time' ? null : super.patience(o); }
  protected override waits(o: Order): [number, number] { return this.mode === 'time' ? [0, 0] : super.waits(o); }
  protected override get weights() { return this.mode === 'time' ? BALANCE.modes.time.weights : super.weights; }

  /** Whether a dog was good enough. */
  passes(r: Result): boolean { return r.total >= BALANCE.modes[this.mode].pass; }

  override serve(o: Order): Result | null {
    const r = this.over ? null : super.serve(o);
    // Against the clock it counts as it is handed over, not once it has been eaten.
    if (r && this.mode === 'time') this.count(r);
    return r;
  }

  protected override finished(o: Order): void {
    this.fresh = null;
    if (this.mode === 'time') return;
    if (!this.passes(o.result!)) { this.end({ why: 'poor', o }); return; }
    this.count(o.result!);
    const { rank, menuEvery } = BALANCE.modes.arcade;
    const now = Math.min(BALANCE.rank.max, rank + Math.floor(this.served / menuEvery));
    if (now > this.save.rank) this.fresh = UNLOCKS[now].item;
    this.save.rank = now;
  }

  private count(r: Result): void {
    if (!this.passes(r)) return;
    this.served++;
    this.points += r.total;
  }

  private end(end: End): void {
    if (this.over) return;
    // Good dogs that are still being eaten have been served, so they count too.
    if (this.mode === 'arcade') for (const o of this.eating) this.count(o.result!);
    this.over = end;
  }
}
