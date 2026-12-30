import { BALANCE } from '../data/balance';
import { BOOSTS } from '../data/boosts';
import type { BoostId } from '../data/boosts';
import { decor, SPOTS } from '../data/decor';
import type { StallLook } from '../data/decor';
import { GIFTS } from '../data/gifts';
import { PAGES } from '../data/book';
import { RECIPES } from '../data/recipes';
import { TAPES } from '../data/tracks';
import type { TrackId } from '../data/tracks';
import { RETIRED } from '../data/upgrades';
import { newBook, stampKey } from './book';
import type { Book } from './book';
import { newCats, parseCats } from './cats';
import type { Cats } from './cats';
import { settle } from './tale';
import type { Tales } from './tale';
import { TOLD } from '../data/stories';
import { garment } from '../data/closet';
import { parseMe } from './me';
import type { Me } from './me';
import type { Stage } from '../data/fixup';
import { stageOf } from './fixup';

export interface Save {
  v: 1;
  day: number;
  rank: number;
  /** Points towards the next rank. */
  points: number;
  money: number;
  served: number;
  /** Customer id -> stars. A missing id means they have never visited. */
  stars: Record<string, number>;
  upgrades: string[];
  /** Decorations owned, and which one each spot is showing. */
  decor: string[];
  wearing: StallLook;
  /** Bought for the next day only. `prize` is one more, brought by the cats. */
  boosts: BoostId[];
  prize: BoostId | null;
  /** Customers who have given their charm, and the charms on show. */
  gifts: string[];
  charms: string[];
  /** Music that customers have shared. */
  songs: TrackId[];
  /** The strays in the alley, and what has been done for them. */
  cats: Cats;
  /** Whether the short tour of the shop has been seen. */
  toured: boolean;
  /** Pop-up lessons that have been seen, by name. */
  seen: string[];
  /** Recipes regulars have shared, and the one on the board. */
  recipes: string[];
  special: string | null;
  /** Closers in the order they last came, so that they take turns. */
  closers: string[];
  /** Conversations between customers that have been heard, and the day they last were. */
  heard: Record<string, number>;
  /** How far each story has got. A missing one hasn't begun. */
  tales: Tales;
  /** Whoever runs the stall, once they have been made, and the clothes they have on top of the ones that everybody starts with. */
  me: Me | null;
  closet: string[];
  /** The last state of the shop that has been shown off. */
  fixed: Stage;
  book: Book;
}

export const newSave = (): Save => ({
  v: 1, day: 1, rank: 1, points: 0, money: 0, served: 0, stars: {}, upgrades: [],
  decor: [], wearing: {}, boosts: [], prize: null, gifts: [], charms: [], songs: [], cats: newCats(), toured: false,
  seen: [], recipes: [], special: null, closers: [], heard: {}, tales: {}, me: null, closet: [], fixed: 0, book: newBook(),
});

const KEY = 'krn-dog-frenzy';
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const num = (v: unknown, min: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min;

/** Counts by id, leaving out anything that isn't a sensible number. */
const counts = (v: unknown): Record<string, number> =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([, n]) => num(n, 0))) : {};

function parseBook(v: unknown): Book {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<Book>;
  const strings = (x: unknown): string[] => (Array.isArray(x) ? [...new Set(x.filter((s): s is string => typeof s === 'string'))] : []);
  const real = new Set(PAGES.flatMap((p) => p.entries.map((id) => stampKey(p.id, id))));
  return {
    visits: counts(b.visits), best: counts(b.best), used: counts(b.used), good: counts(b.good), nights: counts(b.nights), specials: counts(b.specials),
    stamps: strings(b.stamps).filter((s) => real.has(s)),
    pages: PAGES.map((p) => p.id).filter((id) => strings(b.pages).includes(id)),
    fresh: strings(b.fresh).filter((s) => real.has(s) || PAGES.some((p) => stampKey(p.id, '') === s)),
  };
}

function parseTales(v: unknown): Tales {
  const all = (v && typeof v === 'object' ? v : {}) as Tales;
  const out: Tales = {};
  for (const { id } of TOLD) {
    const t = all[id];
    if (t && typeof t.at === 'string' && num(t.day, 1)) out[id] = { at: t.at, day: t.day, ...(num(t.n, 1) ? { n: t.n } : {}), ...(Array.isArray(t.has) ? { has: t.has.filter((x) => typeof x === 'string') } : {}) };
  }
  // It could be left sealed once.
  if (out.letter && out.letter.at !== 'held') out.letter.at = 'read';
  // The photo was once over in a single night, without an answer. It gets to begin again.
  if (out.half?.at === 'kept') delete out.half;
  return out;
}

export function parseSave(text: string | null): Save | null {
  if (!text) return null;
  try {
    const d = JSON.parse(text) as Partial<Save> | null;
    if (!d || d.v !== 1 || !num(d.day, 1) || !num(d.rank, 1) || !num(d.points, 0) || !num(d.money, 0))
      return null;
    const known = <T extends string>(v: unknown, ok: (id: T) => boolean): T[] =>
      Array.isArray(v) ? [...new Set(v as T[])].filter((id) => typeof id === 'string' && ok(id)) : [];
    const upgrades = Array.isArray(d.upgrades) ? d.upgrades : [];
    const isBoost = (id: string) => BOOSTS.some((b) => b.id === id);
    const owned = known<string>(d.decor, (id) => !!decor(id));
    const gifts = known<string>(d.gifts, (id) => Object.hasOwn(GIFTS, id));
    const recipes = known<string>(d.recipes, (id) => Object.hasOwn(RECIPES, id));
    const closet = known<string>(d.closet, (id) => !!garment(id));
    const wearing: StallLook = {};
    for (const { id } of SPOTS) {
      const on = d.wearing && typeof d.wearing === 'object' ? d.wearing[id] : undefined;
      if (on && owned.includes(on) && decor(on)!.spot === id) wearing[id] = on;
    }
    // Left over from the evening minigames, which are gone.
    const { catches: _, played: __, ...rest } = d as Partial<Save> & { catches?: unknown; played?: unknown };
    const save: Save = {
      ...newSave(), ...rest,
      decor: owned, wearing, gifts,
      boosts: known<BoostId>(d.boosts, isBoost).slice(0, BALANCE.boosts.most),
      prize: d.prize && isBoost(d.prize) ? d.prize : null,
      charms: known<string>(d.charms, (id) => gifts.includes(id)).slice(0, BALANCE.charmsShown),
      songs: known<TrackId>(d.songs, (id) => TAPES.some((t) => t.id === id)),
      cats: parseCats(d.cats),
      toured: d.toured === true,
      seen: known<string>(d.seen, () => true),
      recipes, special: d.special && recipes.includes(d.special) ? d.special : null,
      closers: known<string>(d.closers, () => true),
      heard: counts(d.heard),
      tales: parseTales(d.tales),
      me: parseMe(d.me, closet), closet,
      book: parseBook(d.book),
      stars: d.stars && typeof d.stars === 'object' ? d.stars : {},
      upgrades: upgrades.filter((id) => !(id in RETIRED)),
      money: d.money + upgrades.reduce((sum, id) => sum + (RETIRED[id] ?? 0), 0),
    };
    settle(save);
    // A shop from before there was anything to put right starts as good as it has earned.
    save.fixed = num(d.fixed, 0) ? Math.min(d.fixed, stageOf(save)) as Stage : stageOf(save);
    return save;
  } catch {
    return null;
  }
}

/** Storage can be blocked in private windows; the game still plays, it just won't save. */
export function loadSave(store: Store): Save | null {
  try {
    return parseSave(store.getItem(KEY));
  } catch {
    return null;
  }
}

export function writeSave(store: Store, save: Save): boolean {
  try {
    store.setItem(KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
