import { BALANCE } from '../data/balance';
import { drinkPart } from '../data/drinks';
import type { Drink } from '../logic/drinks';
import { isOver, isRipe } from '../logic/drinks';
import { at, oval, rod, rr, shine, stamp } from './art';
import { ALERT, box, CREAM, ellipse, INK, mix, noise } from './draw';
import type { Ctx, Rect } from './draw';
import { solid } from './solid';
import { lay, paintTin, sunk } from './tin';

const GLASS = '#cfe4fb';

/** The same lit, solid look as the ingredients. */
const lit = (ctx: Ctx, p: Path2D | string, fill: string, { line = 1.6, unit = 0.3, shade = 1, inside }: { line?: number; unit?: number; shade?: number; inside?: (ctx: Ctx) => void } = {}): void =>
  solid(ctx, p, fill, { round: Math.max(1.4, unit * 24), tall: 0.8, gloss: 0.55 * shade, tight: 18, bump: 0.1, grain: 0.3, tone: 0.08, line: line * 0.62, dusk: mix(fill, '#241040', 0.7), inside });

// Pieces

const star = (r: number): string => `M${Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * 0.52 : r; return `${(Math.cos(a) * d).toFixed(1)} ${(Math.sin(a) * d).toFixed(1)}`; }).join('L')}z`;
const JELLY = ['#ff4457', '#35c062', '#ffc21f', '#3c8ef5', '#ff74bd'];

/** One piece of a topping, about 16 across. */
function piece(c: Ctx, id: string, i: number): void {
  if (id === 'boba') { solid(c, oval(0, 0, 8), '#43211a', { reach: 13, round: 8, gloss: 1, tight: 22, line: 0.9, ink: '#170807', dusk: '#1a0810', drop: 1 }); c.fillStyle = 'rgba(255,240,228,.85)'; c.fill(oval(-2.8, -3.2, 2, 1.3, -0.6)); }
  else if (id === 'star_jelly') solid(c, star(10.5), '#ffcb1c', { reach: 15, round: 4, gloss: 0.8, tight: 18, line: 1.1, ink: '#9a5a00', dusk: '#c86a00', drop: 1 });
  else { const color = JELLY[i % JELLY.length]; solid(c, rr(-7, -7, 14, 14, 3), color, { reach: 14, round: 3.6, gloss: 0.95, tight: 16, line: 1, ink: mix(color, '#1a0a30', 0.6), dusk: mix(color, '#1a0a30', 0.5), drop: 1 }); c.fillStyle = 'rgba(255,255,255,.45)'; c.fill(rr(-4.6, -4.8, 5, 2.4, 1.2)); }
}
const cube = (c: Ctx): void => {
  solid(c, rr(-7.6, -7.6, 15.2, 15.2, 3.6), '#d3ebff', { reach: 14, round: 3.5, gloss: 0.9, tight: 16, line: 0.9, ink: '#5f8cbc', dusk: '#4a78b8', drop: 0.8 });
  c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(rr(-5, -5.2, 6, 2.6, 1.3));
};
/** A swirl of cream, 160 wide, standing on 0, 0. A small one has a bolder `line` round it. */
function cream(c: Ctx, line = 1.6): void {
  const soft = { gloss: 0.35, tight: 12, line, ink: line > 2 ? '#7a5fa8' : '#a58fc4', dusk: '#a48fd0' };
  for (const [y, rx, ry] of [[-13, 80, 21], [-37, 60, 19], [-58, 38, 15]]) {
    solid(c, oval(0, y, rx, ry), '#fffaf2', { ...soft, round: ry * 0.9 });
    // The ridges wind round it.
    c.save(); c.clip(oval(0, y, rx, ry));
    for (let i = -3; i < 4; i++) rod(c, `M${(i - 0.4) * rx * 0.34} ${y + ry}q${rx * 0.1} ${-ry} ${rx * 0.24} ${-ry * 2}`, 'rgba(150,124,196,.38)', 2.6);
    c.restore();
  }
  solid(c, 'M-20-66C-18-82-2-82 6-98C16-88 22-78 19-66C14-56-14-56-20-66z', '#fffaf2', { ...soft, round: 11 });
}

// Pictures for tickets and labels

/** What a flavour is made of, about 26 across. */
const EMBLEM: Record<string, (ctx: Ctx) => void> = {
  banana_milk: (ctx) => lit(ctx, 'M-12-6C-8 6 6 9 13 0C14-2 12-3 10-2C4 3-5 1-8-8C-9-10-13-9-12-6z', '#ffd023'),
  strawberry_milk: (ctx) => { lit(ctx, 'M0 11C-12 3-12-8 0-8C12-8 12 3 0 11z', '#e8263f', { line: 1.5 }); for (const [x, y] of [[-5, -2], [0, 1], [5, -2], [-2, 5], [3, 5]]) { ctx.fillStyle = '#ffe08a'; ctx.fill(oval(x, y, 0.9, 1.4)); } lit(ctx, 'M-8-8L-3-9L0-13L3-9L8-8L3-5L0-6L-3-5z', '#46a544', { line: 1.1 }); },
  milk_tea: (ctx) => { rod(ctx, 'M0-7C1-13 8-13 9-7', '#fff6e4', 1.4, INK); lit(ctx, rr(5.5, -8, 7, 6.5, 1.2), '#e2413f', { line: 1 }); lit(ctx, 'M-8-3L-4-8H4L8-3V11H-8z', '#fff6e4', { line: 1.4, inside: (c) => { c.fillStyle = '#7a431f'; c.fill(rr(-5.4, 1, 10.8, 8, 1.4)); } }); },
  matcha: (ctx) => { lit(ctx, 'M-12 9C-14-6-3-12 12-11C13 3 5 12-12 9z', '#2f8f2f', { line: 1.5 }); rod(ctx, 'M-12 9Q-2 1 8-7M-4 3L-5-4M1-1L0-7M0 1L7 1', '#c8f08a', 1.3); },
  taro: (ctx) => { lit(ctx, oval(0, 0, 11.5, 10.5), '#6a3c86', { line: 1.4 }); lit(ctx, oval(0, 0, 8.6, 7.6), '#f6eafc', { line: 0.8 }); for (const [x, y] of [[-4, -2], [1, -4], [4, 0], [0, 2], [-3, 4], [4, 4]]) { ctx.fillStyle = '#9a5cc8'; ctx.fill(oval(x, y, 1.1, 0.8)); } },
  blue_soda: (ctx) => { lit(ctx, oval(0, 0, 11), '#ffd91f', { line: 1.4 }); ctx.fillStyle = '#fffbe0'; ctx.fill(oval(0, 0, 8.8)); for (let i = 0; i < 6; i++) at(ctx, 0, 0, 1, i * 1.047, () => { ctx.fillStyle = '#ffe34d'; ctx.fill(new Path2D('M0-1.2L3.2-6.6Q0-9-3.2-6.6z')); }); },
};

/** A cup with a flat lid and a straw. Without the `lid` there is room for something on top. */
function cup(ctx: Ctx, color: string, lid: boolean, inside: (ctx: Ctx) => void): void {
  rod(ctx, 'M4-12L9-25H13', '#ff4f9a', 3, INK);
  lit(ctx, 'M-13-9H13L10 21Q9.5 24 6 24H-6Q-9.5 24-10 21z', GLASS, { inside: (c) => {
    c.fillStyle = color; c.fill(new Path2D('M-14-4Q-7-6 0-4.4T14-4.6V26H-14z'));
    rod(c, 'M-13-4Q-7-6 0-4.4T13-4.6', mix(color, '#ffffff', 0.5), 1.4);
    inside(c);
  } });
  if (lid) lit(ctx, 'M-15-8V-11.5H15V-8z', CREAM, { line: 1.5 });
  shine(ctx, 'M-9.5-3L-7.5 17', 2.4, 0.6);
}

/** Loose pieces in a little heap. */
const heap = (ctx: Ctx, id: string, spots: readonly (readonly [number, number, number])[], scale = 1): void => spots.forEach(([x, y, t], i) => at(ctx, x, y, scale, t, () => piece(ctx, id, i)));
const PICTURES: Record<string, (ctx: Ctx) => void> = {
  boba: (ctx) => heap(ctx, 'boba', [[-8, -9, 0], [7, -10, 0], [-15, 4, 0], [0, 2, 0], [15, 3, 0], [-8, 14, 0], [8, 14, 0]], 1.05),
  rainbow_jelly: (ctx) => heap(ctx, 'rainbow_jelly', [[-9, -9, -0.2], [9, -8, 0.3], [-13, 9, 0.25], [2, 7, -0.15], [16, 11, 0.4]], 1.12),
  star_jelly: (ctx) => heap(ctx, 'star_jelly', [[0, -11, 0.1], [-12, 8, -0.3], [12, 8, 0.35]], 1.32),
  whipped_cream: (ctx) => at(ctx, 0, 22, 0.29, 0, () => cream(ctx, 3.4)),
  ice: (ctx) => { for (const [x, y, t] of [[-10, 8, 0.3], [10, 7, -0.25], [0, -9, 0.1]]) at(ctx, x, y, 1.18, t, () => cube(ctx)); },
  no_ice: (ctx) => {
    at(ctx, 0, 0, 1.75, 0.12, () => cube(ctx));
    for (const [color, width] of [['#ffffff', 6], ['#dd1f3a', 4.2]] as const) { ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.moveTo(-14.8, -14.8); ctx.lineTo(14.8, 14.8); ctx.stroke(); }
  },
};
/** Everything here that has a picture of its own, ice included. */
export const isDrinkPicture = (id: string): boolean => id in EMBLEM || id in PICTURES;
export function paintDrinkPart(ctx: Ctx, id: string): void {
  ctx.save();
  if (id in EMBLEM) cup(ctx, drinkPart(id).color, true, (c) => at(c, 0, 9.5, 0.68, 0, () => EMBLEM[id](c))); else PICTURES[id](ctx);
  ctx.restore();
}

/** What is in a cup, however far it has got. */
export type Made = Pick<Drink, 'flavor' | 'top' | 'ice'>;
/** A finished drink with what is in it, for the counter. */
function paintMade(ctx: Ctx, { flavor, top, ice }: Made): void {
  const swirl = top === 'whipped_cream';
  if (top === 'whipped_cream') at(ctx, 0, -6, 0.17, 0, () => cream(ctx, 4));
  cup(ctx, flavor ? drinkPart(flavor).color : '#eaf3ff', !swirl, (c) => {
    if (ice) for (const [x, y, t] of [[-5, 0, 0.3], [5, 1, -0.3]]) at(c, x, y, 0.5, t, () => cube(c));
    if (top && !swirl) heap(c, top, [[-6, 12, 0.2], [0, 13, -0.2], [6, 12, 0.4], [-4, 19, 0], [3, 19.5, 0.3]], 0.42);
  });
}
export const drawMade = (ctx: Ctx, d: Made, x: number, y: number, scale: number): void => stamp(ctx, `made:${d.flavor}:${d.top}:${d.ice}`, x, y, scale, (c) => paintMade(c, d));

// The big cup, being filled

/** The cup on its stand: its middle, the inside floor and rim, and half its width at each. */
export const CUP = { x: 505, floor: 548, rim: 296, low: 68, high: 92 };
export const cupY = (fill: number): number => CUP.floor - fill * (CUP.floor - CUP.rim);
/** Half the width of the glass at a height. */
export const halfAt = (y: number): number => CUP.low + ((CUP.floor - y) / (CUP.floor - CUP.rim)) * (CUP.high - CUP.low);
/** The button at the end of the line, which stops the pour. */
export const STOP = { x: CUP.x + halfAt(cupY(BALANCE.drinks.pour.line)) + 47, y: cupY(BALANCE.drinks.pour.line), r: 41 };

/** The far side of the glass, then the near side with the light on it. Both are painted round the middle of the glass. */
const SHAPE = `M${-CUP.high} -140L${-CUP.low} 118Q${-CUP.low + 2} 134 ${-CUP.low + 18} 134H${CUP.low - 18}Q${CUP.low - 2} 134 ${CUP.low} 118L${CUP.high} -140z`;
function glassBack(c: Ctx): void {
  const g = c.createLinearGradient(-CUP.high, 0, CUP.high, 0);
  for (const [p, q] of [[0, 'rgba(196,216,248,.72)'], [0.14, 'rgba(226,240,255,.36)'], [0.5, 'rgba(226,240,255,.24)'], [0.86, 'rgba(206,224,252,.4)'], [1, 'rgba(150,172,220,.75)']] as const) g.addColorStop(p, q);
  c.fillStyle = g; c.fill(new Path2D(SHAPE));
  c.fillStyle = 'rgba(70,84,150,.28)'; c.fill(oval(0, -140, CUP.high, 11));
  c.strokeStyle = '#4c5a90'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, Math.PI, Math.PI * 2); c.stroke();
}
function glassFront(c: Ctx): void {
  const shape = new Path2D(SHAPE);
  c.save(); c.clip(shape);
  // Thicker glass bends the light at the sides and in the base.
  const g = c.createLinearGradient(-CUP.high, 0, CUP.high, 0);
  for (const [p, q] of [[0, 'rgba(70,84,150,.5)'], [0.07, 'rgba(255,255,255,.12)'], [0.3, 'rgba(255,255,255,0)'], [0.72, 'rgba(255,255,255,0)'], [0.9, 'rgba(60,60,120,.16)'], [1, 'rgba(50,60,130,.52)']] as const) g.addColorStop(p, q);
  c.fillStyle = g; c.fillRect(-100, -150, 200, 300);
  const base = c.createLinearGradient(0, 112, 0, 134);
  base.addColorStop(0, 'rgba(255,255,255,.55)'); base.addColorStop(0.35, 'rgba(190,210,245,.35)'); base.addColorStop(1, 'rgba(70,84,150,.6)');
  c.fillStyle = base; c.fill(new Path2D('M-90 118Q0 130 90 118V140H-90z'));
  c.filter = `blur(${1.2 * c.getTransform().a}px)`;
  c.fillStyle = 'rgba(255,255,255,.62)'; c.fill(new Path2D('M-75-112Q-68-116-61-112L-50 78Q-54 86-59 78z'));
  c.fillStyle = 'rgba(255,255,255,.34)'; c.fill(new Path2D('M-50-108H-44L-38 40H-42z'));
  c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(new Path2D('M76-100L81-98L65 90L61 86z'));
  c.restore();
  c.lineJoin = 'round'; c.strokeStyle = '#4c5a90'; c.lineWidth = 3; c.stroke(new Path2D(SHAPE.replace('z', '')));
  c.strokeStyle = '#6f80b6'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, 0, Math.PI); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, 0.1, Math.PI - 0.1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, Math.PI + 0.1, Math.PI * 2 - 0.1); c.stroke();
}
/** Half as tall again as the glass is wide, so nothing is cut off. */
const pane = (ctx: Ctx, part: string, draw: (c: Ctx) => void): void => stamp(ctx, `glass:${part}`, CUP.x, 422, 1, draw, 104, { tall: 160, glow: false, most: 4 });


/** A scoop of a topping lying on the bottom of the cup. */
const BED: Record<string, { count: number; scale: number }> = { boba: { count: 26, scale: 1.45 }, rainbow_jelly: { count: 20, scale: 1.55 }, star_jelly: { count: 14, scale: 1.75 } };
const drawBed = (ctx: Ctx, id: string, y: number): void => stamp(ctx, `bed:${id}`, CUP.x, y, 1, (c) => {
  const { count, scale } = BED[id];
  for (let i = 0; i < count; i++) {
    const row = i / count;
    const x = (((i * 0.618034 + 0.35) % 1) - 0.5) * 2 * (CUP.low - 1 - scale * 8 + row * 5);
    at(c, x, 20 - row * 46 - noise(i + 4) * 6, scale, id === 'boba' ? 0 : (noise(i * 3) - 0.5) * 1.6, () => piece(c, id, i));
  }
}, 80, { tall: 60, glow: false, most: 4 });

export interface CupLook {
  /** Lights the line up while pouring, and tips the surface a little. */
  glow?: number; sway?: number;
  /** How far the topping and the ice have fallen, and how far down the lid is, 0 to 1. */
  drop?: number; fall?: number; lid?: number;
  /** Leaves out the line to stop at. */
  bare?: boolean;
  /** Stops at the line by itself, so there is a sensor there and not a button. */
  auto?: boolean;
}
export function drawCup(ctx: Ctx, d: Drink, { glow = 0, sway = 0, drop = 1, fall = 1, lid = d.score === null ? 0 : 1, bare = lid > 0, auto = false }: CupLook = {}): void {
  const { x, floor, rim, low, high } = CUP;
  const shape = new Path2D();
  shape.addPath(new Path2D(SHAPE), new DOMMatrix().translate(x, 422));
  ellipse(ctx, x + 8, floor + 14, low + 32, 15, 'rgba(20,15,46,.22)'); ellipse(ctx, x + 3, floor + 11, low + 8, 9, 'rgba(20,15,46,.4)');
  pane(ctx, 'back', glassBack);
  ctx.save();
  // Open at the top, for things falling in.
  const open = new Path2D(shape); open.rect(x - high, rim - 400, high * 2, 404);
  ctx.clip(open);
  const top = cupY(d.fill);
  const color = d.flavor ? drinkPart(d.flavor).color : '#ffffff';
  const deep = mix(color, '#3a1030', 0.6);
  if (d.fill > 0) {
    ctx.save(); ctx.clip(shape);
    const g = ctx.createLinearGradient(0, top, 0, floor);
    g.addColorStop(0, mix(color, '#ffffff', 0.2)); g.addColorStop(0.25, color); g.addColorStop(1, mix(color, deep, 0.3));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - high, top + sway); ctx.quadraticCurveTo(x, top - 6, x + high, top - sway); ctx.lineTo(x + high, floor + 14); ctx.lineTo(x - high, floor + 14); ctx.closePath(); ctx.fill();
    // Darker where it curves away.
    const round = ctx.createLinearGradient(x - high, 0, x + high, 0);
    round.addColorStop(0, 'rgba(60,20,50,.34)'); round.addColorStop(0.3, 'rgba(255,255,255,.1)'); round.addColorStop(0.62, 'rgba(60,20,50,0)'); round.addColorStop(1, 'rgba(60,20,50,.42)');
    ctx.fillStyle = round; ctx.fillRect(x - high, top, high * 2, floor + 14 - top);
    const half = halfAt(top);
    ellipse(ctx, x, top + 1.5, half, 10, mix(color, deep, 0.4)); ellipse(ctx, x, top, half, 9, mix(color, '#ffffff', 0.4)); ellipse(ctx, x - half * 0.3, top - 2, half * 0.45, 3.4, 'rgba(255,255,255,.4)');
    ctx.restore();
  }
  const bed = d.top && BED[d.top] ? 52 : 0;
  const above = (k: number, far: number) => (1 - k ** 2) * far;
  if (bed) drawBed(ctx, d.top!, floor - 24 - above(drop, 330));
  if (d.ice) for (let i = 2; i >= 0; i--) {
    const down = floor - 24 - bed - i * 30;
    const y = Math.max(d.fill > 0 ? Math.min(down, top + 18 + i * 9) : down, rim + 14);
    // Sunk in the drink, a cube takes on some of its colour.
    ctx.save(); ctx.translate(x + [-34, 32, -2][i], y - above(Math.min(1, fall * 1.3 - i * 0.15), 330)); ctx.rotate([0.25, -0.3, 0.6][i]); ctx.globalAlpha *= d.fill > 0 && y > top + 30 ? 0.7 : 0.92;
    stamp(ctx, 'cube', 0, 0, 2.7, cube, 11, { glow: false, most: 8 });
    ctx.restore();
  }
  if (d.flowing) for (let i = 0; i < 9; i++) { const r = 2.5 + noise(i + 3) * 3; const bx = x + (noise(i + Math.floor(d.fill * 40)) - 0.5) * 70, by = top + 6 + noise(i * 3) * 30; ellipse(ctx, bx, by, r, r, 'rgba(255,255,255,.4)'); ellipse(ctx, bx - r * 0.3, by - r * 0.3, r * 0.35, r * 0.35, 'rgba(255,255,255,.95)'); }
  if (d.top === 'whipped_cream') {
    const rests = d.fill > 0 ? top + 5 : floor + 6 - (d.ice ? 104 : 0);
    stamp(ctx, 'cream', x, rests - above(drop, 330) - 46 * (halfAt(rests) / 84), halfAt(rests) / 84, (c) => { c.translate(0, 46); cream(c); }, 88, { tall: 58, glow: false, most: 4 });
  }
  ctx.restore();
  // Left too long, it runs over the rim.
  if (d.fill >= 1) for (const [k, len] of [[-0.97, 150], [-0.7, 70], [0.55, 90], [0.97, 190]]) { const r = { x: x + k * high - 7, y: rim - 16, w: 14, h: len }; box(ctx, r, 7, mix(color, deep, 0.45)); box(ctx, { ...r, w: 11.5, h: len - 2 }, 6, color); box(ctx, { x: r.x + 2.5, y: r.y + 5, w: 3, h: len - 16 }, 1.5, 'rgba(255,255,255,.6)'); }
  pane(ctx, 'front', glassFront);
  if (lid > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, lid * 2);
    stamp(ctx, 'lid', x, rim - 60 - (1 - lid) * 130, 1, (c) => {
      const hard = { round: 12, gloss: 0.9, tight: 18, line: 1.8, ink: '#4c5a90', dusk: '#3a3a80' };
      solid(c, 'M14 4L26-58H48L45-46H36L27 6z', '#ff4f9a', { ...hard, round: 6, ink: '#6a1048', dusk: '#8a1458' });
      c.save(); c.globalAlpha = 0.5; solid(c, 'M-88 38C-86 2-54-16 0-16C54-16 86 2 88 38z', '#dfeeff', hard); c.restore();
      rod(c, 'M-70 24C-62 8-46-1-24-5', 'rgba(255,255,255,.9)', 6);
      solid(c, rr(-99, 34, 198, 20, 8), '#fff6e6', { ...hard, round: 7 });
    }, 108, { tall: 112, glow: false, most: 4 });
    ctx.restore();
  }
  if (bare) return;
  // The line to stop at runs right into its button, which stands up out of the counter while there is something to stop.
  const { line, full } = BALANCE.drinks.pour;
  const y = cupY(line), w = halfAt(y), near = (cupY(line - full) - cupY(line + full)) / 2;
  const now = isRipe(d) && !isOver(d), up = d.flowing;
  ctx.save(); ctx.globalAlpha = now ? 0.95 : 0.4 + glow * 0.35; box(ctx, { x: x - w, y: y - near, w: w * 2 + 14, h: near * 2 }, 4, '#27c46b'); ctx.restore();
  if (auto) { drawSensor(ctx, now, up, glow); return; }
  drawStop(ctx, isOver(d) ? 'late' : now ? 'now' : 'wait', up, glow);
}
/** Clipped over the rim, with an eye level with the line. It is amber as it watches, and green once the cup is full enough. */
function drawSensor(ctx: Ctx, full: boolean, busy: boolean, glow: number): void {
  const { x, y } = STOP, color = full ? '#2fd873' : busy ? '#ffb531' : '#5a7a9a';
  stamp(ctx, 'sensor', x - 4, y - 24, 1, (c) => {
    solid(c, 'M-34-46Q-34-60-20-60H4Q20-60 20-44V10H6V-40Q6-46 0-46H-18V-26H-34z', '#c8d0e6', { ...STEEL, round: 6, line: 1.8 });
    solid(c, rr(-24, -12, 58, 66, 14), '#ff5fa2', { gloss: 0.9, tight: 16, dusk: '#7a1850', ink: '#5a1040', round: 12, line: 2.2 });
    c.fillStyle = '#15132e'; c.fill(oval(5, 24, 21, 21));
  }, 66, { tall: 66, glow: false, most: 4 });
  ctx.save();
  if (full || busy) { ctx.shadowColor = color; ctx.shadowBlur = 16 + glow * 18; }
  ellipse(ctx, x + 1, y, 15.5, 15.5, color);
  ctx.restore();
  ellipse(ctx, x - 4, y - 6, 5, 3.4, 'rgba(255,255,255,.75)');
}
function drawStop(ctx: Ctx, is: 'wait' | 'now' | 'late', up: boolean, glow: number): void {
  const { x, y, r } = STOP;
  const color = is === 'late' ? ALERT : is === 'now' ? '#2fd873' : '#1c8f58';
  const lift = up ? 9 : 0;
  ctx.save();
  // Nothing to stop, so it lies flat and dim.
  if (!up && is === 'wait') ctx.globalAlpha *= 0.55;
  ellipse(ctx, x, y + 4, r + 3, r + 3, INK);
  ellipse(ctx, x, y + 4, r - 1, r - 1, mix(color, '#0c0a2a', 0.5));
  if (up && is !== 'wait') { ctx.shadowColor = color; ctx.shadowBlur = 22 + glow * 26; }
  ellipse(ctx, x, y - lift, r, r, INK);
  ctx.shadowBlur = 0;
  ellipse(ctx, x, y - lift, r - 5, r - 5, is === 'now' ? '#ffffff' : mix(color, '#ffffff', 0.45));
  ellipse(ctx, x, y - lift, r - 9, r - 9, color);
  ellipse(ctx, x, y - lift - (r - 9) * 0.5, (r - 9) * 0.66, (r - 9) * 0.3, 'rgba(255,255,255,.28)');
  ctx.translate(x, y - lift);
  ctx.beginPath();
  if (is === 'late' && !up) { ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); } else { ctx.moveTo(-16, 1); ctx.lineTo(-4, 13); ctx.lineTo(17, -12); }
  ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 9.5; ctx.stroke();
  ctx.restore();
}
/** The same cup at another place and size, by the middle of its base. */
export const cupAt = (ctx: Ctx, d: Drink, x: number, y: number, scale: number, look: CupLook = {}): void =>
  at(ctx, x, y, scale, 0, () => { ctx.translate(-CUP.x, -CUP.floor); drawCup(ctx, d, look); });

// Tins

/** A steel tin with a topping or ice in it, 92 wide at scale 1. */
export function drawTub(ctx: Ctx, id: string, x: number, y: number, scale: number): void {
  ellipse(ctx, x + 3 * scale, y + 34 * scale, 48 * scale, 8 * scale, 'rgba(24,22,56,.32)');
  stamp(ctx, `tub:${id}`, x, y, scale, (c) => {
    paintTin(c);
    if (id === 'whipped_cream') sunk(c, '#e6dcf4', () => { for (const [dx, dy, s] of [[-22, 12, 0.3], [20, 11, 0.31], [-1, 24, 0.33]]) at(c, dx, dy, s, 0, () => cream(c)); });
    else if (id === 'ice') sunk(c, '#7fa8d6', () => lay(20, (dx, dy, i) => at(c, dx, dy, 0.92, noise(i * 7) * 1.5, () => cube(c)), -8));
    else sunk(c, id === 'boba' ? '#1c0c0c' : id === 'star_jelly' ? '#b06a00' : '#5a2a78', () => lay({ boba: 34, star_jelly: 26 }[id] ?? 32, (dx, dy, i) => at(c, dx, dy, id === 'star_jelly' ? 0.95 : 0.8, id === 'boba' ? 0 : noise(i * 7) * 1.5, () => piece(c, id, i)), -8));
  }, 52, { tall: 46, glow: false, most: 4 });
}

// The machine

const STEEL = { gloss: 0.85, tight: 16, dusk: '#1c1c46', ink: '#2a2850' };
/** A panel of light down something smooth, `w` either side of the middle. */
const gleam = (c: Ctx, x: number, w: number, y: number, h: number, stops: readonly (readonly [number, string])[]): void => { const g = c.createLinearGradient(x - w, 0, x + w, 0); for (const [p, q] of stops) g.addColorStop(p, q); c.fillStyle = g; c.fillRect(x - w, y, w * 2, h); };


const ENAMEL = [[0, '#ffd3e4'], [0.05, '#ffb3d0'], [0.1, '#f58db6'], [0.5, '#e578a4'], [1, '#a83c6e']] as const;

/** The machine: a pink cabinet for the tanks across the back, and a stand for the cup in the middle of it. */
export function drawMachine(ctx: Ctx, { x, y, w, h }: Rect, stand: Rect): void {
  const enamel = (c: Ctx, p: Path2D, t: number, b: number): void => {
    const g = c.createLinearGradient(0, t, 0, b);
    for (const [q, tone] of ENAMEL) g.addColorStop(q, tone);
    c.fillStyle = g; c.fill(p); c.strokeStyle = '#5a1840'; c.lineWidth = 2.4; c.stroke(p);
  };
  stamp(ctx, `stand:${stand.w}x${stand.h}`, stand.x + stand.w / 2, stand.y + stand.h / 2, 1, (c) => {
    const l = -stand.w / 2, t = -stand.h / 2, k = c.getTransform().a;
    c.save(); c.filter = `blur(${7 * k}px)`; c.fillStyle = 'rgba(16,14,44,.6)'; c.fillRect(l + 4, -t - 14, stand.w + 4, 20); c.restore();
    enamel(c, rr(l, t, stand.w, stand.h, 18), t, -t);
    const hole = rr(l + 13, t + 4, stand.w - 26, stand.h - 18, 12), W = stand.w - 26, floor = -t - 58;
    const g = c.createLinearGradient(0, t, 0, -t); g.addColorStop(0, '#12103a'); g.addColorStop(1, '#4a4a80');
    c.save(); c.clip(hole); c.fillStyle = g; c.fillRect(l, t, stand.w, stand.h);
    gleam(c, 0, W / 2, t, stand.h, [[0, 'rgba(6,4,24,.6)'], [0.16, 'rgba(6,4,24,.05)'], [0.42, 'rgba(255,255,255,.1)'], [0.8, 'rgba(6,4,24,.05)'], [1, 'rgba(6,4,24,.55)']]);
    // The floor of it is a steel grille for drips.
    const s = c.createLinearGradient(0, floor, 0, floor + 44); s.addColorStop(0, '#6d7596'); s.addColorStop(0.5, '#c2c9de'); s.addColorStop(1, '#7c84a4');
    c.fillStyle = s; c.fillRect(l, floor, stand.w, 60);
    for (let i = 1; i < 16; i++) { const bx = -W / 2 + (W * i) / 16; rod(c, `M${bx * 0.94} ${floor + 8}L${bx} ${floor + 36}`, '#23254a', 3); }
    c.restore();
    c.strokeStyle = '#4a1838'; c.lineWidth = 2.5; c.stroke(hole);
  }, Math.ceil(stand.w / 2) + 14, { tall: Math.ceil(stand.h / 2) + 16, glow: false, most: 2 });
  stamp(ctx, `cabinet:${w}x${h}`, x + w / 2, y + h / 2, 1, (c) => {
    const l = -w / 2, t = -h / 2, k = c.getTransform().a;
    c.save(); c.filter = `blur(${7 * k}px)`; c.fillStyle = 'rgba(16,14,44,.6)'; c.fillRect(l + 4, -t - 10, w + 2, 18); c.restore();
    const body = rr(l, t, w, h, 18);
    enamel(c, body, t, -t);
    c.save(); c.clip(body); gleam(c, 0, w / 2, t, h, [[0, 'rgba(90,16,60,.5)'], [0.018, 'rgba(255,240,248,.55)'], [0.05, 'rgba(255,255,255,0)'], [0.95, 'rgba(90,16,60,0)'], [1, 'rgba(70,10,60,.6)']]); c.restore();
    rod(c, `M${l + 18} ${t + 4}H${-l - 18}`, 'rgba(255,255,255,.9)', 2.4);
  }, Math.ceil(w / 2) + 14, { tall: Math.ceil(h / 2) + 14, glow: false, most: 2 });
}

/** One tank of it, full of its flavour. Null is one with nothing in it yet, and its shutter down. */
export function drawFlavor(ctx: Ctx, r: Rect, id: string | null, on = false): void {
  const mid = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
  stamp(ctx, `tank:${id}:${Math.round(r.w)}x${Math.round(r.h)}`, mid.x, mid.y, 1, (c) => {
    const w = r.w - 8, h = r.h - 8, l = -w / 2, t = -h / 2;
    const glass = rr(l, t, w, h, 16);
    solid(c, rr(l - 2, t - 2, w + 4, h + 4, 18), '#c6cde2', { ...STEEL, round: 5, line: 1.5, drop: 2 });
    c.save(); c.clip(rr(l + 4, t + 4, w - 8, h - 8, 12));
    if (!id) for (let y = t; y < -t; y += 13) { const s = c.createLinearGradient(0, y, 0, y + 13); s.addColorStop(0, '#9aa2c0'); s.addColorStop(0.35, '#7a82a4'); s.addColorStop(0.85, '#4c5278'); s.addColorStop(1, '#23254a'); c.fillStyle = s; c.fillRect(l, y, w, 13); }
    else {
      const { color } = drinkPart(id);
      c.fillStyle = '#2a2850'; c.fill(glass);
      const g = c.createLinearGradient(0, t + 16, 0, -t); g.addColorStop(0, mix(color, '#ffffff', 0.18)); g.addColorStop(0.3, color); g.addColorStop(1, mix(color, '#3a1030', 0.25));
      c.fillStyle = g; c.fillRect(l, t + 18, w, h);
      c.fillStyle = mix(color, '#ffffff', 0.5); c.fill(oval(0, t + 18, w / 2, 5));
      for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(255,255,255,.35)'; c.fill(oval((noise(i * 3) - 0.5) * (w - 24), t + 30 + noise(i * 3 + 1) * (h - 40), 1.4 + noise(i) * 2.2)); }
      gleam(c, 0, w / 2, t, h, [[0, 'rgba(30,20,70,.45)'], [0.08, 'rgba(255,255,255,.1)'], [0.13, 'rgba(255,255,255,.7)'], [0.2, 'rgba(255,255,255,.06)'], [0.8, 'rgba(30,20,70,0)'], [1, 'rgba(30,20,70,.45)']]);
      // A round label with what it is made of.
      c.fillStyle = 'rgba(30,20,60,.3)'; c.fill(oval(2, 11, 37));
      c.fillStyle = '#fffaf0'; c.fill(oval(0, 8, 36)); c.strokeStyle = mix(color, '#2a1040', 0.55); c.lineWidth = 3; c.stroke(oval(0, 8, 36));
      at(c, 0, 8, 1.85, 0, () => EMBLEM[id](c));
    }
    c.restore();
    c.strokeStyle = '#33335a'; c.lineWidth = 1.4; c.stroke(rr(l + 4, t + 4, w - 8, h - 8, 12));
  }, Math.ceil(r.w / 2) + 4, { tall: Math.ceil(r.h / 2) + 4, glow: false, most: 2 });
  if (!on) return;
  ctx.save(); ctx.shadowColor = '#fff0b0'; ctx.shadowBlur = 18; box(ctx, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, 17, undefined, '#ffe08a', 6); ctx.restore();
}

/** The one spout, over the cup, and whatever is running out of it down to `to`. */
export function drawSpout(ctx: Ctx, x: number, y: number, flow: { id: string; to: number } | null, wide = 24): void {
  if (flow) {
    const { color } = drinkPart(flow.id);
    const g = ctx.createLinearGradient(x - wide / 2, 0, x + wide / 2, 0);
    g.addColorStop(0, mix(color, '#3a1030', 0.4)); g.addColorStop(0.28, mix(color, '#ffffff', 0.75)); g.addColorStop(0.45, color); g.addColorStop(1, mix(color, '#3a1030', 0.45));
    // It narrows a little as it falls.
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - wide / 2, y); ctx.quadraticCurveTo(x - wide * 0.36, y + 30, x - wide * 0.38, flow.to); ctx.lineTo(x + wide * 0.38, flow.to); ctx.quadraticCurveTo(x + wide * 0.36, y + 30, x + wide / 2, y); ctx.fill();
  }
  stamp(ctx, 'spout', x, y - 14, 1, (c) => {
    solid(c, rr(-34, -24, 68, 20, 7), '#aeb6d0', { ...STEEL, round: 7, line: 1.5 });
    solid(c, 'M-20-6H20L16 16Q0 21-16 16z', '#cfd6ea', { ...STEEL, round: 10, line: 1.5 });
    c.fillStyle = '#15132e'; c.fill(oval(0, 15.5, 12, 2.6));
  }, 40, { tall: 28, glow: false, most: 4 });
}
