import { BALANCE } from '../data/balance';
import type { Save } from '../logic/save';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h } from './h';

interface Part { pictures: PictureId[]; name: string; lasts: string; text: string; opens?: number; recipe?: boolean }

const { opens, boosts, perks, cats } = BALANCE;

/** What each part of the shop is for. `opens` is the first day it is there for, and `recipe` that it waits for one. */
const PARTS: Part[] = [
  { pictures: ['fry'], name: 'Kitchen', lasts: 'Yours to keep', text: 'Tools that make the job easier.' },
  { pictures: ['decorate'], name: 'Decorate', lasts: 'Yours to keep', opens: opens.decorate, text: 'New looks. Each one you own adds a small bonus.' },
  { pictures: ['tonight'], name: 'Tonight', lasts: 'One night', opens: opens.tonight, text: `Boosts for the next day, up to ${boosts.most}.` },
  { pictures: ['gift'], name: 'Charms', lasts: 'Free gifts', opens: opens.decorate, text: `From five-star customers. Each adds ${Math.round(perks.gift * 100)}% to tips.` },
  { pictures: ['paw'], name: 'The alley', lasts: 'Every evening', opens: cats.day + 1, text: 'Feed the cats and they bring you presents.' },
  { pictures: ['specials'], name: 'Specials', lasts: 'Change it nightly', recipe: true, text: 'Put a customer’s recipe on the board for a bonus.' },
  { pictures: ['book'], name: 'Stamp book', lasts: 'Press B', text: 'Fill a page with stamps to win a decoration.' },
  { pictures: ['person', 'crown', 'pen'], name: 'Who is coming', lasts: 'Next day', text: 'A crown is a closer and a pen is a critic. Either comes last and wants exact frying.' },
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
