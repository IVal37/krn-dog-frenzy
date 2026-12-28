/** What state the shop is in: worn, patched, cosy, bright, and whole again. */
export type Stage = 0 | 1 | 2 | 3 | 4;

/**
 * How the old shop gets put right. Everything bought or won for it, upgrades and decorations alike, mends a bit of it, and
 * `fixes` is how many of those each state takes. `found` is what turns up behind the dirt as it gets there: together they
 * point to whoever had it before.
 */
export const STAGES: { name: string; fixes: number; found: string }[] = [
  { name: 'Worn', fixes: 0, found: '' },
  { name: 'Patched', fixes: 3, found: 'Look, under the grime. A green hat!' },
  { name: 'Cosy', fixes: 7, found: 'An old photo frame. There’s nothing in it.' },
  { name: 'Bright', fixes: 12, found: 'The old neon still works!' },
  { name: 'Whole', fixes: 17, found: 'As good as the day it opened.' },
];
export const LAST: Stage = 4;
