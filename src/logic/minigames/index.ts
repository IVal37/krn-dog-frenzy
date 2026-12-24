import { BALANCE } from '../../data/balance';
import { BOOSTS } from '../../data/boosts';
import type { BoostId } from '../../data/boosts';
import { GAMES } from '../../data/minigames';
import { addDecor, addPoints, boostState, pointsForNext } from '../progress';
import type { Save } from '../save';

/** What a minigame pays out. At most one of these is set. */
export interface Winnings { points?: number; money?: number; boost?: BoostId; plush?: string }

const turns = (day: number): number => Math.max(0, day - BALANCE.opens.minigame);

/** Tonight's game, or null when it isn't open yet or has been played. */
export function tonightsGame(save: Save): (typeof GAMES)[number] | null {
  if (save.day < BALANCE.opens.minigame || save.played >= save.day) return null;
  return GAMES[turns(save.day) % GAMES.length];
}
/** How many times round the games have been, for ones that change each time. */
export const roundOf = (save: Save): number => Math.floor(turns(save.day) / GAMES.length);

/** Rank points for a share of a perfect catch. At the top rank there are none to earn, so it pays a dollar for each percent. */
export function catchPrize(save: Save, share: number, level: number): Winnings {
  const { prize } = BALANCE.games.catch.levels[level - 1];
  if (share <= 0) return {};
  return save.rank >= BALANCE.rank.max
    ? { money: Math.max(1, Math.round(share * prize * 100)) }
    : { points: Math.max(1, Math.round(share * prize * pointsForNext(save.rank))) };
}

/** A boost that would do something tonight, in turn. */
export function freeBoost(save: Save): BoostId {
  const from = roundOf(save);
  const turn = BOOSTS.map((_, i) => BOOSTS[(from + i) % BOOSTS.length].id);
  return turn.find((id) => !['active', 'useless'].includes(boostState(save, id))) ?? turn[0];
}

/** Puts winnings in the save and returns any ranks reached. */
export function payOut(save: Save, w: Winnings): number[] {
  if (w.money) save.money = Math.round((save.money + w.money) * 100) / 100;
  if (w.boost) save.prize = w.boost;
  if (w.plush) addDecor(save, w.plush);
  return w.points ? addPoints(save, w.points) : [];
}
