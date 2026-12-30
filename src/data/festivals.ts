import type { BoostId } from './boosts';
import { nightOf } from './calendar';

export type FestivalId = 'lantern' | 'rain' | 'critic';

/** `suits` is the boost that helps most. */
export const FESTIVALS: { id: FestivalId; name: string; text: string; suits: BoostId }[] = [
  { id: 'lantern', name: 'Lantern festival', text: 'Two extra customers, and tips are 15% bigger.', suits: 'jar' },
  { id: 'rain', name: 'Rainy night', text: 'Customers arrive in pairs, with longer gaps between.', suits: 'samples' },
  { id: 'critic', name: 'Food critic', text: 'A critic comes last, instead of a closer. They want exact frying and are worth triple rank points.', suits: 'smooth' },
];

/** Which festival is on, from the calendar. */
export function festivalOn(day: number): FestivalId | null {
  const id = nightOf(day);
  return FESTIVALS.find((f) => f.id === id)?.id ?? null;
}
/** The next night with a festival. */
export function nextFestival(day: number): number {
  do day++; while (!festivalOn(day));
  return day;
}
