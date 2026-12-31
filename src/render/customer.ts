import type { Look } from '../data/looks';
import { PINK, TEAL } from './draw';
import type { Ctx } from './draw';
import { drawBody, drawNeck, drawNeckwear } from './people/clothes';
import { drawFace, drawHead, drawMustache, EYES_AT, MOUTH_X, mouthY, shapeOf } from './people/face';
import type { Mood } from './people/face';
import { clipSides, covers, crownOf, drawSides, hairBack, hairFront, hasSides } from './people/hair';
import { drawFaceExtras, drawHat, drawSpecs } from './people/hats';

export type { Mood };

/** Sideways and upwards stretch. Taller people are only a little wider. */
const wide = (l: Look): number => 0.92 + l.size * 0.08;
/** Longer chins push the head up, so it always rests on the neck. */
const headY = (l: Look): number => -172 - (shapeOf(l).c - 54) * 0.9;

/** How tall they are from the counter, hat included. */
export const heightOf = (l: Look): number => (crownOf(l) - headY(l)) * l.size;
const PIPES: Record<Look['build'], number> = { small: 0.06, slim: 0.03, average: 0, broad: -0.06, round: -0.06, giant: -0.3 };
/** How high their voice is, where 1 is ordinary. Big, bearded and older people have deeper ones. */
export const voiceOf = (l: Look): number =>
  Math.min(1.2, Math.max(0.68, 1.06 - (l.size - 1) * 1.1 + PIPES[l.build] - (l.beard === 'none' ? 0 : 0.12) - l.age * 0.03 + ((l.hair.charCodeAt(2) + l.skin.charCodeAt(4)) % 7 - 3) * 0.02));
/** Where their mouth is, from where they stand at the counter. */
export const mouthAt = (l: Look) => ({ x: MOUTH_X * wide(l), y: (headY(l) + mouthY(l)) * l.size });

// A customer is painted once and kept, as only the face moves.
const BOX = { x: -135, y: -335, w: 270, h: 345 };
interface Painted { res: number; under: HTMLCanvasElement; over: HTMLCanvasElement }
const kept = new WeakMap<Look, Painted>();

function layer(res: number): [HTMLCanvasElement, Ctx] {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(BOX.w * res); canvas.height = Math.ceil(BOX.h * res);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(res, res); ctx.translate(-BOX.x, -BOX.y);
  return [canvas, ctx];
}

const put = (ctx: Ctx, img: HTMLCanvasElement, dx = 0): void => { ctx.drawImage(img, BOX.x + dx, BOX.y, BOX.w, BOX.h); };

/** Light from the signs: pink along one edge, teal along the other. */
function neonEdges(res: number, under: [HTMLCanvasElement, Ctx], over: [HTMLCanvasElement, Ctx]): void {
  const [all, a] = layer(res);
  put(a, under[0]); put(a, over[0]);
  for (const [color, dx] of [[PINK, 4.5], [TEAL, -4.5]] as const) {
    const [rim, r] = layer(res);
    put(r, all);
    r.globalCompositeOperation = 'destination-out'; put(r, all, dx);
    r.globalCompositeOperation = 'source-in'; r.fillStyle = color; r.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    for (const [, ctx] of [under, over]) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 0.5; put(ctx, rim); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
}

function paint(l: Look, res: number): Painted {
  const under = layer(res);
  const over = layer(res);
  const inHead = (ctx: Ctx, draw: () => void) => { ctx.save(); ctx.translate(0, headY(l)); draw(); ctx.restore(); };
  /** Hair and hats are made for one skull width. */
  const fitted = (ctx: Ctx, draw: () => void) => { ctx.save(); ctx.scale(shapeOf(l).w / 51, 1); draw(); ctx.restore(); };
  const belowHat = (ctx: Ctx, draw: () => void) => {
    ctx.save();
    if (covers(l.hat)) { ctx.beginPath(); ctx.rect(-200, l.hat === 'helmet' ? -20 : -30, 400, 400); ctx.clip(); }
    draw(); ctx.restore();
  };

  const u = under[1];
  inHead(u, () => fitted(u, () => belowHat(u, () => hairBack(u, l))));
  drawNeck(u, l);
  drawBody(u, l);
  drawNeckwear(u, l);
  inHead(u, () => drawHead(u, l));

  const o = over[1];
  inHead(o, () => {
    drawMustache(o, l);
    if (l.sides === 'normal' || !hasSides(l.style)) fitted(o, () => belowHat(o, () => hairFront(o, l)));
    else {
      // On a sheet of its own, so that nothing but hair is cut.
      const [cut, d] = layer(res);
      inHead(d, () => fitted(d, () => belowHat(d, () => { hairFront(d, l); clipSides(d, l); })));
      if (l.sides !== 'fade') belowHat(o, () => drawSides(o, l));
      o.save(); o.translate(0, -headY(l)); put(o, cut); o.restore();
      if (l.sides === 'fade') belowHat(o, () => drawSides(o, l));
    }
    drawFaceExtras(o, l);
    drawSpecs(o, l);
    fitted(o, () => drawHat(o, l));
  });
  neonEdges(res, under, over);
  return { res, under: under[0], over: over[0] };
}

/** Draws head and shoulders with the counter edge at y. `blink` closes the eyes, and `chew` opens the mouth, from 0 to 1. */
export function drawCustomer(ctx: Ctx, l: Look, x: number, y: number, scale: number, mood: Mood, blink = false, chew: number | null = null): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * wide(l), scale * l.size);
  const now = ctx.getTransform();
  const need = Math.min(4, Math.max(0.5, Math.ceil(Math.hypot(now.c, now.d) * 2) / 2));
  let p = kept.get(l);
  if (!p || p.res < need) { p = paint(l, need); kept.set(l, p); }
  put(ctx, p.under);
  ctx.save(); ctx.translate(0, headY(l)); drawFace(ctx, l, mood, blink, chew); ctx.restore();
  put(ctx, p.over);
  ctx.restore();
}

/** How somebody else pictures them: in a burglar's mask, or as a very suspicious `cat`. Goes over `drawCustomer`, with the same place and scale. */
export function drawDisguise(ctx: Ctx, l: Look, x: number, y: number, scale: number, cat: boolean): void {
  const [far, near] = EYES_AT, black = '#1d1730', edge = shapeOf(l).w;
  ctx.save();
  ctx.translate(x, y); ctx.scale(scale * wide(l), scale * l.size); ctx.translate(0, headY(l));
  ctx.lineJoin = ctx.lineCap = 'round';
  if (cat) {
    const top = -crownOf(l);
    for (const d of [-1, 1]) {
      ctx.save(); ctx.translate(-4 + d * 34, top + 20); ctx.rotate(d * 0.24);
      ctx.beginPath(); ctx.moveTo(-23, 10); ctx.quadraticCurveTo(-10, -26, 0, -46); ctx.quadraticCurveTo(10, -26, 23, 10); ctx.closePath();
      ctx.fillStyle = '#c9b6e6'; ctx.fill(); ctx.strokeStyle = black; ctx.lineWidth = 4.5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, 5); ctx.lineTo(0, -28); ctx.lineTo(11, 5); ctx.closePath(); ctx.fillStyle = '#ff9fc4'; ctx.fill();
      ctx.restore();
    }
    // A hairband holds them on.
    ctx.beginPath(); ctx.moveTo(-52, top + 38); ctx.quadraticCurveTo(-4, top + 8, 44, top + 38); ctx.strokeStyle = black; ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-edge + 5, -15); ctx.quadraticCurveTo(-14, -30, edge - 3, -17); ctx.lineTo(edge - 3, 9); ctx.quadraticCurveTo(near + 14, 25, -12, 11); ctx.quadraticCurveTo(far - 8, 23, -edge + 5, 9); ctx.closePath();
  ctx.moveTo(far + 11, 0); ctx.ellipse(far, 0, 11, 11.5, 0, 0, 7); ctx.moveTo(near + 14, 0); ctx.ellipse(near, 0, 14, 12.5, 0, 0, 7);
  ctx.fillStyle = black; ctx.fill('evenodd');
  if (cat) {
    ctx.strokeStyle = black; ctx.lineWidth = 3;
    const m = mouthY(l) - 6;
    for (const [d, from] of [[-1, -42], [1, 18]]) for (const dy of [-7, 0, 7]) { ctx.beginPath(); ctx.moveTo(from, m + dy * 0.5); ctx.lineTo(from + d * 40, m + dy * 1.7 - 3); ctx.stroke(); }
  }
  ctx.restore();
}
