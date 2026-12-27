import { INGREDIENTS } from './ingredients';
import type { Category } from './ingredients';

export const START_ITEMS = [
  'sausage', 'classic', 'plain', 'panko', 'sugar', 'ketchup', 'mustard',
];

/** Rank -> the ingredient and customer it brings, and sometimes one more ingredient. The stall opens with a single filling, and the second comes with the first new rank. */
export const UNLOCKS: Record<number, { item: string; also?: string; customer: string }> = {
  2: { item: 'potato', also: 'mozzarella', customer: 'jun' },
  3: { item: 'wasabi_mayo', customer: 'bex' },
  4: { item: 'parmesan', customer: 'omar' },
  5: { item: 'cheddar', customer: 'winnie' },
  6: { item: 'cinnamon', customer: 'sooah' },
  7: { item: 'ramen', customer: 'kofi' },
  8: { item: 'gochujang', customer: 'halmoni' },
  9: { item: 'seaweed', customer: 'nari' },
  10: { item: 'rice_cake', customer: 'marisol' },
  11: { item: 'squid_ink', customer: 'viktor' },
  12: { item: 'cheese_powder', customer: 'priya' },
  13: { item: 'teriyaki', customer: 'haneul' },
  14: { item: 'spicy_chips', customer: 'gus' },
  15: { item: 'green_onion', customer: 'mei' },
  16: { item: 'injeolmi', customer: 'harabeoji' },
  17: { item: 'fish_cake', customer: 'sanna' },
  18: { item: 'nacho_cheese', customer: 'tui' },
  19: { item: 'sweet_potato', customer: 'yeon' },
  20: { item: 'crispy_onion', customer: 'dash' },
  21: { item: 'garlic_mayo', customer: 'farah' },
  22: { item: 'cornflakes', customer: 'bomi' },
  23: { item: 'sesame', customer: 'elliot' },
};

/** The rank an ingredient arrives at. The ones there from the start are rank 1. */
export const rankFor = (item: string): number => Number(Object.entries(UNLOCKS).find(([, u]) => u.item === item || u.also === item)?.[0] ?? 1);

export function unlockedItems(rank: number): Set<string> {
  const out = new Set(START_ITEMS);
  for (const [r, u] of Object.entries(UNLOCKS)) if (Number(r) <= rank) for (const id of [u.item, u.also]) if (id) out.add(id);
  return out;
}

export function unlockedIn(rank: number, category: Category): string[] {
  const have = unlockedItems(rank);
  return INGREDIENTS.filter((i) => i.category === category && have.has(i.id)).map((i) => i.id);
}
