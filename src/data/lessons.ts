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
  | 'sauce' | 'drizzle' | 'plate'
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
  cook1: { title: 'Watch the bar', text: 'The side in the oil is cooking. Flip it as soon as the needle reaches the flashing green window.' },
  flip: { title: 'Flip it', text: 'The needle is in the green. Tap the dog to flip it over.' },
  cook2: { title: 'Now the other side', text: 'Same again: it is ready as soon as the needle reaches the flashing green window.' },
  pull: { title: 'Take it out', text: 'Both sides are in the green. Drag the dog to the Finish tray.' },
  sauce: { title: 'Pick the sauce', text: 'The ticket asks for ketchup. Drag the bottle over the dog and let go. It floats there, ready.' },
  drizzle: { title: 'Drizzle it on', text: `Now ${HOW.line[0].toLowerCase()}${HOW.line.slice(1)} ${HOW.more}` },
  plate: { title: 'Looks delicious', text: 'Everything on the ticket is done. Drag the dog by its stick to the plate.' },
  serve: { title: 'Serve it', text: 'Drag the finished dog up to Minji.' },
  score: { title: 'Your score', text: 'Spread is how even each layer is. Frying is how close you got to the green. Speed is how long they waited. 80 or more earns a star.' },
};
export const STEP_IDS = Object.keys(STEPS) as StepId[];

export const YOUR_TURN = { title: 'Your turn!', text: 'The next customer is all yours. Press ? if you get stuck. The game pauses while you read.' };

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

export type HelpTab = 'order' | 'prep' | 'fry' | 'finish' | 'scoring';
export type Picture =
  | 'take' | 'read' | 'juggle' | 'serve'
  | 'fill' | 'swirl' | 'rub' | 'map'
  | 'drop' | 'bar' | 'flip' | 'pull'
  | 'steps' | 'dust' | 'line' | 'shake';

export const HELP: Record<Exclude<HelpTab, 'scoring'>, { name: string; cards: { picture: Picture; title: string; text: string }[]; tip: string }> = {
  order: {
    name: 'Order',
    cards: [
      { picture: 'take', title: 'Take the order', text: 'Tap a waiting customer and they tell you their order. Tap again to skip ahead.' },
      { picture: 'read', title: 'Read the ticket', text: 'It shows on the right. The part you need at each station is highlighted.' },
      { picture: 'juggle', title: 'Swap between orders', text: 'Tap a small ticket to swap it with the big one. You stay at your station.' },
      { picture: 'serve', title: 'Serve', text: 'Drag the finished dog to its customer. Once they have eaten you see how it went. If you are away, they leave a receipt on the counter for you to tap.' },
    ],
    tip: 'The bar under each customer is their patience. Take orders quickly, even if you can’t start them yet.',
  },
  prep: {
    name: 'Prep',
    cards: [
      { picture: 'fill', title: 'Fill the skewer', text: 'Match the ticket: the left filling goes on the left half, the right filling on the right half.' },
      { picture: 'swirl', title: 'Batter', text: 'Tap a batter. Then hold and swirl on the dog, end to end, until the map is full.' },
      { picture: 'rub', title: 'Coating', text: 'Tap a coating. Then hold and rub back and forth, end to end.' },
      { picture: 'map', title: 'Watch the map', text: 'Teal is good, dark needs more, pink with a line is too much.' },
    ],
    tip: 'When it is ready, drag the dog by its stick to the tray in the corner. The trash can next to it starts the dog again.',
  },
  fry: {
    name: 'Fry',
    cards: [
      { picture: 'drop', title: 'Into the oil', text: 'Drag a dog into a free fryer.' },
      { picture: 'bar', title: 'Watch the bar', text: 'Each side has its own bar: raw, light, golden, crispy, then burnt. Stop in the green window. It sits on what they ordered.' },
      { picture: 'flip', title: 'Flip', text: 'Tap the dog and it flips onto its other side.' },
      { picture: 'pull', title: 'Take it out', text: 'Drag it to the Finish tray, or to the trash to start again.' },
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
    tip: 'Only the side facing you counts for sauces and toppings. When it is done, drag the dog by its stick to the plate.',
  },
};
