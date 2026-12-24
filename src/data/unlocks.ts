import { INGREDIENTS } from './ingredients';
import type { Category } from './ingredients';

export const START_ITEMS = [
  'sausage', 'mozzarella', 'classic', 'plain', 'panko', 'sugar', 'ketchup', 'mustard',
];

/** Rank -> the ingredient and customer it brings. */
export const UNLOCKS: Record<number, { item: string; customer: string }> = {
  2: { item: 'potato', customer: 'jun' },
  3: { item: 'spicy_mayo', customer: 'bex' },
  4: { item: 'parmesan', customer: 'omar' },
  5: { item: 'cheddar', customer: 'winnie' },
  6: { item: 'cinnamon', customer: 'sooah' },
  7: { item: 'ramen', customer: 'kofi' },
  8: { item: 'gochujang', customer: 'halmoni' },
  9: { item: 'seaweed', customer: 'nari' },
  10: { item: 'rice_cake', customer: 'marisol' },
  11: { item: 'squid_ink', customer: 'viktor' },
  12: { item: 'cheese_powder', customer: 'priya' },
  13: { item: 'honey_butter', customer: 'haneul' },
  14: { item: 'cornflakes', customer: 'gus' },
  15: { item: 'green_onion', customer: 'mei' },
  16: { item: 'injeolmi', customer: 'harabeoji' },
  17: { item: 'fish_cake', customer: 'sanna' },
  18: { item: 'sweet_chili', customer: 'tui' },
  19: { item: 'sweet_potato', customer: 'yeon' },
  20: { item: 'hot_chips', customer: 'dash' },
  21: { item: 'garlic_mayo', customer: 'farah' },
  22: { item: 'crispy_rice', customer: 'bomi' },
  23: { item: 'sesame', customer: 'elliot' },
};

/** The rank an ingredient arrives at. The ones there from the start are rank 1. */
export const rankFor = (item: string): number => Number(Object.entries(UNLOCKS).find(([, u]) => u.item === item)?.[0] ?? 1);

export function unlockedItems(rank: number): Set<string> {
  const out = new Set(START_ITEMS);
  for (const [r, u] of Object.entries(UNLOCKS)) if (Number(r) <= rank) out.add(u.item);
  return out;
}

export function unlockedIn(rank: number, category: Category): string[] {
  const have = unlockedItems(rank);
  return INGREDIENTS.filter((i) => i.category === category && have.has(i.id)).map((i) => i.id);
}
