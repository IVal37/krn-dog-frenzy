import type { BoostId } from './boosts';
import { nightOf } from './calendar';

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
  { id: 'quiet', name: 'Quiet night', text: 'Fewer customers, and time to talk to them.', gain: 'Tips +40%, rank points +30%', suits: 'flyers' },
  { id: 'crispy', name: 'Crispy craze', text: 'Everyone wants crispy, and the green window is narrower.', gain: 'Tips +25%', suits: 'oil' },
  { id: 'picky', name: 'Picky eaters', text: 'Even layers count for more of every score.', gain: 'Rank points +50%', suits: 'smooth' },
];

/** What is different on a night that isn't a festival, from the calendar. */
export const twistOn = (day: number): Twist | null => { const id = nightOf(day); return TWISTS.find((t) => t.id === id) ?? null; };
