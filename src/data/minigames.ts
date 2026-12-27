export type GameId = 'catch' | 'darts' | 'dalgona' | 'claw';

/** One a night, in this order, then round again. */
export const GAMES: { id: GameId; name: string; how: string; prize: string }[] = [
  { id: 'catch', name: 'Topping catch', how: 'Slide the plate. Catch only what is on the ticket.', prize: 'Rank points' },
  { id: 'darts', name: 'Balloon darts', how: 'Tap to throw. Five darts. Gold balloons pay double.', prize: 'Up to $8' },
  { id: 'dalgona', name: 'Dalgona candy', how: 'Trace the shape slowly, in one go. Three cracks break it.', prize: 'A free boost for tonight' },
  { id: 'claw', name: 'Claw machine', how: 'Hold to slide, let go to drop. Three tries.', prize: 'A plushie for your stall' },
];

/** What is new on each level of Topping catch. */
export const CATCH_NEWS = [
  'Just one topping to look for.',
  'Two toppings to look for now.',
  'Three toppings, and some of them sway.',
  'Four toppings. Gold ones count double.',
  'The ticket changes halfway through.',
];

/** Easy to tell apart when they are falling. */
export const FALLING = [
  'sausage', 'mozzarella', 'cheddar', 'squid_ink', 'sweet_potato', 'cornflakes', 'ketchup', 'mustard',
  'wasabi_mayo', 'garlic_mayo', 'green_onion', 'cinnamon', 'cheese_powder', 'crispy_onion',
];
