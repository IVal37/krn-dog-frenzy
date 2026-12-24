import { BALANCE } from '../data/balance';
import type { BoostId } from '../data/boosts';
import { decor } from '../data/decor';
import type { Spot } from '../data/decor';
import { festivalOn } from '../data/festivals';
import type { Save } from './save';

/** Every bonus in force on one day, from upgrades, decorations, gifts, boosts and festivals. */
export interface Perks {
  /** Multiplies how long customers are patient. `queue` is on top, before they have ordered. */
  wait: number;
  queue: number;
  /** Multiplies tips. `closerTip` is on top, for closers. */
  tip: number;
  closerTip: number;
  /** Multiplies rank points. */
  points: number;
  /** Multiplies the width of the green frying zone. */
  green: number;
  smooth: boolean;
}

export const hasBoost = (save: Save, id: BoostId): boolean => save.boosts.includes(id) || save.prize === id;

export function perksFor(save: Save): Perks {
  const p = BALANCE.perks;
  const b = BALANCE.boosts;
  const owned = (spot: Spot) => save.decor.filter((id) => decor(id)?.spot === spot).length;
  const upgrade = (id: string) => save.upgrades.includes(id);
  const tonight = festivalOn(save.day);
  const f = BALANCE.festival;
  return {
    wait: 1 + (upgrade('stools') ? p.stools : 0) + owned('awning') * p.awning,
    queue: hasBoost(save, 'samples') ? b.samples : 1,
    tip: (1 + (upgrade('sign') ? p.sign : 0) + owned('lights') * p.lights + save.gifts.length * p.gift
      + (hasBoost(save, 'jar') ? b.jar : 0) + (tonight === 'lantern' ? f.lanternTip : 0))
      * (tonight === 'blackout' ? f.blackoutTip : 1),
    closerTip: 1 + owned('sign') * p.closer,
    points: 1 + owned('counter') * p.counter,
    green: (1 + owned('buddy') * p.buddy) * (hasBoost(save, 'oil') ? b.oil : 1),
    smooth: hasBoost(save, 'smooth'),
  };
}
