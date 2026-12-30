import type { Ticket } from '../logic/tickets';

/** Every instruction in the game. Pictures come first, and words only where a picture won't do. */

/** The first customer and their fixed order. The steps below name these items. */
export const GUIDED: { who: string; ticket: Ticket } = {
  who: 'minji',
  ticket: {
    top: 'sausage', bottom: 'sausage', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup'],
  },
};

export type StepId =
  | 'start' | 'take' | 'ticket'
  | 'top' | 'bottom' | 'batter' | 'swirl' | 'coating' | 'roll' | 'send'
  | 'drop' | 'cook1' | 'flip' | 'cook2' | 'pull'
  | 'board' | 'sauce' | 'drizzle' | 'plate'
  | 'score';

/** The little moving pictures that do most of the explaining. They are drawn in `ui/motion.ts`. */
export type Picture =
  | 'start' | 'take' | 'read' | 'juggle' | 'serve'
  | 'fill' | 'swirl' | 'rub' | 'map'
  | 'drop' | 'bar' | 'again' | 'flip' | 'pull'
  | 'line' | 'shake' | 'dust'
  | 'want' | 'pour' | 'ice' | 'scoop' | 'together'
  | 'mix' | 'level' | 'special' | 'exact' | 'double' | 'triple' | 'two' | 'long' | 'stars'
  | 'feed' | 'comfy' | 'neon';

export interface Step { title: string; text?: string; picture?: Picture }
/** In the order they are taught. The hand on the stage shows how, so the words only say what. */
export const STEPS: Record<StepId, Step> = {
  start: { title: 'No rush yet', text: 'The night starts when you take the first order.', picture: 'start' },
  take: { title: 'Tap your customer' },
  ticket: { title: 'Their order', picture: 'read' },
  top: { title: 'Tap the sausage' },
  bottom: { title: 'And once more' },
  batter: { title: 'Tap the batter' },
  swirl: { title: 'Swirl it all over' },
  coating: { title: 'Tap the panko' },
  roll: { title: 'Rub it all over' },
  send: { title: 'Off to fry!' },
  drop: { title: 'Tap to drop it in' },
  cook1: { title: 'Wait for the green', picture: 'bar' },
  flip: { title: 'Green! Tap to flip' },
  cook2: { title: 'Now this side', picture: 'again' },
  pull: { title: 'Done! Take it out' },
  board: { title: 'Tap your dog' },
  sauce: { title: 'Tap the ketchup' },
  drizzle: { title: 'Hold and draw a line' },
  plate: { title: 'Send it out!' },
  score: { title: 'Your score', picture: 'stars' },
};
export const STEP_IDS = Object.keys(STEPS) as StepId[];

/** Said after the first customer, with a choice about the hand that points at things. */
export const YOUR_TURN = { title: 'Your turn!', text: 'Keep the pointing hand?', keep: 'Keep it', off: 'Turn it off', note: 'You can always change it in the menu' };

/** The short tour of the shop, the first time it opens. */
export const SHOP_TOUR: Record<'till' | 'tools' | 'open', { title: string; text: string; touch?: string; next: string }> = {
  till: { title: 'Your tips', text: 'Spend them here.', next: 'Next' },
  tools: { title: 'Tools', text: 'Click to buy. Teal means you can afford it.', touch: 'Tap twice to buy. Teal means you can afford it.', next: 'Next' },
  open: { title: 'Ready?', text: 'Start the next day here.', next: 'Got it' },
};

/** Short lessons for things that arrive later on. Each is shown once, on the screen where it matters. */
export type NewsId = 'mix' | 'dusting' | 'topping' | 'level' | 'special' | 'drinks' | 'tops' | 'party' | 'xl' | 'wait';
/** What to light up: part of the ticket, the tab for Drinks, or things on the table. */
export type NewsSpot = 'ticket' | 'filling' | 'fry' | 'dusting' | 'topping' | 'drinks' | 'drink' | 'tops';
export interface NewsStop { at: NewsSpot; title: string; text?: string; pictures: Picture[]; next: string }
export const NEWS: Record<NewsId, NewsStop> = {
  mix: { at: 'filling', title: 'Two fillings', text: 'Left first, then right.', pictures: ['mix'], next: 'Got it' },
  xl: { at: 'filling', title: 'XL dog', text: 'Three fillings, bigger tip.', pictures: ['long'], next: 'Got it' },
  level: { at: 'fry', title: 'Not everyone wants golden', text: 'The green moves to match.', pictures: ['level'], next: 'Got it' },
  dusting: { at: 'dusting', title: 'Dusting', text: 'Tap it, then rub.', pictures: ['dust'], next: 'Got it' },
  topping: { at: 'topping', title: 'Toppings', text: 'Tap it, then hold and shake.', pictures: ['shake'], next: 'Got it' },
  special: { at: 'ticket', title: 'Your special', text: 'A ribbon means a bonus.', pictures: ['special'], next: 'Got it' },
  drinks: { at: 'drink', title: 'Make a drink', text: 'Tap the check to stop.', pictures: ['pour', 'ice'], next: 'Got it' },
  tops: { at: 'tops', title: 'Drink toppings', text: 'Tap for a scoop.', pictures: ['scoop'], next: 'Got it' },
  wait: { at: 'drinks', title: 'They want a drink', text: 'Make it at Drinks.', pictures: ['together'], next: 'Got it' },
  party: { at: 'ticket', title: 'Two dogs', text: 'They go out together.', pictures: ['two'], next: 'Got it' },
};

export type HelpTab = 'order' | 'prep' | 'fry' | 'finish' | 'drinks' | 'scoring';

export const HELP: Record<Exclude<HelpTab, 'scoring'>, { name: string; cards: { picture: Picture; title: string; text?: string }[] }> = {
  order: {
    name: 'Order',
    cards: [
      { picture: 'start', title: 'Your first order starts the night' },
      { picture: 'take', title: 'Tap to take an order' },
      { picture: 'read', title: 'Each colour is a step' },
      { picture: 'juggle', title: 'Tap a ticket to swap' },
      { picture: 'serve', title: 'It goes straight out' },
      { picture: 'double', title: 'Closers want it exact, and tip double' },
    ],
  },
  prep: {
    name: 'Build',
    cards: [
      { picture: 'fill', title: 'Tap fillings', text: 'Tap one again to take it off.' },
      { picture: 'swirl', title: 'Swirl the batter' },
      { picture: 'rub', title: 'Rub on coatings' },
      { picture: 'map', title: 'Teal is good', text: 'Dark needs more. Pink is too much.' },
    ],
  },
  fry: {
    name: 'Fry',
    cards: [
      { picture: 'drop', title: 'Tap to drop it in' },
      { picture: 'bar', title: 'Wait for the green' },
      { picture: 'flip', title: 'Tap to flip' },
      { picture: 'pull', title: 'Tap again to take it out' },
    ],
  },
  finish: {
    name: 'Finish',
    cards: [
      { picture: 'dust', title: 'Rub on dustings' },
      { picture: 'line', title: 'Draw with sauce', text: 'Tap away to put it down.' },
      { picture: 'shake', title: 'Shake on toppings' },
      { picture: 'serve', title: 'Then send it out' },
    ],
  },
  drinks: {
    name: 'Drinks',
    cards: [
      { picture: 'want', title: 'Some want a drink' },
      { picture: 'pour', title: 'Tap the check to stop' },
      { picture: 'scoop', title: 'Tap for a scoop', text: 'Tap it again to take it out.' },
      { picture: 'ice', title: 'Ice, or no ice' },
      { picture: 'together', title: 'It all goes out at once' },
    ],
  },
};
