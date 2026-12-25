import type { PictureId } from '../render/icons';
import { BALANCE } from './balance';

export interface Upgrade {
  /** Also the name of its picture. */
  id: PictureId;
  name: string;
  text: string;
  price: number;
  needs?: PictureId;
  /** Kept out of the shop until a customer has offered a recipe. */
  recipe?: boolean;
  /** The first day it is any use. It goes on sale the evening before. */
  day?: number;
}

export const UPGRADES: Upgrade[] = [
  { id: 'chime', name: 'Door chime', text: 'Rings when a customer arrives.', price: 8 },
  { id: 'stools', name: 'Street stools', text: 'Customers are happy to wait 25% longer.', price: 15 },
  { id: 'steady', name: 'Steady bottle', text: 'Sauce flows evenly even if your hand doesn’t.', price: 20 },
  { id: 'shaker', name: 'Wide shaker', text: 'Each shake covers more of the dog.', price: 20 },
  { id: 'bell', name: 'Fryer alarm', text: 'Beeps and shows a red ! on Fry when a side reaches the green.', price: 25 },
  { id: 'baskets', name: 'Basket alarm', text: 'Goes with the Fryer alarm. Puts a red ! on the very fryer that needs you.', price: 30, needs: 'bell' },
  { id: 'timer', name: 'Stove timer', text: 'Beeps and shows a red ! on Extras when a side is ready.', price: 25, day: BALANCE.extras.days.sides },
  { id: 'fryer3', name: 'Third fryer', text: 'Fry three dogs at once.', price: 30 },
  { id: 'sign', name: 'Neon sign', text: 'All tips are 10% bigger.', price: 35 },
  { id: 'fryer4', name: 'Fourth fryer', text: 'Fry four dogs at once.', price: 60, needs: 'fryer3' },
  { id: 'specials', name: 'Specials board', text: 'Put a regular’s recipe on the board. At least two customers order it each night, and it brings a bonus.', price: 40, recipe: true },
];
