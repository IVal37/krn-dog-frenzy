import type { FryLevel } from './balance';

export type Category = 'filling' | 'batter' | 'coating' | 'dusting' | 'sauce' | 'topping';

export interface Ingredient {
  id: string;
  name: string;
  category: Category;
  color: string;
  /** How many times longer a dog coated in this takes to cook. */
  slow?: number;
}

const list = (category: Category, rows: [string, string, string, number?][]): Ingredient[] =>
  rows.map(([id, name, color, slow]) => ({ id, name, category, color, slow }));

export const INGREDIENTS: Ingredient[] = [
  ...list('filling', [
    ['sausage', 'Sausage', '#c8503c'],
    ['mozzarella', 'Mozzarella', '#ffedb4'],
    ['cheddar', 'Cheddar', '#f7a823'],
    ['rice_cake', 'Rice cake', '#f7f5fa'],
    ['fish_cake', 'Fish cake', '#d9a765'],
  ]),
  ...list('batter', [
    ['classic', 'Classic batter', '#f6dfa4'],
    ['squid_ink', 'Squid ink batter', '#3a3846'],
    ['sweet_potato', 'Sweet potato batter', '#b98ad0'],
  ]),
  ...list('coating', [
    ['plain', 'Plain (no coating)', '#f6dfa4'],
    ['panko', 'Panko', '#f5e0ac'],
    ['potato', 'Potato cubes', '#f7dc84', 1.2],
    ['ramen', 'Crushed ramen', '#f1cc6c', 1.2],
    ['cornflakes', 'Cornflakes', '#eda53f'],
    ['crispy_rice', 'Crispy rice', '#fbf1d9'],
  ]),
  ...list('dusting', [
    ['sugar', 'Sugar', '#ffffff'],
    ['cinnamon', 'Cinnamon sugar', '#b5713a'],
    ['cheese_powder', 'Cheese powder', '#ffb22e'],
    ['injeolmi', 'Injeolmi powder', '#d9ba86'],
  ]),
  ...list('sauce', [
    ['ketchup', 'Ketchup', '#d92b2b'],
    ['mustard', 'Mustard', '#f5c518'],
    ['spicy_mayo', 'Spicy mayo', '#ff9466'],
    ['gochujang', 'Gochujang', '#9e1b1b'],
    ['honey_butter', 'Honey butter', '#ffd978'],
    ['sweet_chili', 'Sweet chili', '#f0532d'],
    ['garlic_mayo', 'Garlic mayo', '#fbf6e3'],
  ]),
  ...list('topping', [
    ['parmesan', 'Parmesan', '#fff0bf'],
    ['seaweed', 'Seaweed flakes', '#1f5238'],
    ['green_onion', 'Green onion', '#6cc24a'],
    ['hot_chips', 'Hot chip crumbs', '#e8391f'],
    ['sesame', 'Sesame seeds', '#f7e9c8'],
  ]),
];

const byId = new Map(INGREDIENTS.map((i) => [i.id, i]));

export function item(id: string): Ingredient {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown ingredient: ${id}`);
  return found;
}

/** The three ways to order a dog, from least to most fried. The colour is what the dog, the bar and the ticket all show. */
export const FRY_LEVELS: { id: FryLevel; name: string; color: string }[] = [
  { id: 'light', name: 'Light', color: '#f6c85f' },
  { id: 'golden', name: 'Golden', color: '#dc8a28' },
  { id: 'extra', name: 'Crispy', color: '#93491a' },
];

export const fryLevel = (id: FryLevel) => FRY_LEVELS.find((l) => l.id === id)!;
