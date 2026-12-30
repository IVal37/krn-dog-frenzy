import { BALANCE } from '../data/balance';
import type { FryLevel } from '../data/balance';
import { item } from '../data/ingredients';
import type { Category } from '../data/ingredients';
import { rowsFor, slotsOf, used } from './dog';
import type { Dog } from './dog';
import { spreadPercent } from './grid';
import type { Perks } from './perks';
import type { Ticket } from './tickets';

export interface Mistake { label: string; points: number }
export interface Score {
  spread: number;
  fry: number;
  speed: number;
  mistakes: Mistake[];
  total: number;
}

/** 100 up to `full`, falling in a straight line to 0 at `zero`. */
export function falloff(value: number, full: number, zero: number): number {
  if (value <= full) return 100;
  if (value >= zero) return 0;
  return ((zero - value) / (zero - full)) * 100;
}

/** How far from the target a side can be. The score and the bar both use this. */
export interface FryZones { perfect: number; near: number; zero: number }
/** `green` widens only the perfect part, and so does the thermostat, which is `wide`. */
export function fryZones(exact: boolean, green = 1, wide = false): FryZones {
  const { zones, closerZones, widePerfect } = BALANCE.fry;
  const z = exact ? closerZones : zones;
  return { ...z, perfect: Math.min(z.near, (wide && !exact ? widePerfect : z.perfect) * green) };
}

export function fryScore(dog: Dog, level: FryLevel, exact = false, green = 1, wide = false): number {
  const target = BALANCE.fry.target[level];
  const { perfect, near, zero } = fryZones(exact, green, wide);
  const { nearScore } = BALANCE.fry;
  const side = (s: number) => {
    const off = Math.abs(s - target);
    return off <= near
      ? nearScore + (falloff(off, perfect, near) / 100) * (100 - nearScore)
      : (falloff(off, near, zero) / 100) * nearScore;
  };
  return (side(dog.cook[0]) + side(dog.cook[1])) / 2;
}

/** `wait` stretches both limits, `queue` only the one before ordering. */
export function speedScore(takeWait: number, fulfilWait: number, wait = 1, queue = 1): number {
  const { take, fulfil } = BALANCE.speed;
  return (
    (falloff(takeWait, take.full * wait * queue, take.zero * wait * queue) +
      falloff(fulfilWait, fulfil.full * wait, fulfil.zero * wait)) / 2
  );
}

const usedOf = (dog: Dog, category: Category) =>
  dog.log.filter((id) => item(id).category === category && used(dog, id));

const usedSlot = (dog: Dog, slot: 'batter' | 'coating') =>
  dog[slot] && used(dog, dog[slot]) ? dog[slot] : null;

/**
 * Average spread of the layers the ticket asked for. A wrong batter, coating or
 * dusting is still judged on how evenly it went on; a missing layer is left out,
 * because the mistake already costs points.
 */
export function spreadScore(ticket: Ticket, dog: Dog): number {
  const scores: number[] = [];
  const add = (id: string | null | undefined) => {
    if (id && dog.layers[id]) scores.push(spreadPercent(dog.layers[id], rowsFor(item(id).category)));
  };
  add(usedSlot(dog, 'batter'));
  if (ticket.coating !== 'plain') add(usedSlot(dog, 'coating'));
  for (const category of ['dusting', 'sauce', 'topping'] as const) {
    const wanted = ticket.finish.filter((id) => item(id).category === category);
    const got = usedOf(dog, category);
    const spare = got.filter((id) => !wanted.includes(id));
    for (const id of wanted) add(got.includes(id) ? id : spare.shift());
  }
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
}

/** Fewest items that would have to move to match the ticket's order. */
function outOfOrder(wanted: string[], got: string[]): number {
  const seq = got.map((id) => wanted.indexOf(id)).filter((i) => i >= 0);
  const best = seq.map(() => 1);
  seq.forEach((v, i) => {
    for (let j = 0; j < i; j++) if (seq[j] < v) best[i] = Math.max(best[i], best[j] + 1);
  });
  return seq.length - Math.max(0, ...best);
}

export function findMistakes(ticket: Ticket, dog: Dog): Mistake[] {
  const p = BALANCE.penalty;
  const out: Mistake[] = [];
  const name = (id: string) => item(id).name;
  const wrong = (want: string, got: string) =>
    out.push({ label: `${name(got)} instead of ${name(want).toLowerCase()}`, points: p.wrong });
  const missing = (id: string) => out.push({ label: `Missing ${name(id).toLowerCase()}`, points: p.missing });
  const extra = (id: string) => out.push({ label: `Extra ${name(id).toLowerCase()}`, points: p.extra });

  const slots = slotsOf(dog);
  const asked = slots.map((s) => ticket[s]!);
  const inside = slots.map((s) => dog[s]);
  if (asked.some((id, i) => id !== inside[i]) && [...asked].sort().join() === [...inside].sort().join()) {
    out.push({ label: dog.xl ? 'Fillings in the wrong order' : 'Fillings the wrong way round', points: p.wrong });
  } else {
    inside.forEach((got, i) => {
      if (!got) missing(asked[i]);
      else if (got !== asked[i]) wrong(asked[i], got);
    });
  }

  const batter = usedSlot(dog, 'batter');
  if (!batter) missing(ticket.batter);
  else if (batter !== ticket.batter) wrong(ticket.batter, batter);

  const coating = usedSlot(dog, 'coating');
  if (ticket.coating === 'plain') {
    if (coating) extra(coating);
  } else if (!coating) missing(ticket.coating);
  else if (coating !== ticket.coating) wrong(ticket.coating, coating);

  for (const category of ['dusting', 'sauce', 'topping'] as const) {
    const wanted = ticket.finish.filter((id) => item(id).category === category);
    const got = usedOf(dog, category);
    const spare = got.filter((id) => !wanted.includes(id));
    for (const id of wanted) {
      if (got.includes(id)) continue;
      const swap = spare.shift();
      if (swap) wrong(id, swap);
      else missing(id);
    }
    spare.forEach(extra);
  }

  const moved = outOfOrder(ticket.finish, dog.log.filter((id) => used(dog, id)));
  for (let i = 0; i < moved; i++) out.push({ label: 'Finished out of order', points: p.order });
  return out;
}

export function scoreOrder(
  ticket: Ticket, dog: Dog, takeWait: number, fulfilWait: number,
  opts: { exact?: boolean; perks?: Pick<Perks, 'wait' | 'queue' | 'green' | 'wide'>; weights?: typeof BALANCE.weights; drink?: number | null } = {},
): Score {
  const spread = spreadScore(ticket, dog);
  const fry = fryScore(dog, ticket.fry, opts.exact, opts.perks?.green, opts.perks?.wide);
  const speed = speedScore(takeWait, fulfilWait, opts.perks?.wait, opts.perks?.queue);
  const mistakes = findMistakes(ticket, dog);
  const w = opts.weights ?? BALANCE.weights;
  const lost = mistakes.reduce((sum, m) => sum + m.points, 0);
  const { share } = BALANCE.drinks;
  const drink = opts.drink ?? null;
  const own = spread * w.spread + fry * w.fry + speed * w.speed - lost;
  const total = Math.max(0, Math.round(drink === null ? own : own * (1 - share) + drink * share));
  return { spread, fry, speed, mistakes, total };
}

/** `drink` is the score of any drink that went with it, which adds a little. */
export function tipFor(
  score: number, opts: { closer?: boolean; regular?: boolean; xl?: boolean; drink?: number | null; perks?: Pick<Perks, 'tip' | 'closerTip'> } = {},
): number {
  const t = BALANCE.tips;
  if (score < t.minScore) return 0;
  const more = ((opts.drink ?? 0) / 100) * BALANCE.drinks.tip;
  const tip = (t.max * (score / 100) * (opts.xl ? BALANCE.xl.tip : 1) * (opts.closer ? t.closer * (opts.perks?.closerTip ?? 1) : 1) + more) *
    (opts.regular ? t.regular : 1) * (opts.perks?.tip ?? 1);
  return Math.round(tip * 100) / 100;
}
