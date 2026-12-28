import type { CatId } from '../data/cats';
import { at, form, oval, rod } from './art';
import { ellipse, INK, mix } from './draw';
import type { Ctx } from './draw';
import { edge } from './people/brush';

/** The strays. Each is drawn about 100 tall sitting, with its feet at 0, 0, and looks to the right when it is side on. */
export type Pose = 'sit' | 'walk' | 'eat' | 'sleep' | 'loaf' | 'play';
/** `wide` is wide awake and hopeful. */
export type Face = 'calm' | 'happy' | 'asleep' | 'wide';

interface Coat { fur: string; belly: string; mark: string; eye: string; size: number; round: number; stripes?: boolean; patches?: string; fluffy?: boolean; notch?: boolean; socks?: boolean }
const COATS: Record<CatId, Coat> = {
  // A scruffy ginger with a bite out of one ear.
  ginger: { fur: '#f59a47', belly: '#fff0d8', mark: '#c4652a', eye: '#63b34c', size: 0.94, round: 0.95, stripes: true, notch: true },
  // Big, grey and round.
  smoke: { fur: '#94a2c6', belly: '#e6ebf9', mark: '#66749d', eye: '#ffc24b', size: 1.1, round: 1.22, stripes: true },
  // Slim and black, with white socks.
  soot: { fur: '#4a4370', belly: '#f4efff', mark: '#352f56', eye: '#ffe05a', size: 0.98, round: 0.86, socks: true },
  // Long-haired, with patches.
  mochi: { fur: '#fff3e2', belly: '#ffffff', mark: '#e9883c', eye: '#58b9e6', size: 1.02, round: 1.05, patches: '#5b4a5e', fluffy: true },
};
const NOSE = '#f2789a';
const L = { line: 3, unit: 0.62 };

function ears(ctx: Ctx, c: Coat): void {
  for (const d of [-1, 1]) {
    const cut = c.notch && d > 0;
    form(ctx, cut ? 'M8-15L14-29L18-27L18-32L25-37L27-6z' : `M${d * 8}-15L${d * 25}-37L${d * 27}-6z`, c.patches && d > 0 ? c.patches : c.patches ? c.mark : c.fur, L);
    form(ctx, `M${d * 13}-16L${d * 22}-${cut ? 24 : 28}L${d * 23}-11z`, mix(NOSE, c.fur, 0.35), { line: 0, shade: 0 });
  }
}

/** Round 0, 0, and 60 or so across. */
function head(ctx: Ctx, c: Coat, face: Face, blink: boolean, chew = 0): void {
  ears(ctx, c);
  if (c.fluffy) for (const d of [-1, 1]) form(ctx, `M${d * 20}-6L${d * 38} 0L${d * 31} 5L${d * 37} 12L${d * 26} 13L${d * 18} 18z`, c.fur, L);
  form(ctx, oval(0, 0, 29, 23), c.fur, { ...L, inside: () => {
    if (c.patches) { ellipse(ctx, 19, -13, 17, 15, c.patches, 0.4); ellipse(ctx, -20, -15, 14, 12, c.mark, -0.4); }
    if (c.stripes) for (const x of [-8, 0, 8]) rod(ctx, `M${x}-24L${x * 0.75}-13`, c.mark, 3.4);
    if (c.stripes) for (const d of [-1, 1]) rod(ctx, `M${d * 31} 1L${d * 21} 2M${d * 30} 8L${d * 21} 7`, c.mark, 2.6);
  } });
  ellipse(ctx, 0, 9, 13.5, 10, c.belly);
  // The mouth opens downwards as it chews.
  if (chew > 0.1) ellipse(ctx, 0, 14, 4.5, 5 * chew, '#8a2f4a');
  rod(ctx, `M-6 ${11}Q-3 ${14.5} 0 11Q3 ${14.5} 6 11`, INK, 1.9);
  form(ctx, 'M-3.6 5.4Q0 3.4 3.6 5.4Q2 9.4 0 9.8Q-2 9.4-3.6 5.4z', NOSE, { line: 1.2, shade: 0 });
  rod(ctx, 'M-15 8L-33 5M-15 11L-32 13M15 8L33 5M15 11L32 13', 'rgba(255,255,255,.55)', 1.3);
  const shut = blink || face === 'asleep' || face === 'happy';
  for (const d of [-1, 1]) {
    const x = d * 12.5;
    if (shut) { rod(ctx, face === 'happy' ? `M${x - 5.5} 1Q${x}-6.5 ${x + 5.5} 1` : `M${x - 5.5}-1.5Q${x} 4 ${x + 5.5}-1.5`, INK, 2.8); continue; }
    ellipse(ctx, x, -1, 7.4, 8, edge(c.fur));
    ellipse(ctx, x, -1, 6, 6.7, c.eye);
    ellipse(ctx, x, -0.6, face === 'wide' ? 4.6 : 2.7, face === 'wide' ? 5.6 : 5.4, INK);
    ellipse(ctx, x + 1.8, -3.6, 1.8, 2, '#ffffff');
    if (face === 'wide') ellipse(ctx, x - 1.8, 2, 1, 1.1, '#ffffff');
  }
}

/** A line with an outline in the cat's own dark. */
const limb = (ctx: Ctx, d: string, color: string, width: number, c: Coat): void => { rod(ctx, d, edge(c.fur), width + 5); rod(ctx, d, color, width); };
const tail = (ctx: Ctx, c: Coat, d: string, tip: string): void => {
  limb(ctx, d, c.patches ? c.mark : c.fur, c.fluffy ? 15 : 9.5, c);
  rod(ctx, tip, c.socks ? c.belly : c.patches ?? c.mark, c.fluffy ? 14 : 8.5);
};

function sitting(ctx: Ctx, c: Coat, face: Face, t: number, blink: boolean, up: boolean): void {
  const s = Math.sin(t * 1.7) * 6;
  const w = c.round;
  tail(ctx, c, `M${20 * w}-9C${44 * w}-4 ${50 * w + s}-20 ${43 * w + s}-38`, `M${46.4 * w + s}-27Q${47 * w + s}-32 ${43 * w + s}-38`);
  form(ctx, `M${-27 * w} 1C${-36 * w}-26 ${-21 * w}-58 0-60C${21 * w}-58 ${36 * w}-26 ${27 * w} 1Q0 6 ${-27 * w} 1z`, c.fur, { ...L, inside: () => {
    if (c.stripes) for (const d of [-1, 1]) for (const y of [-38, -27, -16]) rod(ctx, `M${d * 36 * w} ${y}L${d * 20 * w} ${y + 3}`, c.mark, 4);
    if (c.patches) { ellipse(ctx, 25 * w, -30, 15, 19, c.patches, 0.3); ellipse(ctx, -27 * w, -10, 14, 16, c.mark, -0.3); }
  } });
  ellipse(ctx, 0, -27, 13.5 * w, 21, c.belly);
  const paw = c.socks || !c.patches ? c.belly : c.fur;
  form(ctx, oval(-10 * w, -1, 9.5, 6.5), paw, L);
  // One paw goes up to bat at something.
  if (up) { const k = Math.sin(t * 9) * 5; limb(ctx, `M12-34L${24 + k}-52`, paw, 10, c); } else form(ctx, oval(10 * w, -1, 9.5, 6.5), paw, L);
  at(ctx, 0, -76 + Math.sin(t * 2.1) * 0.8, 1, up ? 0.1 : Math.sin(t * 0.8) * 0.03, () => head(ctx, c, face, blink));
}

function side(ctx: Ctx, c: Coat, face: Face, t: number, blink: boolean, eating: boolean): void {
  const w = c.round;
  const go = eating ? 0 : Math.sin(t * 11);
  const s = Math.sin(t * 2.4) * 5;
  tail(ctx, c, `M-32-34C-50-36-56 ${-54 + s * 0.4} ${-47 + s}-70`, `M${-51 + s * 0.8} ${-60 + s * 0.2}L${-47 + s}-70`);
  const paw = c.socks ? c.belly : c.fur;
  const leg = (x: number, swing: number, far: boolean) => {
    const color = far ? mix(c.fur, edge(c.fur), 0.35) : c.fur;
    limb(ctx, `M${x}-20L${x + swing * 9} ${-4 - Math.max(0, swing) * 4}`, color, 9, c);
    rod(ctx, `M${x + swing * 9 - 1} ${-4 - Math.max(0, swing) * 4}H${x + swing * 9 + 3}`, far && !c.socks ? color : paw, 8.5);
  };
  leg(-22, -go, true); leg(24, go, true);
  form(ctx, `M-36-24C-40-${44 * w}-22-${49 * w} 0-${46 * w}C20-${48 * w} 38-${46 * w} 37-28C37-13 20-${15 - (w - 1) * 22} 0-${15 - (w - 1) * 22}C-22-${15 - (w - 1) * 22}-34-10-36-24z`, c.fur, { ...L, inside: () => {
    if (c.stripes) for (const x of [-24, -12, 0, 12]) rod(ctx, `M${x}-54L${x + 2}-34`, c.mark, 4.2);
    if (c.patches) { ellipse(ctx, -20, -42, 17, 12, c.patches); ellipse(ctx, 14, -42, 14, 11, c.mark); }
    ellipse(ctx, 0, -12, 28, 8, c.belly);
  } });
  leg(-26, go, false); leg(20, -go, false);
  if (eating) at(ctx, 47, -20 + Math.sin(t * 9) * 2, 0.86, 0.42, () => head(ctx, c, face === 'wide' ? 'happy' : face, blink, Math.abs(Math.sin(t * 9))));
  else at(ctx, 41, -55 + Math.abs(go) * 1.5, 0.88, 0, () => head(ctx, c, face, blink));
}

function curled(ctx: Ctx, c: Coat, t: number): void {
  const k = Math.sin(t * 1.6) * 1.2;
  form(ctx, `M-42-10C-44-${36 + k} -14-${44 + k} 10-${40 + k}C36-${38 + k} 47-20 40-6C34 4-34 5-42-10z`, c.fur, { ...L, inside: () => {
    if (c.stripes) for (const x of [2, 14, 26]) rod(ctx, `M${x}-46Q${x + 10}-34 ${x + 9}-22`, c.mark, 4.2);
    if (c.patches) { ellipse(ctx, 24, -30, 18, 14, c.patches); ellipse(ctx, 0, -40, 14, 10, c.mark); }
  } });
  at(ctx, -20, -17 + k * 0.3, 0.84, -0.14, () => head(ctx, c, 'asleep', false));
  tail(ctx, c, 'M38-10C30 4 0 4-14 1', 'M-2 3Q-8 3-14 1');
}

function loafing(ctx: Ctx, c: Coat, face: Face, t: number, blink: boolean): void {
  const w = c.round;
  form(ctx, `M${-34 * w} 0C${-42 * w}-30 ${-24 * w}-46 0-46C${24 * w}-46 ${42 * w}-30 ${34 * w} 0Q0 5 ${-34 * w} 0z`, c.fur, { ...L, inside: () => {
    if (c.stripes) for (const d of [-1, 1]) for (const y of [-30, -19, -8]) rod(ctx, `M${d * 42 * w} ${y}L${d * 25 * w} ${y + 3}`, c.mark, 4);
    if (c.patches) { ellipse(ctx, 28 * w, -24, 15, 18, c.patches); ellipse(ctx, -30 * w, -12, 14, 14, c.mark); }
  } });
  ellipse(ctx, 0, -10, 15, 11, c.belly);
  at(ctx, 0, -46 + Math.sin(t * 1.6) * 0.8, 1, 0, () => head(ctx, c, face, blink));
}

export interface CatDraw { scale?: number; flip?: boolean; face?: Face; blink?: boolean; shadow?: boolean }
/** `t` is seconds, for whatever moves. */
export function drawCat(ctx: Ctx, id: CatId, x: number, y: number, pose: Pose, t: number, { scale = 1, flip = false, face = 'calm', blink = false, shadow = true }: CatDraw = {}): void {
  const c = COATS[id];
  const s = scale * c.size;
  if (shadow) ellipse(ctx, x, y + 2 * s, (pose === 'sit' || pose === 'play' ? 36 : 46) * s * c.round, 8 * s, 'rgba(14,8,36,.38)');
  ctx.save();
  ctx.translate(x, y); ctx.scale(flip ? -s : s, s);
  if (pose === 'sleep') curled(ctx, c, t);
  else if (pose === 'loaf') loafing(ctx, c, face, t, blink);
  else if (pose === 'walk' || pose === 'eat') side(ctx, c, face, t, blink, pose === 'eat');
  else sitting(ctx, c, face, t, blink, pose === 'play');
  ctx.restore();
}
/** How high its head is above its feet. */
export const tallCat = (id: CatId, pose: Pose): number => ({ sit: 112, play: 112, walk: 88, eat: 60, sleep: 52, loaf: 84 }[pose] * COATS[id].size);

/** Only the face, about 70 across at full size. */
export function drawCatFace(ctx: Ctx, id: CatId, x: number, y: number, scale = 1, face: Face = 'calm'): void {
  at(ctx, x, y, scale, 0, () => head(ctx, COATS[id], face, false));
}

const HEART = 'M0 6C-8 0-9-7-4.5-8C-2-8.5-.5-7 0-5C.5-7 2-8.5 4.5-8C9-7 8 0 0 6z';
export const drawHeart = (ctx: Ctx, x: number, y: number, scale: number, alpha = 1): void => {
  ctx.save(); ctx.globalAlpha *= alpha; at(ctx, x, y, scale, 0, () => form(ctx, HEART, '#ff5c8f', { line: 1.6, shade: 0.6 })); ctx.restore();
};
