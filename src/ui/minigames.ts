import { BALANCE } from '../data/balance';
import { boost } from '../data/boosts';
import { decor } from '../data/decor';
import type { GAMES } from '../data/minigames';
import type { Winnings } from '../logic/minigames';
import { pointsForNext } from '../logic/progress';
import type { Save } from '../logic/save';
import { drawBuddy } from '../render/decor';
import { picture, symbol } from '../render/icons';
import { h } from './h';
import { modeNotes } from './modes';
import { iconButton, unlockCards } from './screens';

type Game = (typeof GAMES)[number];

const PRIZE: Record<Game['id'], () => Node> = {
  catch: () => picture('star', 44),
  darts: () => picture('coin', 44),
  dalgona: () => picture('tonight', 44),
  claw: () => buddy('plush_bear', 60),
};

function buddy(id: string, size: number): HTMLCanvasElement {
  const canvas = h('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  drawBuddy(ctx, id, size / 2, size * 0.95, (size * 0.92) / 128);
  return canvas;
}

/** `news` is what is different this time. */
export function introScreen(game: Game, news: { level: number; text: string } | null, on: { play(): void; skip(): void }): HTMLElement {
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet narrow after' },
    picture(game.id, 150),
    h('h2', {}, game.name),
    h('p', {}, game.how),
    news && h('p', { class: 'news' }, h('b', {}, `Level ${news.level}`), news.text),
    h('p', { class: 'reward' }, PRIZE[game.id](), game.prize),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: on.play }, symbol('play', 30), 'Play'),
      h('button', { class: 'ghost', onclick: on.skip }, 'Skip'))));
}

/** The buttons over a running minigame. */
export const gameBar = (muted: boolean, on: { pause(): void; mute(): void }): HTMLElement =>
  h('div', { class: 'game-bar' }, iconButton('pause', 'Pause (P)', on.pause), iconButton(muted ? 'muted' : 'sound', muted ? 'Sound on (M)' : 'Mute (M)', on.mute));

export function prizeScreen(w: Winnings, ranks: number[], save: Save, next: () => void): HTMLElement {
  const [pic, title, note]: [Node | null, string, string] =
    w.plush ? [buddy(w.plush, 170), decor(w.plush)!.name, 'It is sitting on your counter now.']
      : w.boost ? [picture(w.boost, 150), boost(w.boost).name, `${boost(w.boost).text} Tonight only, and free.`]
        : w.points ? [picture('star', 150), `+${w.points} rank points`, ranks.length ? `You reached rank ${save.rank}!` : `${Math.ceil(pointsForNext(save.rank) - save.points)} to go to rank ${save.rank + 1}.`]
          : w.money ? [picture('coin', 150), `+$${w.money}`, w.money === BALANCE.games.darts.least ? 'A little something for trying.' : 'Into the till.']
            : [picture('catch', 130), 'No prize tonight', 'Better luck with the next game.'];
  return h('section', { class: 'screen dim' }, h('div', { class: `sheet after ${ranks.length ? '' : 'narrow'}` },
    h('div', { class: 'prize' }, pic), h('h2', {}, title), h('p', {}, note),
    ranks.length > 0 && h('div', { class: 'unlocks' }, ...unlockCards(ranks)),
    ...modeNotes(ranks),
    h('button', { class: 'main icon next', onclick: next, 'aria-label': 'Go to the shop', title: 'Go to the shop' }, symbol('arrow', 40))));
}
