import { BALANCE } from '../data/balance';
import { BOOSTS } from '../data/boosts';
import type { BoostId } from '../data/boosts';
import { customer } from '../data/customers';
import { DECOR, decor, SPOTS } from '../data/decor';
import type { Spot, StallLook } from '../data/decor';
import { FESTIVALS, festivalOn } from '../data/festivals';
import { GIFTS } from '../data/gifts';
import { UPGRADES } from '../data/upgrades';
import { boostState, buy, buyBoost, buyDecor, toggleCharm, wear } from '../logic/progress';
import type { Save } from '../logic/save';
import { crowdFor } from '../logic/shift';
import { drawBuddy, FRONT } from '../render/decor';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { drawStall } from '../render/scene';
import { h, money } from './h';
import { charmPicture } from './screens';
import { shopGuide } from './shopguide';
import { shopTour } from './shoptour';

export type ShopTab = 'kitchen' | 'decorate' | 'tonight';

export interface ShopActions {
  /** Something was paid for, and something was refused. */
  bought(): void;
  denied(): void;
  /** A free change, such as swapping a decoration. */
  changed(): void;
  open(): void;
  /** The tour was finished or skipped. */
  toured(): void;
  /** Set while tonight's minigame has not been played. */
  play: { picture: PictureId; name: string; start(): void } | null;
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

const price = (...inside: (Node | string)[]) => h('span', { class: 'price' }, ...inside);

function sketch(w: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = h('canvas', { width: w * 2, height: height * 2, style: `width:${w}px;height:${height}px`, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  draw(ctx);
  return canvas;
}

/** The part of the stall each spot's tiles show, as x, y and width. */
const CROPS: Record<Exclude<Spot, 'buddy'>, [number, number, number]> = {
  awning: [120, 97, 190], lights: [108, 100, 160], counter: [560, 474, 190], sign: [286, 112, 438],
};
function decorPicture(spot: Spot, id: string | null, w: number, height: number): HTMLElement {
  return sketch(w, height, (ctx) => {
    if (spot === 'buddy') {
      if (id) drawBuddy(ctx, id, w / 2, height - 5, (height - 8) / 128);
      return;
    }
    const [x, y, wide] = CROPS[spot];
    ctx.scale(w / wide, w / wide);
    ctx.translate(-x, -y);
    drawStall(ctx, id ? { [spot]: id } : {}, []);
  });
}

/** `guide` opens the explanation of the shop, or closes it. `tour` starts the first evening's tour, once the shop is on screen. */
export function shopScreen(save: Save, on: ShopActions): { el: HTMLElement; guide(open?: boolean): void; tour(): void } {
  const cash = h('strong', { class: 'cash' });
  const crowd = h('span', { class: 'crowd', role: 'img' });
  const body = h('div', { class: 'shop-body' });
  const { opens } = BALANCE;
  const night = festivalOn(save.day);
  const fest = FESTIVALS.find((f) => f.id === night);

  const paintTop = () => {
    cash.textContent = money(save.money);
    const { people, closer, critic } = crowdFor(save);
    crowd.setAttribute('aria-label', `${people} customers tonight${critic ? ', one a critic' : ''}${closer ? ', the last one a closer' : ''}`);
    crowd.replaceChildren(...Array.from({ length: people }, (_, i) => {
      const last = closer && i === people - 1;
      const star = critic && i === (closer ? people - 2 : people - 1);
      return h('i', { class: last || star ? 'closer' : '' }, last && picture('crown', 24), star && picture('pen', 24), picture('person', 38));
    }));
  };

  // Each tab fills the body and returns how to repaint it.
  const kitchen = (): (() => void) => {
    const shown = { now: null as Tile | null };
    const strip = h('div', { class: 'strip', 'aria-live': 'polite' }, h('p', {}, 'Pick something to see what it does.'));
    const all = () => { paintTop(); tiles.forEach((t) => t.refresh()); };
    const tiles = UPGRADES.map((u) => tile(shown, on, all, {
      show: () => strip.replaceChildren(picture(u.id, 60), h('div', {}, h('h3', {}, u.name), h('p', {}, u.text))),
      act: () => (save.upgrades.includes(u.id) ? null : buy(save, u.id) ? 'bought' : 'denied'),
      paint: () => {
        const state = save.upgrades.includes(u.id) ? 'owned' : u.needs && !save.upgrades.includes(u.needs) ? 'locked' : save.money < u.price ? 'short' : 'can';
        const status = { owned: 'owned', locked: 'needs the third fryer', short: `${money(u.price)}, not enough money`, can: `buy for ${money(u.price)}` }[state];
        return {
          state, label: `${u.name}. ${u.text} ${status}`,
          inside: [picture(u.id, 92), state === 'owned' ? price(picture('check', 32)) : state === 'locked' ? price(picture('lock', 26), `$${u.price}`) : price(`$${u.price}`)],
        };
      },
    }));
    body.replaceChildren(h('div', { class: 'shop' }, ...tiles.map((t) => t.el)), strip);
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
          inside: [picture(b.id, 84), s === 'active' ? price(picture('check', 32)) : price(`$${b.price}`)],
        };
      },
    }));
    const { every } = BALANCE.festival;
    const next = (Math.floor(save.day / every) + 1) * every;
    const coming = FESTIVALS.find((f) => f.id === festivalOn(next))!;
    body.replaceChildren(h('div', { class: 'tonight-tab' },
      fest
        ? h('div', { class: 'poster fest' }, picture(fest.id, 150), h('h3', {}, fest.name), h('p', {}, fest.text))
        : h('div', { class: 'poster' }, picture('tonight', 110), h('h3', {}, 'A normal night'),
          h('p', { class: 'next-fest', 'aria-label': `${coming.name} on day ${next}` }, picture(coming.id, 44), `Day ${next}`)),
      h('div', { class: 'shop three' }, ...tiles.map((t) => t.el))), strip);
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
      drawStall(ctx, trying ?? save.wearing, hanging ?? save.charms);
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
              name.replaceChildren(h('p', {}, d ? d.name : place.none, d && !save.decor.includes(d.id) && d.price === undefined ? ': win it in the claw machine' : ''));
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
              const tag = worn ? price(picture('check', 28)) : mine ? null : d.price === undefined ? price(picture('claw', 30)) : price(`$${d.price}`);
              const cost = mine ? '' : d.price === undefined ? 'win it in the claw machine' : money(d.price);
              return {
                state, label: `${d ? d.name : place.none}. ${worn ? 'On show' : mine ? 'Yours' : cost}`,
                inside: [here === 'buddy' && !id ? symbol('close', 40) : decorPicture(here, id, small ? 62 : 150, small ? 62 : 72), ...(tag ? [tag] : [])],
              };
            },
          });
        });
      }
      looks.classList.toggle('small', spot === 'buddy');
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
  ];
  const ready = TABS.filter(([, , , , open]) => open);
  const nav = h('nav', { class: 'tabs', 'aria-label': 'Shop' });
  const buttons = ready.map(([id, label, pic, fill]) => {
    const btn = h('button', { class: `tab ${id}`, onclick: () => go(btn, fill) }, picture(pic, 38), h('span', {}, label), id === 'tonight' && night && h('span', { class: 'badge' }, '!'));
    return btn;
  });
  const go = (btn: HTMLButtonElement, fill: () => () => void) => {
    for (const b of buttons) { b.classList.toggle('on', b === btn); b.setAttribute('aria-pressed', String(b === btn)); }
    fill()();
  };
  if (ready.length > 1) nav.append(...buttons);

  const ask = h('button', { class: 'ask', onclick: () => guide(true), 'aria-label': 'What is in the shop?', title: 'What is in the shop? (press ? or H)' }, '?');
  let shown: HTMLElement | null = null;
  let touring: HTMLElement | null = null;
  const guide = (open = !shown) => {
    if (open === !!shown) return;
    shop.inert = open;
    if (touring) touring.hidden = open;
    if (open) {
      screen.append(shown = shopGuide(save, () => guide(false)));
      shown.querySelector('button')!.focus({ preventScroll: true });
    } else {
      shown!.remove();
      shown = null;
      ask.focus({ preventScroll: true });
    }
  };
  const till = h('span', { class: 'till' }, picture('coin', 40), cash);
  const start = h('button', { class: 'main', onclick: on.open, 'aria-label': `Open for day ${save.day}${fest ? `, ${fest.name}` : ''}` }, symbol('play', 30), `Day ${save.day}`, fest && picture(fest.id, 34));
  const shop = h('div', { class: 'sheet wide shop-sheet' },
    h('div', { class: 'shop-top' }, h('h2', {}, 'Shop'), nav, till, ask),
    body,
    h('div', { class: 'row' },
      start,
      crowd,
      on.play && h('button', { class: 'game', onclick: on.play.start, 'aria-label': `Play ${on.play.name}`, title: `Play ${on.play.name}` }, picture(on.play.picture, 44), symbol('play', 22))));
  const screen = h('section', { class: 'screen dim' }, shop);
  go(buttons[0], ready[0][3]);
  paintTop();
  const tour = () => {
    touring = shopTour(screen, { till: [till], tools: [body], open: [start, crowd] }, () => {
      touring = null;
      on.toured();
      start.focus({ preventScroll: true });
    });
  };
  return { el: screen, guide, tour };
}
