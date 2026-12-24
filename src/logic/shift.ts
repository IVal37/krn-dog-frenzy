import { BALANCE } from '../data/balance';
import { CLOSERS, CRITIC, customer } from '../data/customers';
import type { Customer } from '../data/customers';
import { item } from '../data/ingredients';
import { lookOn } from '../data/looks';
import { GUIDED } from '../data/lessons';
import { canFry, newDog } from './dog';
import type { Dog } from './dog';
import { festivalOn } from '../data/festivals';
import type { FestivalId } from '../data/festivals';
import { hasBoost, perksFor } from './perks';
import type { Perks } from './perks';
import { addPoints, collectGifts, fryerCount, isRegular, unlockedCustomers, updateStars } from './progress';
import type { Save } from './save';
import { fryZones, scoreOrder, tipFor } from './scoring';
import type { Score } from './scoring';
import { makeTicket } from './tickets';
import type { Rng, Ticket } from './tickets';

export type Stage = 'queue' | 'prep' | 'rack' | 'frying' | 'finish' | 'ready' | 'served';

export interface Result extends Score { tip: number; starChange: number }

export interface Order {
  id: number;
  who: Customer;
  closer: boolean;
  critic: boolean;
  /** Closers and critics only like exact frying. */
  exact: boolean;
  /** The tutorial order: no clock runs on it and its dog can't burn. */
  guided: boolean;
  ticket: Ticket;
  arrivedAt: number;
  takenAt: number;
  servedAt: number;
  stage: Stage;
  dog: Dog;
  fryer: number | null;
  result: Result | null;
  /** Finished the dog, so their verdict can be shown. */
  eaten: boolean;
}

interface Visit {
  who: Customer;
  closer: boolean;
  critic?: boolean;
  gap: number;
  guided?: boolean;
  /** Comes only once the stall is empty. */
  alone?: boolean;
}

export const hasCloser = (day: number, rank: number): boolean =>
  day >= BALANCE.day.closerDay && rank >= BALANCE.day.closerRank;

/** Everyone who visits, closer included. */
export function customersPerDay(day: number, rank: number): number {
  const d = BALANCE.day;
  const closer = hasCloser(day, rank) ? 1 : 0;
  const byRank = closer + Math.min(d.maxCustomers, d.baseCustomers + Math.floor((rank - 1) / d.ranksPerExtra));
  const wanted = d.early[day - 1]?.customers ?? Math.max(d.early[d.early.length - 1].customers, byRank);
  return Math.min(wanted, unlockedCustomers(rank).length + closer);
}

export interface Crowd { people: number; closer: boolean; critic: boolean }

/** Who comes on the save's current day, with boosts and festivals. `people` counts everyone. */
export function crowdFor(save: Save): Crowd {
  const { day, rank } = save;
  const closer = hasCloser(day, rank);
  const critic = festivalOn(day) === 'critic';
  const extra = (festivalOn(day) === 'lantern' ? BALANCE.festival.lanternGuests : 0) + (hasBoost(save, 'flyers') ? BALANCE.boosts.flyers : 0);
  const visitors = Math.min(unlockedCustomers(rank).length, customersPerDay(day, rank) - (closer ? 1 : 0) + extra);
  return { people: visitors + (closer ? 1 : 0) + (critic ? 1 : 0), closer, critic };
}

/** Whether flyers could bring anyone who isn't coming already. */
export function roomForMore(save: Save): boolean {
  const { people, closer, critic } = crowdFor(save);
  return people - (closer ? 1 : 0) - (critic ? 1 : 0) < unlockedCustomers(save.rank).length;
}

export function arrivalGap(day: number, rank: number): number {
  const d = BALANCE.day;
  const early = d.early[day - 1];
  if (early) return early.gap;
  const t = Math.min(1, Math.max(0, (rank - 3) / (d.fastGapRank - 3)));
  return d.slowGap + (d.fastGap - d.slowGap) * t;
}

export function planDay(save: Save, rng: Rng = Math.random): Visit[] {
  const { rank, day } = save;
  const gap = arrivalGap(day, rank);
  const { people, closer, critic } = crowdFor(save);
  const shuffled = unlockedCustomers(rank)
    .map((id) => ({ id, sort: rng() }))
    .sort((a, b) => a.sort - b.sort)
    .map((x) => x.id);
  // Anyone who has never visited comes first, so a new unlock shows up the next day.
  const fresh = shuffled.filter((id) => !(id in save.stars));
  const known = shuffled.filter((id) => id in save.stars);
  let ids = [...fresh, ...known];
  if (day === 1) ids = [GUIDED.who, ...ids.filter((id) => id !== GUIDED.who)];
  const visits: Visit[] = ids
    .slice(0, people - (closer ? 1 : 0) - (critic ? 1 : 0))
    .map((id, i) => ({ who: customer(id), closer: false, gap: i ? gap : BALANCE.day.firstArrival }));
  if (day === 1) {
    visits[0].guided = true;
    visits[1].alone = true;
  }
  if (closer) {
    const pool = rank >= BALANCE.day.secondCloserRank ? CLOSERS : CLOSERS.slice(0, 1);
    visits.push({ who: pool[day % pool.length], closer: true, gap });
  }
  if (critic) visits.splice(Math.max(1, Math.floor(visits.length / 2)), 0, { who: CRITIC, closer: false, critic: true, gap });
  if (festivalOn(day) === 'rain') visits.forEach((v, i) => { if (i) v.gap = i % 2 ? BALANCE.festival.pairGap : gap * 2; });
  return visits;
}

/** One day of play. Holds no drawing or input code. */
export class Shift {
  time = 0;
  orders: Order[] = [];
  fryers: (Order | null)[];
  readonly perks: Perks;
  readonly festival: FestivalId | null;
  /** While true nobody new arrives. */
  hold = false;
  onArrive: (o: Order) => void = () => {};
  /** The side in the oil has just reached the green window. */
  onGreen: (o: Order) => void = () => {};
  /** A customer has finished eating. */
  onEaten: (o: Order) => void = () => {};
  private visits: Visit[];
  private nextIn: number;

  constructor(readonly save: Save, private rng: Rng = Math.random) {
    this.perks = perksFor(save);
    this.festival = festivalOn(save.day);
    this.visits = planDay(save, rng);
    this.nextIn = this.visits[0].gap;
    this.fryers = new Array(fryerCount(save)).fill(null);
  }

  get toCome(): number { return this.visits.length; }
  get open(): Order[] { return this.orders.filter((o) => o.stage !== 'served'); }
  get tickets(): Order[] { return this.open.filter((o) => o.stage !== 'queue'); }
  get eating(): Order[] { return this.orders.filter((o) => o.stage === 'served' && !o.eaten); }
  get done(): boolean { return !this.visits.length && !this.open.length && !this.eating.length; }

  at(stage: Stage): Order[] { return this.orders.filter((o) => o.stage === stage); }

  update(dt: number): void {
    this.time += dt;
    const next = this.visits[0];
    if (next && !this.hold && !(next.alone && this.open.length)) {
      this.nextIn -= dt;
      if (!this.open.length) this.nextIn = Math.min(this.nextIn, BALANCE.day.idleGap);
      if (this.nextIn <= 0) this.arrive();
    }
    for (const o of this.eating) {
      if (this.time - o.servedAt < BALANCE.eatSeconds) continue;
      o.eaten = true;
      this.onEaten(o);
    }
    for (const o of this.fryers) {
      if (!o) continue;
      const { dog } = o;
      const target = BALANCE.fry.target[o.ticket.fry];
      const cooked = dt / ((dog.coating && item(dog.coating).slow) || 1);
      const before = dog.cook[dog.side];
      const green = this.greenFrom(o);
      dog.cook[dog.side] = o.guided ? Math.min(target, before + cooked) : before + cooked;
      if (before < green && dog.cook[dog.side] >= green) this.onGreen(o);
    }
  }

  private arrive(): void {
    const v = this.visits.shift()!;
    const order: Order = {
      id: this.orders.length + 1,
      who: v.guided ? v.who : { ...v.who, look: lookOn(v.who.look, v.who.id, this.save.day) },
      closer: v.closer, critic: !!v.critic, exact: v.closer || !!v.critic, guided: !!v.guided,
      ticket: v.guided ? GUIDED.ticket : makeTicket(v.who, this.save.rank, this.rng),
      arrivedAt: this.time, takenAt: 0, servedAt: 0,
      stage: 'queue', dog: newDog(), fryer: null, result: null, eaten: false,
    };
    this.orders.push(order);
    if (this.visits.length) this.nextIn = this.visits[0].gap;
    this.onArrive(order);
  }

  take(o: Order): boolean {
    if (o.stage !== 'queue') return false;
    o.takenAt = this.time;
    o.stage = 'prep';
    return true;
  }

  sendToFry(o: Order): boolean {
    if (o.stage !== 'prep' || !canFry(o.dog)) return false;
    o.stage = 'rack';
    return true;
  }

  drop(o: Order, fryer: number): boolean {
    if (o.stage !== 'rack' || fryer < 0 || fryer >= this.fryers.length || this.fryers[fryer]) return false;
    this.fryers[fryer] = o;
    o.fryer = fryer;
    o.stage = 'frying';
    return true;
  }

  flip(o: Order): boolean {
    if (o.stage !== 'frying') return false;
    o.dog.side = o.dog.side === 0 ? 1 : 0;
    return true;
  }

  pull(o: Order): boolean {
    if (o.stage !== 'frying') return false;
    this.leaveFryer(o);
    o.stage = 'finish';
    return true;
  }

  /** Where the green window starts for this order. */
  greenFrom(o: Order): number {
    return BALANCE.fry.target[o.ticket.fry] - fryZones(o.exact, this.perks.green).perfect;
  }

  /** Whether any side in the oil has reached the green, so it wants flipping or taking out. */
  get due(): boolean {
    return this.at('frying').some((o) => o.dog.cook[o.dog.side] >= this.greenFrom(o));
  }

  plate(o: Order): boolean {
    if (o.stage !== 'finish') return false;
    o.stage = 'ready';
    return true;
  }

  bin(o: Order): boolean {
    if (o.stage === 'queue' || o.stage === 'served') return false;
    this.leaveFryer(o);
    o.dog = newDog();
    o.stage = 'prep';
    return true;
  }

  serve(o: Order): Result | null {
    if (o.stage !== 'ready') return null;
    o.servedAt = this.time;
    const waits = o.guided ? [0, 0] : [o.takenAt - o.arrivedAt, o.servedAt - o.takenAt];
    const score = scoreOrder(o.ticket, o.dog, waits[0], waits[1], {
      exact: o.exact, perks: this.perks,
    });
    const tip = tipFor(score.total, {
      closer: o.closer, regular: isRegular(this.save, o.who.id), perks: this.perks,
    });
    o.result = { ...score, tip, starChange: 0 };
    o.stage = 'served';
    return o.result;
  }

  /** Turns the tutorial order into an ordinary one, with its clock starting now. */
  unguide(o: Order): void {
    o.guided = false;
    o.arrivedAt = this.time;
    if (o.stage !== 'queue') o.takenAt = this.time;
  }

  private leaveFryer(o: Order): void {
    if (o.fryer !== null) this.fryers[o.fryer] = null;
    o.fryer = null;
  }
}

export interface DayReport {
  day: number;
  orders: { name: string; closer: boolean; score: number; tip: number; stars: number; starChange: number }[];
  tips: number;
  points: number;
  average: number;
  /** Averages for the day, in percent. `clean` is the share of orders with nothing wrong or missing. */
  spread: number;
  fry: number;
  speed: number;
  clean: number;
  ranks: number[];
  /** Customers who gave a charm. */
  gifts: string[];
}

/** Banks the day's results. Nothing reaches the save until the whole day is finished. */
export function closeDay(shift: Shift): DayReport {
  const { save } = shift;
  const served = shift.at('served');
  let tips = 0;
  let points = 0;
  const orders = served.map((o) => {
    const r = o.result!;
    tips += r.tip;
    points += r.total * (o.critic ? BALANCE.festival.criticPoints : 1);
    r.starChange = o.critic ? 0 : updateStars(save, o.who.id, r.total);
    return {
      name: o.who.name, closer: o.closer, score: r.total, tip: r.tip,
      stars: save.stars[o.who.id] ?? 0, starChange: r.starChange,
    };
  });
  tips = Math.round(tips * 100) / 100;
  points = Math.round(points * shift.perks.points);
  const mean = (of: (r: Result) => number) =>
    served.length ? Math.round(served.reduce((sum, o) => sum + of(o.result!), 0) / served.length) : 0;
  const report: DayReport = {
    day: save.day, orders, tips, points,
    average: mean((r) => r.total),
    spread: mean((r) => r.spread), fry: mean((r) => r.fry), speed: mean((r) => r.speed),
    clean: mean((r) => (r.mistakes.length ? 0 : 100)),
    ranks: addPoints(save, points),
    gifts: collectGifts(save),
  };
  save.money = Math.round((save.money + tips) * 100) / 100;
  save.served += served.length;
  save.boosts = [];
  save.prize = null;
  save.day++;
  return report;
}
