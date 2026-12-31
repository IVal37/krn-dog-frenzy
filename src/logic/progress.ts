import { BALANCE } from '../data/balance';
import { boost } from '../data/boosts';
import type { BoostId } from '../data/boosts';
import { decor } from '../data/decor';
import type { Spot } from '../data/decor';
import { GIFTS } from '../data/gifts';
import { TAPES } from '../data/tracks';
import type { TrackId } from '../data/tracks';
import { STARTERS } from '../data/customers';
import { UNLOCKS } from '../data/unlocks';
import { UPGRADES } from '../data/upgrades';
import type { Upgrade } from '../data/upgrades';
import type { Save } from './save';
import { hasBoost } from './perks';
import { roomForMore } from './shift';

export const pointsForNext = (rank: number): number =>
  BALANCE.rank.first + BALANCE.rank.step * (rank - 1);

/** Adds points and returns every rank reached. */
export function addPoints(save: Save, points: number): number[] {
  const gained: number[] = [];
  save.points += points;
  while (save.rank < BALANCE.rank.max && save.points >= pointsForNext(save.rank)) {
    save.points -= pointsForNext(save.rank);
    save.rank++;
    gained.push(save.rank);
  }
  return gained;
}

export function unlockedCustomers(rank: number): string[] {
  const out = [...STARTERS];
  for (const [r, u] of Object.entries(UNLOCKS)) if (Number(r) <= rank) out.push(u.customer);
  return out;
}

/** Updates a customer's stars and returns the change. */
export function updateStars(save: Save, id: string, score: number): number {
  const { gainAt, loseBelow, max } = BALANCE.stars;
  const before = save.stars[id] ?? 0;
  const change = score >= gainAt ? 1 : score < loseBelow ? -1 : 0;
  save.stars[id] = Math.min(max, Math.max(0, before + change));
  return save.stars[id] - before;
}

export const isRegular = (save: Save, id: string): boolean =>
  (save.stars[id] ?? 0) >= BALANCE.stars.max;

export const pay = (save: Save, price: number): boolean => {
  if (save.money < price) return false;
  save.money = Math.round((save.money - price) * 100) / 100;
  return true;
};

/** Some things only turn up once they are of use. */
export const onSale = (save: Save, u: Upgrade): boolean => !u.recipe || save.recipes.length > 0;
/** And others are there from the start, but can't be bought yet. */
export const tooSoon = (save: Save, u: Upgrade): boolean => !!u.after && !(u.after in save.stars);

export function buy(save: Save, id: string): boolean {
  const u = UPGRADES.find((x) => x.id === id);
  if (!u || save.upgrades.includes(id)) return false;
  if (u.needs && !save.upgrades.includes(u.needs)) return false;
  if (!onSale(save, u) || tooSoon(save, u)) return false;
  if (!pay(save, u.price)) return false;
  save.upgrades.push(id);
  return true;
}

/** Puts a recipe on the board, or takes it down for null. Only ones that can be made go up. */
export function chooseSpecial(save: Save, id: string | null): boolean {
  if (!save.upgrades.includes('specials') || (id && !save.recipes.includes(id))) return false;
  save.special = id;
  return true;
}

/** Buys a decoration and puts it up. */
export function buyDecor(save: Save, id: string): boolean {
  const d = decor(id);
  if (!d || d.price === undefined || save.decor.includes(id) || !pay(save, d.price)) return false;
  addDecor(save, id);
  return true;
}
export function addDecor(save: Save, id: string): void {
  if (!save.decor.includes(id)) save.decor.push(id);
  save.wearing[decor(id)!.spot] = id;
}
/** Shows an owned decoration, or the plain look for null. */
export function wear(save: Save, spot: Spot, id: string | null): void {
  if (id === null) delete save.wearing[spot];
  else if (save.decor.includes(id) && decor(id)?.spot === spot) save.wearing[spot] = id;
}

export type BoostState = 'can' | 'short' | 'active' | 'full' | 'useless';
export function boostState(save: Save, id: BoostId): BoostState {
  if (hasBoost(save, id)) return 'active';
  if (id === 'flyers' && !roomForMore(save)) return 'useless';
  if (save.boosts.length >= BALANCE.boosts.most) return 'full';
  return save.money < boost(id).price ? 'short' : 'can';
}
export function buyBoost(save: Save, id: BoostId): boolean {
  if (boostState(save, id) !== 'can') return false;
  pay(save, boost(id).price);
  save.boosts.push(id);
  return true;
}

/** Hangs a charm or takes it down. False when there is no room. */
export function toggleCharm(save: Save, id: string): boolean {
  if (save.charms.includes(id)) save.charms = save.charms.filter((c) => c !== id);
  else if (!save.gifts.includes(id) || save.charms.length >= BALANCE.charmsShown) return false;
  else save.charms.push(id);
  return true;
}

/** Collects a charm from everyone who has reached five stars and not given one yet. */
export function collectGifts(save: Save): string[] {
  const fresh = Object.keys(GIFTS).filter((id) => isRegular(save, id) && !save.gifts.includes(id));
  for (const id of fresh) {
    save.gifts.push(id);
    if (save.charms.length < BALANCE.charmsShown) save.charms.push(id);
  }
  return fresh;
}

/** Whether somebody still has a tape to give, once they are happy enough. */
export const owesTape = (save: Save, id: string): boolean => TAPES.some((t) => t.giver === id && !save.songs.includes(t.id));
/** Takes a tape from somebody who is happy enough to share their music. One a night, so that each gets a listen. */
export function collectSong(save: Save): TrackId | null {
  const next = TAPES.find((t) => !save.songs.includes(t.id) && (save.stars[t.giver!] ?? 0) >= BALANCE.stars.tape);
  if (next) save.songs.push(next.id);
  return next?.id ?? null;
}

export const fryerCount = (save: Save): number =>
  BALANCE.fryers.start + ['fryer3', 'fryer4'].filter((f) => save.upgrades.includes(f)).length;
