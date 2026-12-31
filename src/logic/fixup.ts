import { decor, DECOR } from '../data/decor';
import { LAST, STAGES } from '../data/fixup';
import type { Stage } from '../data/fixup';
import { UPGRADES } from '../data/upgrades';
import type { Room } from '../render/room';
import type { Save } from './save';
import { tooSoon } from './progress';
import { ALL_THREE, hasReview, reunited, streetSaved } from './tale';
import { NIGHTS } from '../data/calendar';

/** Everything that has been done to the shop so far. */
export const fixesOf = (save: Save): number => save.upgrades.length + save.decor.length;
export const stageAt = (fixes: number): Stage => (STAGES.filter((s) => fixes >= s.fixes).length - 1) as Stage;
export const stageOf = (save: Save): Stage => stageAt(fixesOf(save));

/** How far it is from the state it is in to the next, from 0 to 1, and how many more things that takes. */
export function toNext(save: Save): { part: number; left: number } {
  const stage = stageOf(save);
  if (stage === LAST) return { part: 1, left: 0 };
  const from = STAGES[stage].fixes, to = STAGES[stage + 1].fixes, now = fixesOf(save);
  return { part: (now - from) / (to - from), left: to - now };
}

/** It is the last night, or later, and everything else has been settled, so the two of them come by with a camera. */
export const photoDue = (save: Save): boolean => save.day >= NIGHTS && save.tales.shop?.n !== ALL_THREE && reunited(save) && streetSaved(save);

/** Whether his photograph is on the wall. */
export const hasPhoto = (save: Save): boolean => save.tales.shop?.at === 'whole';

/** What the shop looks like now. */
export const roomOf = (save: Save): Room => ({ stage: stageOf(save), has: [...save.upgrades], look: { ...save.wearing }, charms: [...save.charms], photo: hasPhoto(save), trio: save.tales.shop?.n === ALL_THREE, mended: reunited(save), review: hasReview(save), flags: streetSaved(save) });

/** Buys what it takes to be in some state, cheapest first, for looking at it in development. */
export function fixTo(save: Save, stage: Stage): void {
  const all = [...UPGRADES.filter((u) => !u.recipe && !tooSoon(save, u)).map((u) => ({ id: u.id as string, price: u.price, to: save.upgrades })), ...DECOR.filter((d) => d.price).map((d) => ({ id: d.id, price: d.price!, to: save.decor }))].sort((a, b) => a.price - b.price);
  for (const { id, to } of all) if (fixesOf(save) < STAGES[stage].fixes && !to.includes(id)) to.push(id);
  for (const id of save.decor) { const { spot } = decor(id)!; if (stage) save.wearing[spot] ??= id; }
}
