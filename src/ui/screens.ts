import { customer } from '../data/customers';
import type { Look } from '../data/looks';
import { BALANCE } from '../data/balance';
import { FRY_LEVELS, item } from '../data/ingredients';
import { UNLOCKS } from '../data/unlocks';
import { GIFTS } from '../data/gifts';
import { pointsForNext } from '../logic/progress';
import type { Save } from '../logic/save';
import { hasCloser } from '../logic/shift';
import type { DayReport } from '../logic/shift';
import { drawCharm } from '../render/charms';
import { drawCustomer, heightOf } from '../render/customer';
import type { Mood } from '../render/customer';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { SymbolId } from '../render/icons';
import { h, levels, money, statBar } from './h';

export function portrait(look: Look, mood: Mood = 'happy'): HTMLCanvasElement {
  const canvas = h('canvas', { width: 180, height: 200, class: 'portrait', 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  drawCustomer(ctx, look, 90, 206, Math.min(0.76, 200 / heightOf(look)), mood);
  return canvas;
}

export function charmPicture(id: string, size: number): HTMLCanvasElement {
  const canvas = h('canvas', { width: size * 2, height: size * 2, style: `width:${size}px;height:${size}px`, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  drawCharm(ctx, id, size / 2, size / 2, size * 0.86);
  return canvas;
}

/** Cards for what new ranks brought: a customer and an ingredient each. */
export const unlockCards = (ranks: number[]): HTMLElement[] => ranks.map((rank) => h('div', { class: 'unlock' },
  h('span', {}, portrait(customer(UNLOCKS[rank].customer).look), customer(UNLOCKS[rank].customer).name),
  h('i', {}, '+'),
  h('span', {}, h('img', { src: iconUrl(UNLOCKS[rank].item), alt: '', width: 76, height: 76 }), item(UNLOCKS[rank].item).name)));

const giftCards = (ids: string[]): HTMLElement[] => ids.map((id) => h('div', { class: 'unlock gift' },
  h('span', {}, portrait(customer(id).look), customer(id).name),
  h('i', {}, symbol('arrow', 26)),
  h('span', {}, charmPicture(id, 76), GIFTS[id])));

/** The same news when too many customers bring something on one day to give each a card. */
const giftBasket = (ids: string[]): HTMLElement | null => (ids.length ? h('div', { class: 'unlock gift basket', role: 'img', 'aria-label': `New charms: ${ids.map((id) => GIFTS[id]).join(', ')}` },
  ...ids.map((id) => charmPicture(id, ids.length > 8 ? 40 : 56))) : null);

/** A button that is only a picture. The name is there for hovering and for screen readers. */
export const iconButton = (icon: SymbolId, name: string, onclick: () => void, kind = '', size = 34) =>
  h('button', { class: `icon ${kind}`.trim(), onclick, 'aria-label': name, title: name }, symbol(icon, size));

export function titleScreen(save: Save | null, on: { fresh(): void; resume(): void }): HTMLElement {
  const start = h('button', { class: save ? 'ghost' : 'main', onclick: () => {
    if (save && start.dataset.sure !== 'yes') {
      start.dataset.sure = 'yes';
      start.textContent = `Erase day ${save.day} and start over?`;
      return;
    }
    on.fresh();
  } }, save ? 'New game' : symbol('play', 30), save ? null : 'New game');
  return h('section', { class: 'screen title' },
    h('h1', {}, 'KRN Dog', h('br'), 'Frenzy'),
    h('p', { class: 'lede' }, 'Skewer, batter, fry and drizzle Korean corn dogs for the night market crowd.'),
    h('div', { class: 'row' },
      save && h('button', { class: 'main', onclick: on.resume, 'aria-label': `Continue: day ${save.day}, rank ${save.rank}` },
        symbol('play', 30), `Day ${save.day}`, picture('star', 30), String(save.rank)),
      start));
}

/** When the hand that acts out the next move is shown. */
export type HandMode = 'off' | 'tutorial' | 'always';
export const HAND_MODES: [HandMode, string][] = [['off', 'Off'], ['tutorial', 'Tutorial'], ['always', 'Always']];

/** `help` is left out in minigames, which show how to play as they start. */
/** A row of buttons where one is always picked. */
function choice<T>(name: string, options: readonly (readonly [T, string])[], now: T, pick: (value: T) => void): HTMLElement {
  const buttons = options.map(([value, label]) => h('button', { 'aria-pressed': String(value === now), onclick: () => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value)));
    pick(value);
  } }, label));
  return h('div', { class: 'choice', role: 'group', 'aria-label': name }, h('span', {}, name), h('div', {}, ...buttons));
}

export function pauseScreen(now: { hand: HandMode; music: boolean }, on: { resume(): void; help?: () => void; quit(): void; hand(mode: HandMode): void; music(on: boolean): void }): HTMLElement {
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet narrow' },
    h('h2', {}, 'Paused'),
    h('div', { class: 'row' },
      iconButton('play', 'Keep cooking (P)', on.resume, 'main big', 56),
      on.help && h('button', { class: 'icon ask big', onclick: on.help, 'aria-label': 'How to play', title: 'How to play (?)' }, '?'),
      iconButton('exit', on.help ? 'Quit to title' : 'Give up and go to the shop', on.quit, 'big', 46)),
    choice('Music', [[true, 'On'], [false, 'Off']], now.music, on.music),
    choice('Pointing hand', HAND_MODES, now.hand, on.hand),
    h('p', { class: 'fine' }, on.help ? 'Quitting loses today’s orders. Finished days are saved.' : 'Leaving uses up tonight’s game and wins nothing.')));
}

/** Counts up to the amount, unless the player prefers less movement. */
function countUp(amount: number, calm: boolean): HTMLElement {
  const el = h('strong', { class: 'earned', 'aria-label': `${money(amount)} earned today` }, money(calm ? amount : 0));
  if (calm) return el;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, Math.max(0, now - start - 250) / 1100);
    el.textContent = money(amount * (1 - (1 - t) ** 3));
    if (t < 1 && (el.isConnected || now - start < 500)) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return el;
}

export function summaryScreen(r: DayReport, save: Save, saved: boolean, calm: boolean, next: () => void): HTMLElement {
  const top = save.rank >= BALANCE.rank.max;
  const need = pointsForNext(save.rank);
  const share = top ? 100 : Math.min(100, (save.points / need) * 100);
  const firstCloser = hasCloser(save.day, save.rank) && !hasCloser(r.day, save.rank - r.ranks.length);
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet wide' },
    h('h2', {}, `Day ${r.day}`),
    h('div', { class: 'results' },
      h('div', { class: 'takings' },
        countUp(r.tips, calm),
        h('p', { class: 'till', 'aria-label': `${money(save.money)} in total` }, picture('coin', 30), money(save.money))),
      h('div', { class: 'stats' },
        statBar('star', 'Overall', r.average), statBar('even', 'Spread', r.spread), statBar('flame', 'Frying', r.fry),
        statBar('clock', 'Speed', r.speed), statBar('check', 'Right items', r.clean))),
    h('div', { class: 'rank', role: 'group', 'aria-label': top ? 'Top rank' : `Rank ${save.rank}, ${Math.ceil(need - save.points)} points to rank ${save.rank + 1}` },
      h('span', { class: `medal${r.ranks.length ? ' up' : ''}` }, picture('star', 62), h('b', {}, String(save.rank))),
      h('div', { class: 'meter' }, h('b', { style: `width:${share}%` })),
      top ? picture('crown', 44) : h('span', { class: 'medal next' }, picture('star', 62), h('b', {}, String(save.rank + 1)))),
    h('div', { class: 'unlocks' }, ...unlockCards(r.ranks), ...(r.ranks.length + r.gifts.length > 3 ? [giftBasket(r.gifts)] : giftCards(r.gifts)),
      h('button', { class: 'main icon next', onclick: next, 'aria-label': 'Next', title: 'Next' }, symbol('arrow', 40))),
    ...FRY_LEVELS.filter(({ id }) => r.ranks.includes(BALANCE.ticket.fryRank[id])).map(({ id, name }) =>
      h('p', { class: 'note' }, levels(id), `From tomorrow some customers want their dog ${name.toLowerCase()}. The green window moves to match.`)),
    firstCloser && h('p', { class: 'note' }, picture('crown', 34), 'From tomorrow a closer ends each day. They tip double but want exact frying.'),
    !saved && h('p', { class: 'note' }, 'Your browser is blocking saved data, so progress will be lost when you close this tab.')));
}
