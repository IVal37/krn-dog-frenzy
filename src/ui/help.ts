import { BALANCE } from '../data/balance';
import { HELP } from '../data/lessons';
import type { HelpTab } from '../data/lessons';
import { picture, symbol } from '../render/icons';
import { h } from './h';
import { moving } from './motion';

const TABS: [HelpTab, string][] = [['order', 'Order'], ['prep', 'Build'], ['fry', 'Fry'], ['finish', 'Finish'], ['drinks', 'Drinks'], ['scoring', 'Scoring']];

function scoring(): HTMLElement {
  const { weights: w, penalty: p, speed: s, stars } = BALANCE;
  const row = (name: string, share: number, note: string) => h('li', {},
    h('strong', {}, name), h('i', {}, h('b', { style: `width:${share * 200}%` })), h('em', {}, `${Math.round(share * 100)}%`), h('p', {}, note));
  return h('div', { class: 'help-score' },
    h('ul', {},
      row('Spread', w.spread, 'No gaps, no blobs.'),
      row('Frying', w.fry, 'Both sides in the green.'),
      row('Speed', w.speed, `Take the order in ${s.take.full} seconds, serve in ${s.fulfil.full}.`)),
    h('div', {},
      h('h3', {}, 'Points off'),
      h('dl', {}, ...([['Wrong item', p.wrong], ['Missing item', p.missing], ['Extra item', p.extra], ['Out of order', p.order]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, `−${v}`)))),
      h('h3', {}, 'Rewards'),
      h('p', {}, `${stars.gainAt} or more earns a star. Below ${stars.loseBelow} loses one. ${stars.max} stars makes a regular, who tips more.`)));
}

/** Everything the tutorial teaches, one tab per station, mostly in moving pictures. `drinks` is whether that one has opened. */
export function helpScreen(open: HelpTab, drinks: boolean, close: () => void): HTMLElement {
  const body = h('div', { class: 'help-body' });
  const tabs = TABS.filter(([id]) => drinks || id !== 'drinks').map(([id, name]) => ({ id, btn: h('button', { class: `tab ${id}`, onclick: () => show(id) }, picture(id === 'scoring' ? 'star' : id, 38), h('span', {}, name)) }));

  const show = (id: HelpTab) => {
    for (const t of tabs) {
      t.btn.classList.toggle('on', t.id === id);
      t.btn.setAttribute('aria-pressed', String(t.id === id));
    }
    if (id === 'scoring') { body.replaceChildren(scoring()); return; }
    const { cards } = HELP[id];
    body.replaceChildren(h('ul', { class: `help-cards${cards.length > 4 ? ' six' : ''}` }, ...cards.map((c) => h('li', {}, moving(c.picture), h('h3', {}, c.title), c.text && h('p', {}, c.text)))));
  };
  show(open);

  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet wide help' },
    h('div', { class: 'help-top' }, h('h2', {}, 'How to play')),
    h('nav', { class: 'tabs', 'aria-label': 'Help topics' }, ...tabs.map((t) => t.btn)),
    body,
    h('button', { class: 'main icon', onclick: close, 'aria-label': 'Back to cooking', title: 'Back to cooking (Esc)' }, symbol('play', 30))));
}
