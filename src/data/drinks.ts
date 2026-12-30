/** Something that goes in a cup, and the first day someone can ask for it. */
export interface DrinkPart { id: string; kind: 'flavor' | 'top'; name: string; /** Fits a third of a ticket. */ short: string; color: string; day: number }

/** Each has a colour of its own, as that is what tells them apart. */
export const FLAVORS: DrinkPart[] = [
  { id: 'banana_milk', kind: 'flavor', name: 'Banana milk', short: 'Banana', color: '#ffdc4a', day: 8 },
  { id: 'strawberry_milk', kind: 'flavor', name: 'Strawberry milk', short: 'Strawberry', color: '#ff86ab', day: 8 },
  { id: 'milk_tea', kind: 'flavor', name: 'Milk tea', short: 'Milk tea', color: '#c08a55', day: 8 },
  { id: 'matcha', kind: 'flavor', name: 'Matcha', short: 'Matcha', color: '#7cbc3f', day: 14 },
  { id: 'taro', kind: 'flavor', name: 'Taro milk', short: 'Taro', color: '#a878dc', day: 22 },
  { id: 'blue_soda', kind: 'flavor', name: 'Blue lemon soda', short: 'Blue soda', color: '#35a9f2', day: 28 },
];
/** And each of these a shape of its own. */
export const TOPS: DrinkPart[] = [
  { id: 'boba', kind: 'top', name: 'Boba pearls', short: 'Boba', color: '#3d1f17', day: 12 },
  { id: 'rainbow_jelly', kind: 'top', name: 'Rainbow jelly', short: 'Jelly', color: '#3fc46a', day: 12 },
  { id: 'star_jelly', kind: 'top', name: 'Star jelly', short: 'Stars', color: '#ffc91f', day: 17 },
  { id: 'whipped_cream', kind: 'top', name: 'Whipped cream', short: 'Cream', color: '#fffaf2', day: 25 },
];
export const DRINK_PARTS = [...FLAVORS, ...TOPS];

/** What somebody wants to drink. There is no topping until toppings have arrived. */
export interface DrinkOrder { flavor: string; top: string | null; ice: boolean }

const byId = new Map(DRINK_PARTS.map((p) => [p.id, p]));
export const isDrinkPart = (id: string): boolean => byId.has(id);
export function drinkPart(id: string): DrinkPart {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown part of a drink: ${id}`);
  return found;
}
export const partsOn = (day: number, from: DrinkPart[] = DRINK_PARTS): DrinkPart[] => from.filter((p) => p.day <= day);
export const servesDrinks = (day: number): boolean => partsOn(day, FLAVORS).length > 0;

/** Its lines on a ticket, as pictures and words. */
export const drinkLines = ({ flavor, top, ice }: DrinkOrder): { id: string; name: string }[] => [
  ...[flavor, ...(top ? [top] : [])].map((id) => ({ id, name: drinkPart(id).short })),
  ice ? { id: 'ice', name: 'Ice' } : { id: 'no_ice', name: 'No ice' },
];
export const drinkName = (d: DrinkOrder): string => [drinkPart(d.flavor).name, ...(d.top ? [drinkPart(d.top).name.toLowerCase()] : []), d.ice ? 'ice' : 'no ice'].join(', ');
