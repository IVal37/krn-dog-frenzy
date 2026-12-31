import { DRINK_PARTS } from './drinks';
import { CLOSERS, CRITIC, CUSTOMERS, STRANGER } from './customers';
import { FESTIVALS } from './festivals';
import { INGREDIENTS } from './ingredients';
import { TWISTS } from './nights';
import { RECIPES } from './recipes';
import { TOLD } from './stories';

export type PageId = 'customers' | 'food' | 'nights' | 'specials' | 'gossip' | 'stories';

/** The stamp book. A page is finished once everything on it is stamped, and wins its `prize`, a decoration. */
export const PAGES: { id: PageId; name: string; how: string; prize: string; entries: string[] }[] = [
  { id: 'customers', name: 'Customers', how: 'Reach five stars with a customer to stamp them. The critic wants a score of 90.', prize: 'awning_gold', entries: [...CUSTOMERS, ...CLOSERS, CRITIC, STRANGER].map((c) => c.id) },
  { id: 'food', name: 'Ingredients', how: 'Use something in 5 orders that score 90 or more to stamp it.', prize: 'lights_chilli', entries: [...INGREDIENTS.filter((i) => i.id !== 'plain'), ...DRINK_PARTS].map((i) => i.id) },
  { id: 'nights', name: 'Nights', how: 'Average 85 or more on a night to stamp it.', prize: 'counter_starry', entries: [...FESTIVALS, ...TWISTS].map((n) => n.id) },
  { id: 'specials', name: 'Specials', how: 'Serve a special 3 times with a score of 90 or more to stamp it.', prize: 'sign_crown', entries: Object.keys(RECIPES) },
  { id: 'gossip', name: 'Gossip', how: 'Stay at the counter while people wait. Overhear somebody say something only they would say to stamp them.', prize: 'buddy_magpie', entries: [...CUSTOMERS, ...CLOSERS, CRITIC].map((c) => c.id) },
  { id: 'stories', name: 'Stories', how: 'See a story through to the end to stamp it.', prize: 'counter_news', entries: TOLD.map((s) => s.id) },
];
export const page = (id: PageId) => PAGES.find((p) => p.id === id)!;
