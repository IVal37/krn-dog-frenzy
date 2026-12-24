import { BALANCE } from './balance';
import type { BoostId } from './boosts';

export type FestivalId = 'lantern' | 'rain' | 'critic' | 'blackout';

/** In the order they come round. */
export const FESTIVALS: { id: FestivalId; name: string; text: string; suits: BoostId }[] = [
  { id: 'lantern', name: 'Lantern festival', text: 'Two extra customers, and tips are 15% bigger.', suits: 'jar' },
  { id: 'rain', name: 'Rainy night', text: 'Customers arrive in pairs, with longer gaps between.', suits: 'samples' },
  { id: 'critic', name: 'Food critic', text: 'A critic visits. They want exact frying and are worth triple rank points.', suits: 'smooth' },
  { id: 'blackout', name: 'Blackout', text: 'The fry bars go dark, so watch the colour of the dog. Tips are doubled.', suits: 'oil' },
];

/** Festivals run every few days, `suits` being the boost that helps most. */
export function festivalOn(day: number): FestivalId | null {
  const { every } = BALANCE.festival;
  return day % every ? null : FESTIVALS[(day / every - 1) % FESTIVALS.length].id;
}
