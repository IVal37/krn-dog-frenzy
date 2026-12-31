import { BALANCE } from '../data/balance';
import { BOOSTS } from '../data/boosts';
import type { BoostId } from '../data/boosts';
import { CRITIC, customer, MOON } from '../data/customers';
import { page } from '../data/book';
import { DECOR, decor, SPOTS } from '../data/decor';
import type { Decor, Spot, StallLook } from '../data/decor';
import { FESTIVALS, festivalOn, nextFestival } from '../data/festivals';
import { partsOn } from '../data/drinks';
import { guest } from '../data/guests';
import { GIFTS } from '../data/gifts';
import { item } from '../data/ingredients';
import { SHOP_TOUR } from '../data/lessons';
import { TWISTS } from '../data/nights';
import { BONUSES, RECIPES } from '../data/recipes';
import { UPGRADES } from '../data/upgrades';
import { isFed } from '../logic/cats';
import { boostState, buy, buyBoost, buyDecor, chooseSpecial, onSale, toggleCharm, tooSoon, wear } from '../logic/progress';
import type { Save } from '../logic/save';
import { closerOn, crowdFor } from '../logic/shift';
import { recipeTicket } from '../logic/tickets';
import { FRONT } from '../render/decor';
import { iconUrl } from '../render/food';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { drawStall } from '../render/scene';
import { STAGES } from '../data/fixup';
import { stageOf, toNext } from '../logic/fixup';
import { h, money } from './h';
import { bonusPills, bookScreen, ticketRow } from './book';
import type { Reading } from './book';
import { decorPicture, dogPicture } from './pictures';
import { charmPicture, newMark, portrait } from './screens';
import { shopGuide } from './shopguide';
import { lightTour } from './shoptour';

export type ShopTab = 'kitchen' | 'decorate' | 'tonight' | 'specials';

export interface ShopActions {
  /** Something was paid for, and something was refused. */
  bought(): void;
  denied(): void;
  /** A free change, such as swapping a decoration. */
  changed(): void;
  open(): void;
  /** The tour was finished or skipped. */
  toured(): void;
  /** Back to the title screen. Everything bought is already saved. */
  quit(): void;
  /** Round to the alley, once there is a cat there. */
  alley: (() => void) | null;
  book: Reading;
}

interface Tile {
  el: HTMLButtonElement;
  refresh(): void;
}

/** What a click did: paid, refused, a free change, or nothing. */
type Outcome = 'bought' | 'denied' | 'changed' | null;

/** The last press was by finger, which has no hover: the first tap on a tile only shows it. */
let finger = false;

/**
 * A picture button that shows itself on hover or focus and acts on click.
 * `paint` returns its class, its label and what is inside it.
 */
function tile(
  shown: { now: Tile | null }, on: ShopActions, refreshAll: () => void,
  { show, act, paint }: { show(): void; act(): Outcome; paint(): { state: string; label: string; inside: (Node | string)[] } },
): Tile {
  const pick = () => {
    if (shown.now !== me) { shown.now?.el.classList.remove('on'); shown.now = me; el.classList.add('on'); }
    show();
  };
  const el: HTMLButtonElement = h('button', {
    onpointerdown: (e) => { finger = (e as PointerEvent).pointerType !== 'mouse'; },
    onpointerenter: (e) => { if ((e as PointerEvent).pointerType === 'mouse') pick(); },
    // A finger also moves focus here before the click, so only a keyboard may show the tile this way.
    onfocus: () => { if (el.matches(':focus-visible') && !finger) pick(); },
    onkeydown: () => { finger = false; },
    onclick: () => {
      const first = finger && shown.now !== me;
      pick();
      if (first) return;
      const done = act();
      if (!done) return;
      on[done]();
      refreshAll();
      if (done === 'changed') return;
      const effect = done === 'bought' ? 'stamped' : 'shake';
      el.classList.remove(effect); void el.offsetWidth; el.classList.add(effect);
    },
  });
  const me: Tile = {
    el,
    refresh() {
      const { state, label, inside } = paint();
      el.className = `tile ${state}${shown.now === me ? ' on' : ''}`;
      el.setAttribute('aria-label', label);
      el.replaceChildren(...inside);
    },
  };
  return me;
}

const howToWin = ({ page: from, story: tale }: Decor): string => (from ? `fill the ${page(from).name} page of the stamp book` : tale ? 'somebody has to leave it to you' : 'the cats have to bring it');

/** Something new on the menu for a day, if anything is. */
function arrivals(day: number): { name: string; text: string; icon: string } | null {
  const fresh = partsOn(day).filter((e) => e.day === day);
  if (!fresh.length) return null;
  const names = fresh.map((e) => e.name).join(' and ');
  return { name: names, text: `New for drinks: ${names.toLowerCase()}.`, icon: fresh[0].id };
}

const price = (...inside: (Node | string)[]) => h('span', { class: 'price' }, ...inside);

/** `guide` opens the explanation of the shop, or closes it. `book` does the same for the stamp book. `tour` starts the first evening's tour, once the shop is on screen. */
export function shopScreen(save: Save, on: ShopActions): { el: HTMLElement; guide(open?: boolean): void; book(open?: boolean): void; tour(): void } {
  const cash = h('strong', { class: 'cash' });
  const crowd = h('span', { class: 'crowd', role: 'img' });
  const body = h('div', { class: 'shop-body' });
  const { opens } = BALANCE;
  const night = festivalOn(save.day);
  const fest = FESTIVALS.find((f) => f.id === night);
  const { twist: twistId, craving } = crowdFor(save);
  const twist = TWISTS.find((t) => t.id === twistId);
  const suits = (fest ?? twist)?.suits;
  const news = arrivals(save.day);
  // A closer who is new, or back with something harder, is the biggest news of an ordinary night.
  const last = closerOn(save);
  const star = last?.news ? { ...guest(last.who.id)!, who: last.who, fresh: last.news === 'new' } : null;
  const starText = star && (star.fresh ? 'A new closer is on the way, with an order you have never made before.' : `${star.who.name} is back.`) + (news && (!star.fresh || ['pair', 'xl'].includes(star.brings)) ? ` ${news.text}` : '');

  const paintTop = () => {
    paintFixing();
    cash.textContent = money(save.money);
    const { people, closer, critic } = crowdFor(save);
    crowd.setAttribute('aria-label', `${people} customers tonight${critic ? ', the last one a critic' : ''}${closer ? ', the last one a closer' : ''}`);
    // How many, and then who comes last, by name.
    // The card beside this one shows a critic on his own night, or a closer who is news.
    const shown = star && !fest && !twist;
    crowd.replaceChildren(h('span', {}, picture('person', 38), h('b', {}, String(people)), h('small', {}, 'coming')),
      ...(closer && last && !shown ? [h('span', { class: 'last' }, portrait(last.who.look), h('div', {}, h('small', {}, picture('crown', 22), 'Closer'), h('b', {}, last.who.name)))] : []),
      ...(critic && !fest ? [h('span', { class: 'last' }, portrait(CRITIC.look), h('div', {}, h('small', {}, picture('pen', 22), 'Critic'), h('b', {}, CRITIC.name)))] : []));
  };

  // Each tab fills the body and returns how to repaint it.
  const kitchen = (): (() => void) => {
    const shown = { now: null as Tile | null };
    const strip = h('div', { class: 'strip', 'aria-live': 'polite' }, h('p', {}, 'Pick something to see what it does.'));
    const all = () => { paintTop(); tiles.forEach((t) => t.refresh()); };
    // The board only turns up once somebody has offered a recipe for it.
    const tiles = UPGRADES.filter((u) => onSale(save, u)).map((u) => tile(shown, on, all, {
      show: () => strip.replaceChildren(picture(u.id, 60), h('div', {}, h('h3', {}, u.name), h('p', {}, tooSoon(save, u) ? `${u.text} Unlocks once customers order drinks.` : u.text))),
      act: () => {
        if (save.upgrades.includes(u.id)) return null;
        if (!buy(save, u.id)) return 'denied';
        paintTabs();
        return 'bought';
      },
      paint: () => {
        const state = save.upgrades.includes(u.id) ? 'owned' : (u.needs && !save.upgrades.includes(u.needs)) || tooSoon(save, u) ? 'locked' : save.money < u.price ? 'short' : 'can';
        const status = { owned: 'owned', locked: u.after ? 'unlocks once customers order drinks' : `needs the ${UPGRADES.find((x) => x.id === u.needs)?.name.toLowerCase()}`, short: `${money(u.price)}, not enough money`, can: `buy for ${money(u.price)}` }[state];
        return {
          state, label: `${u.name}. ${u.text} ${status}`,
          inside: [picture(u.id, 92), state === 'owned' ? price(picture('check', 32)) : state === 'locked' ? price(picture('lock', 26), `$${u.price}`) : price(`$${u.price}`)],
        };
      },
    }));
    body.replaceChildren(h('div', { class: `shop${tiles.length > 10 ? ' six' : tiles.length > 8 ? ' five' : ''}` }, ...tiles.map((t) => t.el)), strip);
    return all;
  };

  const tonight = (): (() => void) => {
    const shown = { now: null as Tile | null };
    const strip = h('div', { class: 'strip', 'aria-live': 'polite' }, h('p', {}, `These last one night. Pick up to ${BALANCE.boosts.most}.`));
    const all = () => { paintTop(); tiles.forEach((t) => t.refresh()); };
    const notes: Record<string, string> = { full: 'You already have two for tonight.', useless: 'Everyone you know is already coming tonight.', active: 'Ready for tonight.' };
    const tiles = BOOSTS.map((b) => tile(shown, on, all, {
      show: () => {
        const note = notes[boostState(save, b.id)];
        strip.replaceChildren(picture(b.id, 60), h('div', {}, h('h3', {}, b.name), h('p', {}, note ? `${b.text} ${note}` : b.text)));
      },
      act: () => (boostState(save, b.id) === 'active' ? null : buyBoost(save, b.id as BoostId) ? 'bought' : 'denied'),
      paint: () => {
        const s = boostState(save, b.id);
        return {
          state: { active: 'owned', full: 'locked', useless: 'locked', short: 'short', can: 'can' }[s],
          label: `${b.name}. ${b.text} ${notes[s] ?? (s === 'can' ? `buy for ${money(b.price)}` : `${money(b.price)}, not enough money`)}`,
          inside: [...(b.id === suits ? [h('b', { class: 'tag' }, 'Good tomorrow')] : []), picture(b.id, 84), s === 'active' ? price(picture('check', 32)) : price(`$${b.price}`)],
        };
      },
    }));
    const next = nextFestival(save.day);
    const coming = FESTIVALS.find((f) => f.id === festivalOn(next))!;
    body.replaceChildren(h('div', { class: 'tonight-tab' },
      fest
        ? h('div', { class: 'poster fest' }, picture(fest.id, 150), h('h3', {}, fest.name), h('p', {}, fest.text))
        : twist
        ? h('div', { class: 'poster twist' }, picture(twist.id, 100), h('h3', {}, twist.name), h('p', {}, craving ? `Every order has ${item(craving).name.toLowerCase()} in it.` : twist.text),
          h('p', { class: 'pill' }, craving && h('img', { src: iconUrl(craving), alt: '', width: 30, height: 30 }), h('b', {}, twist.gain)),
          h('p', { class: 'next-fest', 'aria-label': `${coming.name} on day ${next}` }, picture(coming.id, 34), `Day ${next}`))
        : star
        ? h('div', { class: 'poster star' }, portrait(star.who.look), h('h3', {}, star.who.name), h('p', { class: 'pill' }, h('b', {}, star.title)), h('p', {}, starText!),
          h('p', { class: 'next-fest', 'aria-label': `${coming.name} on day ${next}` }, picture(coming.id, 34), `Day ${next}`))
        : h('div', { class: 'poster' }, picture('tonight', 110), h('h3', {}, 'A normal night'),
          h('p', { class: 'next-fest', 'aria-label': `${coming.name} on day ${next}` }, picture(coming.id, 44), `Day ${next}`)),
      h('div', { class: 'shop three' }, ...tiles.map((t) => t.el))), strip);
    return all;
  };

  const specials = (): (() => void) => {
    const shown = { now: null as Tile | null };
    const card = h('div', { class: 'special-card', 'aria-live': 'polite' });
    const all = () => { paintTop(); tiles.forEach((t) => t.refresh()); };
    const show = (id: string | null) => {
      if (!id) { card.replaceChildren(picture('specials', 110), h('h3', {}, 'Nothing on the board'), h('p', {}, 'Pick a recipe and at least two customers will order it. It costs nothing, and you can change it every evening.')); return; }
      const up = save.special === id;
      card.replaceChildren(dogPicture(recipeTicket(id), 250, 84), h('h3', {}, RECIPES[id].name),
        h('p', { class: 'from' }, portrait(customer(id).look), id === 'stranger' ? `From ${MOON}` : `From ${customer(id).name}`), ticketRow(recipeTicket(id)), ...bonusPills(id),
        h('p', { class: up ? 'done' : 'fine' }, up ? 'On the board tomorrow. Tap it again to take it down.' : 'Tap it to put it on the board.'));
    };
    const tiles = save.recipes.map((id) => tile(shown, on, all, {
      show: () => show(id),
      act: () => { chooseSpecial(save, save.special === id ? null : id); show(id); return 'changed'; },
      paint: () => {
        const up = save.special === id;
        const { name, bonus } = RECIPES[id];
        return { state: up ? 'worn' : 'mine', label: `${name}. ${bonus.map((b) => BONUSES[b].text).join('. ')}${up ? '. On the board' : ''}`, inside: [dogPicture(recipeTicket(id), 112, 34), h('span', {}, name), ...(up ? [picture('check', 26)] : [])] };
      },
    }));
    show(save.special);
    body.replaceChildren(h('div', { class: 'specials-tab' }, h('div', { class: 'recipes' }, ...tiles.map((t) => t.el)), card));
    return all;
  };

  const decorate = (): (() => void) => {
    let spot: Spot | 'charms' = 'awning';
    let trying: StallLook | null = null;
    let hanging: string[] | null = null;
    let tiles: Tile[] = [];
    const W = 500;
    const view = h('canvas', { width: W * 2, height: 550, class: 'stall', role: 'img', 'aria-label': 'Your stall' });
    const name = h('div', { class: 'strip', 'aria-live': 'polite' });
    const spots = h('nav', { class: 'spots', 'aria-label': 'Parts of the stall' });
    const looks = h('div', { class: 'looks' });
    const perk = h('p', { class: 'perk' });

    const paintView = () => {
      const ctx = view.getContext('2d')!;
      const k = (W * 2) / FRONT;
      ctx.setTransform(k, 0, 0, k, 0, -97 * k);
      drawStall(ctx, trying ?? save.wearing, hanging ?? save.charms, true);
    };
    const all = () => { trying = hanging = null; paintTop(); paintView(); tiles.forEach((t) => t.refresh()); };

    const choose = (to: Spot | 'charms') => {
      spot = to;
      trying = hanging = null;
      const shown = { now: null as Tile | null };
      const entries = [...SPOTS.map((s) => [s.id, s.name] as const), ['charms', 'Charms'] as const];
      spots.replaceChildren(...entries.map(([id, label]) => h('button', { class: `spot${id === spot ? ' on' : ''}`, 'aria-pressed': String(id === spot), onclick: () => choose(id) }, label)));
      looks.className = `looks ${spot === 'charms' ? 'charms' : ''}`;
      if (spot === 'charms') {
        perk.textContent = `Gifts from customers who reach five stars. Each one: tips +1%. Up to ${BALANCE.charmsShown} hang at once.`;
        tiles = Object.keys(GIFTS).map((id) => {
          const have = save.gifts.includes(id);
          return tile(shown, on, all, {
            show: () => {
              hanging = have && !save.charms.includes(id) && save.charms.length < BALANCE.charmsShown ? [...save.charms, id] : null;
              paintView();
              name.replaceChildren(h('p', {}, have ? `${GIFTS[id]}, from ${customer(id).name}` : `Someone still has to reach five stars: ${id in save.stars ? customer(id).name : 'a customer you haven’t met'}`));
            },
            act: () => (!have ? null : toggleCharm(save, id) ? 'changed' : 'denied'),
            paint: () => ({
              state: have ? (save.charms.includes(id) ? 'worn' : 'mine') : 'missing', label: have ? `${GIFTS[id]}${save.charms.includes(id) ? ', on show' : ''}` : 'Not yet given',
              inside: [have ? charmPicture(id, 40) : picture('lock', 26)],
            }),
          });
        });
      } else {
        const place = SPOTS.find((s) => s.id === spot)!;
        const here = place.id;
        perk.textContent = place.perk;
        tiles = [null, ...DECOR.filter((d) => d.spot === here).map((d) => d.id)].map((id) => {
          const d = id ? decor(id)! : null;
          const small = here === 'buddy';
          return tile(shown, on, all, {
            show: () => {
              trying = { ...save.wearing, [here]: id ?? undefined };
              paintView();
              name.replaceChildren(h('p', {}, d ? d.name : place.none, d && !save.decor.includes(d.id) && d.price === undefined ? `: ${howToWin(d)}` : ''));
            },
            act: () => {
              if (d && !save.decor.includes(d.id)) return buyDecor(save, d.id) ? 'bought' : 'denied';
              if ((save.wearing[here] ?? null) === id) return null;
              wear(save, here, id);
              return 'changed';
            },
            paint: () => {
              const mine = !d || save.decor.includes(d.id);
              const worn = (save.wearing[here] ?? null) === id;
              const state = worn ? 'worn' : mine ? 'mine' : d.price === undefined ? 'missing' : save.money < d.price ? 'short' : 'can';
              const tag = worn ? price(picture('check', 28)) : mine ? null : d.price === undefined ? price(picture(d.page ? 'book' : d.story ? 'news' : 'paw', 30)) : price(`$${d.price}`);
              const cost = mine ? '' : d.price === undefined ? howToWin(d) : money(d.price);
              return {
                state, label: `${d ? d.name : place.none}. ${worn ? 'On show' : mine ? 'Yours' : cost}`,
                inside: [here === 'buddy' && !id ? symbol('close', 40) : decorPicture(here, id, small ? 62 : 128, small ? 62 : 66), ...(tag ? [tag] : [])],
              };
            },
          });
        });
      }
      looks.classList.toggle('small', spot === 'buddy');
      looks.classList.toggle('five', spot !== 'buddy' && spot !== 'charms' && tiles.length > 4);
      name.replaceChildren(h('p', {}, 'Point at one to try it on. Yours can be swapped for free.'));
      looks.replaceChildren(...tiles.map((t) => t.el));
      looks.onpointerleave = () => { if (finger) return; trying = hanging = null; paintView(); };
      all();
    };
    body.replaceChildren(h('div', { class: 'stall-tab' }, spots, h('div', { class: 'left' }, view, name), h('div', { class: 'right' }, perk, looks)));
    choose('awning');
    return all;
  };

  const TABS: [ShopTab, string, PictureId, () => () => void, boolean][] = [
    ['kitchen', 'Kitchen', 'fry', kitchen, true],
    ['decorate', 'Decorate', 'decorate', decorate, save.day >= opens.decorate],
    ['tonight', 'Tonight', 'tonight', tonight, save.day >= opens.tonight],
    ['specials', 'Specials', 'specials', specials, save.upgrades.includes('specials')],
  ];
  const nav = h('nav', { class: 'tabs', 'aria-label': 'Shop' });
  const buttons = TABS.map(([id, label, pic, fill, open]) => {
    const btn = h('button', { class: `tab ${id}`, hidden: !open, onclick: () => go(btn, fill) }, picture(pic, 38), h('span', {}, label), id === 'tonight' && (fest || twist || star) && h('span', { class: 'badge' }, '!'));
    return btn;
  });
  /** The Specials tab appears as soon as the board is bought. */
  const paintTabs = () => {
    buttons[3].hidden = !save.upgrades.includes('specials');
    nav.classList.toggle('alone', buttons.filter((b) => !b.hidden).length < 2);
  };
  const go = (btn: HTMLButtonElement, fill: () => () => void) => {
    for (const b of buttons) { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); }
    fill()();
  };
  nav.append(...buttons);
  paintTabs();

  const ask = h('button', { class: 'ask', onclick: () => guide(true), 'aria-label': 'What is in the shop?', title: 'What is in the shop? (press ? or H)' }, '?');
  let shown: HTMLElement | null = null;
  let showing: 'guide' | 'book' | null = null;
  let touring: HTMLElement | null = null;
  /** Only one of the two can be open at a time. */
  const over = (what: 'guide' | 'book') => (open = showing !== what) => {
    if (open === (showing === what)) return;
    if (open && shown) return;
    showing = open ? what : null;
    shop.inert = open;
    if (touring) touring.hidden = open;
    if (open) {
      const close = () => (what === 'guide' ? guide : book)(false);
      screen.append(shown = what === 'guide' ? shopGuide(save, close) : bookScreen(save, close, on.book, 'Back to the shop'));
      shown.querySelector('button')!.focus({ preventScroll: true });
    } else {
      shown!.remove();
      shown = null;
      if (what === 'book') paintAlbum();
      (what === 'guide' ? ask : album).focus({ preventScroll: true });
    }
  };
  const guide = over('guide');
  const book = over('book');
  const album = h('button', { class: 'album', onclick: () => book(true), 'aria-label': 'Stamp book', title: 'Stamp book (press B)' }, picture('book', 40));
  /** Marked for as long as there is something in it to look at. */
  const paintAlbum = () => { album.querySelector('.new')?.remove(); if (save.book.fresh.length) album.append(newMark()); };
  paintAlbum();
  // How far along the shop is, a notch for each state it has still to reach.
  const fixing = h('span', { class: 'fixing', role: 'img' });
  const paintFixing = () => {
    const stage = stageOf(save), { part, left } = toNext(save);
    fixing.replaceChildren(...STAGES.slice(1).map((_, i) => h('i', { class: i < stage ? 'full' : '' }, h('b', { style: `width:${i < stage ? 100 : i === stage ? part * 100 : 0}%` }))));
    const say = left ? `${STAGES[stage].name}. ${left} more for ${STAGES[stage + 1].name}` : STAGES[stage].name;
    fixing.setAttribute('aria-label', `The shop: ${say}`); fixing.title = say;
  };
  const till = h('span', { class: 'till' }, picture('coin', 40), cash);
  const start = h('button', { class: 'main', onclick: on.open, 'aria-label': `Open for day ${save.day}${fest ? `, ${fest.name}` : ''}` }, symbol('play', 30), `Day ${save.day}`, fest && picture(fest.id, 34));
  // What to expect, on every tab, so that anything bought for one night can be bought for a reason.
  const line = fest ? fest.name : twist ? twist.name : star ? star.who.name : news ? news.name : 'A normal night';
  const gain = fest ? 'Festival' : twist ? twist.gain : star ? (star.fresh ? 'New closer' : 'Back with a topping') : news ? 'New tomorrow' : 'No surprises';
  const tomorrow = save.day >= opens.tonight && h('button', { class: `tomorrow${fest ? ' fest' : twist ? ' twist' : star ? ' star' : ''}`, title: fest?.text ?? twist?.text ?? starText ?? news?.text ?? 'Nothing out of the ordinary.', 'aria-label': `Tomorrow: ${line}. ${gain}`, onclick: () => go(buttons[2], tonight) },
    star && !fest && !twist ? portrait(star.who.look) : news && !fest && !twist ? h('img', { src: iconUrl(news.icon), alt: '', width: 42, height: 42 }) : picture(fest?.id ?? twist?.id ?? 'tonight', 42),
    h('span', {}, h('small', {}, 'Tomorrow'), h('b', {}, line), h('em', {}, craving ? item(craving).name : news && (fest || twist) ? `New: ${news.name}` : gain)));
  const shop = h('div', { class: 'sheet wide shop-sheet' },
    h('div', { class: 'shop-top' }, h('h2', {}, 'Shop', fixing), nav, till, album, ask),
    body,
    h('div', { class: 'row' },
      start,
      tomorrow,
      crowd,
      on.alley && h('button', { class: 'alley', onclick: on.alley, 'aria-label': 'Visit the cats', title: 'Visit the cats' }, picture('paw', 44), !isFed(save) && h('span', { class: 'badge' }, '!'))));
  const screen = h('section', { class: 'screen dim' }, h('button', { class: 'icon leave', onclick: on.quit, 'aria-label': 'Main menu', title: 'Main menu' }, symbol('exit', 30)), shop);
  go(buttons[0], kitchen);
  paintTop();
  const tour = () => {
    const parts = { till: [till], tools: [body], open: [start, crowd] };
    const stops = (Object.keys(SHOP_TOUR) as (keyof typeof SHOP_TOUR)[]).map((place) => ({ place, ...SHOP_TOUR[place], parts: () => parts[place].map((p) => p.getBoundingClientRect()) }));
    touring = lightTour(screen, stops, () => {
      touring = null;
      on.toured();
      start.focus({ preventScroll: true });
    });
  };
  return { el: screen, guide, book, tour };
}
