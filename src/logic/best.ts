import type { ModeId } from '../data/modes';

/** The best score in each mode, kept apart from the stall so that starting a new game doesn't lose them. */
export type Bests = Record<ModeId, number>;

const KEY = 'krn-dog-frenzy-best';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

export function loadBests(store: Store): Bests {
  const none: Bests = { time: 0, arcade: 0 };
  try {
    const d = JSON.parse(store.getItem(KEY) ?? '{}') as Partial<Bests> | null;
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
    return { time: num(d?.time), arcade: num(d?.arcade) };
  } catch {
    return none;
  }
}

/** Keeps a score if it beats the best one. The first score above nothing is a best too. */
export function recordBest(bests: Bests, mode: ModeId, score: number, store: Store): boolean {
  if (score <= bests[mode]) return false;
  bests[mode] = score;
  try { store.setItem(KEY, JSON.stringify(bests)); } catch { /* storage blocked */ }
  return true;
}
