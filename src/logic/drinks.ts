import { BALANCE } from '../data/balance';
import { FLAVORS, partsOn, TOPS } from '../data/drinks';
import type { DrinkOrder, DrinkPart } from '../data/drinks';
import type { Mark } from './checks';
import { falloff } from './scoring';
import { pick } from './tickets';
import type { Rng } from './tickets';

/** A drink somebody asked for, and what is in the cup so far. */
export interface Drink {
  want: DrinkOrder;
  flavor: string | null;
  /** How full the cup is, 0 to 1, and whether more is running into it. */
  fill: number;
  flowing: boolean;
  top: string | null;
  ice: boolean;
  /** Set once it has its lid on. */
  score: number | null;
}

const blank = () => ({ flavor: null, fill: 0, flowing: false, top: null, ice: false, score: null });
export const newDrink = (want: DrinkOrder): Drink => ({ want, ...blank() });
/** Starts again from an empty cup. */
export function redo(d: Drink): void { Object.assign(d, blank()); }
export const begun = (d: Drink): boolean => !!d.flavor || !!d.top || d.ice;

/** Makes up an order from what there is by that day. With `fresh` set it has whatever is new that day in it. */
export function orderDrink(day: number, topped: boolean, rng: Rng, fresh = false): DrinkOrder {
  const one = (from: DrinkPart[]) => {
    const all = partsOn(day, from);
    const now = fresh ? all.filter((p) => p.day === day) : [];
    return pick(now.length ? now : all, rng).id;
  };
  return { flavor: one(FLAVORS), top: topped && partsOn(day, TOPS).length ? one(TOPS) : null, ice: rng() < 0.5 };
}

/** Time passing under the tap. It shuts off by itself once the cup is running over, or right at the line with the Auto-fill cup. */
export function run(d: Drink, dt: number, auto = false): void {
  if (!d.flowing) return;
  const { seconds, line } = BALANCE.drinks.pour, most = auto ? line : 1;
  d.fill = Math.min(most, d.fill + dt / seconds);
  if (d.fill >= most) d.flowing = false;
}

/** A tap on one of the flavours. The first one starts it and the next stops it, unless it stops by itself. A cup only ever holds one flavour. */
export function tapFlavor(d: Drink, id: string, auto = false): 'pour' | 'stop' | 'other' | 'full' {
  if (d.flowing && auto) return 'full';
  if (d.flowing) { d.flowing = false; return 'stop'; }
  if (d.flavor && d.flavor !== id) return 'other';
  if (d.fill >= (auto ? BALANCE.drinks.pour.line : 1)) return 'full';
  d.flavor = id;
  d.flowing = true;
  return 'pour';
}
/** A scoop goes in, in place of any other, and comes back out if it is in already. */
export function tapTop(d: Drink, id: string): void { d.top = d.top === id ? null : id; }
export function tapIce(d: Drink): void { d.ice = !d.ice; }

/** Filled up to the green line, or past it. */
export const isRipe = (d: Drink): boolean => d.fill >= BALANCE.drinks.pour.line - BALANCE.drinks.pour.full;
export const isOver = (d: Drink): boolean => d.fill > BALANCE.drinks.pour.line + BALANCE.drinks.pour.full;

/** How far along each of its lines on the ticket is. */
export function drinkMarks(d: Drink): Mark[] {
  const { want } = d;
  const poured: Mark = !d.flavor ? 0 : d.flavor !== want.flavor || isOver(d) ? 'wrong' : isRipe(d) ? 1 : Math.min(0.95, d.fill / BALANCE.drinks.pour.line);
  return [
    poured,
    ...(want.top ? [!d.top ? 0 : d.top === want.top ? 1 : 'wrong' as const] : []),
    // Leaving it out is nothing to do, so that is done along with the pouring.
    d.ice !== want.ice ? (d.ice ? 'wrong' : 0) : want.ice || poured === 1 ? 1 : 0,
  ];
}

export function scoreDrink(d: Drink): number {
  const { pour, wrong } = BALANCE.drinks;
  const { want } = d;
  const lost = (d.flavor === want.flavor ? 0 : wrong.flavor) + (d.top === want.top ? 0 : wrong.top) + (d.ice === want.ice ? 0 : wrong.ice);
  return Math.max(0, falloff(Math.abs(d.fill - pour.line), pour.full, pour.zero) - lost);
}
/** Puts the lid on. */
export function cap(d: Drink): void { d.flowing = false; d.score = scoreDrink(d); }
