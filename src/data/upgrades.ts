import type { PictureId } from '../render/icons';

export interface Upgrade {
  /** Also the name of its picture. */
  id: PictureId;
  name: string;
  text: string;
  price: number;
  needs?: PictureId;
  /** Kept out of the shop until a customer has offered a recipe. */
  recipe?: boolean;
  /** The guest who has to have been before it is any use. Until then it is in the shop, but locked. */
  after?: string;
}

/** No longer sold, and what a save that owns one gets back for it. */
export const RETIRED: Record<string, number> = { timer: 25, sign: 60 };

/** The first few suit the $15 to $30 of an early night, and the rest the $50 that a good one settles at. */
export const UPGRADES: Upgrade[] = [
  { id: 'chime', name: 'Door chime', text: 'Rings when a customer arrives.', price: 8 },
  { id: 'stools', name: 'Street stools', text: 'Customers are happy to wait 25% longer.', price: 15 },
  { id: 'steady', name: 'Steady bottle', text: 'Sauce flows evenly even if your hand doesn’t.', price: 20 },
  { id: 'shaker', name: 'Wide shaker', text: 'Each shake covers more of the dog.', price: 20 },
  { id: 'bell', name: 'Fryer alarm', text: 'Beeps and shows a red ! on Fry when a side reaches the green.', price: 25 },
  { id: 'fryer3', name: 'Third fryer', text: 'Fry three dogs at once.', price: 30 },
  { id: 'baskets', name: 'Basket alarm', text: 'Goes with the Fryer alarm. Puts a red ! on the very fryer that needs you.', price: 45, needs: 'bell' },
  { id: 'autofill', name: 'Auto-fill cup', text: 'Pick a drink, and it stops pouring by itself at the green line.', price: 50, after: 'luna' },
  { id: 'thermo', name: 'Fryer thermostat', text: 'The green part of the fryer bar is wider, except for closers.', price: 60 },
  { id: 'reader', name: 'Card reader', text: 'All tips are 15% bigger, for good.', price: 90 },
  { id: 'fryer4', name: 'Fourth fryer', text: 'Fry four dogs at once.', price: 100, needs: 'fryer3' },
  { id: 'specials', name: 'Specials board', text: 'Put a regular’s recipe on the board. At least two customers order it each night, and it brings a bonus.', price: 65, recipe: true },
];
