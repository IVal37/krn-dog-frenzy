import type { FryLevel } from './balance';
import { look } from './looks';
import type { Look } from './looks';

export interface Favourite {
  top: string;
  bottom: string;
  /** A third filling, for someone who only ever wants an XL dog. */
  middle?: string;
  batter: string;
  coating: string;
  fry: FryLevel;
  dusting: string | null;
  sauces: string[];
  toppings: string[];
}

export interface Customer {
  id: string;
  name: string;
  look: Look;
  fav: Favourite;
}

type FavRow = [string, string, string, string, FryLevel, string | null, string[], string[]];

const c = (id: string, name: string, l: Partial<Look>, f: FavRow): Customer => ({
  id,
  name,
  look: look(l),
  fav: {
    top: f[0], bottom: f[1], batter: f[2], coating: f[3], fry: f[4],
    dusting: f[5], sauces: f[6], toppings: f[7],
  },
});

const xl = (middle: string, who: Customer): Customer => ({ ...who, fav: { ...who.fav, middle } });

/**
 * The first item in each sauce and topping list is the one they care about most. How many finishing steps they want
 * follows a bell curve: most have 3 or 4, a few have 2 or 5, and it is rare to have 1 or none.
 */
export const CUSTOMERS: Customer[] = [
  c('minji', 'Minji', { skin: '#f2c9a5', face: 'round', eyes: 'lashes', style: 'bob', hat: 'bow', hatColor: '#ff4f9a', fit: 'uniform', top: '#38427d', trim: '#ff6fa8', build: 'small', size: 0.95, temper: 'sunny' },
    ['mozzarella', 'mozzarella', 'classic', 'plain', 'golden', 'sugar', ['ketchup'], ['parmesan']]),
  c('dae', 'Dae', { skin: '#e3b088', eyes: 'soft', brows: 'thick', hair: '#1d1b26', style: 'part', hat: 'headphones', hatColor: '#2ee6d6', fit: 'hoodie', top: '#2f6fdb', trim: '#bfe0ff', size: 1.05, temper: 'sly', means: 'street' },
    ['sausage', 'sausage', 'classic', 'panko', 'golden', null, ['mustard', 'wasabi_mayo'], ['crispy_onion', 'sesame']]),
  c('lucia', 'Lucía', { skin: '#c98a5e', face: 'heart', nose: 'long', eyes: 'lashes', lips: 'painted', hair: '#5a2d1a', style: 'curls', fit: 'dress', top: '#f2a03d', trim: '#fff0d0', pattern: 'floral', extras: ['hoops', 'mole'], build: 'slim', temper: 'sunny' },
    ['sausage', 'mozzarella', 'classic', 'panko', 'light', 'sugar', ['ketchup'], ['green_onion']]),

  c('jun', 'Teo', { skin: '#f0c49c', face: 'round', eyes: 'round', brows: 'thick', hair: '#3b2a22', style: 'spiky', fit: 'track', top: '#3aa66a', trim: '#dcffe8', extras: ['plaster', 'freckles'], build: 'small', size: 0.93, grime: 1, temper: 'sunny', means: 'street' },
    ['sausage', 'mozzarella', 'classic', 'potato', 'golden', 'sugar', ['ketchup', 'mustard'], ['parmesan']]),
  c('bex', 'Bex', { skin: '#f7d7c0', face: 'heart', nose: 'pointy', eyes: 'lidded', brows: 'thick', lips: 'painted', lipColor: '#5b1c4a', hair: '#ff3d86', style: 'mohawk', fit: 'leather', top: '#2b2b38', trim: '#ff4f9a', extras: ['piercing', 'studs'], build: 'slim', temper: 'grumpy', means: 'street' },
    ['sausage', 'sausage', 'classic', 'panko', 'extra', null, ['wasabi_mayo', 'ketchup'], ['crispy_onion', 'green_onion']]),
  c('omar', 'Omar', { skin: '#a86c45', face: 'square', nose: 'wide', eyes: 'baggy', brows: 'bushy', beard: 'mustache', hair: '#1c1614', hat: 'hardhat', hatColor: '#ffc62e', fit: 'hivis', top: '#ff7a2f', trim: '#4a5570', extras: ['towel'], build: 'broad', size: 1.08, age: 1, grime: 1, temper: 'tired', means: 'worn' },
    ['mozzarella', 'sausage', 'classic', 'plain', 'golden', null, ['mustard'], ['parmesan']]),
  c('winnie', 'Winnie', { skin: '#f5d0ad', nose: 'button', eyes: 'round', hair: '#d8a13a', style: 'ponytail', hat: 'cap', hatColor: '#e2413f', fit: 'varsity', top: '#ffcf3f', trim: '#7a4a00', extras: ['freckles'], build: 'slim', size: 0.96, temper: 'sunny' },
    ['cheddar', 'cheddar', 'classic', 'panko', 'golden', null, ['ketchup'], ['parmesan']]),
  c('sooah', 'Soo-ah', { skin: '#f4cfae', face: 'round', eyes: 'soft', hair: '#6b3a2a', style: 'long', hat: 'beanie', hatColor: '#fff4f8', fit: 'puffer', top: '#e88fb8', trim: '#ffffff', build: 'small', size: 0.92, temper: 'shy' },
    ['mozzarella', 'mozzarella', 'classic', 'plain', 'light', 'cinnamon', [], []]),
  c('kofi', 'Kofi', { skin: '#6f4429', face: 'square', nose: 'wide', eyes: 'lidded', brows: 'thick', lips: 'full', beard: 'goatee', hair: '#16110f', style: 'locs', hat: 'headphones', hatColor: '#ffc24b', fit: 'varsity', top: '#ff7a2f', trim: '#fff0dc', extras: ['chain'], build: 'broad', size: 1.08, temper: 'sly', means: 'street' },
    ['sausage', 'cheddar', 'classic', 'ramen', 'extra', null, ['wasabi_mayo', 'mustard'], ['seaweed', 'sesame']]),
  c('halmoni', 'Halmoni Park', { skin: '#ecc29b', face: 'jowly', nose: 'wide', eyes: 'soft', hair: '#cfccd6', style: 'perm', specs: 'half', fit: 'vest', top: '#7e3f8f', trim: '#f2d3e6', pattern: 'floral', build: 'round', size: 0.86, age: 2, temper: 'content' },
    ['sausage', 'rice_cake', 'classic', 'panko', 'golden', null, ['gochujang', 'mustard'], ['sesame', 'green_onion']]),
  c('nari', 'Nari', { skin: '#eebf97', face: 'oval', eyes: 'baggy', hair: '#233a6b', style: 'bob', specs: 'round', fit: 'sweater', top: '#19a596', trim: '#d6fffa', extras: ['straps'], build: 'slim', size: 0.95, temper: 'tired' },
    ['mozzarella', 'fish_cake', 'classic', 'potato', 'golden', null, ['wasabi_mayo', 'garlic_mayo'], ['seaweed']]),
  c('marisol', 'Marisol', { skin: '#b97a50', face: 'long', nose: 'hook', eyes: 'lashes', lips: 'painted', hair: '#2c1712', style: 'bun', fit: 'dress', top: '#d9324f', trim: '#ffe0a8', extras: ['hoops', 'chain'], build: 'average', size: 1.02, age: 1, temper: 'snooty', means: 'smart' },
    ['rice_cake', 'mozzarella', 'classic', 'plain', 'extra', null, ['gochujang', 'teriyaki'], ['green_onion']]),
  c('viktor', 'Viktor', { skin: '#f4d9c8', face: 'long', nose: 'pointy', eyes: 'lidded', hair: '#c9ccd8', style: 'slick', fit: 'suit', top: '#23222f', trim: '#b9405f', pattern: 'pinstripe', extras: ['scarf', 'sparkle'], build: 'slim', size: 1.12, age: 1, temper: 'snooty', means: 'rich' },
    ['mozzarella', 'mozzarella', 'squid_ink', 'panko', 'golden', null, [], []]),
  c('priya', 'Priya', { skin: '#a96d48', face: 'oval', nose: 'long', eyes: 'lashes', brows: 'thick', lips: 'painted', lipColor: '#a8264f', hair: '#1b1218', style: 'long', fit: 'dress', top: '#f0b429', trim: '#7a1f5c', pattern: 'dots', extras: ['hoops', 'chain'], size: 0.98, temper: 'content', means: 'smart' },
    ['cheddar', 'mozzarella', 'classic', 'ramen', 'golden', 'cheese_powder', ['nacho_cheese', 'ketchup'], ['parmesan', 'sesame']]),
  c('haneul', 'Haneul', { skin: '#f6d3b4', face: 'oval', eyes: 'lidded', hair: '#8fb7ff', style: 'messy', hat: 'bucket', hatColor: '#3b5fae', fit: 'sweater', top: '#bfd8ff', trim: '#3b5fae', build: 'slim', temper: 'gloomy' },
    ['mozzarella', 'rice_cake', 'classic', 'potato', 'light', 'sugar', ['teriyaki'], ['parmesan']]),
  c('gus', 'Gus', { skin: '#f0b796', face: 'round', nose: 'wide', eyes: 'round', brows: 'bushy', beard: 'beard', hair: '#a4562a', style: 'balding', fit: 'overalls', top: '#b2493a', trim: '#47618c', pattern: 'plaid', build: 'round', size: 1.12, age: 1, grime: 2, temper: 'sunny', means: 'worn' },
    ['sausage', 'sausage', 'classic', 'spicy_chips', 'extra', null, ['mustard'], []]),
  c('mei', 'Mei', { skin: '#f3cba6', face: 'heart', nose: 'button', eyes: 'soft', lips: 'painted', hair: '#20202c', style: 'bun', specs: 'square', fit: 'shirt', top: '#d8efe8', trim: '#3c8f7c', extras: ['studs'], build: 'slim', size: 0.96, temper: 'grumpy', means: 'smart' },
    ['fish_cake', 'sausage', 'classic', 'spicy_chips', 'golden', null, ['gochujang'], ['green_onion', 'sesame']]),
  c('harabeoji', 'Harabeoji Kim', { skin: '#e6b78e', face: 'long', nose: 'hook', eyes: 'soft', brows: 'bushy', beard: 'long', hair: '#e8e6ea', hat: 'flatcap', hatColor: '#7c6447', fit: 'vest', top: '#6b5a45', trim: '#e9dcc0', build: 'slim', age: 2, temper: 'content', means: 'worn' },
    ['rice_cake', 'rice_cake', 'classic', 'plain', 'light', 'injeolmi', ['teriyaki'], []]),
  c('sanna', 'Sanna', { skin: '#fbe0cf', face: 'square', nose: 'pointy', eyes: 'round', hair: '#f0d58c', style: 'pigtails', hat: 'beanie', hatColor: '#4b7bd6', fit: 'sweater', top: '#4b7bd6', trim: '#ffffff', build: 'average', size: 1.03, temper: 'content' },
    ['fish_cake', 'fish_cake', 'squid_ink', 'potato', 'golden', null, ['garlic_mayo', 'mustard'], ['seaweed']]),
  c('tui', 'Tui', { skin: '#94603c', face: 'square', nose: 'wide', eyes: 'round', brows: 'thick', lips: 'full', beard: 'stubble', hair: '#1a1310', style: 'afro', specs: 'shades', fit: 'tee', top: '#e5562f', trim: '#ffe9c2', pattern: 'floral', build: 'broad', size: 1.12, temper: 'sunny' },
    ['sausage', 'cheddar', 'classic', 'ramen', 'extra', null, ['nacho_cheese', 'garlic_mayo'], ['green_onion', 'crispy_onion']]),
  c('yeon', 'Yeon', { skin: '#f4cba9', face: 'round', eyes: 'lashes', hair: '#b28be0', style: 'pigtails', fit: 'hanbok', top: '#ff9cbc', trim: '#5b46c9', build: 'small', size: 0.93, temper: 'shy' },
    ['mozzarella', 'rice_cake', 'sweet_potato', 'potato', 'golden', 'cinnamon', ['teriyaki'], []]),
  c('dash', 'Dash', { skin: '#7a4c30', face: 'oval', nose: 'long', eyes: 'baggy', brows: 'thick', hair: '#ff4b2e', style: 'crop', hat: 'helmet', hatColor: '#2ee6d6', fit: 'track', top: '#31324a', trim: '#2ee6d6', extras: ['mask', 'straps'], size: 1.04, grime: 1, temper: 'tired', means: 'street' },
    ['cheddar', 'sausage', 'squid_ink', 'ramen', 'extra', 'cheese_powder', ['gochujang', 'nacho_cheese'], ['crispy_onion', 'green_onion']]),
  c('farah', 'Farah', { skin: '#c68f66', face: 'long', nose: 'hook', eyes: 'lashes', brows: 'thick', lips: 'full', hair: '#3a1f1a', style: 'curls', specs: 'round', fit: 'denim', top: '#4a7fb8', trim: '#ffd08a', extras: ['camera'], size: 0.98, temper: 'sly' },
    ['mozzarella', 'cheddar', 'classic', 'potato', 'golden', null, ['garlic_mayo', 'nacho_cheese'], ['parmesan', 'seaweed']]),
  c('bomi', 'Bomi', { skin: '#f7d5b5', face: 'heart', eyes: 'lashes', lips: 'painted', lipColor: '#ff5f95', hair: '#ff9ec4', style: 'pigtails', hat: 'bow', hatColor: '#ffd257', specs: 'cateye', fit: 'fur', top: '#ffe9f3', trim: '#d4487d', extras: ['pearls', 'sparkle', 'studs'], build: 'small', size: 0.92, temper: 'sunny', means: 'rich' },
    ['rice_cake', 'mozzarella', 'sweet_potato', 'cornflakes', 'light', 'injeolmi', ['teriyaki', 'nacho_cheese'], ['sesame', 'crispy_onion']]),
  c('elliot', 'Elliot', { skin: '#eec6a8', face: 'long', nose: 'long', eyes: 'baggy', brows: 'thick', beard: 'goatee', hair: '#6d4c33', style: 'messy', hat: 'beret', hatColor: '#5a3350', fit: 'sweater', top: '#5d6a4c', trim: '#c4b283', extras: ['scarf'], build: 'slim', size: 1.08, grime: 2, temper: 'gloomy', means: 'worn' },
    ['sausage', 'fish_cake', 'sweet_potato', 'cornflakes', 'extra', null, ['gochujang'], ['sesame', 'seaweed']]),
];

/** Closers finish the day. They tip double but want exact frying. */
export const CLOSERS: Customer[] = [
  c('goh', 'Mr. Goh', { skin: '#e2ae85', face: 'jowly', nose: 'wide', eyes: 'baggy', brows: 'thick', hair: '#4a4a55', style: 'balding', specs: 'square', fit: 'suit', top: '#2c3a63', trim: '#d9324f', build: 'round', size: 1.05, age: 1, temper: 'grumpy', means: 'smart' },
    ['sausage', 'mozzarella', 'classic', 'potato', 'golden', 'sugar', ['mustard', 'gochujang'], ['parmesan', 'green_onion']]),
  c('ruby', 'Madame Ruby', { skin: '#8d5836', face: 'jowly', nose: 'hook', eyes: 'lashes', lips: 'painted', lipColor: '#d3123f', hair: '#7c1130', style: 'bun', specs: 'cateye', fit: 'fur', top: '#a3123f', trim: '#ffd98a', extras: ['pearls', 'hoops', 'sparkle'], build: 'round', size: 1.04, age: 1, temper: 'snooty', means: 'rich' },
    ['cheddar', 'rice_cake', 'squid_ink', 'cornflakes', 'extra', 'cheese_powder', ['nacho_cheese', 'garlic_mayo'], ['crispy_onion', 'sesame', 'green_onion']]),
  // These four each bring something new to order. See `guests.ts`.
  c('luna', 'Luna Vox', { skin: '#f6d2b8', face: 'heart', eyes: 'lashes', lips: 'painted', lipColor: '#ff3f8e', hair: '#ff5fae', style: 'spacebuns', hatColor: '#35dccd', specs: 'stars', fit: 'stage', top: '#6a35d8', trim: '#ffd257', extras: ['mic', 'sparkle'], build: 'slim', size: 1.02, temper: 'sunny', means: 'costume' },
    ['mozzarella', 'cheddar', 'sweet_potato', 'cornflakes', 'golden', 'sugar', ['teriyaki', 'nacho_cheese'], ['sesame']]),
  c('bok', 'Chef Bok', { skin: '#efbf98', face: 'jowly', nose: 'wide', eyes: 'lidded', brows: 'bushy', beard: 'handlebar', hair: '#3a221c', style: 'crop', hat: 'toque', hatColor: '#fffaf0', fit: 'chef', top: '#fbf6ec', trim: '#e2413f', extras: ['ladle'], build: 'round', size: 1.04, age: 1, temper: 'snooty', means: 'costume' },
    ['sausage', 'fish_cake', 'classic', 'spicy_chips', 'golden', null, ['gochujang', 'mustard'], ['green_onion', 'sesame']]),
  c('pyo', 'Captain Pyo', { skin: '#c98d62', face: 'square', nose: 'hook', eyes: 'round', brows: 'bushy', beard: 'long', hair: '#2b1a22', style: 'crop', hat: 'tricorn', hatColor: '#2a2747', specs: 'patch', fit: 'captain', top: '#a3203f', trim: '#ffcf5c', extras: ['parrot', 'hoops'], build: 'broad', size: 1.06, age: 1, temper: 'sly', means: 'costume' },
    ['fish_cake', 'sausage', 'squid_ink', 'panko', 'extra', null, ['garlic_mayo', 'wasabi_mayo'], ['seaweed', 'crispy_onion']]),
  xl('cheddar', c('titan', 'Titan Baek', { skin: '#dfa679', face: 'square', nose: 'wide', eyes: 'round', brows: 'thick', hair: '#1c1418', style: 'bald', fit: 'wrestler', top: '#1f6fe0', trim: '#ffcf3f', extras: ['lucha'], build: 'giant', size: 1.14, temper: 'grumpy', means: 'costume' },
    ['sausage', 'sausage', 'classic', 'potato', 'extra', null, ['ketchup', 'mustard'], ['crispy_onion', 'parmesan']])),
];

/** Captain Pyo's parrot, who has a dog of its own but is never seen without the captain. */
const PARROT: Customer = c('parrot', 'Kimchi the parrot', {}, ['rice_cake', 'cheddar', 'classic', 'cornflakes', 'light', 'sugar', ['nacho_cheese'], ['sesame']]);

/** Used to run the stall. He only comes for his usual, in one of the stories in `stories.ts`. */
/** What he is called once he has said so. The space keeps it on one line. */
export const MOON = 'Mr.\u00a0Moon';
export const STRANGER: Customer = c('stranger', 'Stranger', { skin: '#d9a47c', face: 'long', nose: 'hook', eyes: 'baggy', brows: 'bushy', beard: 'long', hair: '#e9e6ef', style: 'messy', hat: 'bucket', hatColor: '#4f6b57', specs: 'round', fit: 'denim', top: '#5b4a3a', trim: '#d9b06a', extras: ['scarf'], build: 'slim', size: 1.04, age: 2, grime: 1, temper: 'content', means: 'costume' },
  ['mozzarella', 'sausage', 'classic', 'potato', 'golden', 'sugar', ['mustard'], ['parmesan']]);

/** The two who opened the shop, for the dog that is half his and half hers. Nobody orders it but off the board. */
const FOUNDERS: Customer = c('founders', 'Halmoni Park and her old partner', {}, ['mozzarella', 'rice_cake', 'classic', 'potato', 'golden', 'sugar', ['mustard', 'gochujang'], ['parmesan']]);

/** Visits only on food critic nights. */
export const CRITIC: Customer = c('critic', 'Critic Oh', { skin: '#f1cfae', face: 'long', nose: 'pointy', eyes: 'lidded', beard: 'handlebar', hair: '#15151d', style: 'slick', hat: 'fedora', hatColor: '#2a2138', fit: 'turtleneck', top: '#4d1f3d', trim: '#ffd36b', extras: ['sparkle', 'chain'], build: 'slim', size: 1.08, age: 1, temper: 'snooty', means: 'rich' },
  ['mozzarella', 'sausage', 'classic', 'panko', 'golden', 'sugar', ['teriyaki', 'mustard'], ['parmesan', 'seaweed']]);

export const STARTERS = ['minji', 'dae', 'lucia'];

const all = new Map([...CUSTOMERS, ...CLOSERS, CRITIC, PARROT, STRANGER, FOUNDERS].map((x) => [x.id, x]));
export function customer(id: string): Customer {
  const found = all.get(id);
  if (!found) throw new Error(`Unknown customer: ${id}`);
  return found;
}
