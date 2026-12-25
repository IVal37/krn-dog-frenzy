import type { Ticket } from '../logic/tickets';

/** Every instruction in the game. The tutorial and the ? screen share the wording where they overlap. */

/** The first customer and their fixed order. The steps below name these items. */
export const GUIDED: { who: string; ticket: Ticket } = {
  who: 'minji',
  ticket: {
    top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup'],
  },
};

export const HOW = {
  swirl: 'Hold and swirl on the dog, moving from end to end, until the map is full.',
  rub: 'Hold and rub back and forth, moving from end to end, until the map is full.',
  place: 'Let go over the dog and it floats there, ready to use.',
  line: 'Hold and draw one slow, steady line along the dog.',
  shake: 'Hold and shake back and forth along the dog, until the map is full.',
  more: 'Let go and it goes back. Drag it out again for more.',
};

export type StepId =
  | 'take' | 'ticket'
  | 'top' | 'bottom' | 'batter' | 'swirl' | 'coating' | 'roll' | 'send'
  | 'drop' | 'cook1' | 'flip' | 'cook2' | 'pull'
  | 'choose' | 'sauce' | 'drizzle' | 'plate'
  | 'serve' | 'score';

/** In the order they are taught. */
export const STEPS: Record<StepId, { title: string; text: string }> = {
  take: { title: 'Your first customer', text: 'Tap Minji to take her order. She is in no hurry, so take your time.' },
  ticket: { title: 'This is the ticket', text: 'It lists everything the customer wants, from the skewer to the sauce. Each station uses one part of it.' },
  top: { title: 'Left filling', text: 'Drag the sausage onto the left half of the skewer.' },
  bottom: { title: 'Right filling', text: 'Now drag the mozzarella onto the right half.' },
  batter: { title: 'Next, the batter', text: 'Tap the classic batter to lay out a tray of it.' },
  swirl: { title: 'Coat it in batter', text: HOW.swirl },
  coating: { title: 'Now the coating', text: 'The batter is on. The ticket says panko next, so tap the panko.' },
  roll: { title: 'Roll it on', text: HOW.rub },
  send: { title: 'Off to the fryer', text: 'It is ready. Drag it by the stick to the tray under the ticket.' },
  drop: { title: 'Into the oil', text: 'Drag the dog into a fryer.' },
  cook1: { title: 'Watch the bar', text: 'The side in the oil is cooking. Flip it when the needle reaches the flashing green window.' },
  flip: { title: 'Flip it', text: 'The needle is in the green. Tap the dog to flip it over.' },
  cook2: { title: 'Now the other side', text: 'Same again: it is ready when the needle reaches the flashing green window.' },
  pull: { title: 'Take it out', text: 'Both sides are in the green. Drag the dog to the Finish tray.' },
  choose: { title: 'Onto the board', text: 'Fried dogs wait on this rack until you pull one off. Drag it onto the board. Until something is on it, you can put it back and choose another.' },
  sauce: { title: 'Pick the sauce', text: 'The ticket asks for ketchup. Drag the bottle over the dog and let go. It floats there, ready.' },
  drizzle: { title: 'Drizzle it on', text: `Now ${HOW.line[0].toLowerCase()}${HOW.line.slice(1)} ${HOW.more}` },
  plate: { title: 'Looks delicious', text: 'Everything on the ticket is done. Drag the dog by its stick to the plate.' },
  serve: { title: 'Serve it', text: 'Drag the finished dog up to Minji.' },
  score: { title: 'Your score', text: 'Spread is how even each layer is. Frying is how close you got to the green. Speed is how long they waited. 80 or more earns a star.' },
};
export const STEP_IDS = Object.keys(STEPS) as StepId[];

export const YOUR_TURN = { title: 'Your turn!', text: 'The next customer is all yours, and comes once you press Got it. Press ? if you get stuck. That pauses the game too.' };

/** The short tour of the shop, the first time it opens. `touch` replaces the text on a phone. */
export const SHOP_TOUR: Record<'till' | 'tools' | 'open', { title: string; text: string; touch?: string; next: string }> = {
  till: { title: 'Welcome to the shop', text: 'It opens after every day. The tips you earn are up here, ready to spend.', next: 'Next' },
  tools: {
    title: 'Tools make the job easier', next: 'Next',
    text: 'Point at one to see what it does, and click to buy it. It is yours to keep. A teal price means you can afford it.',
    touch: 'Tap one to see what it does, and tap again to buy it. It is yours to keep. A teal price means you can afford it.',
  },
  open: { title: 'Open when you are ready', text: 'These are your next customers. Press the Day button to start. More of the shop opens over the next few evenings, and ? explains it all.', next: 'Got it' },
};

/** Short lessons for things that arrive later on. Each is shown once: first at the ticket, then at the station. */
export type NewsId = 'drinks' | 'sides' | 'drinkSteps' | 'sideSteps' | 'party' | 'xl';
export type NewsStop = { at: 'ticket' | 'extras' | 'drink' | 'side'; title: string; text: string; next: string };
const TAB: NewsStop = { at: 'extras', title: 'Make it at Extras', text: 'Any time before you serve will do. While a dog is in the oil is a good moment.', next: 'Got it' };
export const NEWS: Record<NewsId, { ticket: NewsStop[]; station: NewsStop[] }> = {
  drinks: {
    ticket: [{ at: 'ticket', title: 'A drink with that', text: 'They want a drink too. It is the last line on the ticket.', next: 'Next' }, TAB],
    station: [{ at: 'drink', title: 'Pour a drink', text: 'Drag a cup under the drink they asked for and it starts to fill. Drag it away when it reaches the green line.', next: 'Got it' }],
  },
  sides: {
    ticket: [{ at: 'ticket', title: 'Something on the side', text: 'They want something hot to go with it. Sides are on the last line of the ticket, like drinks.', next: 'Next' }, TAB],
    station: [{ at: 'side', title: 'Warm up a side', text: 'Drag the side they asked for onto the stove. It warms up by itself, like a dog in a fryer. Drag it off while the needle is in the green.', next: 'Got it' }],
  },
  drinkSteps: {
    ticket: [],
    station: [{ at: 'drink', title: 'Fancier drinks', text: 'Drinks now start with ice. Leave the cup under the chute for three cubes, then drag it under its tap. Last, hold and shake the topping all over it.', next: 'Got it' }],
  },
  sideSteps: {
    ticket: [],
    station: [{ at: 'side', title: 'Fancier sides', text: 'Sides now get a topping. Warm them up as before, then hold and shake it over the whole pan.', next: 'Got it' }],
  },
  xl: {
    ticket: [{ at: 'ticket', title: 'An XL dog', text: 'It is longer and takes three fillings: left, middle and right. They wait a little longer for it, and tip more.', next: 'Got it' }],
    station: [],
  },
  party: {
    ticket: [{ at: 'ticket', title: 'Two dogs, one customer', text: 'They have a ticket for each dog, and both go over together. They wait longer, and tip more if both score 80.', next: 'Got it' }],
    station: [],
  },
};

export type HelpTab = 'order' | 'prep' | 'fry' | 'finish' | 'extras' | 'scoring';
export type Picture =
  | 'take' | 'read' | 'juggle' | 'serve'
  | 'fill' | 'swirl' | 'rub' | 'map'
  | 'drop' | 'bar' | 'flip' | 'pull'
  | 'steps' | 'dust' | 'line' | 'shake'
  | 'want' | 'pour' | 'warm' | 'together';

export const HELP: Record<Exclude<HelpTab, 'scoring'>, { name: string; cards: { picture: Picture; title: string; text: string }[]; tip: string }> = {
  order: {
    name: 'Order',
    cards: [
      { picture: 'take', title: 'Take the order', text: 'Tap a waiting customer and they tell you their order. You can carry on once it is all written down.' },
      { picture: 'read', title: 'Read the ticket', text: 'It shows on the right. The part you need at each station is highlighted.' },
      { picture: 'juggle', title: 'Swap between orders', text: 'Tap a small ticket to swap it with the big one. You stay at your station.' },
      { picture: 'serve', title: 'Serve', text: 'Drag the finished dog to its customer. Once they have eaten you see how it went. If you are away, they leave a receipt on the counter for you to tap.' },
    ],
    tip: 'The bar under each customer is their patience. Take orders quickly, even if you can’t start them yet.',
  },
  prep: {
    name: 'Prep',
    cards: [
      { picture: 'fill', title: 'Fill the skewer', text: 'Match the ticket: left filling on the left, right filling on the right. An XL dog has one in the middle too.' },
      { picture: 'swirl', title: 'Batter', text: 'Tap a batter, or drag it to the dog. Then hold and swirl, end to end, until the map is full.' },
      { picture: 'rub', title: 'Coating', text: 'Tap a coating, or drag it to the dog. Then hold and rub back and forth, end to end.' },
      { picture: 'map', title: 'Watch the map', text: 'Teal is good, dark needs more, pink with a line is too much.' },
    ],
    tip: 'When it is ready, drag the dog by its stick to the tray in the corner. The trash on the left starts it again. Before the batter, a filling can also be dragged back to its pile.',
  },
  fry: {
    name: 'Fry',
    cards: [
      { picture: 'drop', title: 'Into the oil', text: 'Drag a dog into a free fryer.' },
      { picture: 'bar', title: 'Watch the bar', text: 'Each side has its own bar: raw, light, golden, crispy, then burnt. Stop in the green window. It sits on what they ordered.' },
      { picture: 'flip', title: 'Flip', text: 'Tap the dog and it flips onto its other side.' },
      { picture: 'pull', title: 'Take it out', text: 'Drag it to the Finish tray, or to the trash. Until you start finishing it, you can drag it back off the tray.' },
    ],
    tip: 'Dogs keep cooking while you are at other stations, so prep the next one but come back in time.',
  },
  finish: {
    name: 'Finish',
    cards: [
      { picture: 'steps', title: 'Follow the numbers', text: 'Do the finishing steps in the order on the ticket.' },
      { picture: 'dust', title: 'Dusting', text: 'Tap a dusting. Then hold and rub back and forth, end to end.' },
      { picture: 'line', title: 'Sauce', text: 'Drag a bottle over the dog and let go. It floats there. Then hold and draw one slow line. It goes back when you let go.' },
      { picture: 'shake', title: 'Toppings', text: 'Drag a shaker over the dog and let go. Then hold and shake back and forth until the map is full.' },
    ],
    tip: 'Drag a dog off the rack to start on it. Only the side facing you counts for sauces and toppings. When it is done, drag it by its stick to the plate. Until something is on it, you can put it back and swap.',
  },
  extras: {
    name: 'Extras',
    cards: [
      { picture: 'want', title: 'Read the last line', text: 'Some customers want a drink, a side or both. Make them any time before you serve.' },
      { picture: 'pour', title: 'Drinks', text: 'Drag a cup under the right tap. It fills by itself, so drag it away at the green line.' },
      { picture: 'warm', title: 'Sides', text: 'Drag the side onto the stove. Drag it off while the needle is in the green. There is plenty of time.' },
      { picture: 'together', title: 'Serve it all', text: 'Drinks and sides wait on the counter and go over with the dog.' },
    ],
    tip: 'Drag one to the trash to make it again. A stove timer from the shop beeps when a side is ready. Later on, drinks get ice and a topping, and sides get a topping.',
  },
};
