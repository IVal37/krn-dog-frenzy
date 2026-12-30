export type BonusId = 'tip' | 'points' | 'wait' | 'green' | 'guest';

export const BONUSES: Record<BonusId, { name: string; text: string }> = {
  tip: { name: 'Big tipper', text: 'Tips are 150%' },
  points: { name: 'Crowd pleaser', text: 'Double rank points' },
  wait: { name: 'Worth the wait', text: '50% more patient' },
  green: { name: 'Forgiving', text: 'Green window 40% wider' },
  guest: { name: 'Word of mouth', text: 'One more customer' },
};

/** What each regular calls their favourite, and what it does for you as the special. The dog itself is their whole favourite order. */
export const RECIPES: Record<string, { name: string; bonus: BonusId[] }> = {
  minji: { name: 'Double Cheese Bow', bonus: ['tip'] },
  dae: { name: 'Bass Drop', bonus: ['points'] },
  lucia: { name: 'Fiesta Dog', bonus: ['guest'] },
  jun: { name: 'Match Day Dog', bonus: ['green'] },
  bex: { name: 'Red Alert', bonus: ['tip'] },
  omar: { name: 'Midnight Mozza', bonus: ['wait'] },
  winnie: { name: 'Home Run Cheddar', bonus: ['points'] },
  sooah: { name: 'Cinnamon Hug', bonus: ['green'] },
  kofi: { name: 'B-Side Crunch', bonus: ['tip'] },
  halmoni: { name: 'Granny’s Secret', bonus: ['wait'] },
  nari: { name: 'Quiet Chapter', bonus: ['green'] },
  marisol: { name: 'Lucky Chilli', bonus: ['guest'] },
  viktor: { name: 'Black Knight', bonus: ['points'] },
  priya: { name: 'Golden Marigold', bonus: ['tip'] },
  haneul: { name: 'Cloud Nine', bonus: ['wait'] },
  gus: { name: 'Big Catch', bonus: ['guest'] },
  mei: { name: 'Paper Fan', bonus: ['points'] },
  harabeoji: { name: 'Old Village Dog', bonus: ['wait'] },
  sanna: { name: 'Northern Lights', bonus: ['green'] },
  tui: { name: 'Big Wave', bonus: ['guest'] },
  yeon: { name: 'Spring Kite', bonus: ['tip'] },
  dash: { name: 'Express Delivery', bonus: ['points'] },
  farah: { name: 'Picture Perfect', bonus: ['green'] },
  bomi: { name: 'Tulip Crunch', bonus: ['tip'] },
  elliot: { name: 'Still Life', bonus: ['wait'] },
  goh: { name: 'The Boardroom', bonus: ['tip', 'points'] },
  ruby: { name: 'Ruby’s Encore', bonus: ['tip', 'guest'] },
  luna: { name: 'Encore Encore', bonus: ['points', 'guest'] },
  bok: { name: 'Chef’s Secret', bonus: ['tip', 'green'] },
  pyo: { name: 'Buried Treasure', bonus: ['tip', 'wait'] },
  titan: { name: 'The Knockout', bonus: ['points', 'wait'] },
  /** Left behind by whoever used to run the stall. Its name doesn't say so. */
  stranger: { name: 'The Usual', bonus: ['tip', 'points', 'wait'] },
  /** Half his and half hers. */
  founders: { name: 'The Founders', bonus: ['tip', 'points', 'wait', 'green', 'guest'] },
};
