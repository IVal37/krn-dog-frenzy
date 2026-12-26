import type { StationId } from '../app';
import { extraItem } from '../data/extras';
import { item } from '../data/ingredients';
import type { NewsId } from '../data/lessons';
import { begun } from './bench';
import { orderOf, toMake } from './shift';
import type { Order } from './shift';

/** Someone quick may have dropped the dog in already. It still helps for this many seconds. */
const EARLY = 8;
const EXTRAS: NewsId[] = ['drinks', 'sides', 'drinkSteps', 'sideSteps'];
/** How a lesson is written down in the save once it has been seen. */
export const seenAs = (id: NewsId): string => `${id}:${EXTRAS.includes(id) ? 'station' : 'ticket'}`;
/** Whether the player has found the Extras station and been shown round. */
export const knowsExtras = (seen: readonly string[]): boolean => EXTRAS.some((id) => seen.includes(seenAs(id)));

/**
 * The lessons that `o` calls for at this station right now and that haven't been seen yet. Each one waits for the
 * moment it is of use: fillings when the skewer is empty, how brown they want it at the fryer, and so on.
 * `onBoard` is whether the dog is on the board at Build.
 */
export function newsFor(o: Order, station: StationId, seen: readonly string[], onBoard: boolean): NewsId[] {
  const due: NewsId[] = [];
  const { ticket: t, stage } = o;
  if (station === 'order') {
    const all = orderOf(o);
    if (stage === 'prep' && all.some((x) => x.special)) due.push('special');
    if (all.some((x) => x.stage === 'ready')) {
      if (all.some((x) => x.stage !== 'ready')) due.push('party');
      else if (toMake(o).length && !knowsExtras(seen)) due.push('wait');
    }
  } else if (station === 'prep' && onBoard && !begun(o)) {
    if (stage === 'prep') {
      if (o.dog.xl) due.push('xl');
      else if (t.top !== t.bottom) due.push('mix');
    } else if (stage === 'finish') {
      const has = (kind: string) => t.finish.some((id) => item(id).category === kind);
      if (has('dusting')) due.push('dusting');
      if (has('topping')) due.push('topping');
    }
  } else if (station === 'fry' && (stage === 'rack' || (stage === 'frying' && o.dog.cook.every((s) => s < EARLY)))) {
    if (t.fry !== 'golden') due.push('level');
  } else if (station === 'extras' && stage !== 'served') {
    for (const { id, steps } of toMake(o)) {
      const drink = extraItem(id).kind === 'drink';
      // Someone who starts with the longer way of making them has no use for the short one's lesson.
      due.push(steps.length > 1 ? (drink ? 'drinkSteps' : 'sideSteps') : drink ? 'drinks' : 'sides');
    }
  }
  return [...new Set(due)].filter((id) => !seen.includes(seenAs(id)));
}
