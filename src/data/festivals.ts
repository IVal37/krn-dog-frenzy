import { BALANCE } from './balance';

export type FestivalId = 'lantern' | 'rain' | 'critic' | 'blackout';

/** In the order they come round. */
export const FESTIVALS: { id: FestivalId; name: string; text: string }[] = [
  { id: 'lantern', name: 'Lantern festival', text: 'Two extra customers, and tips are 15% bigger.' },
  { id: 'rain', name: 'Rainy night', text: 'Customers arrive in pairs, with longer gaps between.' },
  { id: 'critic', name: 'Food critic', text: 'A critic visits. They want exact frying and are worth triple rank points.' },
  { id: 'blackout', name: 'Blackout', text: 'The fry bars go dark, so watch the colour of the dog. Tips are doubled.' },
];

export function festivalOn(day: number): FestivalId | null {
  const { every } = BALANCE.festival;
  return day % every ? null : FESTIVALS[(day / every - 1) % FESTIVALS.length].id;
}
