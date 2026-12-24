import { BALANCE } from '../data/balance';
import { extraItem, stepsFor } from '../data/extras';
import type { ExtraStep } from '../data/extras';
import { addFront, emptyGrid, FRONT_ROWS, mean, spreadPercent } from './grid';
import type { Grid } from './grid';
import { falloff } from './scoring';

/** A drink or side somebody asked for, and how far along it is. */
export interface Extra {
  id: string;
  steps: ExtraStep[];
  /** Which step it is on. Past the last one it is finished. */
  at: number;
  /** Where it stands: under the ice chute, under the tap of a drink, or on a burner. Null is on the counter. */
  spot: string | null;
  ice: number;
  /** Seconds since the last ice cube fell. */
  cooled: number;
  /** How full the cup is, 0 to 1. */
  fill: number;
  /** Seconds on the stove. */
  cook: number;
  top: Grid;
  /** Set once it is finished. */
  score: number | null;
}

const blank = () => ({ at: 0, spot: null, ice: 0, cooled: 0, fill: 0, cook: 0, top: emptyGrid(), score: null });
export const newExtra = (id: string, day: number): Extra => ({ id, steps: stepsFor(extraItem(id).kind, day), ...blank() });
/** Starts it again from an empty cup or a cold pan. */
export function remake(e: Extra): void { Object.assign(e, blank()); }

export const ICE = 'ice';
export const BURNERS = Array.from({ length: BALANCE.extras.burners }, (_, i) => `burner${i}`);

export const stepOf = (e: Extra): ExtraStep | null => e.steps[e.at] ?? null;
export const started = (e: Extra): boolean => e.at > 0 || !!e.spot || e.ice > 0 || e.fill > 0 || e.cook > 0;
export const pouring = (e: Extra): boolean => stepOf(e) === 'pour' && e.spot === e.id;
export const cooking = (e: Extra): boolean => stepOf(e) === 'cook' && BURNERS.includes(e.spot ?? '');
/** On the stove and ready to come off. */
export const isHot = (e: Extra): boolean => cooking(e) && e.cook >= BALANCE.extras.cook.target;

/** Time passing for one under the machine or on the stove. Says whether it became ready just now. */
export function run(e: Extra, dt: number): boolean {
  const { ice, iceEvery, pour, cook } = BALANCE.extras;
  if (e.spot === ICE && stepOf(e) === 'ice') {
    e.cooled += dt;
    while (e.cooled >= iceEvery && e.ice < ice) { e.cooled -= iceEvery; e.ice++; }
    if (e.ice >= ice) next(e);
  } else if (pouring(e)) e.fill = Math.min(1, e.fill + dt / pour.seconds);
  else if (cooking(e)) {
    const before = e.cook;
    e.cook += dt;
    return before < cook.target && e.cook >= cook.target;
  }
  return false;
}

/** Put down on the counter: a cup with enough in it or a side that is warm enough is done with that step. Says whether it was. */
export function putDown(e: Extra): boolean {
  const { pour, cook } = BALANCE.extras;
  e.spot = null;
  const step = stepOf(e);
  const enough = step === 'pour' ? e.fill >= pour.least : step === 'cook' && e.cook >= cook.least;
  if (enough) next(e);
  return enough;
}

/**
 * The topping moves from one place to another (0 to 1 across), having travelled `far` widths on the way. It lands all
 * along that path, so a fast hand covers it as evenly as a slow one. What falls beside it is lost.
 */
export function shake(e: Extra, from: number, to: number, far: number, jitter?: () => number): void {
  if (stepOf(e) !== 'shake') return;
  const { passes, sigma } = BALANCE.extras.shake;
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / 0.04));
  for (let i = 0; i < n; i++) {
    const pos = from + ((to - from) * (i + 0.5)) / n;
    if (pos >= 0 && pos <= 1) addFront(e.top, pos, far / passes / n, sigma, jitter);
  }
}

/** How even the topping is so far, in percent, or null before that step. */
export const evenOf = (e: Extra): number | null => (stepOf(e) === 'shake' ? spreadPercent(e.top, FRONT_ROWS) : null);

/** The player lets go of the topping. It is finished once it is even, or so full that carrying on won't help. */
export function letGo(e: Extra): boolean {
  const { shake: s, good, plenty } = BALANCE.extras;
  if (stepOf(e) !== 'shake') return false;
  const m = mean(e.top, FRONT_ROWS);
  const enough = m >= s.least && (spreadPercent(e.top, FRONT_ROWS) >= good || m >= plenty);
  if (enough) next(e);
  return enough;
}

function next(e: Extra): void {
  e.at++;
  if (e.at >= e.steps.length) e.score = scoreExtra(e);
}

/** Full marks anywhere in the green, and less the further it is from it. */
export function cookScore(secs: number): number {
  const { target, window, early, late } = BALANCE.extras.cook;
  return secs < target ? falloff(target - secs, 0, early) : falloff(secs - target - window, 0, late);
}

export function scoreExtra(e: Extra): number {
  const { line, full, zero } = BALANCE.extras.pour;
  const parts = e.steps.filter((s) => s !== 'ice').map((s) =>
    s === 'pour' ? falloff(Math.abs(e.fill - line), full, zero) : s === 'cook' ? cookScore(e.cook) : spreadPercent(e.top, FRONT_ROWS));
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}
