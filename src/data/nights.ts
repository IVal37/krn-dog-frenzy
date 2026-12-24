import { BALANCE } from './balance';
import type { BoostId } from './boosts';

export type TwistId = 'stroll' | 'quick' | 'craving' | 'quiet' | 'crispy' | 'picky';

export interface Twist {
  id: TwistId;
  name: string;
  /** `text` says what changes, and `gain` what it is worth. */
  text: string;
  gain: string;
  /** The boost that helps most, if one does. */
  suits?: BoostId;
}

/** In the order they first come round. */
export const TWISTS: Twist[] = [
  { id: 'stroll', name: 'Slow stroll', text: 'Two more customers, and nobody is in a hurry.', gain: 'More orders, more tips', suits: 'jar' },
  { id: 'quick', name: 'Quick bites', text: 'Fewer customers, but they come close together and hate waiting.', gain: 'Tips +40%', suits: 'samples' },
  { id: 'craving', name: 'Craving', text: 'Every order has one ingredient in it.', gain: 'Tips +20%' },
  { id: 'quiet', name: 'Quiet night', text: 'Three fewer customers, with money to spend.', gain: 'Tips +60%', suits: 'flyers' },
  { id: 'crispy', name: 'Crispy craze', text: 'Everyone wants crispy, and the green window is narrower.', gain: 'Tips +25%', suits: 'oil' },
  { id: 'picky', name: 'Picky eaters', text: 'Even layers count for more of every score.', gain: 'Rank points +50%', suits: 'smooth' },
];

/**
 * Two of the four nights between festivals have a twist. Blocks take turns between the 1st and 3rd night
 * and the 2nd and 4th, which keeps them clear of the days when something new arrives.
 */
export function twistOn(day: number): Twist | null {
  const { every } = BALANCE.festival;
  const block = Math.floor(day / every);
  const at = day % every;
  if (block < 1) return null;
  const which = (block % 2 ? [2, 4] : [1, 3]).indexOf(at);
  if (which < 0) return null;
  const n = (block - 1) * 2 + which;
  // Each time round starts one further on, so the same twist doesn't always follow the same festival.
  return TWISTS[(n + Math.floor(n / TWISTS.length)) % TWISTS.length];
}
