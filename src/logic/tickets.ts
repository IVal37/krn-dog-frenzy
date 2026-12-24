import { BALANCE } from '../data/balance';
import type { FryLevel } from '../data/balance';
import type { Customer } from '../data/customers';
import { item } from '../data/ingredients';
import { unlockedIn, unlockedItems } from '../data/unlocks';

export interface Ticket {
  top: string;
  bottom: string;
  batter: string;
  coating: string;
  fry: FryLevel;
  /** Dusting, then sauces, then toppings, in the order they go on. */
  finish: string[];
}

export type Rng = () => number;

export const pick = <T>(from: T[], rng: Rng): T => from[Math.floor(rng() * from.length)];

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
  const toppings = rank >= t.secondToppingRank ? 2 : rank >= t.toppingRank ? 1 : 0;
  const dusting = fav.dusting && rank >= t.dustingRank ? swap(fav.dusting) : null;
  return {
    top: swap(fav.top)!,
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
