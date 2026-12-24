import { BALANCE } from './balance';

export type ExtraKind = 'drink' | 'side';
export type ExtraStep = 'ice' | 'pour' | 'cook' | 'shake';

export interface ExtraItem {
  id: string;
  kind: ExtraKind;
  name: string;
  color: string;
  /** The first day someone can ask for it. */
  day: number;
  /** What is shaken on top, once that step has arrived. */
  top: { name: string; color: string };
}

export const EXTRAS: ExtraItem[] = [
  { id: 'banana_milk', kind: 'drink', name: 'Banana milk', color: '#ffe27a', day: 8, top: { name: 'Cookie crumbs', color: '#a0643a' } },
  { id: 'yuzu_ade', kind: 'drink', name: 'Yuzu ade', color: '#ffc53d', day: 8, top: { name: 'Yuzu peel', color: '#ff9b2f' } },
  { id: 'strawberry_milk', kind: 'drink', name: 'Strawberry milk', color: '#ff9db8', day: 14, top: { name: 'Berry bits', color: '#d92b4b' } },
  { id: 'barley_tea', kind: 'drink', name: 'Barley tea', color: '#b06a2c', day: 22, top: { name: 'Toasted grains', color: '#f0cf8e' } },
  { id: 'tteokbokki', kind: 'side', name: 'Tteokbokki', color: '#e0402a', day: 12, top: { name: 'Sesame', color: '#fff0c8' } },
  { id: 'corn_cheese', kind: 'side', name: 'Corn cheese', color: '#ffd257', day: 12, top: { name: 'Parsley', color: '#4faa4a' } },
  { id: 'butter_fries', kind: 'side', name: 'Honey butter fries', color: '#f5b83d', day: 20, top: { name: 'Sea salt', color: '#ffffff' } },
  { id: 'spicy_chicken', kind: 'side', name: 'Spicy chicken bites', color: '#c62f22', day: 26, top: { name: 'Crushed peanuts', color: '#e3bd84' } },
];

/** Short enough for a tap on the machine, or two on one line of a ticket. */
export const shortExtra = (id: string): string =>
  extraItem(id).name.replace(/ (milk|ade|bites)$/, '').replace('Honey butter fries', 'Fries').replace('Spicy chicken', 'Chicken').replace('Corn cheese', 'Corn');

const byId = new Map(EXTRAS.map((e) => [e.id, e]));
export const isExtra = (id: string): boolean => byId.has(id);
export function extraItem(id: string): ExtraItem {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown extra: ${id}`);
  return found;
}

export const extrasOn = (day: number, kind?: ExtraKind): ExtraItem[] =>
  EXTRAS.filter((e) => e.day <= day && (!kind || e.kind === kind));

/** What has to be done to make one. The later steps arrive once ingredients have stopped coming. */
export function stepsFor(kind: ExtraKind, day: number): ExtraStep[] {
  const { drinkSteps, sideSteps } = BALANCE.extras.days;
  if (kind === 'drink') return day >= drinkSteps ? ['ice', 'pour', 'shake'] : ['pour'];
  return day >= sideSteps ? ['cook', 'shake'] : ['cook'];
}
