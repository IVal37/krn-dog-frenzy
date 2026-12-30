import type { PictureId } from '../render/icons';

/** The strays that live beside the stall, in the order they turn up. The first is found one night, and each of the rest comes for another whole set of four things. */
export type CatId = 'ginger' | 'smoke' | 'soot' | 'mochi' | 'bandit';
/** What having a cat about does for the stall. It does more the fonder of you it gets. */
export type HelpId = 'wait' | 'tip' | 'green' | 'points' | 'coins';
export interface Cat { id: CatId; names: [string, string, string]; help: HelpId }

export const CATS: Cat[] = [
  { id: 'ginger', names: ['Nabi', 'Goguma', 'Kimchi'], help: 'tip' },
  { id: 'smoke', names: ['Mandu', 'Dubu', 'Boba'], help: 'wait' },
  { id: 'soot', names: ['Gimbap', 'Olive', 'Bam'], help: 'green' },
  { id: 'mochi', names: ['Mochi', 'Tteok', 'Bori'], help: 'points' },
];
/** Doesn't come for a set of things: caught at the tip jar, in one of the stories. */
export const BANDIT: Cat = { id: 'bandit', names: ['Penny', 'Bandit', 'Boss'], help: 'coins' };
export const EVERY_CAT: Cat[] = [...CATS, BANDIT];
export const HELPS: Record<HelpId, { picture: PictureId; name: string }> = {
  tip: { picture: 'coin', name: 'Bigger tips' },
  wait: { picture: 'clock', name: 'More patient customers' },
  green: { picture: 'flame', name: 'Wider green zone' },
  points: { picture: 'star', name: 'More rank points' },
  coins: { picture: 'jar', name: 'Finds coins every night' },
};

/** What can be made nicer for them, one step at a time. The first of each is what was lying about, and is free.
 * The same step of all four is a set. The sets come to $85, $275, $475, $1000 and $1500, and each of the first three brings a cat. */
export type ThingId = 'bowl' | 'bed' | 'toy' | 'light';
export const THINGS: { id: ThingId; steps: [string, ...{ name: string; price: number }[]] }[] = [
  { id: 'bowl', steps: ['Noodle cup', { name: 'Clay bowl', price: 10 }, { name: 'Fish bowl', price: 50 }, { name: 'Golden bowl', price: 95 }, { name: 'Sushi boat', price: 200 }, { name: 'Royal table', price: 300 }] },
  { id: 'bed', steps: ['Cardboard box', { name: 'Blanket', price: 25 }, { name: 'Cushion basket', price: 75 }, { name: 'Little hanok', price: 130 }, { name: 'Velvet sofa', price: 270 }, { name: 'Moon bed', price: 410 }] },
  { id: 'toy', steps: ['Nothing to play with', { name: 'Ball of yarn', price: 20 }, { name: 'Scratching post', price: 65 }, { name: 'Corn dog tower', price: 115 }, { name: 'Cat arcade', price: 235 }, { name: 'Bubble tea tower', price: 350 }] },
  { id: 'light', steps: ['Dark wall', { name: 'Paper lantern', price: 30 }, { name: 'Lantern string', price: 85 }, { name: 'Neon fish', price: 135 }, { name: 'Neon moon', price: 295 }, { name: 'Dragon lantern', price: 440 }] },
];
export const STEPS_UP = 5;
/** What can be got working again in the alley itself, once somebody has lived there for a couple of days. */
export type NeonId = 'sign' | 'street';
export const NEONS: { id: NeonId; name: string; price: number }[] = [
  { id: 'street', name: 'Neon lights', price: 100 },
  { id: 'sign', name: 'Power the cat sign', price: 125 },
];
export const thing = (id: ThingId) => THINGS.find((t) => t.id === id)!;
export const cat = (id: CatId): Cat => EVERY_CAT.find((c) => c.id === id)!;

/** The night the first one is found. Each is shown until the player taps. */
export const FOUND = {
  lines: ['Something is moving behind the stall…', 'Mew?', 'Soaked, and very hungry.'],
  share: 'Share your last dog', later: 'Not tonight',
  ate: 'It finished every bite.',
  name: 'What will you call it?',
};
/** In the box for a name that isn't one of the three. */
export const OWN_NAME = 'Or type a name';
/** For the one from the tip jar. */
export const CAUGHT = 'The thief has come to stay!';
export const JOINS = 'Somebody else likes it here!';
