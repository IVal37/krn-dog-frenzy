import type { Look } from '../data/looks';
import { BALANCE } from '../data/balance';
import { CLOSERS, CRITIC, customer, MOON, STRANGER } from '../data/customers';
import type { Customer } from '../data/customers';
import { item } from '../data/ingredients';
import { lookOn } from '../data/looks';
import { GUIDED } from '../data/lessons';
import { canFry, newDog } from './dog';
import type { Dog } from './dog';
import { festivalOn } from '../data/festivals';
import type { FestivalId } from '../data/festivals';
import { servesDrinks } from '../data/drinks';
import type { DrinkOrder } from '../data/drinks';
import { guest, GUESTS, guestWith } from '../data/guests';
import type { Brings } from '../data/guests';
import { twistOn } from '../data/nights';
import { STORIES, USUAL, WITNESS } from '../data/stories';
import type { Ending } from '../data/stories';
import type { TwistId } from '../data/nights';
import { freshen, stampAll } from './book';
import type { PageId } from '../data/book';
import { newDrink, orderDrink, run } from './drinks';
import type { Drink } from './drinks';
import { hasBonus, hasBoost, perksFor, specialOf, withSpecial } from './perks';
import type { Perks } from './perks';
import { track } from '../data/tracks';
import type { TrackId } from '../data/tracks';
import { addPoints, collectGifts, collectSong, fryerCount, isRegular, owesTape, unlockedCustomers, updateStars } from './progress';
import type { Save } from './save';
import { falloff, fryZones, scoreOrder, tipFor } from './scoring';
import type { Score } from './scoring';
import { photoDue } from './fixup';
import { awayFrom, favour, finishShop, gohDue, knowsMoon, playsTonight, singerWanted, Tale, talesOn } from './tale';
import { catsOvernight, newcomer } from './cats';
import { asXl, canMake, cravingOn, itemsOn, makeTicket, pick, recipeTicket, withCraving } from './tickets';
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
  /** A dog off the specials board, and whose recipe it is. */
  special: boolean;
  recipe: string | null;
  /** A drink to go with it. A customer with two dogs has theirs on the first. */
  drink: Drink | null;
  /** Every dog of a customer who wants more than one, the first one first. */
  party: Order[] | null;
  /** The bonuses this order gets, which are more than the night's for a special. */
  perks: Perks;
  /** They only asked for their usual, so the ticket doesn't say what it is. Showing them the napkin puts that on it. */
  secret: 'unread' | 'read' | null;
  /** Seconds more that they are happy to wait once they have ordered. */
  grace: number;
}

/** The order that stands for its customer. Only a second dog isn't. */
export const isLead = (o: Order): boolean => !o.party || o.party[0] === o;
export const leadOf = (o: Order): Order => o.party?.[0] ?? o;
/** Everything a customer ordered. */
export const orderOf = (o: Order): Order[] => o.party ?? [o];

/** Seconds a customer takes to eat. */
export const eatTime = (o: Order): number => BALANCE.eatSeconds * (o.party ? BALANCE.eatTwo : 1);
/** The drink still to be made for a customer. */
export function toMake(o: Order): Drink | null {
  const { drink } = leadOf(o);
  return o.stage !== 'queue' && o.stage !== 'served' && drink?.score === null ? drink : null;
}

/** The verdict on everything a customer ordered, as one. */
export function verdictOf(o: Order): Result {
  const all = orderOf(o).map((x) => x.result!);
  if (all.length === 1) return all[0];
  const mean = (of: (r: Result) => number) => all.reduce((sum, r) => sum + of(r), 0) / all.length;
  return {
    spread: mean((r) => r.spread), fry: mean((r) => r.fry), speed: mean((r) => r.speed), total: Math.round(mean((r) => r.total)),
    mistakes: all.flatMap((r) => r.mistakes), tip: Math.round(all.reduce((sum, r) => sum + r.tip, 0) * 100) / 100, starChange: all[0].starChange,
  };
}

export interface Visit {
  who: Customer;
  closer: boolean;
  critic?: boolean;
  gap: number;
  guided?: boolean;
  /** Comes only once the stall is empty. */
  alone?: boolean;
  /** Orders what is on the specials board. */
  special?: boolean;
  drink?: DrinkOrder;
  /** Wants three fillings instead of two. */
  xl?: boolean;
  /** A second dog: somebody's favourite, or the special. */
  second?: { fav: string } | 'special';
  /** The stranger, who only asks for his usual. */
  secret?: boolean;
  /** One of the two who opened the shop, on the night that they both come. */
  partner?: boolean;
}

export const hasCloser = (day: number, rank: number): boolean =>
  day >= BALANCE.day.closerDay && rank >= BALANCE.day.closerRank;

/** Who comes last tonight, and whether it is a guest's first visit or a return with something harder. */
export interface Closing { who: Customer; news: 'new' | 'back' | null }
export function closerOn(save: Save): Closing | null {
  const { day, rank, stars, closers } = save;
  // The critic has the end of his night to himself. A guest who is due comes the night after.
  if (festivalOn(day) === 'critic') return null;
  // A new guest always comes on their day, or one a night to a stall that is already past it.
  const due = GUESTS.find((g) => g.day <= day && !(g.id in stars));
  if (due) return { who: customer(due.id), news: 'new' };
  if (gohDue(save)) return { who: customer('goh'), news: null };
  if (!hasCloser(day, rank)) return null;
  const back = GUESTS.find((g) => g.back === day);
  if (back) return { who: customer(back.id), news: 'back' };
  const usual = CLOSERS.filter((c) => !guest(c.id)).slice(0, rank >= BALANCE.day.secondCloserRank ? undefined : 1);
  const pool = [...usual, ...GUESTS.filter((g) => g.id in stars && g.day <= day && g.back !== day + 1).map((g) => customer(g.id))];
  const star = singerWanted(save) && pool.find((c) => c.id === 'luna');
  if (star) return { who: star, news: null };
  // Whoever has been away the longest, but nobody who is about to turn up with a story instead.
  const story = STORIES.filter((s) => !save.tales[s.id] && day >= s.day && s.met.every((id) => id in stars)).map((s) => s.who);
  // Nor the pop star, until the band is looking for her.
  if (story.includes('bex')) story.push('luna');
  // Nor Mr. Goh on the night before he comes about the street.
  if (!save.tales.street && day + 1 === STORIES.find((s) => s.id === 'street')!.day) story.push('goh');
  const free = pool.filter((c) => !story.includes(c.id));
  const who = (free.length ? free : pool).reduce((a, b) => (closers.indexOf(b.id) < closers.indexOf(a.id) ? b : a));
  return { who, news: null };
}

/** Everyone who visits, closer included. */
export function customersPerDay(day: number, rank: number): number {
  const d = BALANCE.day;
  const closer = hasCloser(day, rank) ? 1 : 0;
  const byRank = closer + Math.min(d.maxCustomers, d.baseCustomers + Math.floor((rank - 1) / d.ranksPerExtra));
  const wanted = d.early[day - 1]?.customers ?? Math.max(d.early[d.early.length - 1].customers, byRank);
  return Math.min(wanted, unlockedCustomers(rank).length + closer);
}

/** `twist` is what makes the night different, and `craving` the ingredient on a craving night. */
export interface Crowd { people: number; closer: boolean; critic: boolean; twist: TwistId | null; craving: string | null }

/** Everybody who might come tonight. */
const around = (save: Save): string[] => { const away = awayFrom(save); return unlockedCustomers(save.rank).filter((id) => !away.includes(id)); };

/** Who comes on the save's current day, with boosts and festivals. `people` counts everyone. */
export function crowdFor(save: Save): Crowd {
  const { day, rank } = save;
  const critic = festivalOn(day) === 'critic' || talesOn(save).critic;
  // He takes the place of the closer, whichever night he comes on.
  const closer = !critic && !!closerOn(save);
  const twist = twistOn(day)?.id ?? null;
  const usual = Math.max(2, customersPerDay(day, rank) - (hasCloser(day, rank) ? 1 : 0) + ((twist && BALANCE.twists[twist].guests) || 0));
  const extra = (festivalOn(day) === 'lantern' ? BALANCE.festival.lanternGuests : 0) + (hasBoost(save, 'flyers') ? BALANCE.boosts.flyers : 0) + (hasBonus(save, 'guest') ? 1 : 0) + (playsTonight(save) === 'luna' ? 1 : 0);
  const visitors = Math.min(around(save).length, usual + extra);
  return { people: visitors + (closer ? 1 : 0) + (critic ? 1 : 0), closer, critic, twist, craving: twist === 'craving' ? cravingOn(day, rank) : null };
}

/** Whether flyers could bring anyone who isn't coming already. */
export function roomForMore(save: Save): boolean {
  const { people, closer, critic } = crowdFor(save);
  return people - (closer ? 1 : 0) - (critic ? 1 : 0) < around(save).length;
}

export function arrivalGap(day: number, rank: number): number {
  const d = BALANCE.day;
  const early = d.early[day - 1];
  if (early) return early.gap;
  const t = Math.min(1, Math.max(0, (rank - 3) / (d.fastGapRank - 3)));
  return d.slowGap + (d.fastGap - d.slowGap) * t;
}

/** The first so many of `ids`, with everyone who is needed tonight among them but never first, and `host` last if they come at all, as they have only just left. */
function castFor(ids: string[], count: number, needs: string[], host?: string): string[] {
  const out = ids.slice(0, count);
  for (const id of needs.filter((x) => !out.includes(x))) {
    for (let i = out.length - 1; i > 0; i--) if (!needs.includes(out[i])) { out[i] = id; break; }
  }
  if (host && out.includes(host)) out.push(...out.splice(out.indexOf(host), 1));
  // Whoever has the answer never opens the night.
  const last = needs[needs.length - 1];
  if (out.length > 1 && out[0] === last) [out[0], out[1]] = [out[1], out[0]];
  return out;
}

export function planDay(save: Save, rng: Rng = Math.random): Visit[] {
  const { rank, day } = save;
  const { people, critic, twist, craving } = crowdFor(save);
  const closer = critic ? null : closerOn(save);
  const gap = arrivalGap(day, rank) * ((twist && BALANCE.twists[twist].gap) || 1);
  const shuffled = around(save)
    .map((id) => ({ id, sort: rng() * (owesTape(save, id) ? BALANCE.day.tapes : 1) }))
    .sort((a, b) => a.sort - b.sort)
    .map((x) => x.id);
  // Anyone who has never visited comes first, so a new unlock shows up the next day.
  const fresh = shuffled.filter((id) => !(id in save.stars));
  const known = shuffled.filter((id) => id in save.stars);
  let ids = [...fresh, ...known];
  if (day === 1) ids = [GUIDED.who, ...ids.filter((id) => id !== GUIDED.who)];
  const tale = talesOn(save);
  const visits: Visit[] = castFor(ids, people - (closer ? 1 : 0) - (critic ? 1 : 0), tale.needs.filter((id) => id !== closer?.who.id), (tale.photo ?? tale.opens ?? tale.again)?.who)
    .map((id, i) => ({ who: customer(id), closer: false, gap: i ? gap : BALANCE.day.firstArrival }));
  // The stranger takes the place of somebody who has been before, and isn't needed.
  const seat = tale.stranger || tale.pair ? visits.findIndex((v, i) => i > 0 && v.who.id in save.stars && !tale.needs.includes(v.who.id)) : -1;
  if (seat >= 0) visits[seat] = { who: knowsMoon(save) ? { ...STRANGER, name: MOON } : STRANGER, closer: false, gap, secret: true, partner: tale.pair };
  if (tale.pair && seat >= 0) {
    // He comes in right behind her.
    const [him] = visits.splice(seat, 1), her = visits.findIndex((v) => v.who.id === WITNESS);
    visits[her].partner = true;
    visits.splice(her + 1, 0, him);
  }
  if (day === 1) {
    visits[0].guided = true;
    visits[1].alone = true;
  }
  if (closer) {
    const last: Visit = { who: closer.who, closer: true, gap };
    // Guests always want what they are known for.
    const brings = guest(closer.who.id)?.brings;
    // Whatever is new tonight goes in it.
    if (brings === 'drink' || brings === 'top') last.drink = orderDrink(day, brings === 'top' || guestWith('top').id in save.stars, rng, true);
    if (brings === 'pair') last.second = { fav: 'parrot' };
    visits.push(last);
  }
  if (critic) visits.push({ who: CRITIC, closer: false, critic: true, gap });
  // A quick start, and room to breathe after it.
  BALANCE.day.start.forEach((share, i) => { if (visits[i + 1]) visits[i + 1].gap *= share; });
  if (festivalOn(day) === 'rain') visits.forEach((v, i) => { if (i) v.gap = i % 2 ? BALANCE.festival.pairGap : gap * 2; });
  // There is more going on by the time the sixth one comes.
  const { later } = BALANCE.day;
  visits.forEach((v, i) => { if (i >= 5 && v.gap !== BALANCE.festival.pairGap) v.gap += later[Math.min(i - 5, later.length - 1)]; });

  // Close enough behind to see who it is.
  if (tale.pair) visits.forEach((v, i) => { if (v.secret) { if (visits[i + 1]) visits[i + 1].gap += v.gap - BALANCE.stories.behind; v.gap = BALANCE.stories.behind; } });

  /** Whether regulars may ask for something. A guest has to introduce it first, and has the night to themselves when they show it off again. */
  const introduced = (what: Brings): boolean => {
    const { id } = guestWith(what);
    return id in save.stars && !(closer?.news === 'back' && closer.who.id === id);
  };
  const usual = visits.filter((v) => !v.closer && !v.critic && !v.secret && !v.partner);
  // Once it has been introduced, something different is only for people who have been before, and the guest who brought it.
  const regulars = usual.filter((v) => v.who.id in save.stars);
  const { party, special, drinks, xl } = BALANCE;
  const board = specialOf(save);
  // Every night has somebody who wants two dogs, and now and then somebody else does, unless the closer does. Nobody has time for it on a hurried night.
  if (day >= party.day && introduced('pair') && twist !== 'quick') {
    const more = !visits.some((v) => v.second) && rng() < party.chance;
    for (let n = more ? 2 : 1; n > 0; n--) {
      // Among the last to come.
      const able = regulars.filter((v) => !v.second);
      if (!able.length) break;
      const couple = pick(able.slice(-5), rng);
      const friends = unlockedCustomers(rank).filter((id) => id !== couple.who.id);
      couple.second = board && rng() < 0.5 ? 'special' : { fav: pick(friends, rng) };
    }
  }
  if (board) {
    const wanted = (people >= special.manyFrom ? special.many : special.orders) + (craving && itemsOn(recipeTicket(board)).includes(craving) ? 1 : 0);
    // Whoever shared it, and anyone new, would rather have their own.
    const own = (v: Visit) => (v.who.id === board ? 2 : 0) + (v.who.id in save.stars ? 0 : 1);
    usual.filter((v) => !v.second).map((v) => ({ v, sort: own(v) + rng() })).sort((a, b) => a.sort - b.sort).slice(0, wanted).forEach(({ v }) => { v.special = true; });
  }
  if (day >= xl.day && introduced('xl')) {
    const able = regulars.filter((v) => !v.second && !v.special);
    const hungry = able.filter(() => rng() < xl.chance);
    if (!hungry.length && able.length) hungry.push(pick(able, rng));
    for (const v of hungry) v.xl = true;
  }
  if (servesDrinks(day) && introduced('drink')) {
    const thirsty = regulars.filter(() => rng() < drinks.chance);
    if (!thirsty.length && regulars.length) thirsty.push(regulars[0]);
    // Something new is always asked for on its first day.
    thirsty.forEach((v, i) => { v.drink = orderDrink(day, introduced('top'), rng, !i); });
  }
  return visits;
}

/** One day of play. Holds no drawing or input code. */
export class Shift {
  time = 0;
  orders: Order[] = [];
  fryers: (Order | null)[];
  readonly perks: Perks;
  readonly festival: FestivalId | null;
  readonly twist: TwistId | null;
  readonly craving: string | null;
  /** Conversations in the line that the player has heard tonight. */
  readonly heard: string[] = [];
  /** While true nobody new arrives. */
  hold = false;
  /** Whether anybody's order has been taken. Until then the first customer waits as long as it takes, so there is time to look around. */
  started = false;
  onArrive: (o: Order) => void = () => {};
  /** The side in the oil has just reached the green window. */
  onGreen: (o: Order) => void = () => {};
  /** A customer has finished eating. */
  onEaten: (o: Order) => void = () => {};
  protected visits: Visit[];
  protected nextIn: number;

  /** `tale` is what else happens tonight. A run has none. */
  constructor(readonly save: Save, protected rng: Rng = Math.random, visits?: Visit[], readonly tale: Tale | null = visits ? null : new Tale(save)) {
    this.perks = perksFor(save);
    this.festival = festivalOn(save.day);
    ({ twist: this.twist, craving: this.craving } = crowdFor(save));
    this.visits = visits ?? planDay(save, rng);
    this.nextIn = this.visits[0]?.gap ?? 0;
    this.fryers = new Array(fryerCount(save)).fill(null);
  }

  get toCome(): number { return this.visits.length; }
  get open(): Order[] { return this.orders.filter((o) => o.stage !== 'served'); }
  get tickets(): Order[] { return this.open.filter((o) => o.stage !== 'queue'); }
  get eating(): Order[] { return this.orders.filter((o) => o.stage === 'served' && !o.eaten); }
  get done(): boolean { return !this.visits.length && !this.open.length && !this.eating.length; }

  at(stage: Stage): Order[] { return this.orders.filter((o) => o.stage === stage); }

  update(dt: number): void {
    if (this.orders.length && !this.started) return;
    this.time += dt;
    const next = this.visits[0];
    if (next && !this.hold && !(next.alone && this.open.length)) {
      this.nextIn -= dt;
      if (!this.open.length) this.nextIn = Math.min(this.nextIn, BALANCE.day.idleGap);
      if (this.nextIn <= 0) this.arrive();
    }
    for (const o of this.eating) {
      if (this.time - o.servedAt < eatTime(o)) continue;
      o.eaten = true;
      this.finished(o);
      if (isLead(o)) { this.tale?.eaten(o); this.onEaten(o); }
    }
    for (const o of this.tickets) if (o.drink) run(o.drink, dt, this.save.upgrades.includes('autofill'));
    for (const o of this.fryers) {
      if (!o) continue;
      const { dog } = o;
      const target = BALANCE.fry.target[o.ticket.fry];
      const cooked = dt / BALANCE.fry.slow / ((dog.coating && item(dog.coating).slow) || 1);
      const before = dog.cook[dog.side];
      const green = this.greenFrom(o);
      dog.cook[dog.side] = o.guided ? Math.min(target, before + cooked) : before + cooked;
      if (before < green && dog.cook[dog.side] >= green) this.onGreen(o);
    }
  }

  /** A dog has just been eaten. */
  protected finished(_: Order): void {}

  protected arrive(): void {
    const v = this.visits.shift()!;
    // She has to have the right sleeves on to be recognised by them.
    const plain = v.guided || v.partner || (v.who.id === WITNESS && !!this.tale?.items.includes('half'));
    const who = plain ? v.who : { ...v.who, look: lookOn(v.who.look, v.who.id, this.save.day) };
    const board = specialOf(this.save);
    // Some people remember what was done for them, or to them.
    const kind = this.tale ? favour(this.save, who.id) : 1;
    const perks = kind === 1 ? this.perks : { ...this.perks, tip: this.perks.tip * kind };
    const add = (special: boolean, ticket: Ticket): Order => {
      const o: Order = {
        id: this.orders.length + 1, who,
        closer: v.closer, critic: !!v.critic, exact: v.closer || !!v.critic, guided: !!v.guided,
        ticket, arrivedAt: this.time, takenAt: 0, servedAt: 0,
        stage: 'queue', dog: newDog(!!ticket.middle), fryer: null, result: null, eaten: false,
        special, recipe: special ? board : null, drink: null, party: null, perks: special ? withSpecial(perks, board!) : perks, secret: v.secret ? (v.who.name === MOON ? 'read' : 'unread') : null, grace: 0,
      };
      this.orders.push(o);
      return o;
    };
    const own = (from: Customer) => this.tonight(makeTicket(from, this.save.rank, this.rng));
    const fromBoard = () => ({ ...recipeTicket(board!), ...(this.twist === 'crispy' ? { fry: 'extra' as const } : {}) });
    const order = add(!!v.special, v.guided ? GUIDED.ticket : v.secret ? USUAL : v.special ? fromBoard() : v.xl ? asXl(own(v.who), this.save.rank, this.rng) : own(v.who));
    order.drink = v.drink ? newDrink(v.drink) : null;
    if (v.second) {
      const two = v.second === 'special';
      order.party = [order, add(two, v.second === 'special' ? fromBoard() : own(customer(v.second.fav)))];
      order.party[1].party = order.party;
    }
    const { drinks, party, xl } = BALANCE;
    for (const o of orderOf(order)) o.grace = (order.drink ? drinks.seconds : 0) + (order.party ? party.seconds : 0) + (orderOf(order).some((x) => x.dog.xl) ? xl.seconds : 0) + (v.secret || v.partner ? BALANCE.stories.grace : 0);
    if (this.visits.length) this.nextIn = this.visits[0].gap;
    this.onArrive(order);
  }

  /** Tonight's twist, worked into an order. */
  private tonight(t: Ticket): Ticket {
    if (this.craving) return withCraving(t, this.craving);
    return this.twist === 'crispy' ? { ...t, fry: 'extra' } : t;
  }

  take(o: Order): boolean {
    if (o.stage !== 'queue') return false;
    this.started = true;
    for (const x of orderOf(o)) { x.takenAt = this.time; x.stage = 'prep'; }
    return true;
  }

  sendToFry(o: Order): boolean {
    if (o.stage !== 'prep' || !canFry(o.dog)) return false;
    o.stage = 'rack';
    return true;
  }

  /** Whether a dog can still come back off the Finish tray, because nothing has been put on it there. */
  canTakeBack(o: Order): boolean { return o.stage === 'finish' && !o.dog.log.length; }

  /** Into the oil, from the rack or back off the Finish tray. */
  drop(o: Order, fryer: number): boolean {
    if ((o.stage !== 'rack' && !this.canTakeBack(o)) || fryer < 0 || fryer >= this.fryers.length || this.fryers[fryer]) return false;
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
    return BALANCE.fry.target[o.ticket.fry] - fryZones(o.exact, o.perks.green, o.perks.wide).perfect;
  }

  /** Whether the side in the oil has reached the green, so it wants flipping or taking out. */
  isDue(o: Order): boolean { return o.stage === 'frying' && o.dog.cook[o.dog.side] >= this.greenFrom(o); }
  get due(): boolean { return this.at('frying').some((o) => this.isDue(o)); }

  plate(o: Order): boolean {
    if (o.stage !== 'finish') return false;
    o.stage = 'ready';
    return true;
  }

  bin(o: Order): boolean {
    if (o.stage === 'queue' || o.stage === 'served') return false;
    this.leaveFryer(o);
    o.dog = newDog(o.dog.xl);
    o.stage = 'prep';
    return true;
  }

  /** What a customer is still waiting for: another of their dogs, or their drink. */
  missing(o: Order): Order | Drink | null {
    return orderOf(o).find((x) => x.stage !== 'ready') ?? toMake(o);
  }

  /** How much of the current part of the speed score is left, in percent, or null when nobody is counting. */
  patience(o: Order): number | null {
    if (o.guided) return 100;
    const { wait, queue } = o.perks;
    const { take, fulfil } = BALANCE.speed;
    return o.stage === 'queue'
      ? falloff(this.time - o.arrivedAt, take.full * wait * queue, take.zero * wait * queue)
      : falloff(Math.max(0, this.time - o.takenAt - o.grace), fulfil.full * wait, fulfil.zero * wait);
  }

  /** Seconds a served customer waited to order, and then for their food. */
  protected waits(o: Order): [number, number] { return o.guided ? [0, 0] : [o.takenAt - o.arrivedAt, Math.max(0, o.servedAt - o.takenAt - o.grace)]; }
  /** What each part of a score is worth tonight, if that isn't the usual. */
  protected get weights(): typeof BALANCE.weights | undefined { return this.twist ? BALANCE.twists[this.twist].weights : undefined; }

  /** Hands over everything a customer ordered, once all of it is ready. */
  serve(o: Order): Result | null {
    if (this.missing(o)) return null;
    const all = orderOf(o);
    const { party } = BALANCE;
    for (const x of all) {
      x.servedAt = this.time;
      const drink = x.drink?.score;
      const score = scoreOrder(x.ticket, x.dog, ...this.waits(x), { exact: x.exact, perks: x.perks, drink, weights: this.weights });
      const tip = tipFor(score.total, { closer: x.closer, regular: isRegular(this.save, x.who.id), perks: x.perks, drink, xl: x.dog.xl });
      x.result = { ...score, tip, starChange: 0 };
      x.stage = 'served';
    }
    if (all.length > 1 && all.every((x) => x.result!.total >= party.goodAt)) for (const x of all) x.result!.tip = Math.round(x.result!.tip * (1 + party.bonus) * 100) / 100;
    return verdictOf(o);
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
  /** Everybody who was served, in the order they were. `total` and the rest are out of 100. */
  orders: { name: string; look: Look; closer: boolean; critic: boolean; score: number; tip: number; stars: number; starChange: number }[];
  tips: number;
  points: number;
  average: number;
  /** Averages for the day, in percent. `clean` is the share of orders with nothing wrong or missing. */
  spread: number;
  fry: number;
  speed: number;
  clean: number;
  /** The same for the drinks, or null if nobody had one. */
  drinks: number | null;
  ranks: number[];
  /** Customers who gave a charm. */
  gifts: string[];
  /** Music that somebody shared. It waits for a night when nothing else is going on. */
  song: TrackId | null;
  /** Who shared the recipe for their favourite, if anyone did. */
  recipe: string | null;
  /** New stamps in the book, and pages that they finished. */
  stamps: { page: PageId; id: string }[];
  pages: PageId[];
  /** What the paper says about any story that ended. */
  paper: Ending[];
  /** Fish for the cats. */
  fish: number;
}

/** Banks the day's results. Nothing reaches the save until the whole day is finished. */
export function closeDay(shift: Shift): DayReport {
  const { save } = shift;
  const served = shift.at('served');
  let tips = 0;
  let points = 0;
  let recipe: string | null = null;
  const count = (into: Record<string, number>, id: string) => { into[id] = (into[id] ?? 0) + 1; };
  const { book } = save;
  for (const id of shift.heard) save.heard[id] = save.day;
  for (const o of served) {
    const { total } = o.result!;
    points += total * (o.critic ? BALANCE.festival.criticPoints : 1) * o.perks.points;
    for (const id of [...itemsOn(o.ticket), ...(o.drink ? [o.drink.want.flavor, ...(o.drink.want.top ? [o.drink.want.top] : [])] : [])]) {
      count(book.used, id);
      if (total >= BALANCE.book.good) count(book.good, id);
    }
    if (o.recipe && total >= BALANCE.book.good) count(book.specials, o.recipe);
  }
  const orders = served.filter(isLead).map((o) => {
    const r = verdictOf(o);
    tips += r.tip;
    // The stranger has no stars to win. His stamp in the book comes with the end of his story.
    if (!o.secret) {
      count(book.visits, o.who.id);
      book.best[o.who.id] = Math.max(book.best[o.who.id] ?? 0, r.total);
    }
    // Only somebody who was already a regular shares a recipe, and only one a night.
    if (!recipe && !o.critic && r.total >= BALANCE.special.offerAt && isRegular(save, o.who.id) && !save.recipes.includes(o.who.id) && canMake(o.who.id, save.rank)) recipe = o.who.id;
    r.starChange = o.critic || o.secret ? 0 : updateStars(save, o.who.id, r.total);
    return {
      name: o.who.name, look: o.who.look, closer: o.closer, critic: o.critic, score: r.total, tip: r.tip,
      stars: save.stars[o.who.id] ?? 0, starChange: r.starChange,
    };
  });
  tips = Math.round(tips * 100) / 100;
  points = Math.round(points);
  const mean = (of: (r: Result) => number) =>
    served.length ? Math.round(served.reduce((sum, o) => sum + of(o.result!), 0) / served.length) : 0;
  const poured = served.flatMap((o) => o.drink?.score ?? []);
  const night = shift.festival ?? shift.twist;
  if (night && served.length) book.nights[night] = Math.max(book.nights[night] ?? 0, mean((r) => r.total));
  if (recipe) save.recipes.push(recipe);
  const paper = shift.tale?.bank((id) => customer(id).name) ?? [];
  if (shift.tale && photoDue(save)) paper.push(finishShop(save));
  const free = !shift.tale?.eventful && !paper.length && !newcomer(save) && !(recipe && save.recipes.length === 1);
  const gifts = collectGifts(save), song = free ? collectSong(save) : null;
  const report: DayReport = {
    day: save.day, orders, tips, points,
    average: mean((r) => r.total),
    spread: mean((r) => r.spread), fry: mean((r) => r.fry), speed: mean((r) => r.speed),
    clean: mean((r) => (r.mistakes.length ? 0 : 100)),
    drinks: poured.length ? Math.round(poured.reduce((a, b) => a + b, 0) / poured.length) : null,
    ranks: addPoints(save, points),
    gifts, song,
    recipe, paper, fish: catsOvernight(save, mean((r) => r.total)), ...stampAll(save),
  };
  // The stamp book has the details, for whenever there is time to look.
  for (const id of [...gifts, ...(song ? [track(song).giver!] : [])]) freshen(save, 'customers', id);
  if (recipe) freshen(save, 'specials', recipe);
  save.money = Math.round((save.money + tips) * 100) / 100;
  save.served += served.length;
  save.boosts = [];
  save.prize = null;
  const last = served.find((o) => o.closer)?.who.id;
  if (last) save.closers = [...save.closers.filter((id) => id !== last), last];
  save.day++;
  return report;
}
