import type { StationId } from '../app';
import { item } from '../data/ingredients';
import type { NewsId } from '../data/lessons';
import { begun } from './bench';
import { orderOf, toMake } from './shift';
import type { Order } from './shift';

/** Someone quick may have dropped the dog in already. It still helps for this many seconds. */
const EARLY = 11;
/** These are shown at the Drinks station. An older save knows them by another name, from when there were sides too. */
const DRINKS: NewsId[] = ['drinks', 'tops'];
/** How a lesson is written down in the save once it has been seen. The one about frying has a name of its own, since older saves saw it at the counter, where it was no use. */
export const seenAs = (id: NewsId): string => `${id}:${id === 'level' ? 'fry' : DRINKS.includes(id) ? 'cup' : 'ticket'}`;
/** Whether the player has found the Drinks station and been shown round. */
export const knowsDrinks = (seen: readonly string[]): boolean => seen.includes(seenAs('drinks'));

/**
 * The lessons that `o` calls for at this station right now and that haven't been seen yet. Each one waits for the
 * moment it is of use: fillings when the skewer is empty, how brown they want it at the fryer, and so on.
 * `onBoard` is whether the dog is on its board, at Build or at Finish.
 */
export function newsFor(o: Order, station: StationId, seen: readonly string[], onBoard: boolean): NewsId[] {
  const due: NewsId[] = [];
  // A lesson would give away what is on it.
  if (o.secret) return due;
  const { ticket: t, stage } = o;
  if (station === 'order') {
    const all = orderOf(o);
    if (stage === 'prep' && all.some((x) => x.special)) due.push('special');
    if (all.some((x) => x.stage === 'ready')) {
      if (all.some((x) => x.stage !== 'ready')) due.push('party');
      else if (toMake(o) && !knowsDrinks(seen)) due.push('wait');
    }
  } else if ((station === 'prep' || station === 'finish') && station === stage && onBoard && !begun(o)) {
    if (stage === 'prep') {
      if (o.dog.xl) due.push('xl');
      else if (t.top !== t.bottom) due.push('mix');
    } else {
      const has = (kind: string) => t.finish.some((id) => item(id).category === kind);
      if (has('dusting')) due.push('dusting');
      if (has('topping')) due.push('topping');
    }
  } else if (station === 'fry' && (stage === 'rack' || (stage === 'frying' && o.dog.cook.every((s) => s < EARLY)))) {
    if (t.fry !== 'golden') due.push('level');
  } else if (station === 'drinks' && stage !== 'served') {
    const drink = toMake(o);
    if (drink) due.push('drinks', ...(drink.want.top ? ['tops' as const] : []));
  }
  return [...new Set(due)].filter((id) => !seen.includes(seenAs(id)));
}
