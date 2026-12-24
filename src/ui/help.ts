import { BALANCE } from '../data/balance';
import { HELP } from '../data/lessons';
import type { HelpTab, Picture } from '../data/lessons';
import { customer } from '../data/customers';
import { newDog, startLayer } from '../logic/dog';
import { COLS, ROWS } from '../logic/grid';
import { fryZones } from '../logic/scoring';
import type { Dog } from '../logic/dog';
import { AMBER, box, CREAM, ellipse, INK, TEAL, text } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawBasket, drawTank } from '../render/basket';
import { drawPan } from '../render/pan';
import { drawCustomer } from '../render/customer';
import { drawDog } from '../render/dog';
import { newExtra } from '../logic/extras';
import { cupAt, CUP, cupY, drawBay, drawBurner, drawHeat, drawMachine, panAt } from '../render/extras';
import { drawIcon } from '../render/food';
import { drawCue } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { drawFryBar, drawSpreadMap, flashing } from '../stations/common';
import { drawPicture, drawSymbol, picture, symbol } from '../render/icons';
import { h } from './h';

const PW = 222;
const PH = 150;
const TABS: [HelpTab, string][] = [['order', 'Order'], ['prep', 'Prep'], ['fry', 'Fry'], ['finish', 'Finish'], ['extras', 'Extras'], ['scoring', 'Scoring']];

function sample(layers: string[], cooked = 0): Dog {
  const dog = newDog();
  dog.top = 'sausage';
  dog.bottom = 'mozzarella';
  for (const id of layers) startLayer(dog, id)!.fill(1);
  dog.cook = [cooked, cooked];
  if (layers.includes('ketchup')) {
    const pts: number[] = [];
    for (let i = 0; i <= 160; i++) pts.push(-170 + i * 2.1, Math.sin(i * 0.3) * 27);
    dog.drizzles.push({ item: 'ketchup', pts });
  }
  return dog;
}
const GOLDEN = BALANCE.fry.target.golden;
const empty = newDog();
empty.top = 'sausage';
const DOGS = {
  empty, bare: sample([]), battered: sample(['classic']), raw: sample(['classic', 'panko']),
  fried: sample(['classic', 'panko'], GOLDEN), done: sample(['classic', 'panko', 'ketchup'], GOLDEN),
};
/** A map with a gap at one end and a blob at the other. */
const MAP = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS;
  return c < 2 ? 0.25 : c > 9 ? 1.8 : 1;
});

const MILK = { ...newExtra('banana_milk', 8), fill: 0.7 };
const RICE = { ...newExtra('tteokbokki', 12), cook: BALANCE.extras.cook.target + 1.5 };

function ticket(ctx: Ctx, x: number, y: number, rows: [string, string][]): void {
  box(ctx, { x, y, w: 128, h: 12 + rows.length * 34 }, 8, CREAM);
  rows.forEach(([id, label], i) => {
    drawIcon(ctx, id, x + 22, y + 23 + i * 34, 0.6);
    text(ctx, label, x + 44, y + 24 + i * 34, 15, INK, { align: 'left', weight: 700 });
  });
}

const at = (x: number, y: number) => ({ x, y });
const pan = (ctx: Ctx, id: string) => { ctx.save(); ctx.translate(106, 75); ctx.scale(0.42, 0.42); drawPan(ctx, { x: -240, y: -96, w: 480, h: 192 }, id); ctx.restore(); };
const fryer = (ctx: Ctx, x: number, y: number, s: number, up: number) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  drawTank(ctx, { x: -132, y: -50, w: 264, h: 100 }); drawBasket(ctx, { x: -121, y: -40, w: 242, h: 80 }, up);
  ctx.restore();
};
/** Draws the still part of a picture and returns the movement to show on top. */
const PICTURES: Record<Picture, (ctx: Ctx, flash: number) => Cue | null> = {
  take(ctx) {
    drawCustomer(ctx, customer('minji').look, 100, 156, 0.52, 'calm');
    return { kind: 'tap', at: at(118, 84) };
  },
  read(ctx) {
    ticket(ctx, 47, 18, [['sausage', 'Sausage'], ['panko', 'Panko'], ['ketchup', 'Ketchup']]);
    return { kind: 'look', rings: [{ x: 51, y: 58, w: 120, h: 32 }] };
  },
  juggle(ctx) {
    ['#1', '#2', '#3'].forEach((n, i) => {
      box(ctx, { x: 18 + i * 64, y: 28, w: 58, h: 66 }, 7, CREAM, i === 1 ? AMBER : CREAM, 5);
      text(ctx, n, 47 + i * 64, 43, 18, INK, { weight: 700 });
      [['sausage', 'mozzarella'], ['panko', 'ketchup'], ['sugar', 'mustard']].forEach((_, k, rows) => {
        if (k < 2) rows[(i + k) % 3].forEach((id, j) => drawIcon(ctx, id, 34 + i * 64 + j * 26, 62 + k * 20, 0.42));
      });
    });
    return { kind: 'tap', at: at(112, 78) };
  },
  serve(ctx) {
    drawCustomer(ctx, customer('minji').look, 164, 112, 0.4, 'happy');
    ellipse(ctx, 58, 122, 52, 17, '#e9ecfa');
    drawDog(ctx, DOGS.done, 50, 116, 0.2);
    return { kind: 'drag', from: at(56, 112), to: at(160, 62) };
  },
  fill(ctx) {
    drawIcon(ctx, 'mozzarella', 40, 32, 1);
    drawDog(ctx, DOGS.empty, 108, 98, 0.42, 0, true);
    return { kind: 'drag', from: at(42, 34), to: at(146, 94) };
  },
  swirl(ctx) {
    pan(ctx, 'classic');
    drawDog(ctx, DOGS.battered, 104, 75, 0.42);
    return { kind: 'swirl', at: at(106, 72), reach: 66 };
  },
  rub(ctx) {
    pan(ctx, 'panko');
    drawDog(ctx, DOGS.raw, 104, 75, 0.42);
    return { kind: 'rub', at: at(106, 72), reach: 66 };
  },
  map(ctx) {
    ctx.save();
    ctx.translate(PW / 2, 34);
    ctx.scale(0.58, 0.58);
    drawSpreadMap(ctx, MAP, ROWS, 'Batter', 0, 0);
    ctx.restore();
    return null;
  },
  drop(ctx) {
    fryer(ctx, 154, 86, 0.46, 1);
    drawDog(ctx, DOGS.raw, 44, 40, 0.18);
    return { kind: 'drag', from: at(46, 42), to: at(152, 78) };
  },
  bar(ctx, flash) {
    drawFryBar(ctx, 12, 52, 200, 1, GOLDEN, 'golden', true, fryZones(false), { flash });
    return null;
  },
  flip(ctx) {
    fryer(ctx, 111, 76, 0.76, 0);
    drawDog(ctx, DOGS.fried, 96, 76, 0.37);
    return { kind: 'tap', at: at(104, 78) };
  },
  pull(ctx) {
    fryer(ctx, 64, 90, 0.45, 0);
    drawDog(ctx, DOGS.fried, 55, 90, 0.21);
    box(ctx, { x: 134, y: 16, w: 80, h: 112 }, 12, '#23594f', TEAL, 3);
    drawSymbol(ctx, 'arrow', 156, 36, 20, TEAL);
    drawPicture(ctx, 'finish', 190, 36, 0.7);
    return { kind: 'drag', from: at(58, 86), to: at(174, 74) };
  },
  steps(ctx) {
    ticket(ctx, 47, 18, [['sugar', '1. Sugar'], ['ketchup', '2. Ketchup'], ['mustard', '3. Mustard']]);
    return null;
  },
  dust(ctx) {
    pan(ctx, 'sugar');
    drawDog(ctx, DOGS.fried, 104, 75, 0.42);
    return { kind: 'rub', at: at(106, 72), reach: 66 };
  },
  line(ctx) {
    drawDog(ctx, DOGS.done, 104, 68, 0.44);
    return { kind: 'line', from: at(26, 68), to: at(184, 68) };
  },
  shake(ctx) {
    drawDog(ctx, DOGS.done, 104, 68, 0.44);
    return { kind: 'rub', at: at(106, 66), reach: 66 };
  },
  want(ctx) {
    ticket(ctx, 47, 18, [['panko', 'Panko'], ['ketchup', 'Ketchup'], ['banana_milk', 'Banana milk']]);
    return { kind: 'look', rings: [{ x: 51, y: 92, w: 120, h: 32 }] };
  },
  pour(ctx) {
    ctx.save(); ctx.translate(74, 4); ctx.scale(0.53, 0.53);
    drawMachine(ctx, { x: -4, y: -4, w: 148, h: 276 });
    drawBay(ctx, { x: 0, y: 0, w: 140, h: 268 }, 'banana_milk', { name: 'Banana', flow: true, to: 244 - (CUP.floor - cupY(MILK.fill)) * 0.52 });
    cupAt(ctx, MILK, 70, 244, 0.52, { glow: 0.6, pouring: true }); ctx.restore();
    return { kind: 'drag', from: at(112, 112), to: at(196, 124) };
  },
  warm(ctx, flash) {
    drawBurner(ctx, 88, 62, true, false, 0);
    panAt(ctx, RICE, 88, 62, 0.36);
    drawHeat(ctx, { x: 24, y: 124, w: 174, h: 18 }, RICE.cook, flash);
    return { kind: 'drag', from: at(92, 60), to: at(196, 60) };
  },
  together(ctx) {
    drawCustomer(ctx, customer('minji').look, 170, 112, 0.4, 'happy');
    ellipse(ctx, 56, 122, 50, 16, '#e9ecfa');
    drawDog(ctx, DOGS.done, 48, 116, 0.19);
    drawIcon(ctx, 'banana_milk', 104, 108, 0.75);
    return { kind: 'drag', from: at(56, 112), to: at(164, 62) };
  },
};

function scoring(): HTMLElement {
  const { weights: w, penalty: p, speed: s, stars, tips, fry } = BALANCE;
  const row = (name: string, share: number, note: string) => h('li', {},
    h('strong', {}, name), h('i', {}, h('b', { style: `width:${share * 200}%` })), h('em', {}, `${Math.round(share * 100)}%`), h('p', {}, note));
  return h('div', { class: 'help-score' },
    h('ul', {},
      row('Spread', w.spread, 'How evenly each layer covers the dog. No gaps, no blobs.'),
      row('Frying', w.fry, `Both sides in the green window, within ${fry.zones.perfect} seconds. Closers allow only half that.`),
      row('Speed', w.speed, `Full marks for taking an order within ${s.take.full} seconds and serving within ${s.fulfil.full} seconds of that.`)),
    h('div', {},
      h('h3', {}, 'Points off'),
      h('dl', {}, ...([['Wrong item', p.wrong], ['Missing item', p.missing], ['Extra item', p.extra], ['Out of order', p.order]] as const).map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, `−${v}`)))),
      h('h3', {}, 'Rewards'),
      h('p', {}, `Better scores mean bigger tips, up to $${tips.max}. ${stars.gainAt} or more earns a star, and below ${stars.loseBelow} loses one. ${stars.max} stars makes a regular, who tips more and gives you a charm for the stall.`)));
}

/** Everything the tutorial teaches, one tab per station. `extras` is whether that one has opened. `draw` animates the pictures. */
export function helpScreen(open: HelpTab, calm: boolean, extras: boolean, close: () => void): { el: HTMLElement; draw(t: number): void } {
  let pictures: { ctx: Ctx; id: Picture }[] = [];
  let still = false;
  const body = h('div', { class: 'help-body' });
  const tabs = TABS.filter(([id]) => extras || id !== 'extras').map(([id, name]) => ({ id, btn: h('button', { class: `tab ${id}`, onclick: () => show(id) }, picture(id === 'scoring' ? 'star' : id, 38), h('span', {}, name)) }));

  const show = (id: HelpTab) => {
    for (const t of tabs) {
      t.btn.classList.toggle('on', t.id === id);
      t.btn.setAttribute('aria-pressed', String(t.id === id));
    }
    pictures = [];
    still = false;
    if (id === 'scoring') { body.replaceChildren(scoring()); return; }
    const { cards, tip } = HELP[id];
    body.replaceChildren(
      h('ol', { class: 'help-cards' }, ...cards.map((c, i) => {
        const canvas = h('canvas', { width: PW * 2, height: PH * 2, 'aria-hidden': 'true' });
        pictures.push({ ctx: canvas.getContext('2d')!, id: c.picture });
        return h('li', {}, canvas, h('h3', {}, `${i + 1}. ${c.title}`), h('p', {}, c.text));
      })),
      h('p', { class: 'note' }, tip));
  };
  show(open);

  return {
    el: h('section', { class: 'screen dim' }, h('div', { class: 'sheet wide help' },
      h('div', { class: 'help-top' }, h('h2', {}, 'How to play'), h('p', {}, 'The game is paused.')),
      h('nav', { class: 'tabs', 'aria-label': 'Help topics' }, ...tabs.map((t) => t.btn)),
      body,
      h('button', { class: 'main icon', onclick: close, 'aria-label': 'Back to cooking', title: 'Back to cooking (Esc)' }, symbol('play', 30)))),
    draw(t) {
      if (still) return;
      for (const { ctx, id } of pictures) {
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        ctx.clearRect(0, 0, PW, PH);
        const cue = PICTURES[id](ctx, flashing(t, calm));
        if (cue) drawCue(ctx, cue, t, { calm, scale: 0.72 });
      }
      // Fonts are loaded long before anyone can open this, so one pass is enough when nothing moves.
      still = calm;
    },
  };
}
