import type { Category } from './ingredients';

export type SectionId = 'filling' | 'batter' | 'coating' | 'fry' | 'finish' | 'extras';

/** The parts of a ticket, each with a colour of its own. The mats on the table match, so it is clear which part goes with which. */
export const SECTIONS: Record<SectionId, { name: string; color: string }> = {
  filling: { name: 'Filling', color: '#3f8424' },
  batter: { name: 'Batter', color: '#2f74d8' },
  coating: { name: 'Coating', color: '#c96a00' },
  fry: { name: 'Fry', color: '#7a45c9' },
  finish: { name: 'Finish', color: '#c92f83' },
  extras: { name: 'Extras', color: '#0c857c' },
};

export const sectionOf = (c: Category): SectionId => (c === 'filling' || c === 'batter' || c === 'coating' ? c : 'finish');
