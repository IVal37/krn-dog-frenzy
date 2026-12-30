import type { CatId } from '../data/cats';
import { at, form, oval, rod } from './art';
import { ellipse, mix } from './draw';
import type { Ctx } from './draw';

/**
 * The strays: big round heads, little bodies and clean flat shapes. Each is drawn about 115 tall sitting, with its feet
 * at 0, 0, and looks to the right when it is side on. Nothing is kept as a picture, so they are sharp at any size.
 */
export type Pose = 'sit' | 'walk' | 'eat' | 'sleep' | 'loaf' | 'play';
/** `wide` is wide awake and hopeful. */
export type Face = 'calm' | 'happy' | 'asleep' | 'wide';

interface Colors { fur: string; belly: string; mark: string; eye: string; patch: string }
interface Coat extends Colors { size: number; round: number; stripes?: boolean; patches?: boolean; fluffy?: boolean; notch?: boolean; socks?: boolean; masked?: boolean }
const COATS: Record<CatId, Coat> = {
  // A scruffy ginger with a bite out of one ear.
  ginger: { fur: '#f7a44f', belly: '#fff0da', mark: '#d9722e', eye: '#7ccf5a', patch: '#d9722e', size: 0.98, round: 1, stripes: true, notch: true },
  // Big, grey and round.
  smoke: { fur: '#9dabd2', belly: '#eaeefb', mark: '#6c7aa8', eye: '#ffc24b', patch: '#6c7aa8', size: 1.08, round: 1.2, stripes: true },
  // Slim and black, with white socks.
  soot: { fur: '#544c80', belly: '#f6f1ff', mark: '#3d3664', eye: '#ffdc4f', patch: '#3d3664', size: 0.98, round: 0.9, socks: true },
  // Long-haired, with patches.
  mochi: { fur: '#fff2e0', belly: '#ffffff', mark: '#f0994a', eye: '#5cc4f0', patch: '#6b5870', size: 1.02, round: 1.06, patches: true, fluffy: true },
  // Pale lilac, with a striped tail and jumper, and a mask that fools nobody.
  bandit: { fur: '#c9b6e6', belly: '#f7f0ff', mark: '#6a5796', eye: '#5ff0c0', patch: '#6a5796', size: 0.9, round: 0.98, stripes: true, masked: true },
};
const NOSE = '#f47c9c';
const DARK = '#2a1740';

/** How one is drawn this time: its colours in this light, and which side the pink sign is on. */
interface Look extends Coat { line: string; dim: (color: string) => string; side: number }
const looks = new Map<string, Look>();
function lookOf(id: CatId, lit: number, flip: boolean): Look {
  const step = Math.round(Math.min(1, Math.max(0, lit)) * 12), key = `${id}${step}${flip}`;
  let l = looks.get(key);
  if (!l) {
    const c = COATS[id], dim = (color: string) => mix(color, '#2b1a5c', (1 - step / 12) * 0.5);
    l = { ...c, fur: dim(c.fur), belly: dim(c.belly), mark: dim(c.mark), patch: dim(c.patch), dim, line: mix(dim(c.fur), DARK, c.socks ? 0.88 : 0.74), side: flip ? -1 : 1 };
    looks.set(key, l);
  }
  return l;
}

/** The part of a shape that sticks out when it is moved: a clean strip along one side of it. */
function strip(ctx: Ctx, p: Path2D, dx: number, dy: number, color: string): void {
  const q = new Path2D(p);
  q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy]));
  ctx.fillStyle = color;
  ctx.fill(q, 'evenodd');
}
/** One flat shape, with a soft shadow below, the lamp on top and the pink sign at its side. */
function blob(ctx: Ctx, l: Look, shape: Path2D | string, fill: string, inside?: () => void, low = 7): void {
  const p = typeof shape === 'string' ? new Path2D(shape) : shape;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = l.line; ctx.lineWidth = 4.4; ctx.stroke(p);
  ctx.save(); ctx.clip(p);
  ctx.fillStyle = fill; ctx.fill(p);
  inside?.();
  strip(ctx, p, 0, -low, 'rgba(66,26,110,.2)');
  strip(ctx, p, -2.2 * l.side, 0.6, 'rgba(255,110,180,.5)');
  strip(ctx, p, 0, 2.2, 'rgba(255,238,190,.5)');
  ctx.restore();
}
const limb = (ctx: Ctx, l: Look, d: string, color: string, width: number): void => { rod(ctx, d, l.line, width + 4.4); rod(ctx, d, color, width); };

/** Round 0, 0, and 76 or so across. `dx` and `dy` are where it is looking. */
function head(ctx: Ctx, l: Look, face: Face, blink: boolean, dx = 0, dy = 0, chew = 0): void {
  for (const d of [-1, 1]) {
    const own = l.patches ? (d > 0 ? l.patch : l.mark) : l.fur;
    const cut = l.notch && d > 0;
    blob(ctx, l, cut ? 'M8-24C14-34 20-42 25-44L26-37L32-39C36-30 37-20 35-8z' : `M${d * 8}-24C${d * 14}-36 ${d * 23}-46 ${d * 29}-45C${d * 35}-43 ${d * 37}-22 ${d * 35}-8z`, own, () => {
      ctx.fillStyle = mix(l.dim(NOSE), own, 0.25);
      ctx.fill(new Path2D(`M${d * 16}-24C${d * 20}-32 ${d * 25}-38 ${d * 28}-${cut ? 32 : 38}C${d * 31}-32 ${d * 31}-20 ${d * 30}-12z`));
    }, 0);
  }
  // The long-haired one has a tuft on each cheek.
  blob(ctx, l, l.fluffy ? 'M-38 0C-38-21-22-31 0-31C22-31 38-21 38 0Q40 6 46 9Q43 13 38 13Q39 18 43 21Q36 24 30 22C22 27 12 29 0 29C-12 29-22 27-30 22Q-36 24-43 21Q-39 18-38 13Q-43 13-46 9Q-40 6-38 0z' : 'M-38 3C-39-21-22-31 0-31C22-31 39-21 38 3C37 22 20 29 0 29C-20 29-37 22-38 3z', l.fur, () => {
    if (l.patches) { ellipse(ctx, 27, -20, 22, 20, l.patch, 0.5); ellipse(ctx, -30, -24, 17, 16, l.mark, -0.4); }
    // A white blaze that widens into the cheeks.
    if (l.socks) { ctx.fillStyle = l.belly; ctx.fill(new Path2D(`M${dx * 0.7}-19C${dx * 0.7 + 3.4}-8 ${dx + 4} ${4 + dy} ${dx + 10} ${9 + dy}C${dx + 24} ${11 + dy} ${dx + 24} 32 ${dx} 32C${dx - 24} 32 ${dx - 24} ${11 + dy} ${dx - 10} ${9 + dy}C${dx - 4} ${4 + dy} ${dx * 0.7 - 3.4}-8 ${dx * 0.7}-19z`)); }
    else ellipse(ctx, dx, 17 + dy, 16, 11.5, l.belly);
    if (l.stripes) {
      rod(ctx, `M${dx * 0.5}-33V-17M${dx * 0.5 - 10}-33L${dx * 0.5 - 8.5}-21M${dx * 0.5 + 10}-33L${dx * 0.5 + 8.5}-21`, l.mark, 4.6);
      for (const d of [-1, 1]) rod(ctx, `M${d * 41} 2L${d * 32} 3.5M${d * 40} 11L${d * 32} 10.5`, l.mark, 4);
    }
  }, 6);
  for (const d of [-1, 1]) ellipse(ctx, dx + d * 25, 14 + dy, 6.4, 4, 'rgba(255,104,146,.42)');
  // Whiskers, short and only just there.
  rod(ctx, `M${dx - 33} 9L${dx - 45} 6M${dx - 33} 15L${dx - 45} 16M${dx + 33} 9L${dx + 45} 6M${dx + 33} 15L${dx + 45} 16`, 'rgba(255,250,240,.6)', 1.5);

  if (l.masked) {
    ctx.save(); ctx.clip(new Path2D('M-38 3C-39-21-22-31 0-31C22-31 39-21 38 3C37 22 20 29 0 29C-20 29-37 22-38 3z'));
    const mask = '#2c2348', y = 3 + dy;
    rod(ctx, `M-42 ${y - 1}Q${dx} ${y - 9} 42 ${y - 1}`, mask, 6.5);
    for (const d of [-1, 1]) ellipse(ctx, dx + d * 17, y, 13.6, 13.4, mask);
    ctx.restore();
    // The knot, over one ear.
    limb(ctx, l, `M36 ${1 + dy}L48 ${-6 + dy}M36 ${1 + dy}L49 ${7 + dy}`, '#2c2348', 4.4); ellipse(ctx, 37, 1 + dy, 4, 4, '#4a3d74');
  }
  const shut = blink || face === 'asleep' || face === 'happy';
  const ink = l.socks ? '#1d1236' : DARK;
  for (const d of [-1, 1]) {
    const x = dx + d * 17, y = 3 + dy;
    if (shut) {
      const color = l.socks || l.masked ? '#fbeaff' : ink;
      rod(ctx, face === 'happy' ? `M${x - 6.5} ${y + 2}Q${x} ${y - 7} ${x + 6.5} ${y + 2}` : `M${x - 6.5} ${y}Q${x} ${y + 6} ${x + 6.5} ${y}`, color, 3);
      continue;
    }
    const big = face === 'wide' ? 1.14 : 1;
    if (l.socks || l.masked) ellipse(ctx, x, y, 8.9 * big, 10.3 * big, l.dim(l.masked ? '#fbf6ff' : '#b4a8e0'));
    ellipse(ctx, x, y, 8 * big, 9.4 * big, ink);
    ctx.save(); ctx.clip(oval(x, y, 7 * big, 8.4 * big));
    ellipse(ctx, x, y + 8.4 * big, 8.4 * big, 8 * big, l.eye);
    ellipse(ctx, x, y + 0.6, 4.4 * big, 6 * big, ink);
    ctx.restore();
    ellipse(ctx, x - 2.4 * l.side, y - 3.8 * big, 3 * big, 3.3 * big, '#ffffff');
    ellipse(ctx, x + 2.8 * l.side, y + 2.6 * big, 1.5 * big, 1.5 * big, '#ffffff');
  }
  const y = 12 + dy;
  if (chew > 0.12) ellipse(ctx, dx, y + 7, 4, 4.6 * chew, '#a83a5c');
  else if (face === 'happy') { ctx.fillStyle = '#a83a5c'; ctx.fill(new Path2D(`M${dx - 4.6} ${y + 4.6}Q${dx} ${y + 6.4} ${dx + 4.6} ${y + 4.6}Q${dx + 3.6} ${y + 11.6} ${dx} ${y + 11.6}Q${dx - 3.6} ${y + 11.6} ${dx - 4.6} ${y + 4.6}z`)); }
  rod(ctx, `M${dx - 7} ${y + 3.8}Q${dx - 3.6} ${y + 7.8} ${dx} ${y + 3.6}Q${dx + 3.6} ${y + 7.8} ${dx + 7} ${y + 3.8}`, ink, 2);
  ctx.fillStyle = NOSE; ctx.fill(new Path2D(`M${dx - 3.6} ${y - 0.4}Q${dx} ${y - 2.4} ${dx + 3.6} ${y - 0.4}Q${dx + 1.8} ${y + 3} ${dx} ${y + 3.4}Q${dx - 1.8} ${y + 3} ${dx - 3.6} ${y - 0.4}z`));
}

const tail = (ctx: Ctx, l: Look, d: string, tip: string): void => {
  const w = l.fluffy ? 18 : 12;
  limb(ctx, l, d, l.patches ? l.mark : l.fur, w);
  rod(ctx, tip, l.socks ? l.belly : l.patches ? l.patch : l.mark, w);
};
const paws = (l: Look): string => (l.socks || l.stripes ? l.belly : l.fur);
const paw = (ctx: Ctx, l: Look, x: number): void => { blob(ctx, l, oval(x, -3, 9.4, 6.6), paws(l), undefined, 3); rod(ctx, `M${x - 2.8}-1V2M${x + 2.8}-1V2`, l.line, 1.5); };

function sitting(ctx: Ctx, l: Look, face: Face, t: number, blink: boolean, up: boolean): void {
  const s = Math.sin(t * 1.7) * 5, w = l.round;
  tail(ctx, l, `M${17 * w}-9C${38 * w}-3 ${47 * w + s}-14 ${42 * w + s}-34`, `M${43.6 * w + s}-25L${42 * w + s}-34`);
  blob(ctx, l, `M${-23 * w} 0C${-33 * w}-16 ${-22 * w}-46 0-46C${22 * w}-46 ${33 * w}-16 ${23 * w} 0Q0 5 ${-23 * w} 0z`, l.fur, () => {
    if (l.stripes) for (const d of [-1, 1]) rod(ctx, `M${d * 32 * w}-24L${d * 19 * w}-22M${d * 32 * w}-13L${d * 20 * w}-12`, l.mark, 4.6);
    if (l.patches) { ellipse(ctx, 25 * w, -20, 13, 16, l.patch, 0.2); ellipse(ctx, -26 * w, -8, 13, 12, l.mark, -0.3); }
    ellipse(ctx, 0, -20, 13.5 * w, 19, l.belly);
  });
  paw(ctx, l, -9.5 * w);
  if (!up) paw(ctx, l, 9.5 * w);
  at(ctx, 0, -69 + Math.sin(t * 2.1) * 0.8, 1.04, up ? 0.08 : Math.sin(t * 0.8) * 0.03, () => head(ctx, l, face, blink));
  // One paw goes up to bat at something.
  if (up) {
    const k = Math.sin(t * 8) * 4, x = 40 + k, y = -46 - k;
    limb(ctx, l, `M17-26Q32-28 ${x} ${y}`, l.fur, 13);
    blob(ctx, l, oval(x, y, 8.6), paws(l), undefined, 3);
    ellipse(ctx, x, y + 1.6, 3, 2.4, NOSE); for (const [a, b] of [[-3.8, -2.4], [0, -4], [3.8, -2.4]]) ellipse(ctx, x + a, y + b, 1.3, 1.5, NOSE);
  }
}

function side(ctx: Ctx, l: Look, face: Face, t: number, blink: boolean, eating: boolean): void {
  const go = eating ? 0 : Math.sin(t * 11), s = Math.sin(t * 2.4) * 4, w = l.round, belly = -9 + (w - 1) * 10;
  tail(ctx, l, `M-32-30C-50-32-56-50 ${-48 + s}-64`, `M${-50.4 + s * 0.8}-56L${-48 + s}-64`);
  const leg = (x: number, swing: number, far: boolean) => {
    const y = -5 - Math.max(0, swing) * 4, color = far ? mix(l.fur, l.line, 0.25) : l.fur;
    limb(ctx, l, `M${x}-18L${x + swing * 7} ${y}`, color, 11);
    // No line where it joins the body.
    if (!far) rod(ctx, `M${x + swing}-21h.1`, l.fur, 15.6);
    if (paws(l) !== l.fur) rod(ctx, `M${x + swing * 7} ${y}h.1`, far ? mix(paws(l), l.line, 0.2) : paws(l), 11);
  };
  leg(-15, -go, true); leg(22, go, true);
  blob(ctx, l, `M-39-26C-41-${42 + w * 3}-22-${45 + w * 3}-4-${44 + w * 3}C18-${43 + w * 3} 33-42 32-26C31-12 18 ${belly}-4 ${belly}C-24 ${belly}-38-11-39-26z`, l.fur, () => {
    if (l.stripes) rod(ctx, 'M-25-52L-24-36M-13-52L-12-35M-1-52L0-36', l.mark, 4.8);
    if (l.patches) { ellipse(ctx, -22, -42, 16, 13, l.patch, 0.2); ellipse(ctx, 8, -46, 13, 11, l.mark); }
    ellipse(ctx, -2, -6, 28, 9, l.belly);
  }, 5);
  leg(-27, go, false); leg(12, -go, false);
  if (eating) at(ctx, 39, -29 + Math.sin(t * 9) * 1.4, 0.94, 0.12, () => head(ctx, l, 'happy', blink, 4, 4, Math.abs(Math.sin(t * 9))));
  else at(ctx, 27, -58 + Math.abs(go) * 1.8, 0.98, 0, () => head(ctx, l, face, blink, 5, 0));
}

function curled(ctx: Ctx, l: Look, t: number): void {
  const k = Math.sin(t * 1.6) * 1.2;
  blob(ctx, l, `M-46-14C-48-${36 + k}-16-${45 + k} 8-${44 + k}C35-${43 + k} 49-28 46-12C43 5-42 7-46-14z`, l.fur, () => {
    if (l.stripes) rod(ctx, 'M8-50Q14-40 13-31M21-48Q27-38 26-28M34-42Q39-33 37-24', l.mark, 4.8);
    if (l.patches) { ellipse(ctx, 28, -34, 18, 14, l.patch, 0.3); ellipse(ctx, 3, -44, 13, 9, l.mark); }
  });
  tail(ctx, l, 'M39-9C32 0 18 1 6-1', 'M14-0.2L6-1');
  at(ctx, -20, -20 + k * 0.3, 0.86, -0.1, () => head(ctx, l, 'asleep', false));
}

function loafing(ctx: Ctx, l: Look, face: Face, t: number, blink: boolean): void {
  const w = l.round;
  blob(ctx, l, `M${-37 * w}-5C${-44 * w}-28 ${-26 * w}-42 0-42C${26 * w}-42 ${44 * w}-28 ${37 * w}-5C${35 * w} 4 ${-35 * w} 4 ${-37 * w}-5z`, l.fur, () => {
    if (l.stripes) for (const d of [-1, 1]) rod(ctx, `M${d * 44 * w}-23L${d * 31 * w}-20M${d * 44 * w}-12L${d * 32 * w}-10`, l.mark, 4.8);
    if (l.patches) { ellipse(ctx, 34 * w, -20, 14, 15, l.patch); ellipse(ctx, -36 * w, -9, 14, 12, l.mark); }
    ellipse(ctx, 0, -6, 17, 13, l.belly);
  });
  at(ctx, 0, -49 + Math.sin(t * 1.6) * 0.8, 1.02, 0, () => head(ctx, l, face, blink));
}

function whole(ctx: Ctx, l: Look, pose: Pose, t: number, face: Face, blink: boolean): void {
  if (pose === 'sleep') curled(ctx, l, t);
  else if (pose === 'loaf') loafing(ctx, l, face, t, blink);
  else if (pose === 'walk' || pose === 'eat') side(ctx, l, face, t, blink, pose === 'eat');
  else sitting(ctx, l, face, t, blink, pose === 'play');
}

/** `lit` is how much of the lamp reaches it, and `wet` how clearly it shows in the ground, both 0 to 1. */
export interface CatDraw { scale?: number; flip?: boolean; face?: Face; blink?: boolean; shadow?: boolean; lit?: number; wet?: number }
let mirror: Ctx | null = null;
/** `t` is seconds, for whatever moves. */
export function drawCat(ctx: Ctx, id: CatId, x: number, y: number, pose: Pose, t: number, { scale = 1, flip = false, face = 'calm', blink = false, shadow = true, lit = 1, wet = 0 }: CatDraw = {}): void {
  const l = lookOf(id, lit, flip), s = scale * l.size;
  if (wet) {
    // Drawn small and on its own first, so that it is soft and seen through all at once.
    mirror ??= document.createElement('canvas').getContext('2d')!;
    const q = mirror;
    q.canvas.width = 200; q.canvas.height = 150;
    q.setTransform(flip ? -1 : 1, 0, 0, 1, 100, 140);
    whole(q, l, pose, t, face, blink);
    ctx.save(); ctx.globalAlpha *= wet; ctx.translate(x, y); ctx.scale(s, -0.62 * s); ctx.drawImage(q.canvas, -100, -146); ctx.restore();
  }
  if (shadow) {
    const rx = (pose === 'sit' || pose === 'play' ? 40 : 52) * s * l.round;
    at(ctx, x, y + s, 1, 0, () => { ctx.scale(1, 0.2); const g = ctx.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx); g.addColorStop(0, 'rgba(6,3,20,.75)'); g.addColorStop(0.6, 'rgba(6,3,20,.45)'); g.addColorStop(1, 'rgba(6,3,20,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); });
  }
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  whole(ctx, l, pose, t, face, blink);
  ctx.restore();
}
/** How high its head is above its feet. */
export const tallCat = (id: CatId, pose: Pose): number => ({ sit: 116, play: 116, walk: 102, eat: 71, sleep: 58, loaf: 95 }[pose] * COATS[id].size);

/** Only the face, about 80 across at full size. */
export function drawCatFace(ctx: Ctx, id: CatId, x: number, y: number, scale = 1, face: Face = 'calm'): void {
  at(ctx, x, y, scale, 0, () => head(ctx, lookOf(id, 1, false), face, false));
}

const HEART = 'M0 6C-8 0-9-7-4.5-8C-2-8.5-.5-7 0-5C.5-7 2-8.5 4.5-8C9-7 8 0 0 6z';
export const drawHeart = (ctx: Ctx, x: number, y: number, scale: number, alpha = 1): void => {
  ctx.save(); ctx.globalAlpha *= alpha; at(ctx, x, y, scale, 0, () => form(ctx, HEART, '#ff5c8f', { line: 0.8, shade: 1 })); ctx.restore();
};
