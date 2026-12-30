import type { FestivalId } from './festivals';
import type { TwistId } from './nights';

/** The game is this many nights long. The stall can stay open afterwards, for as long as anybody likes. */
export const NIGHTS = 30;

/**
 * What every night is, so that each has one thing going on. An empty one is a normal night.
 * Anything that takes looking around for, or asking people about, belongs on a quiet night, and at least never on a hurried one or a festival.
 * What only happens as the stall opens can go anywhere but a festival. A new guest has the night to themselves.
 * A story that takes two nights gets them in a row, with no other story in between.
 * When a player isn't ready for a story, it waits for the next night that suits it.
 */
const CALENDAR: (FestivalId | TwistId | null)[] = [
  /*  1 */ null, // the first dogs
  /*  2 */ null,
  /*  3 */ null, // the first closer, and the first stray afterwards
  /*  4 */ null, // the humming box
  /*  5 */ 'lantern',
  /*  6 */ null, // the usual: the napkin turns up
  /*  7 */ null, // the usual: he comes in for it
  /*  8 */ null, // Luna Vox, and drinks
  /*  9 */ null, // everybody wants a drink now, which is enough for one night
  /* 10 */ 'quiet', // nothing else, after two nights of drinks
  /* 11 */ 'rain',
  /* 12 */ null, // Chef Bok, and toppings
  /* 13 */ 'craving',
  /* 14 */ 'quiet', // Ruby's envelope
  /* 15 */ 'quick', // the late letter, as the stall opens
  /* 16 */ 'critic', // and whoever wrote it
  /* 17 */ 'quiet', // Burnt Batter: beats and records
  /* 18 */ null, // Burnt Batter: a voice
  /* 19 */ null, // Captain Pyo, and two dogs at once
  /* 20 */ 'lantern', // Burnt Batter play for the first time
  /* 21 */ null, // Titan Baek, and XL
  /* 22 */ 'stroll', // the tip jar thief, with a photo as the stall opens on each of three nights
  /* 23 */ 'picky',
  /* 24 */ 'quiet', // the third photo
  /* 25 */ null, // Luna Vox again
  /* 26 */ 'crispy', // half a photo turns up as the stall opens
  /* 27 */ 'quiet', // the other half
  /* 28 */ null, // two at the counter
  /* 29 */ 'stroll', // Mr. Goh's offer, and saving the street
  /* 30 */ 'lantern', // the last night: the photo, and the envelope again
];

/** After the last night it goes round again, from the one after the first festival. */
export function nightOf(day: number): FestivalId | TwistId | null {
  const again = 6;
  return CALENDAR[(day <= NIGHTS ? day : ((day - again) % (NIGHTS - again + 1)) + again) - 1] ?? null;
}
