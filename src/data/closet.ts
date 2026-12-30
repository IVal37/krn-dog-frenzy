import type { Look } from './looks';

/**
 * Whether players make their own character. Without it nobody meets the mirror, cutscenes leave out the shots with them in,
 * and Mr. Moon is seen slipping his envelope under the door instead of somebody opening it. Whoever was made before stays in the save.
 */
export const MIRROR: boolean = true;

/** What the player can wear, one thing in each slot. */
export type SlotId = 'top' | 'hat' | 'glasses' | 'ears' | 'neck';
/** `must` can't be left empty. */
export const SLOTS: { id: SlotId; name: string; must?: boolean }[] = [
  { id: 'top', name: 'Tops', must: true }, { id: 'hat', name: 'Hats' }, { id: 'glasses', name: 'Glasses' }, { id: 'ears', name: 'Earrings' }, { id: 'neck', name: 'Neck' },
];

/**
 * A piece of clothing. `wears` is what it changes about a look. `colors` is what it comes in: the main colour and the one that goes with it,
 * which are the `top` and `trim` of a top, and the first is the colour of a hat. Everybody has the ones marked `start`.
 * The rest have to be given to the player, by putting the id in `closet` in the save.
 */
export interface Garment { id: string; slot: SlotId; name: string; wears: Partial<Look>; colors?: [main: string, other: string][]; start?: boolean }

/** To add something to wear, add a line here. */
export const GARMENTS: Garment[] = [
  { id: 'apron', slot: 'top', name: 'Stall apron', start: true, wears: { fit: 'apron' }, colors: [['#fbf0dc', '#ff4f9a'], ['#3a3560', '#ffb84d'], ['#fbf0dc', '#1fb5aa'], ['#ffd9ea', '#7b4ff0'], ['#2b2b3a', '#ff7a5c'], ['#e4fbf6', '#3a3560'], ['#fbf0dc', '#e23b4e'], ['#fff3dc', '#3f8ef0'], ['#fbf0dc', '#3fae5a'], ['#e8e4f4', '#2b2b3a'], ['#8fd8f2', '#ffd84a'], ['#2f3f6e', '#c08a5a']] },
  { id: 'tee', slot: 'top', name: 'T-shirt', start: true, wears: { fit: 'tee' }, colors: [['#ff4f9a', '#fff3dc'], ['#1fb5aa', '#fff3dc'], ['#ffb84d', '#7b2f5a'], ['#7b4ff0', '#ffd9ea'], ['#a4d94a', '#2b4a3a'], ['#2b2b3a', '#2ee6d6'], ['#fff8ec', '#ff4f9a'], ['#e23b4e', '#fff3dc'], ['#3f8ef0', '#fff3dc'], ['#2f3f6e', '#ffb84d'], ['#2f8f55', '#fff3dc'], ['#c9b2f5', '#5b4a9a']] },
  { id: 'shirt', slot: 'top', name: 'Shirt', start: true, wears: { fit: 'shirt' }, colors: [['#8fd8f2', '#ffffff'], ['#ff9ac2', '#ffffff'], ['#fbf0dc', '#ffb84d'], ['#5b4a9a', '#ffffff'], ['#ff7a5c', '#ffffff'], ['#2f7a72', '#ffffff'], ['#fffaf2', '#2f3f6e'], ['#2b2b3a', '#ffffff'], ['#2f3f6e', '#ffffff'], ['#c9b2f5', '#ffffff'], ['#a8e0a0', '#ffffff'], ['#b8324a', '#ffffff']] },
  { id: 'hoodie', slot: 'top', name: 'Hoodie', start: true, wears: { fit: 'hoodie' }, colors: [['#2b2b3a', '#ff4f9a'], ['#7b4ff0', '#ffd9ea'], ['#1fb5aa', '#fff3dc'], ['#ff7a9e', '#fff3dc'], ['#ffb84d', '#7b2f5a'], ['#c8c4dc', '#5b4a9a'], ['#fbf0dc', '#ff7a5c'], ['#e23b4e', '#fff3dc'], ['#3f8ef0', '#fff3dc'], ['#2f3f6e', '#2ee6d6'], ['#2f8f55', '#ffe08a'], ['#8a5a3c', '#fff3dc']] },
  { id: 'cap', slot: 'hat', name: 'Cap', start: true, wears: { hat: 'cap' }, colors: [['#ff4f9a', ''], ['#1fb5aa', ''], ['#ffb84d', ''], ['#7b4ff0', ''], ['#fbf0dc', ''], ['#2b2b3a', '']] },
  { id: 'headband', slot: 'hat', name: 'Headband', start: true, wears: { hat: 'headband' }, colors: [['#fbf0dc', ''], ['#ff4f9a', ''], ['#1fb5aa', ''], ['#ffb84d', ''], ['#7b4ff0', ''], ['#2b2b3a', '']] },
  { id: 'round', slot: 'glasses', name: 'Round glasses', start: true, wears: { specs: 'round' } },
  { id: 'square', slot: 'glasses', name: 'Square glasses', start: true, wears: { specs: 'square' } },
  { id: 'studs', slot: 'ears', name: 'Studs', start: true, wears: { extras: ['studs'] } },
  { id: 'hoops', slot: 'ears', name: 'Hoops', start: true, wears: { extras: ['hoops'] } },
  { id: 'towel', slot: 'neck', name: 'Towel', start: true, wears: { extras: ['towel'] } },
  { id: 'necklace', slot: 'neck', name: 'Heart necklace', start: true, wears: { extras: ['necklace'] } },
  { id: 'silverchain', slot: 'neck', name: 'Silver chain', start: true, wears: { extras: ['silverchain'] } },
  { id: 'goldchain', slot: 'neck', name: 'Gold chain', start: true, wears: { extras: ['goldchain'] } },
];
export const garment = (id: string): Garment | undefined => GARMENTS.find((g) => g.id === id);

/** What the player can look like. The clothes are separate, as there will be more of them. */
export const SKINS = ['#fbe0cc', '#f3cba6', '#e8b488', '#d9a074', '#c68a5c', '#ae7348', '#96603a', '#7e4d30', '#683e28', '#553222'];
export const HAIRS = ['#221a26', '#4a2f28', '#7a4a2a', '#a4502c', '#d0692f', '#e2b45c', '#f0e4c6', '#a9a6b8', '#ff5fa2', '#8a5cf0', '#4a86f0', '#2bbfb3'];
export const FACES: Look['face'][] = ['oval', 'round', 'heart', 'long', 'square', 'jowly'];
export const BUILDS: Look['build'][] = ['slim', 'average', 'round', 'broad'];
export const EYES: Look['eyes'][] = ['round', 'lashes', 'soft', 'lidded', 'baggy'];
export const BROWS: Look['brows'][] = ['thin', 'thick', 'bushy'];
export const NOSES: Look['nose'][] = ['button', 'long', 'wide', 'hook', 'pointy'];
export const MOUTHS = { plain: { lips: 'line' }, full: { lips: 'full' }, pink: { lips: 'painted', lipColor: '#ff5f94' }, red: { lips: 'painted', lipColor: '#d02846' }, plum: { lips: 'painted', lipColor: '#8a2f6a' } } satisfies Record<string, Partial<Look>>;
export type MouthId = keyof typeof MOUTHS;
export const STYLES: Look['style'][] = ['crop', 'part', 'slick', 'quiff', 'spiky', 'messy', 'mohawk', 'shortcurls', 'afro', 'perm', 'locs', 'curls', 'bob', 'long', 'ponytail', 'pigtails', 'bun', 'balding', 'bald'];
export const SIDES: Look['sides'][] = ['normal', 'buzzed', 'fade', 'shaved'];
export const BEARDS: Look['beard'][] = ['none', 'stubble', 'mustache', 'handlebar', 'goatee', 'beard', 'long'];
/** Any number of these at once. */
export const MARKS = ['freckles', 'mole', 'plaster', 'piercing'] as const;
export type Mark = (typeof MARKS)[number];
