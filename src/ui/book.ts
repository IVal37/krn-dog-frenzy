import { page, PAGES } from '../data/book';
import type { PageId } from '../data/book';
import { BOOSTS } from '../data/boosts';
import { CLOSERS, customer, CUSTOMERS, MOON } from '../data/customers';
import { decor, SPOTS } from '../data/decor';
import { drinkPart, isDrinkPart } from '../data/drinks';
import { FESTIVALS } from '../data/festivals';
import { GIFTS } from '../data/gifts';
import { tapeFrom } from '../data/tracks';
import { guest } from '../data/guests';
import { ENDINGS, endingOf, endingSlot, endsWith, TOLD } from '../data/stories';
import type { StoryId } from '../data/stories';
import { drawKeepsake } from '../render/keepsake';
import { photo, playButton, rewardCards, tapePicture } from './rewards';
import type { Tape } from './rewards';
import { item } from '../data/ingredients';
import { TWISTS } from '../data/nights';
import { BONUSES, RECIPES } from '../data/recipes';
import { rankFor } from '../data/unlocks';
import { voicesOf } from '../data/chatter';
import { isFresh, looked, overheard, progressOn, stamped } from '../logic/book';
import type { Save } from '../logic/save';
import { knowsMoon } from '../logic/tale';
import { fillingsOn, itemsOn, recipeTicket } from '../logic/tickets';
import type { Ticket } from '../logic/tickets';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h, levels } from './h';
import { decorPicture, dogPicture, sketch, spotOf } from './pictures';
import { charmPicture, newMark, portrait } from './screens';

const TAB_PICTURES: Record<PageId, PictureId> = { customers: 'person', food: 'order', nights: 'tonight', specials: 'specials', gossip: 'gossip', stories: 'news' };
const everyone = [...CUSTOMERS, ...CLOSERS];

/** Whether something has been met, so that its entry can be read. */
export function met(save: Save, on: PageId, id: string): boolean {
  switch (on) {
    // He is a stranger until he says who he is.
    case 'customers': case 'gossip': return id === 'stranger' ? knowsMoon(save) : id in save.stars || id in save.book.visits;
    case 'food': return isDrinkPart(id) ? drinkPart(id).day <= save.day : rankFor(id) <= save.rank;
    case 'nights': return id in save.book.nights;
    case 'specials': return save.recipes.includes(id);
    case 'stories': return id in save.tales;
  }
}

export function entryName(on: PageId, id: string): string {
  switch (on) {
    case 'customers': case 'gossip': return id === 'stranger' ? MOON : customer(id).name;
    case 'food': return isDrinkPart(id) ? drinkPart(id).name : item(id).name;
    case 'nights': return [...FESTIVALS, ...TWISTS].find((n) => n.id === id)!.name;
    case 'specials': return RECIPES[id].name;
    case 'stories': return TOLD.find((s) => s.id === id)!.name;
  }
}

export function entryPicture(on: PageId, id: string, size: number): HTMLElement {
  if (on === 'customers' || on === 'gossip') return portrait(customer(id).look);
  if (on === 'stories') return sketch(size * 1.3, size, (ctx) => drawKeepsake(ctx, id as StoryId, size * 0.65, size * 0.54, size / 74));
  if (on === 'food') return h('img', { src: iconUrl(id), alt: '', width: size, height: size });
  return on === 'nights' ? picture(id as PictureId, size) : dogPicture(recipeTicket(id), Math.round(size * 1.6), Math.round(size * 0.62));
}

/** Everything on a ticket in a row of pictures. */
export const ticketRow = (t: Ticket): HTMLElement => {
  const ids = [...fillingsOn(t), t.batter, ...(t.coating === 'plain' ? [] : [t.coating])];
  const icon = (id: string) => h('img', { src: iconUrl(id), alt: item(id).name, title: item(id).name, width: 34, height: 34 });
  return h('span', { class: 'recipe-row' }, ...ids.map(icon), levels(t.fry), ...t.finish.map(icon));
};
export const bonusPills = (id: string): HTMLElement[] => RECIPES[id].bonus.map((b) => h('p', { class: 'pill' }, h('b', {}, BONUSES[b].name), BONUSES[b].text));

export const inkStamp = (): HTMLElement => h('i', { class: 'ink', 'aria-hidden': 'true' }, 'KRN');

const fact = (name: string, value: string | HTMLElement) => h('div', {}, h('dt', {}, name), h('dd', {}, value));

function details(save: Save, on: PageId, id: string, player: Tape): HTMLElement[] {
  const { book } = save;
  if (!met(save, on, id)) {
    const how = { customers: id === 'stranger' ? 'Somebody from before your time.' : 'You haven’t met them yet.', gossip: 'You haven’t met them yet.', food: on !== 'food' ? '' : isDrinkPart(id) ? `Arrives on day ${drinkPart(id).day}.` : `Unlocks at rank ${rankFor(id)}.`, nights: 'You haven’t worked one of these yet.', specials: id === 'stranger' ? 'Somebody’s usual, from before your time.' : 'A five-star customer who loves their dog may share this.', stories: 'Somebody will bring this to the stall one night.' }[on];
    return [h('h3', {}, '???'), h('p', {}, how)];
  }
  const { now, goal } = progressOn(save, on, id);
  const toGo = stamped(save, on, id) ? h('p', { class: 'done' }, picture('check', 26), 'Stamped') : h('div', { class: 'to-go' }, h('div', { class: 'meter' }, h('b', { style: `width:${Math.min(100, (now / goal) * 100)}%` })), h('span', {}, `${now} of ${goal}`));
  const name = h('h3', {}, entryName(on, id));
  switch (on) {
    case 'customers': {
      if (id === 'stranger') return [name, h('p', {}, 'He ran this stall for twenty years, and gave it to you.'), h('div', {}, h('small', {}, 'His usual'), ticketRow(recipeTicket(id))),
        stamped(save, on, id) ? toGo : h('p', {}, 'Make his usual just right to stamp him.')];
      const critic = id === 'critic';
      const gift = GIFTS[id];
      const tape = tapeFrom(id);
      const star = guest(id);
      return [name,
        critic ? h('p', {}, 'Visits on review nights and wants exact frying.') : h('p', { class: 'five', role: 'img', 'aria-label': `${save.stars[id] ?? 0} of 5 stars` }, ...[0, 1, 2, 3, 4].map((i) => picture('star', 26, i < (save.stars[id] ?? 0) ? '' : 'off'))),
        ...(star ? [h('p', {}, `${star.title}. ${star.always}`)] : []),
        ...(critic ? [] : [h('div', {}, h('small', {}, 'Favourite order'), ticketRow(recipeTicket(id)))]),
        h('dl', {}, fact('Orders served', String(book.visits[id] ?? 0)), fact('Best score', book.best[id] ? String(book.best[id]) : 'None yet'),
          ...(tape ? [fact('Tape', save.songs.includes(tape.id) ? h('span', { class: 'their-tape' }, tapePicture(tape.id, 48), playButton(tape.id, player)) : 'At four stars')] : []),
          ...(gift ? [fact('Charm', save.gifts.includes(id) ? h('span', { class: 'charm' }, charmPicture(id, 30), gift) : 'At five stars')] : [])),
        toGo];
    }
    case 'food': {
      const part = isDrinkPart(id) ? drinkPart(id) : null;
      const fans = everyone.filter((c) => c.id in save.stars && itemsOn(recipeTicket(c.id)).includes(id));
      const kind = part ? (part.kind === 'flavor' ? 'Drink' : 'Drink topping') : item(id).category[0].toUpperCase() + item(id).category.slice(1);
      return [name, h('p', {}, kind),
        ...(part ? [] : [h('div', {}, h('small', {}, 'Loved by'), fans.length ? h('span', { class: 'fans' }, ...fans.slice(0, 6).map((c) => { const p = portrait(c.look); p.title = c.name; return p; }), fans.length > 6 && `+${fans.length - 6}`) : h('p', {}, 'Nobody you know, yet'))]),
        h('dl', {}, fact('Orders with it', String(book.used[id] ?? 0)), fact('Scored 90 or more', String(book.good[id] ?? 0))), toGo];
    }
    case 'nights': {
      const twist = TWISTS.find((t) => t.id === id);
      const night = twist ?? FESTIVALS.find((f) => f.id === id)!;
      const boost = BOOSTS.find((b) => b.id === night.suits);
      return [name, h('p', {}, night.text), ...(twist ? [h('p', { class: 'pill' }, h('b', {}, twist.gain))] : []),
        h('dl', {}, ...(boost ? [fact('Good boost', h('span', { class: 'charm' }, picture(boost.id, 30), boost.name))] : []), fact('Best average', String(book.nights[id] ?? 0))), toGo];
    }
    case 'gossip': {
      const heard = overheard(save, id).sort((a, b) => save.heard[b.id] - save.heard[a.id]);
      const all = voicesOf(id).length;
      if (!heard.length) return [name, h('p', {}, `Nothing overheard yet. They have ${all} things to say while they wait next to somebody.`)];
      return [name, h('p', { class: 'done' }, picture('check', 26), `${heard.length} of ${all} overheard`),
        h('div', { class: 'overheard', tabindex: 0, role: 'group', 'aria-label': 'What you overheard' }, ...heard.map((c) => h('blockquote', {}, ...c.lines.map((line, i) => h('p', { class: c.cast[i % 2] === id ? 'own' : '' }, line)))))];
    }
    case 'stories': {
      const at = save.tales[id as StoryId]!.at;
      const slot = endingSlot(id as StoryId, at);
      if (!slot) return [name, h('p', {}, 'Still going on…')];
      const called = endsWith(id as StoryId, at) ? customer(at).name : '';
      const e = endingOf(id as StoryId, at, called);
      const others = ENDINGS[id as StoryId].filter((x) => x !== slot).length;
      return [h('article', { class: 'clipping' }, h('h4', {}, e.title), photo(e, 226, 92), h('p', {}, e.text)),
        ...rewardCards(id as StoryId, at, called, player),
        others ? h('p', { class: 'missed' }, ...Array.from({ length: others }, () => h('i', {}, '?')), others > 1 ? 'Other endings you missed' : 'Another ending you missed') : h('p', { class: 'done' }, picture('check', 26), 'The best ending')];
    }
    case 'specials':
      return [name, h('p', {}, id === 'stranger' ? `Left behind by ${MOON}` : `Shared by ${customer(id).name}`), ticketRow(recipeTicket(id)), ...bonusPills(id),
        h('dl', {}, fact('Good ones served', String(book.specials[id] ?? 0))), toGo];
  }
}

/** `seen` is called once something new has been looked at, and `player` tries a song out. */
export interface Reading { seen(): void; player: Tape }

/** The stamp book. `close` goes back to wherever it was opened from. */
export function bookScreen(save: Save, close: () => void, { seen, player }: Reading, from = 'Back'): HTMLElement {
  const body = h('div', { class: 'book-body' });
  const buttons = PAGES.map((p) => ({ id: p.id, btn: h('button', { class: 'tab', onclick: () => show(p.id) }, picture(TAB_PICTURES[p.id], 38), h('span', {}, p.name)) }));
  /** A mark over every page with something new on it. */
  const mark = () => { for (const { id, btn } of buttons) { btn.querySelector('.new')?.remove(); if (isFresh(save, id)) btn.append(newMark()); } };
  let dwell = 0;

  const show = (on: PageId) => {
    for (const { id, btn } of buttons) { btn.classList.toggle('on', id === on); btn.setAttribute('aria-pressed', String(id === on)); }
    const { entries, how, prize } = page(on);
    const got = entries.filter((id) => stamped(save, on, id)).length;
    const card = h('div', { class: 'entry', 'aria-live': 'polite' });
    const won = save.book.pages.includes(on);
    const prizeCard = () => [h('div', { class: 'win' }, decorPicture(spotOf(prize), prize, 230, 96),
      h('p', {}, h('b', {}, won ? 'You won the ' : 'Fill this page to win the ', decor(prize)!.name.toLowerCase()), won ? '. Put it up under Decorate.' : `. ${SPOTS.find((s) => s.id === spotOf(prize))!.perk.replace('Each one you own: ', '').replace(/^./, (c) => c.toUpperCase())}`)), h('p', {}, how)];
    card.replaceChildren(...prizeCard());
    let picked: HTMLElement | null = null;
    const grid = h('div', { class: `entries ${on === 'gossip' ? 'customers' : on}` }, ...entries.map((id) => {
      const known = met(save, on, id);
      const done = stamped(save, on, id);
      const size = { customers: 50, food: 50, nights: 84, specials: 60, gossip: 50, stories: 78 }[on];
      const view = () => { if (!looked(save, on, id)) return; el.querySelector('.new')?.remove(); mark(); seen(); };
      // Passing over one on the way to another isn't looking at it.
      const pick = (now = false) => {
        clearTimeout(dwell);
        if (now) view(); else dwell = window.setTimeout(view, 450);
        if (picked === el) return;
        picked?.classList.remove('picked');
        picked = el;
        el.classList.add('picked');
        const read = on === 'stories' && known && stamped(save, on, id);
        card.replaceChildren(...(read ? [] : [h('div', { class: `big${known ? '' : ' unmet'}${known && ((on === 'customers' && guest(id)) || on === 'gossip') ? ' star' : ''}` }, entryPicture(on, id, on === 'specials' ? 130 : 96))]), ...details(save, on, id, player));
      };
      const el: HTMLElement = h('button', { class: `entry-tile${known ? '' : ' unmet'}${done ? ' marked' : ''}`, 'aria-label': `${known ? entryName(on, id) : on === 'stories' ? 'A story you haven’t come across' : 'Not met yet'}${done ? ', stamped' : ''}${isFresh(save, on, id) ? ', new' : ''}`, onclick: () => pick(true), onpointerleave: () => clearTimeout(dwell), onpointerenter: (e) => { if ((e as PointerEvent).pointerType === 'mouse') pick(); }, onfocus: () => { if (el.matches(':focus-visible')) pick(); } },
        entryPicture(on, id, size), on === 'stories' && h('b', {}, known ? entryName(on, id) : '???'), done && inkStamp(), isFresh(save, on, id) && newMark());
      return el;
    }));
    body.replaceChildren(
      h('p', { class: 'count' }, h('b', {}, `${got} of ${entries.length}`), ' stamped'),
      grid, card);
    clearTimeout(dwell);
    // The prize is the first thing on the page.
    if (looked(save, on, '')) seen();
    mark();
  };
  show('customers');
  return h('section', { class: 'screen dim book', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Stamp book' }, h('div', { class: 'sheet wide' },
    h('div', { class: 'shop-top' }, h('h2', {}, 'Stamp book'), h('nav', { class: 'tabs', 'aria-label': 'Pages' }, ...buttons.map((b) => b.btn)),
      h('button', { class: 'icon', onclick: close, 'aria-label': from, title: `${from} (Esc)` }, symbol('close', 30))),
    body));
}
