import { BALANCE } from '../data/balance';
import type { Save } from '../logic/save';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h } from './h';

interface Part { pictures: PictureId[]; name: string; lasts: string; text: string; opens?: number; recipe?: boolean }

const { opens, boosts, perks } = BALANCE;

/** What each part of the shop is for. `opens` is the first day it is there for, and `recipe` that it waits for one. */
const PARTS: Part[] = [
  { pictures: ['fry'], name: 'Kitchen', lasts: 'Yours to keep', text: 'Tools that make cooking and serving easier, like more fryers and better bottles. Start here.' },
  { pictures: ['decorate'], name: 'Decorate', lasts: 'Yours to keep', opens: opens.decorate, text: 'New looks for your stall. Each one you own adds a small bonus, even when it isn’t on show, so wear what you like.' },
  { pictures: ['tonight'], name: 'Tonight', lasts: 'One night', opens: opens.tonight, text: `Cheap boosts for the next day only, up to ${boosts.most} at once. The poster says what the night will be like.` },
  { pictures: ['gift'], name: 'Charms', lasts: 'Free gifts', opens: opens.decorate, text: `Customers give you one when they reach five stars. Each adds ${Math.round(perks.gift * 100)}% to tips. They are under Decorate.` },
  { pictures: ['claw'], name: 'Minigame', lasts: 'Free, once a night', opens: opens.minigame, text: 'A different game each night, for rank points, money, a boost or a plushie. If you skipped it, its button is at the bottom right.' },
  { pictures: ['specials'], name: 'Specials', lasts: 'Change it nightly', recipe: true, text: 'Five-star customers share recipes. Put one on the board and customers order it, each with its own bonus.' },
  { pictures: ['book'], name: 'Stamp book', lasts: 'Press B', text: 'Everyone and everything you have met. Fill a page with stamps to win a decoration that money can’t buy.' },
  { pictures: ['person', 'crown', 'pen'], name: 'Who is coming', lasts: 'Next day', text: 'The faces beside the Day button are your customers. A crown is a closer, and a pen is a critic. Both want exact frying.' },
];

/** The ? in the shop: what each section is for, and what the colours on the price tags mean. */
export function shopGuide(save: Save, close: () => void): HTMLElement {
  const tag = (kind: string, inside: (Node | string)[], meaning: string) =>
    h('li', {}, h('span', { class: `tile ${kind}` }, h('span', { class: 'price' }, ...inside)), meaning);
  return h('section', { class: 'screen dim guide', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'What is in the shop' }, h('div', { class: 'sheet wide' },
    h('div', { class: 'shop-top' }, h('h2', {}, 'What is in the shop'),
      h('button', { class: 'icon', onclick: close, 'aria-label': 'Back to the shop', title: 'Back to the shop (Esc)' }, symbol('close', 30))),
    h('ul', { class: 'guide-parts' }, ...PARTS.map((p) => {
      const later = p.recipe ? !save.recipes.length : p.opens && save.day < p.opens;
      return h('li', { class: later ? 'later' : '' },
        h('div', {}, ...p.pictures.map((id) => picture(id, p.pictures.length > 1 ? 36 : 60)), h('b', {}, later ? (p.recipe ? 'Later on' : `From day ${p.opens}`) : p.lasts)),
        h('h3', {}, p.name), h('p', {}, p.text));
    })),
    h('ul', { class: 'guide-tags', 'aria-label': 'Price tags' },
      tag('can', ['$8'], 'You can buy it'), tag('short', ['$60'], 'Not enough money'), tag('locked', [picture('lock', 26)], 'Locked for now'), tag('owned', [picture('check', 32)], 'Yours'))));
}
