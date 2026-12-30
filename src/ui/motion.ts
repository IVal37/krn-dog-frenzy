import { BALANCE } from '../data/balance';
import type { Picture } from '../data/lessons';
import { SECTIONS, sectionOf } from '../data/sections';
import { item } from '../data/ingredients';
import { isDrinkPart } from '../data/drinks';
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
import type { Drink } from '../logic/drinks';
import { cupAt, CUP, cupY, drawFlavor, drawMade, drawSpout, STOP, drawTub } from '../render/drinks';
import { drawIcon, drawPile, drawShaker } from '../render/food';
import { drawCue } from '../render/pointers';
import type { Cue } from '../render/pointers';
import { drawBar, drawSpreadMap, flashing } from '../stations/common';
import { drawPicture, drawSymbol } from '../render/icons';
import { drawThing } from '../render/alley';
import { drawRepair } from '../render/backalley';
import { drawCat, drawHeart } from '../render/cats';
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
const EASY = fryZones(false);
const empty = newDog();
empty.top = 'sausage';
const DOGS = {
  empty, bare: sample([]), battered: sample(['classic']), raw: sample(['classic', 'panko']),
  fried: sample(['classic', 'panko'], GOLDEN), done: sample(['classic', 'panko', 'ketchup'], GOLDEN),
  /** One side is golden and the other still raw. */
  half: { ...sample(['classic', 'panko']), cook: [2, GOLDEN] as [number, number] },
};
const LEVELS = { light: sample(['classic', 'panko'], BALANCE.fry.target.light), golden: DOGS.fried, extra: sample(['classic', 'panko'], BALANCE.fry.target.extra) };
/** A map with a gap at one end and a blob at the other. */
const MAP = Array.from({ length: COLS * ROWS }, (_, i) => {
  const c = i % COLS;
  return c < 2 ? 0.25 : c > 9 ? 3 : 1;
});

const XL = sample(['classic', 'panko', 'ketchup'], GOLDEN, true);
const MIXED = sample([]);
const MILK: Drink = { want: { flavor: 'strawberry_milk', top: 'boba', ice: true }, flavor: 'strawberry_milk', fill: 0.7, flowing: true, top: null, ice: false, score: null };
const FULL: Drink = { ...MILK, fill: BALANCE.drinks.pour.line, flowing: false };

/** Lines of a ticket, each with its section's colour down the side. */
function ticket(ctx: Ctx, x: number, y: number, ids: string[]): void {
  box(ctx, { x, y, w: 128, h: 12 + ids.length * 34 }, 8, CREAM);
  ids.forEach((id, i) => {
    box(ctx, { x: x + 6, y: y + 8 + i * 34, w: 34, h: 30 }, 5, SECTIONS[isDrinkPart(id) ? 'drink' : sectionOf(item(id).category)].color);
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
  feed(ctx, _, t) {
    const k = (t / 1.3) % 3;
    drawThing(ctx, 'bowl', 1, 74, 132, 0.9);
    drawCat(ctx, 'ginger', 146, 134, k > 0.6 && k < 2 ? 'eat' : 'sit', t, { scale: 0.82, flip: true, face: k > 0.6 ? 'happy' : 'wide' });
    if (k < 0.6) drawPicture(ctx, 'fish', 74, 96, 0.8);
    if (k > 1.6) drawPicture(ctx, 'gift', 60, 58, 1.1);
    return k < 0.6 ? { kind: 'tap', at: at(76, 104) } : null;
  },
  comfy(ctx, _, t) {
    const n = Math.floor(t / 1.1) % 4;
    drawThing(ctx, 'bed', n, 74, 132, 0.62);
    if (n > 1) drawCat(ctx, 'smoke', 172, 136, 'sit', t, { scale: 0.72, face: 'happy' });
    if (n > 1) drawHeart(ctx, 172, 30, 1.7);
    return null;
  },
  neon(ctx, _, t) {
    const k = t % 3.6, on = k > 1.6 || (k > 1.1 && k < 1.2) || (k > 1.36 && k < 1.44);
    drawRepair(ctx, 'sign', 100, 76, 0.92, !on);
    return null;
  },
  // The clock stands still until somebody is seen to.
  start(ctx, _, t) {
    const k = t % 4.2, going = k > 1.9, turn = going ? (k - 1.9) * 2.6 : 0;
    drawCustomer(ctx, customer('minji').look, 62, 156, 0.46, going ? 'happy' : 'calm');
    ellipse(ctx, 162, 72, 45, 45, INK); ellipse(ctx, 162, 72, 40, 40, going ? CREAM : '#b9b3cf');
    ctx.save(); ctx.translate(162, 72); ctx.strokeStyle = INK; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.lineWidth = i % 3 === 2 ? 4 : 2; ctx.beginPath(); ctx.moveTo(0, -35); ctx.lineTo(0, -30); ctx.stroke(); }
    for (const [a, len, wide] of [[turn, 26, 4], [turn / 12 - 1.6, 17, 6]]) { ctx.save(); ctx.rotate(a); ctx.lineWidth = wide; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke(); ctx.restore(); }
    ctx.restore();
    if (!going) { ellipse(ctx, 194, 108, 19, 19, INK); drawSymbol(ctx, 'pause', 194, 108, 20, AMBER); }
    return k > 0.9 && k < 2.3 ? { kind: 'tap', at: at(74, 84) } : null;
  },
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
  // A tap, and a moment later it is in the cup.
  ice(ctx, _, t) {
    const k = Math.min(1, Math.max(0, ((t / 1.3) % 2) - 0.5) * 2.4);
    drawTub(ctx, 'ice', 56, 74, 1.05);
    cupAt(ctx, { ...FULL, ice: k > 0 }, 164, 136, 0.42, { fall: k, bare: true });
    return { kind: 'tap', at: at(58, 82) };
  },
  scoop(ctx, _, t) {
    const k = Math.min(1, Math.max(0, ((t / 1.3) % 2) - 0.5) * 2.4);
    drawTub(ctx, 'boba', 56, 74, 1.05);
    cupAt(ctx, { ...FULL, top: k > 0 ? 'boba' : null }, 164, 136, 0.42, { drop: k, bare: true });
    return { kind: 'tap', at: at(58, 82) };
  },
  drop(ctx) {
    fryer(ctx, 154, 86, 0.46, 1);
    drawDog(ctx, DOGS.raw, 44, 40, 0.18);
    return { kind: 'tap', at: at(46, 42) };
  },
  // The marker runs along into the green, over and over.
  bar(ctx, flash, t) {
    // It gets to the green, and rests there.
    const secs = Math.min(GOLDEN, 4 + ((t * 4.7) % 23));
    drawBar(ctx, { x: 13, y: 74, w: 196, h: 28 }, { cook: [0, secs], side: 1, level: 'golden', zones: EASY, flash, pulse: flash });
    return null;
  },
  /** The same for the second side. */
  again(ctx, flash, t) {
    const secs = Math.min(GOLDEN, 4 + ((t * 4.7) % 23));
    drawBar(ctx, { x: 13, y: 74, w: 196, h: 28 }, { cook: [secs, GOLDEN], side: 0, level: 'golden', zones: EASY, flash, pulse: flash });
    return null;
  },
  flip(ctx, _, t) {
    fryer(ctx, 111, 40, 0.6, 0);
    const k = Math.min(1, Math.max(0, ((t / 1.3) % 1 - 0.45) * 2.4));
    drawDog(ctx, DOGS.half, 98, 40 - Math.sin(k * Math.PI) * 22, 0.29, Math.PI * (1 - k));
    drawBar(ctx, { x: 16, y: 116, w: 190, h: 17 }, { cook: k < 0.5 ? [0, GOLDEN] : [2, GOLDEN], side: k < 0.5 ? 1 : 0, level: 'golden', zones: EASY });
    return k ? null : { kind: 'tap', at: at(112, 46) };
  },
  pull(ctx) {
    fryer(ctx, 111, 40, 0.6, 0);
    drawDog(ctx, DOGS.fried, 98, 40, 0.29);
    drawBar(ctx, { x: 16, y: 116, w: 190, h: 17 }, { cook: [GOLDEN, GOLDEN], side: 0, level: 'golden', zones: EASY });
    return { kind: 'tap', at: at(112, 46) };
  },
  level(ctx) {
    (['light', 'golden', 'extra'] as const).forEach((level, i) => {
      const y = 28 + i * 47;
      drawDog(ctx, LEVELS[level], 34, y, 0.13);
      drawBar(ctx, { x: 82, y: y - 9, w: 128, h: 18 }, { cook: [0, BALANCE.fry.target[level]], side: 1, level, zones: EASY, bare: true, still: true });
    });
    return null;
  },
  exact(ctx) {
    drawBar(ctx, { x: 14, y: 34, w: 150, h: 20 }, { cook: [0, 5], side: 1, level: 'golden', zones: EASY, bare: true });
    drawSymbol(ctx, 'arrow', 89, 76, 24, AMBER, Math.PI / 2);
    drawBar(ctx, { x: 14, y: 102, w: 150, h: 20 }, { cook: [0, 5], side: 1, level: 'golden', zones: fryZones(true), bare: true });
    drawPicture(ctx, 'crown', 193, 112, 0.9);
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
    ticket(ctx, 47, 18, ['panko', 'ketchup', 'strawberry_milk']);
    return { kind: 'look', rings: [{ x: 51, y: 92, w: 120, h: 32 }] };
  },
  pour(ctx, _, t) {
    const fill = Math.min(BALANCE.drinks.pour.line, 0.15 + ((t * 0.2) % 1));
    const flowing = fill < BALANCE.drinks.pour.line;
    ctx.save(); ctx.scale(0.57, 0.62); drawFlavor(ctx, { x: 12, y: 44, w: 131, h: 144 }, 'strawberry_milk', flowing); ctx.restore();
    ctx.save(); ctx.translate(134, 0); ctx.scale(0.44, 0.44); drawSpout(ctx, 0, 34, flowing ? { id: 'strawberry_milk', to: 316 - (CUP.floor - cupY(fill)) } : null); ctx.restore();
    cupAt(ctx, { ...MILK, fill, flowing }, 134, 139, 0.44, { glow: 0.6 });
    // One tap to start it, and one on the check to stop it.
    const { line, full } = BALANCE.drinks.pour;
    return fill < 0.42 ? { kind: 'tap', at: at(45, 82) } : fill > line - full ? { kind: 'tap', at: at(134 + (STOP.x - CUP.x) * 0.44, 139 - (CUP.floor - STOP.y) * 0.44) } : null;
  },
  together(ctx, _, t) {
    drawCustomer(ctx, customer('minji').look, 170, 122, 0.42, 'happy');
    ellipse(ctx, 56, 122, 50, 16, '#e9ecfa');
    const k = sent(ctx, t, 48, 116);
    drawMade(ctx, MILK.want, 104 + 62 * k, 108 - 8 * k, 0.75);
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
