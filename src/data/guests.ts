/** What a guest introduces. Nobody else asks for it until they have been. */
export type Brings = 'drink' | 'top' | 'pair' | 'xl';

export interface Guest {
  /** Also a closer, in `customers.ts`. */
  id: string;
  brings: Brings;
  /** The night they first come, and one they return on to show off something harder. */
  day: number;
  back?: number;
  title: string;
  /** What they say as they arrive. */
  line: string;
  /** What it means for the player. */
  text: string;
  /** For the Tomorrow card and the stamp book. */
  always: string;
}

/** Closers with something new to order, in the order they arrive. Afterwards they take turns with the other closers. */
export const GUESTS: Guest[] = [
  { id: 'luna', brings: 'drink', day: 8, back: 25, title: 'Pop star', line: 'Two hours on stage and I’m parched! Can I get a cold drink with my dog?', text: 'Your first drink order. Other customers will want drinks from tomorrow.', always: 'Always wants a drink.' },
  { id: 'bok', brings: 'top', day: 12, title: 'Rival chef', line: 'So this is the famous stall. Let’s see a drink with something chewy in it.', text: 'Your first drink with a topping. Other customers will want toppings from tomorrow.', always: 'Always wants a drink with a topping.' },
  { id: 'pyo', brings: 'pair', day: 19, title: 'Pirate of the night market', line: 'Arr! One dog for me and one for my parrot. Bring them both together!', text: 'Your first order with two dogs. Other customers will want two from tomorrow.', always: 'Always wants two dogs. One is for the parrot.' },
  { id: 'titan', brings: 'xl', day: 21, title: 'Undefeated champion', line: 'A normal dog is just a snack. Make me one with THREE fillings!', text: 'Your first XL dog. Other customers will want one from tomorrow.', always: 'Always wants an XL dog.' },
];

export const guest = (id: string): Guest | undefined => GUESTS.find((g) => g.id === id);
export const guestWith = (brings: Brings): Guest => GUESTS.find((g) => g.brings === brings)!;
