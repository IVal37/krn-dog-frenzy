import { BALANCE } from '../data/balance';
import { item } from '../data/ingredients';
import type { Category } from '../data/ingredients';
import { emptyGrid, FRONT_ROWS, mean, ROWS } from './grid';
import type { Grid } from './grid';

export interface Dog {
  /** The two fillings. Players see `top` as the left filling and `bottom` as the right filling, which is how the skewer lies on the bench. */
  top: string | null;
  bottom: string | null;
  /** Longer, with room for one more filling in between. */
  xl: boolean;
  middle: string | null;
  batter: string | null;
  coating: string | null;
  layers: Record<string, Grid>;
  /** Finishing items in the order they were first used. */
  log: string[];
  /** How cooked each side is: [front, back]. This is seconds in the oil, or a little less under a thick coating. */
  cook: [number, number];
  /** Which side is in the oil now. */
  side: 0 | 1;
  /** Where sauce was poured, for drawing only. */
  drizzles: { item: string; pts: number[] }[];
}

export const newDog = (xl = false): Dog => ({
  top: null, bottom: null, xl, middle: null, batter: null, coating: null,
  layers: {}, log: [], cook: [0, 0], side: 1, drizzles: [],
});

/** How many rows of the surface a layer is judged on. */
export const rowsFor = (category: Category): number =>
  category === 'sauce' || category === 'topping' ? FRONT_ROWS : ROWS;

export function layer(dog: Dog, id: string): Grid {
  return (dog.layers[id] ??= emptyGrid());
}

/** Returns the layer to add to, or null if a different batter or coating is already on. */
export function startLayer(dog: Dog, id: string): Grid | null {
  const { category } = item(id);
  if (category === 'batter' || category === 'coating') {
    if (dog[category] && dog[category] !== id) return null;
    dog[category] = id;
  } else if (!dog.log.includes(id)) dog.log.push(id);
  return layer(dog, id);
}

/** Ignores an accidental dab. */
export function used(dog: Dog, id: string): boolean {
  const grid = dog.layers[id];
  return !!grid && mean(grid, rowsFor(item(id).category)) >= BALANCE.usedThreshold;
}

/** Enough is on for the dog to look finished, even if a little more would score higher. */
export function coated(dog: Dog, id: string): boolean {
  const grid = dog.layers[id];
  return !!grid && mean(grid, rowsFor(item(id).category)) >= 0.5;
}

export type Slot = 'top' | 'middle' | 'bottom';
/** Where fillings go, from left to right. */
export const slotsOf = (dog: Dog): Slot[] => (dog.xl ? ['top', 'middle', 'bottom'] : ['top', 'bottom']);
/** How long it is, next to a normal one. */
export const lengthOf = (dog: Dog): number => (dog.xl ? BALANCE.xl.length : 1);

export const hasFillings = (dog: Dog): boolean => slotsOf(dog).every((s) => dog[s]);

export const canFry = (dog: Dog): boolean =>
  hasFillings(dog) && !!dog.batter && mean(layer(dog, dog.batter)) >= BALANCE.minBatterToFry;

export const isEmpty = (dog: Dog): boolean => slotsOf(dog).every((s) => !dog[s]);
