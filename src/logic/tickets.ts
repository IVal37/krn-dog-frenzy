import { BALANCE } from '../data/balance';
import { customer } from '../data/customers';
import type { FryLevel } from '../data/balance';
import type { Customer } from '../data/customers';
import { item } from '../data/ingredients';
import { unlockedIn, unlockedItems } from '../data/unlocks';

export interface Ticket {
  top: string;
  bottom: string;
  /** The third filling, which makes it an XL dog. */
  middle?: string;
  batter: string;
  coating: string;
  fry: FryLevel;
  /** Dusting, then sauces, then toppings, in the order they go on. Empty for someone who likes it bare. */
  finish: string[];
}

export type Rng = () => number;

export const pick = <T>(from: T[], rng: Rng): T => from[Math.floor(rng() * from.length)];

/** A regular's whole favourite, just as they like it. This is what goes on the specials board. */
export const recipeTicket = (id: string): Ticket => makeTicket(customer(id), BALANCE.rank.max);

/** The fillings from left to right. */
export const fillingsOn = (t: Ticket): string[] => [t.top, ...(t.middle ? [t.middle] : []), t.bottom];

/** The same order as an XL dog, with any filling you have in the middle. */
export const asXl = (t: Ticket, rank: number, rng: Rng): Ticket => ({ ...t, middle: pick(unlockedIn(rank, 'filling'), rng) });

/** How many lines a ticket has, before any drinks and sides. A dog with nothing on it says so on a line of its own. */
export const linesOn = (t: Ticket): number => 3 + fillingsOn(t).length + Math.max(1, t.finish.length);

/** Every ingredient on a ticket, once each. */
export const itemsOn = (t: Ticket): string[] => [...new Set([...fillingsOn(t), t.batter, t.coating, ...t.finish])];

export const canMake = (id: string, rank: number): boolean => {
  const have = unlockedItems(rank);
  return itemsOn(recipeTicket(id)).every((i) => have.has(i));
};

/** The one ingredient everybody wants on a craving night. It goes by the day, so it is known the evening before. */
export function cravingOn(day: number, rank: number): string {
  const pool = (['sauce', 'topping', 'dusting', 'coating'] as const).flatMap((c) => unlockedIn(rank, c)).filter((id) => id !== 'plain');
  return pool[(day * 7) % pool.length];
}

/** Works an ingredient into an order, in place of something like it. */
export function withCraving(t: Ticket, id: string): Ticket {
  const { category } = item(id);
  if (itemsOn(t).includes(id)) return t;
  if (category === 'coating' || category === 'batter') return { ...t, [category]: id };
  const finish = [...t.finish];
  const same = finish.findIndex((f) => item(f).category === category);
  if (same >= 0) finish[same] = id;
  else {
    const order = ['dusting', 'sauce', 'topping'];
    const after = finish.findIndex((f) => order.indexOf(item(f).category) > order.indexOf(category));
    finish.splice(after < 0 ? finish.length : after, 0, id);
  }
  return { ...t, finish };
}

/** The customer's favourite, with anything still locked swapped for something you have. */
export function makeTicket(who: Customer, rank: number, rng: Rng = Math.random): Ticket {
  const have = unlockedItems(rank);
  const swap = (id: string, not: string[] = []): string | null => {
    if (have.has(id)) return id;
    const options = unlockedIn(rank, item(id).category).filter((o) => !not.includes(o));
    return options.length ? pick(options, rng) : null;
  };
  const several = (ids: string[], limit: number): string[] => {
    const out: string[] = [];
    for (const id of ids.slice(0, limit)) {
      // Avoid both what is already chosen and their other favourites, which come later.
      const got = swap(id, [...out, ...ids]) ?? swap(id, out);
      if (got && !out.includes(got)) out.push(got);
    }
    return out;
  };
  const t = BALANCE.ticket;
  const { fav } = who;
  const toppings = rank >= t.thirdToppingRank ? 3 : rank >= t.secondToppingRank ? 2 : rank >= t.toppingRank ? 1 : 0;
  const dusting = fav.dusting && rank >= t.dustingRank ? swap(fav.dusting) : null;
  return {
    top: swap(fav.top)!,
    ...(fav.middle ? { middle: swap(fav.middle)! } : {}),
    bottom: swap(fav.bottom)!,
    batter: swap(fav.batter)!,
    coating: swap(fav.coating)!,
    fry: rank >= t.fryRank[fav.fry] ? fav.fry : 'golden',
    finish: [
      ...(dusting ? [dusting] : []),
      ...several(fav.sauces, rank >= t.secondSauceRank ? 2 : 1),
      ...several(fav.toppings, toppings),
    ],
  };
}
