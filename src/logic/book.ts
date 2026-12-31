import { BALANCE } from '../data/balance';
import { PAGES } from '../data/book';
import { voicesOf } from '../data/chatter';
import type { Chat } from '../data/chatter';
import type { PageId } from '../data/book';
import { addDecor } from './progress';
import type { Save } from './save';
import { endingSlot } from '../data/stories';
import type { StoryId } from '../data/stories';

/** What the stamp book has counted so far. Each count goes by id. */
export interface Book {
  /** Customers: orders served, and the best score. */
  visits: Record<string, number>;
  best: Record<string, number>;
  /** Ingredients, and what goes in drinks: orders with one in, and how many of those were good. */
  used: Record<string, number>;
  good: Record<string, number>;
  /** Nights: the best average. */
  nights: Record<string, number>;
  /** Specials: good ones served. */
  specials: Record<string, number>;
  /** Stamped entries as `page:id`, and finished pages. Neither is ever lost. */
  stamps: string[];
  pages: PageId[];
  /** Entries with something new that hasn't been looked at. A page by itself, as `page:`, is one that has just been finished. */
  fresh: string[];
}

export const newBook = (): Book => ({ visits: {}, best: {}, used: {}, good: {}, nights: {}, specials: {}, stamps: [], pages: [], fresh: [] });

export const stampKey = (page: PageId, id: string): string => `${page}:${id}`;
/** Marks an entry as new, until the player looks at it. */
export function freshen(save: Save, page: PageId, id: string): void { const key = stampKey(page, id); if (!save.book.fresh.includes(key)) save.book.fresh.push(key); }
export const isFresh = (save: Save, page: PageId, id?: string): boolean => (id === undefined ? save.book.fresh.some((k) => k.startsWith(`${page}:`)) : save.book.fresh.includes(stampKey(page, id)));
/** The player has looked at it. Returns whether it was new. */
export function looked(save: Save, page: PageId, id: string): boolean { const was = isFresh(save, page, id); if (was) save.book.fresh = save.book.fresh.filter((k) => k !== stampKey(page, id)); return was; }
export const stamped = (save: Save, page: PageId, id: string): boolean => save.book.stamps.includes(stampKey(page, id));

/** What the player has overheard somebody say. */
export const overheard = (save: Save, who: string): Chat[] => voicesOf(who).filter((c) => c.id in save.heard);

/** How far along an entry is, as a count and a goal. */
export function progressOn(save: Save, page: PageId, id: string): { now: number; goal: number } {
  const { book } = save;
  const b = BALANCE.book;
  switch (page) {
    // He has no stars. All he ever wanted was his usual, made right.
    case 'customers': return id === 'stranger' ? { now: save.tales.napkin?.at === 'right' ? 1 : 0, goal: 1 } : id === 'critic' ? { now: book.best.critic ?? 0, goal: b.good } : { now: save.stars[id] ?? 0, goal: BALANCE.stars.max };
    case 'food': return { now: book.good[id] ?? 0, goal: b.uses };
    case 'nights': return { now: book.nights[id] ?? 0, goal: b.night };
    case 'specials': return { now: book.specials[id] ?? 0, goal: b.special };
    case 'gossip': return { now: overheard(save, id).length, goal: 1 };
    case 'stories': return { now: endingSlot(id as StoryId, save.tales[id as StoryId]?.at ?? 'held') ? 1 : 0, goal: 1 };
  }
}

/** Stamps everything that has been earned, and hands over the prize for any page that finishes. Returns what is new. */
export function stampAll(save: Save): { stamps: { page: PageId; id: string }[]; pages: PageId[] } {
  const stamps: { page: PageId; id: string }[] = [];
  const pages: PageId[] = [];
  for (const { id: page, entries, prize } of PAGES) {
    for (const id of entries) {
      const { now, goal } = progressOn(save, page, id);
      if (now < goal || stamped(save, page, id)) continue;
      save.book.stamps.push(stampKey(page, id));
      freshen(save, page, id);
      stamps.push({ page, id });
    }
    if (save.book.pages.includes(page) || !entries.every((id) => stamped(save, page, id))) continue;
    save.book.pages.push(page);
    freshen(save, page, '');
    addDecor(save, prize);
    pages.push(page);
  }
  return { stamps, pages };
}
