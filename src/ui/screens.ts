import { customer } from '../data/customers';
import type { Customer } from '../data/customers';
import type { Picture } from '../data/lessons';
import type { Look } from '../data/looks';
import type { Guest } from '../data/guests';
import { BALANCE } from '../data/balance';
import { FRY_LEVELS, item } from '../data/ingredients';
import { UNLOCKS } from '../data/unlocks';
import { GIFTS } from '../data/gifts';
import { pointsForNext } from '../logic/progress';
import type { ModeId } from '../data/modes';
import type { Bests } from '../logic/best';
import type { Save } from '../logic/save';
import { hasCloser } from '../logic/shift';
import type { DayReport } from '../logic/shift';
import { drawCharm } from '../render/charms';
import { drawCustomer, heightOf } from '../render/customer';
import type { Mood } from '../render/customer';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { PictureId, SymbolId } from '../render/icons';
import { decor } from '../data/decor';
import { page } from '../data/book';
import { RECIPES } from '../data/recipes';
import { recipeTicket } from '../logic/tickets';
import { entryName, entryPicture, inkStamp } from './book';
import type { Grade } from './h';
import { gradeMark, gradeOf, h, levels, money } from './h';
import { moving } from './motion';
import { modeButtons, modeNotes } from './modes';
import { dogPicture } from './pictures';
import { photo, rewardCards } from './rewards';
import type { Tape } from './rewards';
import type { Song } from '../music';
import type { Ending } from '../data/stories';

export function portrait(look: Look, mood: Mood = 'happy'): HTMLCanvasElement {
  const canvas = h('canvas', { width: 180, height: 200, class: 'portrait', 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  drawCustomer(ctx, look, 90, 206, Math.min(0.76, 200 / heightOf(look)), mood);
  return canvas;
}

const BRINGS = { drink: ['pour', 'And a drink'], top: ['scoop', 'With a topping'], pair: ['two', 'Two dogs'], xl: ['long', 'Three fillings'] } as const;

/** A closer or critic nobody has met before walks in. The stall waits while they say hello, and pictures show what makes them different. */
export function helloScreen(who: Customer, critic: boolean, g: Guest | undefined, ready: () => void): HTMLElement {
  const canvas = h('canvas', { width: 560, height: 620, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  drawCustomer(ctx, who.look, 270, 624, Math.min(1.95, 590 / heightOf(who.look)), 'happy');
  const fact = (id: Picture, name: string) => h('li', {}, moving(id), h('b', {}, name));
  return h('section', { class: 'screen dim guest', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'guest-name' }, h('div', { class: 'sheet' },
    h('div', { class: `spot ${g?.id ?? ''}` }, picture(critic ? 'pen' : 'crown', 92), canvas),
    h('div', { class: 'hello' },
      h('p', { class: 'kind' }, critic ? 'Food critic' : 'Closer', h('span', {}, critic ? 'Judges tonight' : 'Last customer of the night')),
      h('h2', { id: 'guest-name' }, who.name),
      h('ul', { class: 'facts' }, fact('exact', 'Smaller green'), critic ? fact('triple', 'Triple points') : fact('double', 'Double tips'), g && fact(BRINGS[g.brings][0], BRINGS[g.brings][1])),
      h('button', { class: 'main', onclick: ready }, 'Welcome!'))));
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
  ...[UNLOCKS[rank].item, UNLOCKS[rank].also].map((id) => id && h('span', {}, h('img', { src: iconUrl(id), alt: '', width: 76, height: 76 }), item(id).name))));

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

export function titleScreen(save: Save | null, bests: Bests, on: { fresh(): void; resume(): void; mode(id: ModeId): void }): HTMLElement {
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
      start),
    modeButtons(save?.rank ?? 1, bests, on.mode));
}

/** When the hand that acts out the next move is shown. */
export type HandMode = 'off' | 'tutorial' | 'always';
export const HAND_MODES: [HandMode, string][] = [['off', 'Off'], ['tutorial', 'Tutorial'], ['always', 'Always']];

const SONGS: Record<Song, string> = { market: 'Market', dae: 'Dae’s song' };

/** A row of buttons where one is always picked. */
function choice<T>(name: string, options: readonly (readonly [T, string])[], now: T, pick: (value: T) => void): HTMLElement {
  const buttons = options.map(([value, label]) => h('button', { 'aria-pressed': String(value === now), onclick: () => {
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === value)));
    pick(value);
  } }, label));
  return h('div', { class: 'choice', role: 'group', 'aria-label': name }, h('span', {}, name), h('div', {}, ...buttons));
}

/** `book` is left out in time attack and arcade. `songs` is what there is to listen to so far. */
export function pauseScreen(now: { hand: HandMode; music: Song | null; songs: Song[] }, on: { resume(): void; help(): void; book?: () => void; quit(): void; hand(mode: HandMode): void; music(song: Song | null): void }): HTMLElement {
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet narrow' },
    h('h2', {}, 'Paused'),
    h('div', { class: 'row' },
      iconButton('play', 'Keep cooking (P)', on.resume, 'main big', 56),
      h('button', { class: 'icon ask big', onclick: on.help, 'aria-label': 'How to play', title: 'How to play (?)' }, '?'),
      on.book && h('button', { class: 'icon album big', onclick: on.book, 'aria-label': 'Stamp book', title: 'Stamp book (B)' }, picture('book', 66)),
      iconButton('exit', 'Quit to title', on.quit, 'big', 46)),
    choice<Song | null>('Music', [[null, 'Off'], ...now.songs.map((s) => [s, now.songs.length > 1 ? SONGS[s] : 'On'] as const)], now.music, on.music),
    choice('Pointing hand', HAND_MODES, now.hand, on.hand),
    h('p', { class: 'fine' }, on.book ? 'Quitting loses today’s orders. Finished days are saved.' : 'Quitting ends this run, and its score won’t count.')));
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

/** What the paper made of tonight, one story to a page, and what the player gets to keep from it. */
export function paperScreen(day: number, ending: Ending, song: Tape, next: () => void): HTMLElement {
  const { id, at, title, text, pay, star } = ending;
  const kept = rewardCards(id, at, id === 'parcel' ? customer(at).name : '', song);
  const gain = [pay && h('span', {}, picture('coin', 34), `+$${pay}`), star && h('span', {}, picture('star', 34), `${customer(star).name} +1`)].filter(Boolean) as Node[];
  return h('section', { class: 'screen dim' }, h('article', { class: 'paper', 'aria-labelledby': 'headline' },
    h('header', {}, h('b', {}, 'Night Market News'), h('span', {}, `Day ${day}`)),
    h('h2', { id: 'headline' }, title), photo(ending, 520, kept.length ? 170 : 210), h('p', {}, text),
    kept.length > 0 && h('div', { class: 'kept' }, ...kept),
    h('footer', {}, ...gain, h('button', { class: 'main icon next', onclick: next, 'aria-label': 'Next', title: 'Next' }, symbol('arrow', 40)))));
}

export function summaryScreen(r: DayReport, save: Save, saved: boolean, calm: boolean, next: () => void): HTMLElement {
  const top = save.rank >= BALANCE.rank.max;
  const need = pointsForNext(save.rank);
  const share = top ? 100 : Math.min(100, (save.points / need) * 100);
  const firstCloser = hasCloser(save.day, save.rank) && !hasCloser(r.day, save.rank - r.ranks.length);
  const many = r.stamps.length > 9;
  const stamps = r.stamps.length > 0 && h('div', { class: 'stamps', role: 'group', 'aria-label': `New stamps: ${r.stamps.map((s) => entryName(s.page, s.id)).join(', ')}` },
    h('b', {}, r.stamps.length === 1 ? 'New stamp' : `${r.stamps.length} new stamps`),
    ...r.stamps.slice(0, many ? 8 : 9).map((s, i) => { const mark = inkStamp(); mark.style.animationDelay = `${0.9 + i * 0.22}s`; return h('span', { title: entryName(s.page, s.id) }, entryPicture(s.page, s.id, 46), mark); }),
    many && h('em', {}, `+${r.stamps.length - 8}`));
  const firstRecipe = r.recipe && save.recipes.length === 1;
  const shared = r.recipe ? [h('div', { class: 'unlock recipe' },
    h('span', {}, portrait(customer(r.recipe).look), customer(r.recipe).name), h('i', {}, symbol('arrow', 26)),
    h('span', {}, dogPicture(recipeTicket(r.recipe), 140, 60), RECIPES[r.recipe].name, h('small', {}, 'New recipe')))] : [];
  const cards = unlockCards(r.ranks);
  const gifts = r.ranks.length + r.gifts.length + shared.length > 3 ? [giftBasket(r.gifts)] : giftCards(r.gifts);
  const notes = [
    ...modeNotes(r.ranks),
    ...FRY_LEVELS.filter(({ id }) => r.ranks.includes(BALANCE.ticket.fryRank[id])).map(({ id, name }) =>
      h('p', { class: 'note' }, levels(id), `From tomorrow some customers want their dog ${name.toLowerCase()}. The green window moves to match.`)),
    firstCloser && h('p', { class: 'note' }, picture('crown', 34), 'From tomorrow, a closer ends each day.'),
    firstRecipe && h('p', { class: 'note' }, picture('specials', 34), `${customer(r.recipe!).name} shared their favourite. Buy the Specials board in the shop to put it on the menu.`),
    ...r.pages.map((id) => h('p', { class: 'note' }, picture('book', 34), `The ${page(id).name} page is full! You won the ${decor(page(id).prize)!.name.toLowerCase()}. Put it up under Decorate.`)),
  ].filter(Boolean) as Node[];
  const go = (on: () => void) => h('button', { class: 'main icon next', onclick: on, 'aria-label': 'Next', title: 'Next' }, symbol('arrow', 40));
  const rankRow = () => h('div', { class: 'rank', role: 'group', 'aria-label': top ? 'Top rank' : `Rank ${save.rank}, ${Math.ceil(need - save.points)} points to rank ${save.rank + 1}` },
    h('span', { class: `medal${r.ranks.length ? ' up' : ''}` }, picture('star', 62), h('b', {}, String(save.rank))),
    h('div', { class: 'meter' }, h('b', { style: `width:${share}%` })),
    top ? picture('crown', 44) : h('span', { class: 'medal next' }, picture('star', 62), h('b', {}, String(save.rank + 1))));
  const screen = h('section', { class: 'screen dim' });
  // What the night has brought is on a page of its own, if it brought anything.
  const news = () => screen.replaceChildren(h('div', { class: 'sheet wide day-end day-news' },
    h('h2', {}, 'New tonight'), stamps, h('div', { class: 'unlocks' }, ...cards, ...shared, ...gifts, go(next)), ...notes));
  const more = stamps || cards.length || shared.length || r.gifts.length || notes.length;
  const onward = () => go(more ? news : next);
  const till = () => h('p', { class: 'till', 'aria-label': `${money(save.money)} in total` }, picture('coin', 30), money(save.money));
  const show = (sheet: HTMLElement, focus: string) => { screen.replaceChildren(sheet); sheet.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true }); };
  // How it went at a glance: the grade, the money and the rank. Everything else is there for whoever asks.
  const glance = (first: boolean) => h('div', { class: `sheet day-end day-glance${first ? ' first' : ''}` },
    h('h2', {}, `Day ${r.day}`),
    h('div', { class: 'overall', role: 'group', 'aria-label': `Overall score ${r.average} out of 100` }, gradeMark(r.average), h('b', {}, VERDICT[gradeOf(r.average)])),
    countUp(r.tips, calm || !first),
    rankRow(),
    h('footer', {}, h('button', { class: 'more', onclick: () => show(details(), '.back') }, 'Details'), onward()),
    !saved && h('p', { class: 'note' }, 'Your browser is blocking saved data, so progress will be lost when you close this tab.'));
  const details = () => h('div', { class: 'sheet wide day-end day-score' },
    h('header', {}, h('button', { class: 'icon back', onclick: () => show(glance(false), '.more'), 'aria-label': 'Back', title: 'Back' }, symbol('arrow', 34)), h('h2', {}, `Day ${r.day}`),
      h('div', { class: 'takings' }, countUp(r.tips, true), till(),
        r.fish > 0 && h('p', { class: 'catch-fish', 'aria-label': `${r.fish} fish for the cats` }, picture('fish', 34), `+${r.fish}`))),
    h('div', { class: 'marks' },
      h('div', { class: 'overall', role: 'group', 'aria-label': `Overall score ${r.average} out of 100` }, h('small', {}, 'Overall'), gradeMark(r.average), h('b', {}, `${r.average}%`)),
      h('ul', {}, ...([['clock', 'Speed', r.speed], ['check', 'Right items', r.clean], ['even', 'Spread', r.spread], ['flame', 'Frying', r.fry], ...(r.drinks === null ? [] : [['drinks', 'Drinks', r.drinks]])] as [PictureId, string, number][]).map(([icon, name, score], i) =>
        h('li', { 'aria-label': `${name}, ${score} out of 100`, style: `--i:${i}` }, picture(icon, 38), h('span', {}, name), h('div', { class: 'meter' }, h('b', { class: tone(score), style: `width:${score}%` })), h('em', {}, `${score}%`), gradeMark(score))))),
    served(r),
    h('footer', {}, rankRow(), onward()));
  screen.append(glance(true));
  return screen;
}
const VERDICT: Record<Grade, string> = { S: 'Amazing night!', A: 'Great night!', B: 'Good night', C: 'Not bad', D: 'Rough night' };
const tone = (score: number): string => `tone ${gradeOf(score).toLowerCase()}`;

/** Everybody who was served, with what they thought of it and what they paid. The closer comes last, under a crown. */
function served({ orders }: DayReport): HTMLElement {
  return h('div', { class: `served${orders.length > 9 ? ' many' : ''}` },
    h('h3', {}, picture('person', 32), `${orders.length} served`),
    h('ul', {}, ...orders.map((o, i) => h('li', { class: o.closer ? 'closer' : o.critic ? 'critic' : '', style: `--i:${i}`, 'aria-label': `${o.name}${o.closer ? ', the closer' : o.critic ? ', the critic' : ''}: ${o.score} percent, ${money(o.tip)} tip${o.starChange > 0 ? ', a new star' : ''}` },
      (o.closer || o.critic) && h('i', {}, picture(o.closer ? 'crown' : 'pen', 24), o.closer ? 'Closer' : 'Critic'),
      portrait(o.look, o.score >= 80 ? 'glad' : o.score >= 50 ? 'calm' : 'sad'),
      h('span', {}, o.name), h('b', { class: tone(o.score) }, `${o.score}%`), h('em', {}, money(o.tip), o.starChange > 0 && h('u', {}, picture('star', 20), '+1'))))));
}
