import { BALANCE } from '../data/balance';
import { BOOSTS } from '../data/boosts';
import type { BoostId } from '../data/boosts';
import { CATS, EVERY_CAT, NEONS, STEPS_UP, thing, THINGS } from '../data/cats';
import type { CatId, HelpId, NeonId, ThingId } from '../data/cats';
import { PLUSHIES } from '../data/decor';
import { boostState, pay } from './progress';
import type { Save } from './save';
import { hasBandit } from './tale';

/** `love` only ever grows. `petted` and `treated` are the last days it counted towards that. */
export interface Resident { id: CatId; name: string; love: number; petted: number; treated: number }
export interface Cats {
  home: Resident[];
  /** How far each thing has been improved. */
  things: Record<ThingId, number>;
  /** The lights that work again. */
  neon: NeonId[];
  /** The day the first one was found. */
  since: number;
  fish: number;
  /** The day they were last fed for. Eating the evening before means a present the evening after. */
  fed: number;
  present: boolean;
  /** Presents opened so far, which decides what the next one is. */
  brought: number;
  /** The day the player last said not tonight. */
  later: number;
}
export const newCats = (): Cats => ({ home: [], things: { bowl: 0, bed: 0, toy: 0, light: 0 }, neon: [], since: 0, fish: 0, fed: 0, present: false, brought: 0, later: 0 });

const B = BALANCE.cats;

/** Whether the first stray is waiting to be found this evening. */
export const strayDue = ({ cats, day }: Save): boolean => !cats.home.length && day > B.day && cats.later < day;

export const comfort = ({ cats }: Save): number => Object.values(cats.things).reduce((a, b) => a + b, cats.neon.length);
/** The next cat, and which things still have to be improved before they come. The second comes for the first set, and so on. */
export function nextCat({ cats }: Save): { id: CatId; wants: ThingId[] } | null {
  const n = cats.home.filter((c) => c.id !== 'bandit').length;
  return n && n < CATS.length ? { id: CATS[n].id, wants: THINGS.map((t) => t.id).filter((id) => cats.things[id] < n) } : null;
}
/** Whoever was caught at the tip jar needs somewhere to live as well. */
export const newcomer = (save: Save): CatId | null => { if (hasBandit(save) && save.cats.home.length && !resident(save, 'bandit')) return 'bandit'; const next = nextCat(save); return next && !next.wants.length ? next.id : null; };

export const LONGEST_NAME = 12;
/** A typed name without stray spaces, and short enough to fit beside the cat. */
export const cleanName = (name: string): string => [...name.replace(/\s+/g, ' ').trim()].slice(0, LONGEST_NAME).join('').trim();

/** Gives a cat its name and a home. There are a few fish to start with. */
export function adopt(save: Save, id: CatId, name: string): void {
  const { cats } = save;
  if (cats.home.some((c) => c.id === id)) return;
  if (!cats.home.length) { cats.fish += B.welcome; cats.since = save.day; }
  cats.home.push({ id, name, love: 1, petted: save.day, treated: 0 });
}

export const heartsOf = (love: number): number => B.hearts.filter((n) => love >= n).length;
/** What a cat adds to the stall, as a share. */
export const helpOf = (c: Resident): number => heartsOf(c.love) * B.help;
export const helpFrom = (save: Save, help: HelpId): number =>
  save.cats.home.filter((c) => EVERY_CAT.find((x) => x.id === c.id)!.help === help).reduce((sum, c) => sum + helpOf(c), 0);

export const isFed = ({ cats, day }: Save): boolean => cats.fed === day;
/** One fish each. Whatever is missing is bought. */
export function mealFor({ cats }: Save): { fish: number; money: number } {
  const fish = Math.min(cats.fish, cats.home.length);
  return { fish, money: (cats.home.length - fish) * B.fish.price };
}
export function feed(save: Save): boolean {
  const { cats } = save;
  const meal = mealFor(save);
  if (!cats.home.length || isFed(save) || !pay(save, meal.money)) return false;
  cats.fish -= meal.fish;
  cats.fed = save.day;
  for (const c of cats.home) c.love += B.love.meal;
  return true;
}

const resident = (save: Save, id: CatId) => save.cats.home.find((c) => c.id === id);
/** The first stroke of an evening makes it fonder of you. Returns whether this was it. */
export function pet(save: Save, id: CatId): boolean {
  const c = resident(save, id);
  if (!c || c.petted === save.day) return false;
  c.petted = save.day;
  c.love += B.love.pet;
  return true;
}
export const canTreat = (save: Save, id: CatId): boolean => resident(save, id)!.treated !== save.day && save.money >= B.treat;
export function treat(save: Save, id: CatId): boolean {
  const c = resident(save, id);
  if (!c || !canTreat(save, id) || !pay(save, B.treat)) return false;
  c.treated = save.day;
  c.love += B.love.treat;
  return true;
}

/** What the next step of something is, or null at the top. */
export function nextStep({ cats }: Save, id: ThingId): { name: string; price: number } | null {
  const step = thing(id).steps[cats.things[id] + 1];
  return typeof step === 'object' ? step : null;
}
export function improve(save: Save, id: ThingId): boolean {
  const step = nextStep(save, id);
  if (!step || !pay(save, step.price)) return false;
  save.cats.things[id]++;
  return true;
}

/** Whether the old neon can be mended yet. */
export const neonDue = ({ cats, day }: Save): boolean => cats.home.length > 0 && day >= cats.since + B.neon;
export function mend(save: Save, id: NeonId): boolean {
  const { neon } = save.cats;
  if (!neonDue(save) || neon.includes(id) || !pay(save, NEONS.find((n) => n.id === id)!.price)) return false;
  neon.push(id);
  return true;
}
/** Which of the alley's lights work. */
export const powerOf = ({ cats }: Save): Record<NeonId, boolean> => ({ sign: cats.neon.includes('sign'), street: cats.neon.includes('street') });

/** Fish for a night's work, by how good it was. */
export const fishFor = (average: number): number => B.fish.marks.filter((n) => average >= n).length;
/** Dollars that the masked one turns up with every night: one for each heart. */
export const foundCoins = (save: Save): number => { const c = resident(save, 'bandit'); return c ? heartsOf(c.love) : 0; };
/** Settles up with the cats as a day ends. Returns the fish earned. */
export function catsOvernight(save: Save, average: number): number {
  const { cats } = save;
  if (!cats.home.length) return 0;
  const fish = fishFor(average);
  cats.fish += fish;
  if (cats.fed === save.day) cats.present = true;
  save.money = Math.round((save.money + foundCoins(save)) * 100) / 100;
  return fish;
}

export type Present = { kind: 'coins'; money: number } | { kind: 'boost'; id: BoostId } | { kind: 'plush'; id: string };
/** They take turns: something shiny, something useful, and something soft while there are any left. */
export function presentOf(save: Save): Present {
  const { brought } = save.cats;
  const coins: Present = { kind: 'coins', money: B.present.coins + comfort(save) };
  if (brought % 3 === 1) {
    const from = Math.floor(brought / 3);
    const id = BOOSTS.map((_, i) => BOOSTS[(from + i) % BOOSTS.length].id).find((x) => !['active', 'useless'].includes(boostState(save, x)));
    return id ? { kind: 'boost', id } : coins;
  }
  const soft = PLUSHIES.find((id) => !save.decor.includes(id));
  return brought % 3 === 2 && soft ? { kind: 'plush', id: soft } : coins;
}
export function openPresent(save: Save): Present | null {
  const { cats } = save;
  if (!cats.present) return null;
  const got = presentOf(save);
  cats.present = false;
  cats.brought++;
  if (got.kind === 'coins') save.money = Math.round((save.money + got.money) * 100) / 100;
  if (got.kind === 'boost') save.prize = got.id;
  if (got.kind === 'plush') {
    save.decor.push(got.id);
    // It only takes a place that is empty.
    save.wearing.buddy ??= got.id;
  }
  return got;
}

const count = (v: unknown, most = Infinity): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(most, Math.floor(v)) : 0);
export function parseCats(v: unknown): Cats {
  const c = (v && typeof v === 'object' ? v : {}) as Partial<Cats>;
  const rows = (Array.isArray(c.home) ? c.home : []) as Partial<Resident>[];
  const home = EVERY_CAT.flatMap(({ id, names }) => {
    const r = rows.find((x) => x?.id === id);
    return r ? [{ id, name: (typeof r.name === 'string' && cleanName(r.name)) || names[0], love: count(r.love), petted: count(r.petted), treated: count(r.treated) }] : [];
  });
  const things = Object.fromEntries(THINGS.map(({ id }) => [id, count(c.things?.[id], STEPS_UP)])) as Cats['things'];
  const neon = NEONS.map((n) => n.id).filter((id) => Array.isArray(c.neon) && c.neon.includes(id));
  return { home, things, neon, since: count(c.since), fish: count(c.fish), fed: count(c.fed), present: c.present === true && home.length > 0, brought: count(c.brought), later: count(c.later) };
}

/** The alley as it would usually be by a day, for starting there in development. */
export function catsBefore(day: number): Cats {
  const cats = newCats();
  const nights = day - B.day - 1;
  if (nights < 1) return cats;
  for (let i = 0; i < Math.min(THINGS.length * STEPS_UP, Math.floor(nights * 0.5)); i++) cats.things[THINGS[i % 4].id]++;
  cats.neon = NEONS.filter((_, i) => nights >= 9 + i * 10).map((n) => n.id);
  cats.since = B.day + 1;
  const sets = Math.min(...Object.values(cats.things));
  cats.home = CATS.filter((_, i) => sets >= i).map((c, i) => ({ id: c.id, name: c.names[0], love: Math.max(1, (nights - i * 3) * 2), petted: 0, treated: 0 }));
  return { ...cats, fish: 3, present: true, fed: day - 1, brought: nights - 1 };
}
