import { BALANCE } from '../data/balance';
import { page, PAGES } from '../data/book';
import type { PageId } from '../data/book';
import { BOOSTS } from '../data/boosts';
import { CLOSERS, customer, CUSTOMERS } from '../data/customers';
import { decor, SPOTS } from '../data/decor';
import { extraItem, isExtra } from '../data/extras';
import { FESTIVALS } from '../data/festivals';
import { GIFTS } from '../data/gifts';
import { guest } from '../data/guests';
import { item } from '../data/ingredients';
import { TWISTS } from '../data/nights';
import { BONUSES, RECIPES } from '../data/recipes';
import { rankFor } from '../data/unlocks';
import { voicesOf } from '../data/chatter';
import { overheard, progressOn, stamped } from '../logic/book';
import type { Save } from '../logic/save';
import { fillingsOn, itemsOn, recipeTicket } from '../logic/tickets';
import type { Ticket } from '../logic/tickets';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h, levels } from './h';
import { decorPicture, dogPicture, spotOf } from './pictures';
import { charmPicture, portrait } from './screens';

const TAB_PICTURES: Record<PageId, PictureId> = { customers: 'person', food: 'order', nights: 'tonight', specials: 'specials', gossip: 'gossip' };
const everyone = [...CUSTOMERS, ...CLOSERS];

/** Whether something has been met, so that its entry can be read. */
export function met(save: Save, on: PageId, id: string): boolean {
  switch (on) {
    case 'customers': case 'gossip': return id in save.stars || id in save.book.visits;
    case 'food': return isExtra(id) ? extraItem(id).day <= save.day : rankFor(id) <= save.rank;
    case 'nights': return id in save.book.nights;
    case 'specials': return save.recipes.includes(id);
  }
}

export function entryName(on: PageId, id: string): string {
  switch (on) {
    case 'customers': case 'gossip': return customer(id).name;
    case 'food': return isExtra(id) ? extraItem(id).name : item(id).name;
    case 'nights': return [...FESTIVALS, ...TWISTS].find((n) => n.id === id)!.name;
    case 'specials': return RECIPES[id].name;
  }
}

export function entryPicture(on: PageId, id: string, size: number): HTMLElement {
  if (on === 'customers' || on === 'gossip') return portrait(customer(id).look);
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

function details(save: Save, on: PageId, id: string): HTMLElement[] {
  const { book } = save;
  if (!met(save, on, id)) {
    const how = { customers: 'You haven’t met them yet.', gossip: 'You haven’t met them yet.', food: on !== 'food' ? '' : isExtra(id) ? `Arrives on day ${extraItem(id).day}.` : `Unlocks at rank ${rankFor(id)}.`, nights: 'You haven’t worked one of these yet.', specials: 'A five-star customer who loves their dog may share this.' }[on];
    return [h('h3', {}, '???'), h('p', {}, how)];
  }
  const { now, goal } = progressOn(save, on, id);
  const toGo = stamped(save, on, id) ? h('p', { class: 'done' }, picture('check', 26), 'Stamped') : h('div', { class: 'to-go' }, h('div', { class: 'meter' }, h('b', { style: `width:${Math.min(100, (now / goal) * 100)}%` })), h('span', {}, `${now} of ${goal}`));
  const name = h('h3', {}, entryName(on, id));
  switch (on) {
    case 'customers': {
      const critic = id === 'critic';
      const gift = GIFTS[id];
      const star = guest(id);
      return [name,
        critic ? h('p', {}, 'Visits on review nights and wants exact frying.') : h('p', { class: 'five', role: 'img', 'aria-label': `${save.stars[id] ?? 0} of 5 stars` }, ...[0, 1, 2, 3, 4].map((i) => picture('star', 26, i < (save.stars[id] ?? 0) ? '' : 'off'))),
        ...(star ? [h('p', {}, `${star.title}. ${star.always}`)] : []),
        ...(critic ? [] : [h('div', {}, h('small', {}, 'Favourite order'), ticketRow(recipeTicket(id)))]),
        h('dl', {}, fact('Orders served', String(book.visits[id] ?? 0)), fact('Best score', book.best[id] ? String(book.best[id]) : 'None yet'),
          ...(gift ? [fact('Charm', save.gifts.includes(id) ? h('span', { class: 'charm' }, charmPicture(id, 30), gift) : 'At five stars')] : [])),
        toGo];
    }
    case 'food': {
      const extra = isExtra(id) ? extraItem(id) : null;
      const fans = everyone.filter((c) => c.id in save.stars && itemsOn(recipeTicket(c.id)).includes(id));
      const kind = extra ? (extra.kind === 'drink' ? 'Drink' : 'Side') : item(id).category[0].toUpperCase() + item(id).category.slice(1);
      return [name, h('p', {}, extra ? `${kind}. Topped with ${extra.top.name.toLowerCase()} from day ${extra.kind === 'drink' ? BALANCE.extras.days.drinkSteps : BALANCE.extras.days.sideSteps}.` : kind),
        ...(extra ? [] : [h('div', {}, h('small', {}, 'Loved by'), fans.length ? h('span', { class: 'fans' }, ...fans.slice(0, 6).map((c) => { const p = portrait(c.look); p.title = c.name; return p; }), fans.length > 6 && `+${fans.length - 6}`) : h('p', {}, 'Nobody you know, yet'))]),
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
    case 'specials':
      return [name, h('p', {}, `Shared by ${customer(id).name}`), ticketRow(recipeTicket(id)), ...bonusPills(id),
        h('dl', {}, fact('Good ones served', String(book.specials[id] ?? 0))), toGo];
  }
}

/** The stamp book. `close` goes back to wherever it was opened from. */
export function bookScreen(save: Save, close: () => void, from = 'Back'): HTMLElement {
  const body = h('div', { class: 'book-body' });
  const buttons = PAGES.map((p) => ({ id: p.id, btn: h('button', { class: 'tab', onclick: () => show(p.id) }, picture(TAB_PICTURES[p.id], 38), h('span', {}, p.name)) }));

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
      const mark = stamped(save, on, id);
      const size = { customers: 50, food: 50, nights: 84, specials: 60, gossip: 50 }[on];
      const pick = () => {
        picked?.classList.remove('picked');
        picked = el;
        el.classList.add('picked');
        card.replaceChildren(h('div', { class: `big${known ? '' : ' unmet'}${known && ((on === 'customers' && guest(id)) || on === 'gossip') ? ' star' : ''}` }, entryPicture(on, id, on === 'specials' ? 130 : 96)), ...details(save, on, id));
      };
      const el: HTMLElement = h('button', { class: `entry-tile${known ? '' : ' unmet'}${mark ? ' marked' : ''}`, 'aria-label': `${known ? entryName(on, id) : 'Not met yet'}${mark ? ', stamped' : ''}`, onclick: pick, onpointerenter: (e) => { if ((e as PointerEvent).pointerType === 'mouse') pick(); }, onfocus: () => { if (el.matches(':focus-visible')) pick(); } },
        entryPicture(on, id, size), mark && inkStamp());
      return el;
    }));
    body.replaceChildren(
      h('p', { class: 'count' }, h('b', {}, `${got} of ${entries.length}`), ' stamped'),
      grid, card);
  };
  show('customers');
  return h('section', { class: 'screen dim book', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Stamp book' }, h('div', { class: 'sheet wide' },
    h('div', { class: 'shop-top' }, h('h2', {}, 'Stamp book'), h('nav', { class: 'tabs', 'aria-label': 'Pages' }, ...buttons.map((b) => b.btn)),
      h('button', { class: 'icon', onclick: close, 'aria-label': from, title: `${from} (Esc)` }, symbol('close', 30))),
    body));
}
