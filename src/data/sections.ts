import type { StationId } from '../app';
import type { Category } from './ingredients';

export type SectionId = 'filling' | 'batter' | 'coating' | 'fry' | 'finish' | 'drink';

/**
 * The parts of a ticket, each in the colour of a neon sign. They run from cool to hot, the way a dog does: teal, blue and
 * lilac while it is raw, orange in the oil, pink on the way out, and pale gold for a drink. The mats on the table and the
 * foot of the station tabs match, so it is clear which part goes with which. All of them are light enough for dark lettering,
 * and differ in lightness as well, so that they can be told apart by anyone.
 */
export const SECTIONS: Record<SectionId, { name: string; color: string }> = {
  filling: { name: 'Filling', color: '#3fe0d0' },
  batter: { name: 'Batter', color: '#6a8bff' },
  coating: { name: 'Coating', color: '#cf9bff' },
  fry: { name: 'Fry', color: '#ff8a4c' },
  finish: { name: 'Finish', color: '#ff4f9a' },
  drink: { name: 'Drink', color: '#ffe08a' },
};

/** Which parts are done at each station. */
export const STATION_SECTIONS: Record<StationId, SectionId[]> = { order: [], prep: ['filling', 'batter', 'coating'], fry: ['fry'], finish: ['finish'], drinks: ['drink'] };

export const sectionOf = (c: Category): SectionId => (c === 'filling' || c === 'batter' || c === 'coating' ? c : 'finish');
