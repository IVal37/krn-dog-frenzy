import { BALANCE } from '../data/balance';
import type { BoostId } from '../data/boosts';
import { decor } from '../data/decor';
import type { Spot } from '../data/decor';
import { festivalOn } from '../data/festivals';
import { twistOn } from '../data/nights';
import { RECIPES } from '../data/recipes';
import type { BonusId } from '../data/recipes';
import { helpFrom } from './cats';
import { hasPhoto } from './fixup';
import type { Save } from './save';
import { hasReview, playsTonight, streetSaved, teaTonight } from './tale';

/** Every bonus in force on one day, from upgrades, decorations, gifts, cats, boosts and festivals. */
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
  /** Whether the thermostat makes that zone wider to begin with. */
  wide: boolean;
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
  const twist = twistOn(save.day);
  const live = playsTonight(save);
  const t = twist ? BALANCE.twists[twist.id] : {};
  return {
    wait: (1 + (upgrade('stools') ? p.stools : 0) + owned('awning') * p.awning + helpFrom(save, 'wait')) * (hasPhoto(save) ? BALANCE.stories.photo : 1) * (live === 'sooah' ? BALANCE.stories.livelier : 1) * (teaTonight(save) ? BALANCE.stories.tea : 1) * (t.wait ?? 1),
    queue: hasBoost(save, 'samples') ? b.samples : 1,
    tip: 1 + (upgrade('sign') ? p.sign : 0) + (upgrade('reader') ? p.reader : 0) + owned('lights') * p.lights + save.gifts.length * p.gift + helpFrom(save, 'tip')
      + (hasBoost(save, 'jar') ? b.jar : 0) + (tonight === 'lantern' ? f.lanternTip : 0) + (live ? BALANCE.stories.live : 0) + (streetSaved(save) ? BALANCE.stories.street : 0) + (t.tip ?? 0),
    closerTip: 1 + owned('sign') * p.closer,
    points: (1 + owned('counter') * p.counter + helpFrom(save, 'points')) * (hasReview(save) ? BALANCE.stories.review : 1) * (t.points ?? 1),
    green: (1 + owned('buddy') * p.buddy + helpFrom(save, 'green')) * (hasBoost(save, 'oil') ? b.oil : 1) * (t.green ?? 1),
    wide: upgrade('thermo'),
    smooth: hasBoost(save, 'smooth'),
  };
}

/** The recipe on the board, if there is one and it can go up tonight. */
export const specialOf = (save: Save): string | null => (save.upgrades.includes('specials') ? save.special : null);

export const hasBonus = (save: Save, bonus: BonusId): boolean => {
  const id = specialOf(save);
  return !!id && RECIPES[id].bonus.includes(bonus);
};

/** The same bonuses for an order of the special. Its tip is added to the rest, so it can't run away on a big night. */
export function withSpecial(p: Perks, id: string): Perks {
  const s = BALANCE.special;
  const has = (b: BonusId) => RECIPES[id].bonus.includes(b);
  return {
    ...p,
    tip: p.tip + (has('tip') ? s.tip : 0),
    points: p.points * (has('points') ? s.points : 1),
    wait: p.wait * (has('wait') ? s.wait : 1),
    green: p.green * (has('green') ? s.green : 1),
  };
}
