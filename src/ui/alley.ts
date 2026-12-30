import { Found } from '../alley/found';
import type { Beat } from '../alley/found';
import { BALANCE } from '../data/balance';
import { boost } from '../data/boosts';
import { cat, CAUGHT, FOUND, HELPS, JOINS, NEONS, OWN_NAME, STEPS_UP, THINGS } from '../data/cats';
import type { CatId, NeonId, ThingId } from '../data/cats';
import { decor } from '../data/decor';
import type { TourStop } from './shoptour';
import { canTreat, cleanName, heartsOf, helpOf, isFed, LONGEST_NAME, mealFor, neonDue, nextCat, nextStep } from '../logic/cats';
import type { Present, Resident } from '../logic/cats';
import type { Save } from '../logic/save';
import { drawThing } from '../render/alley';
import { drawRepair } from '../render/backalley';
import { drawCatFace } from '../render/cats';
import type { Face } from '../render/cats';
import { drawBuddy } from '../render/decor';
import { picture, symbol } from '../render/icons';
import { h, money } from './h';
import { dogPicture, sketch } from './pictures';
import { GUIDED } from '../data/lessons';

const face = (id: CatId, size: number, look: Face = 'calm') => sketch(size, size, (ctx) => drawCatFace(ctx, id, size / 2, size * 0.6, size / 97, look));

/** Three names to pick from, and room to type another. */
function names(id: CatId, pick: (name: string) => void): HTMLElement {
  const own = h('input', { type: 'text', maxlength: LONGEST_NAME, placeholder: OWN_NAME, 'aria-label': OWN_NAME, autocomplete: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done',
    oninput: () => { ok.disabled = !cleanName(own.value); } });
  const ok = h('button', { class: 'main icon', disabled: true, 'aria-label': 'Use this name', title: 'Use this name' }, picture('check', 30));
  return h('div', { class: 'names' }, ...cat(id).names.map((n, i) => h('button', { class: i ? '' : 'main', onclick: () => pick(n) }, n)),
    h('form', { onsubmit: (e) => { e.preventDefault(); const name = cleanName(own.value); if (name) pick(name); } }, own, ok));
}

/** The words and buttons under the scene where the first stray is found. */
export function foundScreen(on: { next(): void; share(): void; later(): void; name(name: string): void }): { el: HTMLElement; at(beat: Beat): void } {
  const el = h('section', { class: 'found', 'aria-live': 'polite' });
  return {
    el,
    at(beat) {
      const buttons: Record<Beat, () => HTMLElement[]> = {
        noise: () => [h('button', { class: 'main icon', onclick: on.next, 'aria-label': 'Next', title: 'Next' }, symbol('arrow', 36))],
        eyes: () => buttons.noise(), ate: () => buttons.noise(), eats: () => [],
        seen: () => [h('button', { class: 'main', onclick: on.share }, dogPicture(GUIDED.ticket, 96, 38), FOUND.share), h('button', { class: 'ghost', onclick: on.later }, FOUND.later)],
        name: () => [names('ginger', on.name)],
      };
      el.className = `found ${beat}`;
      el.replaceChildren(h('p', {}, Found.caption(beat)), ...buttons[beat]());
      el.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true });
    },
  };
}

const pips = (n: number) => h('i', { class: 'pips' }, ...Array.from({ length: STEPS_UP }, (_, i) => h('b', { class: i < n ? 'on' : '' })));
/** Everything drawn to fit a tile: the size and the place that each step of it needs. */
const FIT: Record<ThingId, [scale: number, x: number, foot: number][]> = {
  bowl: [[1, 60, 64], [1.15, 62, 64], [1.05, 62, 66], [0.95, 62, 70], [0.68, 58, 72], [0.68, 62, 72]],
  bed: [[0.6, 62, 66], [0.62, 62, 68], [0.66, 62, 66], [0.6, 62, 74], [0.6, 62, 74], [0.6, 62, 76]],
  toy: [[1, 62, 60], [0.95, 44, 66], [0.62, 60, 76], [0.42, 62, 78], [0.54, 52, 78], [0.5, 62, 78]],
  light: [[1, 62, 40], [0.92, 170, 54], [0.38, 62, 42], [0.4, 60, 36], [0.44, 62, 36], [0.36, 56, 40]],
};
const thingPicture = (id: ThingId, step: number) => sketch(124, 82, (ctx) => { const [s, x, foot] = FIT[id][step]; drawThing(ctx, id, step, x, foot, s); });

export interface CornerActions { feed(): void; treat(id: CatId): void; improve(id: ThingId): void; mend(id: NeonId): void; next(): void; mute(): void }

/** Beside the alley: what there is to spend, who lives there, and what could be nicer for them. */
export function cornerScreen(save: Save, muted: () => boolean, on: CornerActions): { el: HTMLElement; refresh(): void; tour: TourStop[]; neon: TourStop[] } {
  const purse = h('div', { class: 'purse' });
  const cats = h('ul', { class: 'cats', 'aria-label': 'Your cats' });
  const things = h('div', { class: 'things' });
  const foot = h('div', { class: 'row' });
  const quiet = h('button', { class: 'icon hush', onclick: () => { on.mute(); refresh(); } });

  const row = (c: Resident) => {
    const { help } = cat(c.id);
    const hearts = heartsOf(c.love);
    // The masked one pays in coins.
    const more = help === 'coins' ? `+$${hearts}` : `+${Math.round(helpOf(c) * 100)}%`;
    const had = c.treated === save.day;
    return h('li', { class: 'cat' }, face(c.id, 56, had ? 'happy' : 'calm'),
      h('div', {}, h('b', { class: c.name.length > 8 ? 'long' : '', title: c.name }, c.name),
        h('span', { class: 'love', role: 'img', 'aria-label': `${hearts} of 5 hearts` }, ...BALANCE.cats.hearts.map((_, i) => picture('heart', 18, i < hearts ? '' : 'off')))),
      h('span', { class: 'help', title: `${HELPS[help].name}: ${help === 'coins' ? '$1' : '1%'} for each heart`, 'aria-label': `${HELPS[help].name}, ${more}` }, picture(HELPS[help].picture, 24), more),
      h('button', { class: `treat ${had ? 'had' : canTreat(save, c.id) ? 'can' : 'short'}`, disabled: had, onclick: () => on.treat(c.id), 'aria-label': `Give ${c.name} a treat for ${money(BALANCE.cats.treat)}`, title: had ? `${c.name} has had a treat tonight` : 'A treat, once a night' },
        picture('treat', 32), had ? picture('check', 20) : `$${BALANCE.cats.treat}`));
  };
  const refresh = () => {
    purse.replaceChildren(h('span', {}, picture('coin', 34), money(save.money)), h('span', { title: 'Good nights earn you fish' }, picture('fish', 36), String(save.cats.fish)));
    const next = nextCat(save);
    const now = THINGS.length - (next?.wants.length ?? 0);
    cats.replaceChildren(...save.cats.home.map(row), ...(next ? [h('li', { class: 'cat coming', 'aria-label': `Another cat comes once all four things have been improved: ${now} of ${THINGS.length}` },
      face(next.id, 56), h('div', { class: 'to-come' }, h('div', { class: 'meter' }, h('b', { style: `width:${Math.min(100, (now / THINGS.length) * 100)}%` })), pawRow(now, THINGS.length)))] : []));
    cats.classList.toggle('five', cats.children.length > 4);
    things.replaceChildren(...THINGS.map(({ id, steps }) => {
      const step = nextStep(save, id);
      const has = save.cats.things[id];
      const state = !step ? 'owned' : save.money < step.price ? 'short' : 'can';
      const now = steps[has]; const name = step?.name ?? (typeof now === 'string' ? now : now.name);
      return h('button', { class: `tile ${state}`, onclick: () => { if (step) on.improve(id); }, title: name, 'aria-label': step ? `${name}, ${money(step.price)}` : `${name}. The best there is` },
        thingPicture(id, step ? has + 1 : has), next?.wants.includes(id) && picture('paw', 20, 'wants'), h('span', { class: 'price' }, step ? `$${step.price}` : picture('check', 26)), pips(has));
    }), ...(neonDue(save) ? NEONS : []).map(({ id, name, price }) => {
      const has = save.cats.neon.includes(id);
      return h('button', { class: `tile neon ${has ? 'owned' : save.money < price ? 'short' : 'can'}`, onclick: () => { if (!has) on.mend(id); }, title: name, 'aria-label': has ? `${name}. It works` : `${name}, ${money(price)}` },
        sketch(124, 82, (ctx) => drawRepair(ctx, id, 62, id === 'sign' ? 40 : 38, id === 'sign' ? 0.62 : 0.8)), h('span', { class: 'price' }, has ? picture('check', 26) : `$${price}`));
    }));
    things.classList.toggle('six', neonDue(save));
    const meal = mealFor(save);
    const fed = isFed(save);
    foot.replaceChildren(
      h('button', { class: `feed${fed ? ' fed' : ''}`, disabled: fed, onclick: on.feed, 'aria-label': fed ? 'Everybody has eaten' : 'Feed everybody' },
        ...(fed ? [picture('check', 34)] : [...(meal.fish ? [picture('fish', 38), `×${meal.fish}`] : []), ...(meal.money ? [h('em', {}, `${meal.fish ? '+ ' : ''}$${meal.money}`)] : [])]),
        picture(fed ? 'gift' : 'paw', 34)),
      h('button', { class: `icon next${fed ? ' main' : ''}`, onclick: on.next, 'aria-label': 'Go to the shop', title: 'Go to the shop' }, symbol('arrow', 40)));
    quiet.replaceChildren(symbol(muted() ? 'muted' : 'sound', 30));
    quiet.setAttribute('aria-label', muted() ? 'Sound on (M)' : 'Mute (M)');
  };
  refresh();
  const panel = h('aside', { class: 'corner-side' }, purse, cats, things, foot);
  const spot = (el: HTMLElement) => () => [el.getBoundingClientRect()];
  return {
    el: h('section', { class: 'corner' }, quiet, panel), refresh,
    neon: [{ place: 'corner', title: 'The old neon', text: 'Get it working again and the alley comes alive.', pictures: ['neon'], next: 'Got it', parts: () => [...things.querySelectorAll('.neon')].map((el) => el.getBoundingClientRect()) }],
    tour: [
      { place: 'corner', title: 'Feed them', text: 'They bring you a present tomorrow.', pictures: ['feed'], next: 'Next', parts: spot(foot) },
      { place: 'corner', title: 'Make it comfy', text: 'Upgrade all four and another cat moves in.', pictures: ['comfy'], next: 'Got it', parts: spot(things) },
    ],
  };
}
const pawRow = (now: number, most: number) => h('span', { class: 'paws' }, picture('paw', 20), `${now}/${most}`);

/** What the cats have brought. */
export function presentCard(got: Present, from: string, close: () => void): HTMLElement {
  const [pic, name, text] = got.kind === 'coins' ? [picture('coin', 110), `+$${got.money}`, 'Found under the stalls.']
    : got.kind === 'boost' ? [picture(got.id, 110), boost(got.id).name, `Free for tomorrow. ${boost(got.id).text}`]
    : [sketch(130, 120, (ctx) => drawBuddy(ctx, got.id, 65, 114, 0.88)), decor(got.id)!.name, 'It can sit on your counter. Look under Decorate.'];
  return h('div', { class: 'brought', role: 'dialog', 'aria-label': `${from} brought you ${name}` }, h('small', {}, `From ${from}`), pic, h('h3', {}, name), h('p', {}, text),
    h('button', { class: 'main', onclick: close }, 'Thank you!'));
}
/** Another cat has turned up. */
export function joinsCard(id: CatId, pick: (name: string) => void): HTMLElement {
  const { help } = cat(id);
  return h('div', { class: 'brought joins', role: 'dialog', 'aria-label': JOINS }, face(id, 120, 'wide'), h('h3', {}, id === 'bandit' ? CAUGHT : JOINS),
    h('p', { class: 'help' }, picture(HELPS[help].picture, 30), HELPS[help].name), names(id, pick));
}
