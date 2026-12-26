import { BALANCE } from '../data/balance';
import type { Picture } from '../data/lessons';
import { SECTIONS, sectionOf } from '../data/sections';
import { item } from '../data/ingredients';
import { isExtra } from '../data/extras';
import { customer } from '../data/customers';
import { newDog, startLayer } from '../logic/dog';
import { COLS, ROWS } from '../logic/grid';
import { fryZones } from '../logic/scoring';
import type { Dog } from '../logic/dog';
import { AMBER, box, CREAM, DISPLAY, ellipse, INK, text } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawBasket, drawTank } from '../render/basket';
import { drawPan } from '../render/pan';
import { drawCustomer } from '../render/customer';
import { drawDog } from '../render/dog';
import { newExtra } from '../logic/extras';
import { cupAt, CUP, cupY, drawBay, drawBurner, drawHeat, drawMachine, drawTopper, panAt } from '../render/extras';
import { drawIcon, drawPile, drawShaker } from '../render/food';
import { drawCue } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { drawDial, drawLevels, drawSpreadMap, flashing } from '../stations/common';
import { drawPicture, drawSymbol } from '../render/icons';
import { h } from './h';

const PW = 222;
const PH = 150;
function sample(layers: string[], cooked = 0, xl = false): Dog {
  const dog = newDog(xl);
  dog.top = 'sausage';
  dog.bottom = 'mozzarella';
  if (xl) dog.middle = 'cheddar';
  for (const id of layers) startLayer(dog, id)!.fill(1);
  dog.cook = [cooked, cooked];
  if (layers.includes('ketchup')) {
    const pts: number[] = [];
    const reach = xl ? 226 : 170;
    for (let i = 0; i <= 160; i++) pts.push(-reach + i * (reach / 81), Math.sin(i * 0.3) * 27);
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
  return c < 2 ? 0.25 : c > 9 ? 3 : 1;
});

const XL = sample(['classic', 'panko', 'ketchup'], GOLDEN, true);
const MIXED = sample([]);
const MILK = { ...newExtra('banana_milk', 8), fill: 0.7 };
const RICE = { ...newExtra('tteokbokki', 12), cook: BALANCE.extras.cook.target + 1.5 };

/** Lines of a ticket, each with its section's colour down the side. */
function ticket(ctx: Ctx, x: number, y: number, ids: string[]): void {
  box(ctx, { x, y, w: 128, h: 12 + ids.length * 34 }, 8, CREAM);
  ids.forEach((id, i) => {
    box(ctx, { x: x + 6, y: y + 8 + i * 34, w: 34, h: 30 }, 5, SECTIONS[isExtra(id) ? 'extras' : sectionOf(item(id).category)].color);
    drawIcon(ctx, id, x + 64, y + 23 + i * 34, 0.62);
    drawPicture(ctx, 'check', x + 106, y + 23 + i * 34, 0.5);
  });
}

const at = (x: number, y: number) => ({ x, y });
const pan = (ctx: Ctx, id: string) => { ctx.save(); ctx.translate(106, 75); ctx.scale(0.42, 0.42); drawPan(ctx, { x: -240, y: -96, w: 480, h: 192 }, id); ctx.restore(); };
const fryer = (ctx: Ctx, x: number, y: number, s: number, up: number) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  drawTank(ctx, { x: -132, y: -50, w: 264, h: 100 }); drawBasket(ctx, { x: -121, y: -40, w: 242, h: 80 }, up);
  ctx.restore();
};
/** A finished dog that goes over to the customer by itself, again and again. Returns how far it has got, 0 to 1. */
function sent(ctx: Ctx, t: number, x: number, y: number): number {
  const k = Math.min(1, Math.max(0, ((t / 2.4) % 1 - 0.25) * 2.6));
  const glide = k * k * (3 - 2 * k);
  drawDog(ctx, DOGS.done, x + (152 - x) * glide, y + (100 - y) * glide - Math.sin(k * Math.PI) * 26, 0.2 - 0.05 * glide);
  return glide;
}

/** Draws the still part of a picture and returns the movement to show on top. */
const PICTURES: Record<Picture, (ctx: Ctx, flash: number, t: number) => Cue | null> = {
  take(ctx) {
    drawCustomer(ctx, customer('minji').look, 100, 156, 0.52, 'calm');
    return { kind: 'tap', at: at(118, 84) };
  },
  read(ctx) {
    ticket(ctx, 47, 18, ['sausage', 'panko', 'ketchup']);
    return null;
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
  serve(ctx, _, t) {
    drawCustomer(ctx, customer('minji').look, 164, 122, 0.42, 'happy');
    ellipse(ctx, 58, 122, 52, 17, '#e9ecfa');
    sent(ctx, t, 50, 116);
    return null;
  },
  fill(ctx) {
    drawPile(ctx, 'sausage', 66, 36, false);
    drawDog(ctx, DOGS.empty, 98, 108, 0.4, 0, true);
    return { kind: 'tap', at: at(70, 38) };
  },
  mix(ctx) {
    drawIcon(ctx, 'sausage', 62, 36, 1.1); drawIcon(ctx, 'mozzarella', 142, 36, 1.1);
    drawSymbol(ctx, 'arrow', 62, 66, 18, AMBER, Math.PI / 2); drawSymbol(ctx, 'arrow', 142, 66, 18, AMBER, Math.PI / 2);
    drawDog(ctx, MIXED, 100, 104, 0.42);
    return null;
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
    drawSpreadMap(ctx, MAP, ROWS, 'classic', 0, 0);
    ctx.restore();
    return null;
  },
  ice(ctx) {
    drawIcon(ctx, 'banana_milk', 164, 78, 1.7);
    drawSymbol(ctx, 'arrow', 108, 80, 26, AMBER);
    for (const [x, y] of [[36, 62], [62, 82], [34, 98]]) { box(ctx, { x: x - 13, y: y - 13, w: 26, h: 26 }, 6, '#d9f3ff', INK, 2.5); box(ctx, { x: x - 8, y: y - 9, w: 11, h: 5 }, 2, '#ffffff'); }
    return null;
  },
  topSide(ctx) {
    panAt(ctx, RICE, 104, 96, 0.44);
    drawTopper(ctx, 'tteokbokki', 104, 38, 1, 1.05);
    return { kind: 'rub', at: at(104, 84), reach: 52 };
  },
  drop(ctx) {
    fryer(ctx, 154, 86, 0.46, 1);
    drawDog(ctx, DOGS.raw, 44, 40, 0.18);
    return { kind: 'tap', at: at(46, 42) };
  },
  // The marker runs round into the green, over and over.
  bar(ctx, flash, t) {
    // Comes round to the green, and rests there.
    const secs = Math.min(GOLDEN, 6 + ((t * 7) % 34));
    drawDial(ctx, 111, 80, 58, { secs, level: 'golden', zones: fryZones(false), act: 'flip', flash, pulse: flash });
    return null;
  },
  flip(ctx, _, t) {
    fryer(ctx, 86, 60, 0.56, 0);
    const k = Math.min(1, Math.max(0, ((t / 1.3) % 1 - 0.55) * 2.4));
    drawDog(ctx, DOGS.fried, 74, 58 - Math.sin(k * Math.PI) * 18, 0.27, k * Math.PI);
    drawDial(ctx, 172, 102, 32, { secs: GOLDEN, level: 'golden', zones: fryZones(false), act: 'flip' });
    return { kind: 'tap', at: at(172, 104) };
  },
  pull(ctx) {
    fryer(ctx, 74, 52, 0.5, 0);
    drawDog(ctx, DOGS.fried, 64, 52, 0.24);
    drawDial(ctx, 164, 96, 36, { secs: GOLDEN, level: 'golden', zones: fryZones(false), act: 'out' });
    return { kind: 'tap', at: at(164, 98) };
  },
  level(ctx) {
    (['light', 'golden', 'extra'] as const).forEach((level, i) => {
      const x = 40 + i * 71;
      drawLevels(ctx, x, 28, 54, 24, level);
      drawDial(ctx, x, 92, 30, { secs: BALANCE.fry.target[level], level, zones: fryZones(false), act: 'flip' });
    });
    return null;
  },
  exact(ctx) {
    drawDial(ctx, 58, 78, 40, { secs: 6, level: 'golden', zones: fryZones(false), act: 'flip' });
    drawSymbol(ctx, 'arrow', 112, 78, 24, AMBER);
    drawDial(ctx, 166, 78, 44, { secs: 6, level: 'golden', zones: fryZones(true), act: 'flip' });
    drawPicture(ctx, 'crown', 166, 22, 0.8);
    return null;
  },
  double(ctx) {
    drawPicture(ctx, 'coin', 58, 76, 1.5);
    text(ctx, '×2', 146, 80, 68, AMBER, { font: DISPLAY, weight: 400 });
    return null;
  },
  triple(ctx) {
    drawPicture(ctx, 'star', 58, 76, 1.5);
    text(ctx, '×3', 146, 80, 68, AMBER, { font: DISPLAY, weight: 400 });
    return null;
  },
  stars(ctx) {
    text(ctx, '80+', 52, 80, 44, '#7df0a8', { font: DISPLAY, weight: 400 });
    drawSymbol(ctx, 'arrow', 114, 78, 28, CREAM);
    drawPicture(ctx, 'star', 172, 76, 1.3);
    return null;
  },
  special(ctx) {
    drawPicture(ctx, 'specials', 62, 74, 1.6);
    drawSymbol(ctx, 'arrow', 118, 76, 26, AMBER);
    drawPicture(ctx, 'coin', 170, 60, 0.95); drawPicture(ctx, 'star', 184, 96, 0.8);
    return null;
  },
  two(ctx, _, t) {
    drawCustomer(ctx, customer('minji').look, 172, 122, 0.4, 'happy');
    for (const y of [84, 124]) { ellipse(ctx, 62, y + 5, 54, 14, '#e9ecfa'); sent(ctx, t, 54, y); }
    return null;
  },
  long(ctx) {
    drawDog(ctx, DOGS.done, 82, 34, 0.24);
    drawDog(ctx, XL, 98, 86, 0.36);
    ['sausage', 'cheddar', 'mozzarella'].forEach((id, i) => drawIcon(ctx, id, 44 + i * 54, 130, 0.62));
    return null;
  },
  dust(ctx) {
    pan(ctx, 'sugar');
    drawDog(ctx, DOGS.fried, 104, 75, 0.42);
    return { kind: 'rub', at: at(106, 72), reach: 66 };
  },
  line(ctx, _, t) {
    drawDog(ctx, DOGS.done, 104, 96, 0.44);
    const k = Math.min(1, Math.max(0, ((t / 3.4) % 1 - 0.1) / 0.75));
    ctx.save(); ctx.translate(26 + 158 * k, 42); ctx.rotate(Math.PI); drawIcon(ctx, 'ketchup', 0, 0, 1.3); ctx.restore();
    return { kind: 'line', from: at(26, 96), to: at(184, 96) };
  },
  shake(ctx, _, t) {
    drawDog(ctx, DOGS.done, 104, 100, 0.44);
    const x = 106 + Math.sin(t * 0.9) * 46 + Math.sin(t * 7) * 20;
    ctx.save(); ctx.translate(x, 44); ctx.rotate(Math.PI); drawShaker(ctx, 'parmesan', 0, 0, 1.2); ctx.restore();
    return { kind: 'rub', at: at(106, 96), reach: 66 };
  },
  want(ctx) {
    ticket(ctx, 47, 18, ['panko', 'ketchup', 'banana_milk']);
    return { kind: 'look', rings: [{ x: 51, y: 92, w: 120, h: 32 }] };
  },
  pour(ctx) {
    ctx.save(); ctx.translate(74, 4); ctx.scale(0.53, 0.53);
    drawMachine(ctx, { x: -4, y: -4, w: 148, h: 276 });
    drawBay(ctx, { x: 0, y: 0, w: 140, h: 268 }, 'banana_milk', { flow: true, to: 244 - (CUP.floor - cupY(MILK.fill)) * 0.52 });
    cupAt(ctx, MILK, 70, 244, 0.52, { glow: 0.6, pouring: true }); ctx.restore();
    return { kind: 'drag', from: at(112, 112), to: at(196, 124) };
  },
  warm(ctx, flash) {
    drawBurner(ctx, 88, 62, true, false, 0);
    panAt(ctx, RICE, 88, 62, 0.36);
    drawHeat(ctx, { x: 24, y: 124, w: 174, h: 18 }, RICE.cook, flash);
    return { kind: 'drag', from: at(92, 60), to: at(196, 60) };
  },
  together(ctx, _, t) {
    drawCustomer(ctx, customer('minji').look, 170, 122, 0.42, 'happy');
    ellipse(ctx, 56, 122, 50, 16, '#e9ecfa');
    const k = sent(ctx, t, 48, 116);
    drawIcon(ctx, 'banana_milk', 104 + 62 * k, 108 - 8 * k, 0.75);
    return null;
  },
};

/** Everything moving at the moment. One that has left the page is forgotten. */
let live: { canvas: HTMLCanvasElement; ctx: Ctx; id: Picture; drawn: boolean }[] = [];

/** One of the pictures, as something to put on a card. It moves for as long as it is on the page. */
export function moving(id: Picture): HTMLCanvasElement {
  const canvas = h('canvas', { width: PW * 2, height: PH * 2, class: 'moving', 'aria-hidden': 'true' });
  live.push({ canvas, ctx: canvas.getContext('2d')!, id, drawn: false });
  return canvas;
}

/** Moves them all on. Called once a frame, with `t` in seconds. With `calm` set each is only drawn once. */
export function drawMoving(t: number, calm: boolean): void {
  live = live.filter((m) => m.canvas.isConnected || !m.drawn);
  for (const m of live) {
    if ((m.drawn && calm) || !m.canvas.isConnected) continue;
    m.drawn = true;
    const { ctx } = m;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, PW, PH);
    const time = calm ? 3.2 : t;
    const cue = PICTURES[m.id](ctx, flashing(time, calm), time);
    if (cue) drawCue(ctx, cue, time, { calm, scale: 0.72 });
  }
}
