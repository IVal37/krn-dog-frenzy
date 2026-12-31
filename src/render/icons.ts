import { at, clearSprites, form, halo, oval, rod, rr, shine, stamp } from './art';
import { ALERT, AMBER, CREAM, DISPLAY, INK, mix, noise, PINK, TEAL, text } from './draw';
import type { Ctx } from './draw';
import { drawMade } from './drinks';
import { drawFish } from './alley';
import { paintFood, paintShaker } from './food';
import { edge } from './people/brush';

/** One-colour symbols on a 24 by 24 grid, for buttons and the arrows between things. */
const SYMBOLS = {
  pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
  play: 'M6 3.5l14.5 8.5L6 20.5z',
  sound: 'M2 9h4.5L12 4v16l-5.5-5H2zM14.5 7.5v9a5 5 0 0 0 0-9zM14.5 3v2.3a7 7 0 0 1 0 13.4V21a9.2 9.2 0 0 0 0-18z',
  muted: 'M2 9h4.5L12 4v16l-5.5-5H2zM14.6 9.6L16.2 8l2.4 2.4L21 8l1.6 1.6-2.4 2.4 2.4 2.4L21 16l-2.4-2.4-2.4 2.4-1.6-1.6L17 12z',
  close: 'M6 3.8l6 6 6-6L20.2 6l-6 6 6 6-2.2 2.2-6-6-6 6L3.8 18l6-6-6-6z',
  exit: 'M3 3h11v5h-2.5V5.5h-6v13h6V16H14v5H3zM16.5 7l5 5-5 5v-3.5H9v-3h7.5z',
  dice: 'M5 2.500h14l2.500 2.500v14l-2.500 2.500H5L2.500 19V5zM7.800 5.800a2 2 0 1 0 0 4a2 2 0 1 0 0-4zM12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4zM16.200 14.200a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
  arrow: 'M13 4l8.5 8L13 20v-5H2.5V9H13z',
  lock: 'M6 10V7.5a6 6 0 0 1 12 0V10h1.5v11h-15V10zM9 10h6V7.5a3 3 0 0 0-6 0z',
  flip: 'M12 3.5a8.5 8.5 0 0 1 8 5.7l2.5-.7-2.8 6L15 11l2.3-.7A5.5 5.5 0 0 0 7 9.5L4.3 8.2A8.5 8.5 0 0 1 12 3.5zM12 20.5a8.5 8.5 0 0 1-8-5.7l-2.5.7 2.8-6L9 13l-2.3.7a5.5 5.5 0 0 0 10.3.8l2.7 1.3a8.5 8.5 0 0 1-7.7 4.7z',
} as const;
export type SymbolId = keyof typeof SYMBOLS;

const paths = new Map<SymbolId, Path2D>();
/** Centred on x, y. `turn` is in radians. */
export function drawSymbol(ctx: Ctx, id: SymbolId, x: number, y: number, size: number, color: string, turn = 0): void {
  let path = paths.get(id);
  if (!path) paths.set(id, path = new Path2D(SYMBOLS[id]));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size / 24, size / 24);
  ctx.translate(-12, -12);
  ctx.fillStyle = color;
  ctx.fill(path, 'evenodd');
  ctx.restore();
}

/** The same symbol for HTML. It takes the colour of the text around it. */
export function symbol(id: SymbolId, size = 24, name = ''): SVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  const set = { viewBox: '0 0 24 24', width: size, height: size, fill: 'currentColor', class: `symbol ${name}`.trim(), 'aria-hidden': 'true' };
  for (const [k, v] of Object.entries(set)) svg.setAttribute(k, String(v));
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', SYMBOLS[id]);
  path.setAttribute('fill-rule', 'evenodd');
  svg.append(path);
  return svg;
}

const STEEL = '#c3c9e4';
const FRIED = '#d98a2b';
const RAW = '#f6dfa4';
const WOOD = '#c9813f';
const LEATHER = '#6b4a8f';

/** A corn dog on its stick, about 44 long. */
function cornDog(ctx: Ctx, x: number, y: number, scale: number, turn: number, color = FRIED, sauce?: string): void {
  at(ctx, x, y, scale, turn, () => {
    form(ctx, rr(10, -2.2, 16, 4.4, 2.2), '#ecc98c', { warm: true });
    form(ctx, rr(-22, -9.5, 37, 19, 9.5), color, { warm: true, inside: () => { for (let i = 0; i < 16; i++) form(ctx, oval(-20 + noise(i * 3) * 33, -8 + noise(i * 3 + 1) * 16, 1.5, 1), mix(color, noise(i) > 0.5 ? '#ffffff' : '#5b2a10', 0.28), { line: 0, shade: 0 }); } });
    if (sauce) {
      let d = 'M-16-4';
      for (let i = 1; i <= 6; i++) d += `L${-16 + i * 4.4} ${i % 2 ? 4.5 : -4.5}`;
      rod(ctx, d, sauce, 3, edge(sauce));
      shine(ctx, 'M-15-4L-12 2', 1, 0.6);
    } else shine(ctx, 'M-13-5H2', 2, 0.5);
  });
}

const FOLDS = 'M-20-2C-20 9-17 17-14 19H14C17 17 20 9 20-2z';
/** A wire fryer basket from the side, with whatever `inside` draws standing in it. */
function basket(ctx: Ctx, inside?: () => void): void {
  rod(ctx, 'M-19-3Q0-9 19-3', STEEL, 2.6, INK);
  inside?.();
  ctx.save(); ctx.clip(new Path2D(FOLDS));
  ctx.fillStyle = 'rgba(232,152,46,.55)'; ctx.fillRect(-24, -4, 48, 26);
  const wires = Array.from({ length: 12 }, (_, i) => `M${-38 + i * 7}-4l20 24M${-18 + i * 7}-4l-20 24`).join('');
  rod(ctx, wires, '#6b3f1c', 3); rod(ctx, wires, '#eef1fc', 1.4);
  ctx.restore();
  rod(ctx, FOLDS, STEEL, 2, INK);
  form(ctx, rr(-23, -5, 46, 6, 3), STEEL);
  shine(ctx, 'M-19-3H-6', 1.4, 0.9);
}

function badge(ctx: Ctx, s: string): void {
  form(ctx, oval(15, -14, 10), AMBER);
  text(ctx, s, 15, -13.2, 15, INK, { font: DISPLAY, weight: 400 });
}

const STAR = 'M0-21L6.3-8.6L20-6.5L10.2 3.3L12.4 17L0 10.7L-12.4 17L-10.2 3.3L-20-6.5L-6.3-8.6z';
function star(ctx: Ctx, color = AMBER): void {
  // Wide round joins soften the points.
  ctx.lineJoin = 'round'; ctx.strokeStyle = edge(color); ctx.lineWidth = 7.5; ctx.stroke(new Path2D(STAR));
  ctx.strokeStyle = color; ctx.lineWidth = 4.2; ctx.stroke(new Path2D(STAR));
  form(ctx, STAR, color, { line: 0 });
  shine(ctx, 'M-14-4L-6-6L-3-12', 2.6, 0.75);
}

/** Coloured drawings in a 48 by 48 box: the stations, where dogs go, what the shop sells, and scores. */
const PICTURES = {
  order(ctx) {
    ctx.rotate(-0.06);
    form(ctx, rr(-17, -18, 34, 40, 4), WOOD);
    form(ctx, 'M-13-14H13V15L9 18.5L5 15.5L1 18.5L-3 15.5L-7 18.5L-13 15z', CREAM, { shade: 0.6 });
    cornDog(ctx, -1, -5, 0.42, -0.25, FRIED, '#d92b2b');
    for (const [y, w] of [[4, 19], [10, 13]]) rod(ctx, `M-9 ${y}h${w}`, '#8a7fb8', 2.6);
    form(ctx, 'M-9-15V-19Q-9-21-6-21H-4Q-3-25 0-25Q3-25 4-21H6Q9-21 9-19V-15z', PINK);
  },
  prep(ctx) {
    for (const [x, y, h] of [[-9, 14, 7], [1, 9, 4]]) form(ctx, `M${x - 4} ${y - 4}Q${x - 3} ${y + h} ${x} ${y + h}Q${x + 3} ${y + h} ${x + 4} ${y - 5}z`, RAW, { line: 1.5, warm: true, unit: 0.12 });
    cornDog(ctx, -1, 0, 1.02, -0.65, RAW);
  },
  fry(ctx) {
    ctx.translate(0, 2);
    basket(ctx, () => { cornDog(ctx, -6, -9, 0.72, 1.9); cornDog(ctx, 9, -8, 0.72, 1.35, '#c47422'); });
    for (const [x, y, r] of [[-13, 9, 2.2], [2, 13, 2.8], [11, 7, 1.8]]) form(ctx, oval(x, y, r), '#ffe3a0', { line: 1 });
  },
  finish(ctx) {
    cornDog(ctx, -1, 12, 0.98, -0.06, FRIED, '#d92b2b');
    at(ctx, 5, -9, 0.66, Math.PI + 0.35, () => paintFood(ctx, 'ketchup'));
  },
  serve(ctx) {
    form(ctx, oval(0, 11, 24, 9.5), '#dfe4f6'); form(ctx, oval(0, 9.5, 17, 5.5), '#f7f8ff', { line: 1 });
    cornDog(ctx, -1, 3, 0.86, -0.12, FRIED, '#d92b2b');
    for (const x of [-10, 0, 10]) rod(ctx, `M${x}-10q-3-4 0-7t0-6`, 'rgba(255,255,255,.7)', 2);
  },
  chime(ctx) {
    rod(ctx, 'M0-17V-22', CREAM, 2, INK);
    for (const [x, h] of [[-13, 18], [-4.5, 27], [4.5, 22], [13, 15]]) { rod(ctx, `M${x}-12v6`, CREAM, 1); form(ctx, rr(x - 3, -7, 6, h, 2.5), '#3fd9cc'); shine(ctx, `M${x - 1}-4v${h - 8}`, 1.2, 0.8); }
    form(ctx, rr(-20, -19, 40, 9, 4), WOOD);
  },
  stools(ctx) {
    for (const d of ['M-10-6L-15 20', 'M10-6L15 20', 'M-13 9H13']) rod(ctx, d, STEEL, 3.6, INK);
    form(ctx, 'M-20-10V-5Q-20 0-14 0H14Q20 0 20-5V-10z', '#c22a6b');
    form(ctx, oval(0, -11, 20, 8), PINK); shine(ctx, 'M-13-12Q-8-16 2-16', 2.4);
  },
  steady(ctx) {
    cornDog(ctx, -3, 14, 0.86, 0, FRIED);
    rod(ctx, 'M-17 13H4', '#d92b2b', 4, edge('#d92b2b')); shine(ctx, 'M-15 12H-4', 1.2);
    at(ctx, 5, -10, 0.72, Math.PI, () => paintFood(ctx, 'ketchup'));
  },
  shaker(ctx) {
    for (const [x, y] of [[-19, 8], [-12, 15], [-5, 9], [2, 17], [9, 10], [17, 15], [-19, 19], [20, 5]]) at(ctx, x, y, 1, x, () => { form(ctx, oval(0, 0, 3.4, 2.8), '#6cc24a', { line: 1.3 }); form(ctx, oval(0, 0, 1.3, 1), '#eaf8d0', { line: 0 }); });
    at(ctx, 0, -8, 0.68, Math.PI - 0.35, () => paintShaker(ctx, 'green_onion'));
  },
  bell(ctx) {
    form(ctx, 'M-18 9C-18-16 18-16 18 9z', AMBER); shine(ctx, 'M-12 2Q-10-6-3-8', 3);
    form(ctx, rr(-22, 8, 44, 9, 4), '#7f86b4');
    form(ctx, rr(-2, -14, 4, 5, 1.5), STEEL); form(ctx, oval(0, -15, 4.6, 3.8), PINK);
    for (const d of [-1, 1]) rod(ctx, `M${d * 15}-12L${d * 20}-17M${d * 19}-5L${d * 24}-7`, CREAM, 2.6);
  },
  baskets(ctx) {
    ctx.translate(-1, 2); basket(ctx, () => cornDog(ctx, -8, -8, 0.7, 1.75));
    form(ctx, oval(15, -14, 11), ALERT); text(ctx, '!', 15, -13.4, 18, '#ffffff', { weight: 700 });
  },
  thermo(ctx) {
    form(ctx, oval(0, 0, 21.5), STEEL); form(ctx, oval(0, 0, 16.5), CREAM, { line: 1.4 });
    // The green is wide, and the needle is in it.
    for (const [a, b, c] of [[-3.35, -2.7, AMBER], [-2.7, -0.44, '#2fbf71'], [-0.44, 0.21, ALERT]] as const) { ctx.beginPath(); ctx.arc(0, 3, 11.5, a, b); ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.stroke(); }
    rod(ctx, 'M0 5L-1-4', INK, 2.6); form(ctx, oval(0, 5, 3.6), PINK, { line: 1.3 });
    shine(ctx, 'M-17-7Q-13-15-5-18', 2.2);
  },
  reader(ctx) {
    at(ctx, 5, -11, 1, 0.12, () => { form(ctx, rr(-12, -12, 24, 20, 3), '#8b5cf6'); ctx.fillStyle = '#2a1f5c'; ctx.fillRect(-11, -7, 22, 4.5); });
    form(ctx, rr(-16, -8, 30, 31, 5), '#3a3f78'); form(ctx, rr(-12, -4, 22, 11, 2), '#7dffb0', { line: 1.3 });
    text(ctx, '$', -1, 2, 11, '#14532d', { weight: 700 });
    for (let i = 0; i < 6; i++) form(ctx, rr(-11.5 + (i % 3) * 7.6, 11 + Math.floor(i / 3) * 5.6, 5.6, 3.8, 1.2), i === 5 ? '#2fbf71' : CREAM, { line: 0.9 });
    shine(ctx, 'M-13.5-3V10', 1.4, 0.5);
  },
  fryer3(ctx) { ctx.translate(-1, 2); basket(ctx, () => cornDog(ctx, -8, -8, 0.7, 1.75)); badge(ctx, '3'); },
  fryer4(ctx) { ctx.translate(-1, 2); basket(ctx, () => cornDog(ctx, -8, -8, 0.7, 1.75)); badge(ctx, '4'); },
  autofill(ctx) {
    // Level with the line, and the eye has gone green.
    rod(ctx, 'M-8-23V-6', '#ff86ab', 5);
    form(ctx, 'M-21-13H7L3 20Q2.500 23-1 23H-13Q-16.500 23-17 20z', '#dcecff', { line: 1.8 });
    form(ctx, 'M-19.700-3Q-7-5 5.700-3L3 19Q2.500 21.500-1 21.500H-13Q-16.500 21.500-17 19z', '#ff86ab', { line: 1 });
    rod(ctx, 'M-19-3H8', '#2fbf71', 3.4);
    shine(ctx, 'M-14.500 3L-13 16', 2.2);
    form(ctx, rr(6, -14, 17, 22, 5), '#8b5cf6'); form(ctx, oval(14.5, -3, 5.4), '#5dff9e', { line: 1.4 });
  },
  coin(ctx) {
    form(ctx, oval(1.5, 1.5, 20.5), '#c98a22'); form(ctx, oval(-0.5, -0.5, 20), AMBER); form(ctx, oval(-0.5, -0.5, 14.5), '#ffd98a', { line: 1.4 });
    text(ctx, '$', -0.5, 1, 23, '#6b3f10', { font: DISPLAY, weight: 400 });
    shine(ctx, 'M-15-6Q-12-14-4-17', 2.4, 0.85);
  },
  // One-night boosts
  samples(ctx) {
    form(ctx, oval(0, 14, 24, 8.5), STEEL); form(ctx, oval(0, 12.5, 18, 5), '#e9ecfa', { line: 1 });
    for (const [x, y, c] of [[-13, 7, FRIED], [1, 10, '#c47422'], [14, 7, FRIED]] as const) {
      rod(ctx, `M${x} ${y - 6}V${y - 24}`, '#ecc98c', 1.8, edge('#ecc98c')); form(ctx, oval(x, y - 25, 2.6), PINK, { line: 1.2 });
      form(ctx, rr(x - 6.5, y - 11, 13, 14, 5.5), c); shine(ctx, `M${x - 3} ${y - 7}v4`, 1.8);
    }
  },
  jar(ctx) {
    form(ctx, 'M-15-13H15Q19-10 19-3V15Q19 22 12 22H-12Q-19 22-19 15V-3Q-19-10-15-13z', '#b9d8f2', { inside: () => {
      for (const [x, y] of [[-11, 18], [0, 19], [11, 18], [-6, 11], [6, 11], [-12, 7], [13, 7], [0, 4]]) { form(ctx, oval(x, y, 6), AMBER, { line: 1.4 }); form(ctx, oval(x, y, 3.3), '#ffd98a', { line: 0.8 }); }
    } });
    shine(ctx, 'M-14-5V10', 3, 0.7);
    form(ctx, rr(-16, -21, 32, 9, 4), PINK); rod(ctx, 'M-6-17.5H6', INK, 2.6);
  },
  oil(ctx) {
    form(ctx, 'M-5-15H5V-10C13-8 14-3 14 2V17Q14 22 9 22H-9Q-14 22-14 17V2C-14-3-13-8-5-10z', '#f7c948');
    form(ctx, rr(-6, -24, 12, 10, 2.5), '#2fae62');
    form(ctx, rr(-11, 0, 22, 15, 3), CREAM, { line: 1.2, shade: 0.5 });
    form(ctx, 'M0 1.5C4 6 5 8 5 10A5 4 0 0 1-5 10C-5 8-4 6 0 1.5z', '#e8982e', { line: 1.2 });
    shine(ctx, 'M-10-3Q-9-6-5-7', 2.2, 0.9);
  },
  flyers(ctx) {
    for (const [r, c] of [[-0.42, '#3fd9cc'], [0.32, AMBER]] as const) at(ctx, 0, 0, 1, r, () => form(ctx, rr(-13, -19, 26, 36, 2.5), c));
    at(ctx, 0, 0, 1, -0.05, () => {
      form(ctx, rr(-14, -20, 28, 39, 2.5), CREAM); form(ctx, rr(-14, -20, 28, 9, 2.5), PINK, { line: 1.2 });
      cornDog(ctx, 0, -1, 0.5, -0.45, FRIED, '#d92b2b'); rod(ctx, 'M-8 11H8M-5 15H5', '#8a7fb8', 2);
    });
  },
  smooth(ctx) {
    rod(ctx, 'M6-4L16-20', WOOD, 4, edge(WOOD));
    form(ctx, 'M-22 0C-20 15-12 21 0 21C12 21 20 15 22 0z', STEEL); form(ctx, oval(0, 0, 22, 9), '#e9ecfa'); form(ctx, oval(0, 0.5, 17.5, 6.3), RAW, { line: 1.4 });
    rod(ctx, 'M-9 1Q-6-4 2-3Q9-1 5 2Q1 4-2 2', '#d9ae5c', 1.7); rod(ctx, 'M6-4L8-7', WOOD, 4);
    shine(ctx, 'M-16 8Q-13 14-8 16', 2);
  },
  specials(ctx) {
    rod(ctx, 'M-13 14L-17 24M13 14L17 24', WOOD, 4, edge(WOOD));
    form(ctx, rr(-21, -22, 42, 39, 4), WOOD); form(ctx, rr(-17, -18, 34, 31, 2), '#27403c', { line: 1.3 });
    cornDog(ctx, 0, -5, 0.6, -0.4, FRIED, '#ffd84a'); rod(ctx, 'M-10 8H10', '#ffffff', 1.8); at(ctx, 14, -15, 0.42, 0.2, () => star(ctx, AMBER));
  },
  // Nights with a twist
  stroll(ctx) {
    form(ctx, 'M-22 12C-23 4-14 4-9-1L0-9C4-12 9-9 9-5C10 2 22 2 23 11V15H-22z', '#ff8fbc'); form(ctx, rr(-23, 13, 47, 7, 3), CREAM);
    rod(ctx, 'M-3-3L2 2M-8 1L-3 6', CREAM, 2.2, INK); for (const [x, y, r] of [[-15, -14, 4], [-8, -19, 3]]) form(ctx, oval(x, y, r, r * 0.8), '#cfd8ff', { line: 1.1 });
  },
  quick(ctx) {
    form(ctx, 'M6-24L-15 4H-2L-8 24L16-7H2z', AMBER, { unit: 0.2 }); shine(ctx, 'M2-16L-7-3', 2.4, 0.8);
    rod(ctx, 'M-23-8H-14M-24 0H-18M-22 9H-13', '#8ff0e6', 2.6, INK);
  },
  craving(ctx) {
    form(ctx, 'M0-20C13-20 23-13 23-3C23 7 13 13 2 13L-9 22L-8 12C-17 10-23 4-23-3C-23-13-13-20 0-20z', '#ffffff');
    form(ctx, 'M0 8C-13 0-11-12-4-12C-1-12 0-9 0-8C0-9 1-12 4-12C11-12 13 0 0 8z', PINK); shine(ctx, 'M-6-7Q-7-4-5-1', 2, 0.8);
  },
  quiet(ctx) {
    form(ctx, 'M3-20C-27-19-27 19 3 20C9 20 15 16 18 10C-3 14-9-10 3-20z', '#cdbcff'); shine(ctx, 'M-14-4Q-13-11-8-14', 2.4, 0.7);
    for (const [x, y, s] of [[6, 0, 9], [15, -11, 7]]) text(ctx, 'z', x, y, s * 2, '#ffffff', { font: DISPLAY, weight: 400 });
  },
  crispy(ctx) {
    halo(ctx, 0, 2, 30, '255,140,60'); cornDog(ctx, 0, 0, 1.05, -0.7, '#93491a');
    for (const [x, y] of [[-18, -10], [-12, -18], [15, 14], [19, 5], [6, 21]]) form(ctx, `M${x - 3} ${y + 2}L${x} ${y - 3}L${x + 3} ${y + 2}z`, '#d98a2b', { line: 1 });
  },
  picky(ctx) {
    form(ctx, oval(0, 0, 22, 14), '#ffffff'); form(ctx, oval(0, 0, 9.5), '#2fa8c9', { line: 1.4 }); form(ctx, oval(0, 0, 4.5), INK, { line: 0 }); form(ctx, oval(3, -3.5, 2.2), '#ffffff', { line: 0 });
    rod(ctx, 'M-22-13Q-10-24 4-19M10-18L21-22', '#4a2a4f', 4.5, INK);
  },
  // The stamp book, and the station for drinks
  book(ctx) {
    form(ctx, rr(-19, -22, 38, 44, 4), '#c22a6b'); form(ctx, rr(-14, -22, 33, 40, 2.5), CREAM, { line: 1.3 }); form(ctx, rr(-19, -22, 33, 44, 4), PINK);
    form(ctx, oval(-1, -2, 10.5), CREAM, { line: 1.4 }); at(ctx, -1, -2, 0.36, 0, () => star(ctx, '#e0322b')); rod(ctx, 'M-14-18V18', '#c22a6b', 2.4); rod(ctx, 'M-8 14H7', CREAM, 2.4);
  },
  gossip(ctx) {
    form(ctx, 'M-15-21H11Q19-21 19-13V-6Q19 2 11 2H2L-7 10V2H-15Q-23 2-23-6V-13Q-23-21-15-21z', CREAM); for (const x of [-12, -2, 8]) form(ctx, oval(x, -9.5, 2.6), PINK, { line: 0.8 });
    form(ctx, 'M6 6H16Q23 6 23 12V15Q23 21 17 21H16L11 26V21H6Q-1 21-1 15V12Q-1 6 6 6z', TEAL); rod(ctx, 'M5 13.5H17', INK, 2.2);
  },
  drinks(ctx) { drawMade(ctx, { flavor: 'strawberry_milk', top: 'boba', ice: true }, 0, 0, 1.08); },
  // Festival nights
  lantern(ctx) {
    halo(ctx, 0, 0, 31, '255,150,70');
    rod(ctx, 'M0-18V-24', CREAM, 1.6, INK);
    form(ctx, oval(0, -1, 18, 16), '#ef4a34', { inside: () => { halo(ctx, 0, 1, 15, '255,224,140'); for (const w of [6, 13]) { ctx.strokeStyle = '#a3231c'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, -1, w, 16, 0, 0, 7); ctx.stroke(); } } });
    form(ctx, rr(-8, -20, 16, 5.5, 2), '#3a2a52'); form(ctx, rr(-8, 12.5, 16, 5, 2), '#3a2a52');
    rod(ctx, 'M-3 18V22M0 18V24M3 18V22', AMBER, 1.8);
  },
  rain(ctx) {
    rod(ctx, 'M0-2V15Q0 20 5 20Q9 20 9 16', CREAM, 3, INK);
    form(ctx, 'M-23 2C-21-24 21-24 23 2Q19-2 15.5 2Q11.5-2 7.5 2Q4-2 0 2Q-4-2-7.5 2Q-11.5-2-15.5 2Q-19-2-23 2z', '#2fc9bd', { inside: () => rod(ctx, 'M0-18Q-9-10-7.5 2M0-18Q9-10 7.5 2', '#167a78', 1.3) });
    rod(ctx, 'M0-18V-21', CREAM, 2, INK); shine(ctx, 'M-17-5Q-14-12-8-14', 2.4);
    for (const [x, y] of [[-17, 9], [-9, 14], [17, 8], [-15, 20], [19, 19]]) form(ctx, `M${x} ${y - 4}q4 5 0 6.5q-4-1.5 0-6.5z`, '#8fc4ff', { line: 1.2, unit: 0.1 });
  },
  critic(ctx) {
    rod(ctx, 'M9 9L19 19', AMBER, 6, edge(AMBER));
    form(ctx, oval(-4, -4, 19), LEATHER); form(ctx, oval(-4, -4, 14.5), '#dff3ff', { line: 1.4 });
    cornDog(ctx, -4, -3, 0.58, -0.5, FRIED, '#d92b2b'); shine(ctx, 'M-14-8Q-12-14-6-15', 2.4, 0.95);
  },
  // The alley
  paw(ctx) {
    form(ctx, 'M0-1C9-1 16 7 15 14C14 21 6 19 0 19C-6 19-14 21-15 14C-16 7-9-1 0-1z', '#ff8fbc');
    for (const [x, y, r] of [[-17, -4, -0.4], [-7, -13, -0.12], [7, -13, 0.12], [17, -4, 0.4]]) form(ctx, oval(x, y, 5.6, 7.4, r), '#ff8fbc');
  },
  fish(ctx) { drawFish(ctx); },
  heart(ctx) { form(ctx, 'M0 20C-26 2-27-18-13-21C-6-22-2-18 0-13C2-18 6-22 13-21C27-18 26 2 0 20z', '#ff5c8f'); shine(ctx, 'M-17-8Q-17-15-11-16', 3, 0.75); },
  // A squeezy tube with something creamy coming out of the end.
  treat(ctx) {
    at(ctx, 0, 0, 1, 0.7, () => { form(ctx, 'M-6-19Q0-29 6-19z', '#ffd9b0'); form(ctx, 'M-7-20H7L10 18H-10z', '#2fc9bd'); form(ctx, rr(-12, 17, 24, 6, 2), '#1f9a91'); form(ctx, oval(0, 2, 7.5, 8), CREAM, { line: 1.2 }); at(ctx, 0, 2, 0.3, 0, () => drawFish(ctx)); });
  },
  // Stories
  news(ctx) {
    at(ctx, 0, 0, 1, -0.07, () => {
      form(ctx, rr(-21, -21, 42, 42, 2), '#f1e6cf'); rod(ctx, 'M-16-14.5H16', INK, 5);
      form(ctx, rr(-16, -7, 17, 14, 1), '#8f86a6', { line: 1.3 }); form(ctx, oval(-7.5, -1, 3.4), '#f1e6cf', { line: 0, shade: 0 }); form(ctx, 'M-14 7C-14 1-1 1-1 7z', '#f1e6cf', { line: 0, shade: 0 });
      rod(ctx, 'M6-5H16M6 0.5H16M6 6H16M-16 12H16M-16 17H8', '#a59a86', 2.2);
    });
  },
  // A tape with Dae's song on it.
  song(ctx) {
    form(ctx, rr(-23, -15, 46, 31, 4), '#2fc9bd'); form(ctx, rr(-18, -11, 36, 17, 2.5), CREAM, { line: 1.3 }); rod(ctx, 'M-13-7H13', PINK, 2.6);
    for (const x of [-9, 9]) { form(ctx, oval(x, 0.5, 4.6), INK, { line: 0 }); form(ctx, oval(x, 0.5, 1.8), CREAM, { line: 0 }); }
    form(ctx, 'M-12 16L-9 9H9L12 16z', '#1f8f88', { line: 1.4 });
  },
  // Shop tabs
  decorate(ctx) {
    for (const x of [-18, 18]) form(ctx, rr(x - 2, -8, 4, 20, 1), STEEL, { line: 1.4 });
    form(ctx, rr(-22, 9, 44, 13, 3), WOOD, { inside: () => rod(ctx, 'M-24 15H24', '#8f5526', 1.2) });
    form(ctx, rr(-10, -3, 20, 9, 2.5), '#1a1650', { line: 1.4 }); rod(ctx, 'M-6 1.5H6', '#ff9cc8', 2.2);
    for (let i = 0; i < 5; i++) form(ctx, `M${-23 + i * 9.2}-18h9.2v12a4.6 4.6 0 0 1-9.2 0z`, i % 2 ? CREAM : PINK, { line: 1.4 });
    form(ctx, rr(-24, -22, 48, 6, 3), '#c22a6b');
  },
  tonight(ctx) {
    form(ctx, 'M5-20C-28-19-28 20 4 20C11 20 17 16 20 9C-3 14-10-10 5-20z', AMBER);
    shine(ctx, 'M-14-3Q-14-10-8-14', 2.6, 0.7);
    at(ctx, 13, -10, 0.38, 0.15, () => star(ctx, '#fff0b8')); at(ctx, 17, 3, 0.2, 0, () => star(ctx, '#fff0b8'));
  },
  // Scores and marks
  star: (ctx) => star(ctx),
  even(ctx) {
    cornDog(ctx, -1, -7, 1.02, 0, FRIED, '#d92b2b');
    rod(ctx, 'M-15 14H15M-14 8.5L-20 14L-14 19.5M14 8.5L20 14L14 19.5', '#3fe0d2', 3.6, INK);
  },
  flame(ctx) {
    form(ctx, 'M2-23C4-13 16-9 16 6C16 16 9 22 0 22C-10 22-16 15-16 6C-16 0-12-4-10-10C-7-8-6-6-5-3C-2-9-3-16 2-23z', '#f2542d');
    form(ctx, 'M1-6C3 0 9 3 9 10C9 16 5 19 0 19C-6 19-9 15-9 10C-9 6-6 4-5 1C-3 2-3 4-2 5C0 2 0-2 1-6z', AMBER, { line: 0, shade: 0 });
    form(ctx, 'M0 7C2 10 4 11 4 14C4 17 2 18 0 18C-3 18-4 16-4 14C-4 11-1 10 0 7z', '#fff1b8', { line: 0, shade: 0 });
  },
  clock(ctx) {
    for (const d of [-1, 1]) { rod(ctx, `M${d * 11} 15L${d * 15} 21`, '#2fc9bd', 3.6, INK); form(ctx, oval(d * 12, -16, 7.5, 5.5, d * 0.65), '#2fc9bd'); }
    form(ctx, oval(0, 2, 19), '#2fc9bd'); form(ctx, oval(0, 2, 14), CREAM, { line: 1.4 });
    rod(ctx, 'M0-6V2L6 6', INK, 2.8); form(ctx, oval(0, 2, 2), PINK, { line: 0 }); shine(ctx, 'M-16-2Q-14-9-9-12', 2.2, 0.8);
  },
  check(ctx) { form(ctx, oval(0, 0, 21), '#2fae62'); rod(ctx, 'M-10 1L-3 8L11-7', '#ffffff', 5.5, edge('#2fae62')); shine(ctx, 'M-16-5Q-13-13-6-16', 2.2, 0.6); },
  crown(ctx) {
    form(ctx, 'M-19 13L-23-9L-11-1L0-18L11-1L23-9L19 13z', AMBER); form(ctx, rr(-19, 10, 38, 8, 3), '#f2a32a');
    for (const [x, y, c] of [[-23, -10, PINK], [0, -19, '#2fc9bd'], [23, -10, PINK]] as const) form(ctx, oval(x * 0.95, y, 3.6), c, { line: 1.3 });
    form(ctx, oval(0, 5, 4, 4.5), '#e0322b', { line: 1.3 }); shine(ctx, 'M-15 7L-17-2', 2);
  },
  pen(ctx) {
    ctx.rotate(0.75);
    form(ctx, 'M-5 12L0 24L5 12z', AMBER); rod(ctx, 'M0 23V17', INK, 1.3);
    form(ctx, rr(-6, -22, 12, 34, 5), LEATHER); form(ctx, rr(-6.5, -4, 13, 5, 2), AMBER, { line: 1.3 }); rod(ctx, 'M3-19V-9', AMBER, 2.2); shine(ctx, 'M-3 3V8', 1.8);
  },
  lock(ctx) {
    rod(ctx, 'M-9-1V-9A9 9 0 0 1 9-9V-1', STEEL, 5, INK);
    form(ctx, rr(-16, -3, 32, 25, 6), AMBER); form(ctx, 'M-3.5 8A3.5 3.5 0 1 1 3.5 8L4.5 16H-4.5z', '#5b3413', { line: 0, shade: 0 }); shine(ctx, 'M-11 2H-5', 2.4, 0.8);
  },
  person(ctx) {
    form(ctx, 'M-21 24C-21 12-13 9-6 8H6C13 9 21 12 21 24z', '#2fa8c9');
    form(ctx, rr(-5, 2, 10, 11, 4), '#dba07a', { line: 1.4 });
    form(ctx, 'M-15-9C-17-28 17-28 15-9C16 0 14 5 11 7L-11 7C-14 5-16 0-15-9z', '#4a2a4f');
    form(ctx, 'M-11-9C-11-14 11-14 11-9C12 1 6 8 0 8C-6 8-12 1-11-9z', '#f2bd94');
    form(ctx, 'M-13-6C-14-24 13-24 13-7C9-9 6-11 4-14C0-9-7-8-13-6z', '#4a2a4f', { line: 1.4 });
    for (const d of [-4, 5]) form(ctx, oval(d, -2, 1.4, 2), INK, { line: 0 }); rod(ctx, 'M-2 3Q1 5 4 3', '#8f3a34', 1.5);
  },
  gift(ctx) {
    form(ctx, rr(-17, -3, 34, 24, 3), '#2fc9bd'); form(ctx, rr(-20, -10, 40, 10, 3), '#4fe0d3');
    form(ctx, rr(-4, -10, 8, 31, 1), PINK, { line: 1.3 });
    for (const d of [-1, 1]) form(ctx, `M0-10C${d * 4}-24 ${d * 18}-24 ${d * 16}-15C${d * 14}-10 ${d * 6}-10 0-10z`, PINK);
    form(ctx, oval(0, -11, 4, 3.5), '#ff8fbc', { line: 1.3 });
  },
} satisfies Record<string, (ctx: Ctx) => void>;
export type PictureId = keyof typeof PICTURES;

export const drawPicture = (ctx: Ctx, id: PictureId, x: number, y: number, scale = 1): void => stamp(ctx, `picture:${id}`, x, y, scale, PICTURES[id]);

const urls = new Map<PictureId, string>();
export function picture(id: PictureId, size = 48, name = ''): HTMLImageElement {
  let url = urls.get(id);
  if (!url) {
    const canvas = document.createElement('canvas');
    // A little over 48, as some of them reach past their box.
    canvas.width = canvas.height = 208;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(4, 4);
    drawPicture(ctx, id, 26, 26);
    url = canvas.toDataURL();
    urls.set(id, url);
  }
  const img = new Image(size, size);
  if (name) img.className = name;
  img.src = url;
  img.alt = '';
  img.draggable = false;
  return img;
}
/** Pictures with lettering are redrawn once the fonts are in. */
export const clearPictures = (): void => { urls.clear(); clearSprites(); };
