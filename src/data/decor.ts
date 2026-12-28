import type { PageId } from './book';
import type { StoryId } from './stories';

/** The five places on the stall that can be decorated. */
export type Spot = 'awning' | 'lights' | 'counter' | 'sign' | 'buddy';

export interface Decor {
  id: string;
  spot: Spot;
  name: string;
  /** Without a price it can't be bought: it is brought by the cats, or won by finishing a `page` of the book or a `story`. */
  price?: number;
  page?: PageId;
  story?: StoryId;
}

export const SPOTS: { id: Spot; name: string; none: string; perk: string }[] = [
  { id: 'awning', name: 'Awning', none: 'No awning', perk: 'Each one you own: customers wait 3% longer.' },
  { id: 'lights', name: 'Lights', none: 'Plain bulbs', perk: 'Each one you own: tips +2%.' },
  { id: 'counter', name: 'Counter', none: 'Plain wood', perk: 'Each one you own: rank points +2%.' },
  { id: 'sign', name: 'Sign', none: 'Amber neon', perk: 'Each one you own: closer tips +5%.' },
  { id: 'buddy', name: 'Buddy', none: 'No buddy', perk: 'Each one you own: green frying zone 4% wider.' },
];

export const DECOR: Decor[] = [
  { id: 'awning_pink', spot: 'awning', name: 'Pink stripes', price: 35 },
  { id: 'awning_teal', spot: 'awning', name: 'Teal waves', price: 70 },
  { id: 'awning_hanok', spot: 'awning', name: 'Hanok roof', price: 120 },
  { id: 'awning_gold', spot: 'awning', name: 'Golden awning', page: 'customers' },
  { id: 'lights_paper', spot: 'lights', name: 'Paper lanterns', price: 40 },
  { id: 'lights_star', spot: 'lights', name: 'Star string', price: 70 },
  { id: 'lights_lotus', spot: 'lights', name: 'Lotus lanterns', price: 110 },
  { id: 'lights_chilli', spot: 'lights', name: 'Chilli lights', page: 'food' },
  { id: 'counter_checker', spot: 'counter', name: 'Checker tile', price: 40 },
  { id: 'counter_bamboo', spot: 'counter', name: 'Bamboo', price: 70 },
  { id: 'counter_marble', spot: 'counter', name: 'Black marble', price: 115 },
  { id: 'counter_starry', spot: 'counter', name: 'Starry counter', page: 'nights' },
  { id: 'counter_news', spot: 'counter', name: 'Front pages', page: 'stories' },
  { id: 'sign_mint', spot: 'sign', name: 'Mint neon', price: 35 },
  { id: 'sign_violet', spot: 'sign', name: 'Violet neon', price: 65 },
  { id: 'sign_gold', spot: 'sign', name: 'Gold bulbs', price: 100 },
  { id: 'sign_crown', spot: 'sign', name: 'Crown sign', page: 'specials' },
  { id: 'sign_old', spot: 'sign', name: 'The first sign', story: 'napkin' },
  { id: 'buddy_cat', spot: 'buddy', name: 'Lucky cat', price: 80 },
  { id: 'buddy_magpie', spot: 'buddy', name: 'Lucky magpie', page: 'gossip' },
  { id: 'plush_bear', spot: 'buddy', name: 'Bear plushie' },
  { id: 'plush_duck', spot: 'buddy', name: 'Duck plushie' },
  { id: 'plush_rabbit', spot: 'buddy', name: 'Rabbit plushie' },
  { id: 'plush_octopus', spot: 'buddy', name: 'Octopus plushie' },
  { id: 'plush_dog', spot: 'buddy', name: 'Corn dog plushie' },
];

export const PLUSHIES = DECOR.filter((d) => d.id.startsWith('plush_')).map((d) => d.id);

/** What each spot is showing. A missing spot has its plain look. */
export type StallLook = Partial<Record<Spot, string>>;

export const decor = (id: string): Decor | undefined => DECOR.find((d) => d.id === id);
