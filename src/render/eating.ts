import type { Look } from '../data/looks';
import type { Dog } from '../logic/dog';
import { COUNTER_Y } from './scene';
import { box, clamp, ellipse, INK, mix, noise, text } from './draw';
import type { Ctx, Point } from './draw';
import { mouthAt } from './customer';
import { drawDog, drawStick, halfOf, HL } from './dog';
import { edge, strokes } from './people/brush';
import { sleeveOf } from './people/clothes';

export const BITES = 5;
/** Size of the dog in a customer's hand. */
const HELD = 0.32;
/** Where the stick starts inside the dog, so the first bites are all food. */
const STICK = -HL + 120;
const HAND = HL + 78;

/** Where a customer's mouth is, standing at `x`. */
export const mouthOf = (look: Look, x: number, size: number): Point => {
  const m = mouthAt(look);
  return { x: x + m.x * size, y: COUNTER_Y + 4 + m.y * size };
};

/** How wide the mouth is open while chewing. `p` runs from 0 to 1 over the whole dog. */
export const chewing = (p: number): number => {
  const bite = (p * BITES) % 1;
  return bite < 0.18 ? 1 : 0.35 + 0.35 * Math.sin(bite * 26);
};

export const bitesBy = (p: number): number => Math.min(BITES, Math.floor(p * BITES + 0.85));

/** A stick in the air or in a hand: where the hand holds it, and its lean. At 0 it points right, away from the hand. */
export interface Grip { at: Point; lean: number; scale: number }

/** How the dog is held. `p` runs from 0 to 1 over the meal, then `after` counts the seconds since. */
function gripOf(look: Look, x: number, size: number, p: number, after: number, calm: boolean): Grip {
  const m = mouthOf(look, x, size);
  const scale = HELD * size;
  const taken = bitesBy(p);
  const bite = (p * BITES) % 1;
  // Up to the mouth for each bite, then down a little to chew. It turns sideways as the stick shows, to keep it out of their eyes.
  const away = calm ? 14 : 34 * Math.sin(clamp((bite - 0.12) / 0.88, 0, 1) * Math.PI);
  const lean = 0.66 - 0.4 * clamp(taken / BITES, 0, 1);
  const reach = (HAND - foodFrom(taken)) * scale;
  const eat = { x: m.x - Math.cos(lean) * reach - away * 0.5 * size, y: m.y + Math.sin(lean) * reach + away * size };
  // Finished: the bare stick is held up by the chest.
  const t = clamp(after / 0.45, 0, 1);
  const k = t * t * (3 - 2 * t);
  const rest = { x: x - 62 * size, y: COUNTER_Y - 46 * size };
  return { at: { x: eat.x + (rest.x - eat.x) * k, y: eat.y + (rest.y - eat.y) * k }, lean: lean + (1.8 - lean) * k, scale };
}

/** Where the food starts after so many bites. The last one takes everything. */
const foodFrom = (taken: number): number => (taken >= BITES ? HL : -HL + (taken / BITES) * (HL * 2));

/** Draws in the dog's own space, with the hand at the origin's far end. */
function held(ctx: Ctx, g: Grip, draw: () => void): void {
  ctx.save();
  ctx.translate(g.at.x, g.at.y);
  ctx.rotate(-g.lean);
  ctx.scale(-g.scale, g.scale);
  ctx.translate(-HAND, 0);
  draw();
  ctx.restore();
}

/** The dog in their hand, one bite shorter each time, until only the stick is left. Returns how the stick is held. */
export function drawHeld(ctx: Ctx, look: Look, dog: Dog, x: number, size: number, p: number, after: number, calm: boolean): Grip {
  const g = gripOf(look, x, size, p, after, calm);
  const taken = bitesBy(p);
  drawArm(ctx, look, x, size, g.at);
  held(ctx, g, () => {
    drawStick(ctx, STICK, HL + 110);
    if (taken < BITES) {
      const from = foodFrom(taken);
      ctx.save();
      if (taken) {
        // Teeth marks where the last bite was.
        ctx.beginPath();
        ctx.moveTo(from, -80);
        for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(from + 26, -60 + i * 40, from, -40 + i * 40);
        ctx.lineTo(420, 120); ctx.lineTo(420, -80); ctx.closePath(); ctx.clip();
      }
      // A longer one is held just the same, so it is drawn to the same length.
      drawDog(ctx, dog, 0, 0, HL / halfOf(dog));
      ctx.restore();
    }
    // A few crumbs stay on the bare part.
    for (let i = 0; i < 6; i++) {
      const cx = STICK + 24 + i * 38;
      if (cx < foodFrom(taken) - 8) ellipse(ctx, cx, (noise(i) - 0.5) * 11, 6, 4.5, i % 2 ? '#c98534' : '#e8b25c');
    }
    drawFist(ctx, look);
  });
  return g;
}

function drawFist(ctx: Ctx, look: Look): void {
  ellipse(ctx, HAND, 2, 47, 41, edge(look.skin));
  ellipse(ctx, HAND, 2, 37, 31, look.skin);
  strokes(ctx, edge(look.skin), 7, [[HAND - 16, -20, HAND - 19, -8, HAND - 15, 4], [HAND + 2, -22, HAND, -8, HAND + 3, 5], [HAND + 19, -18, HAND + 18, -6, HAND + 20, 5]]);
}

/** A raised forearm from the counter up to the hand. */
function drawArm(ctx: Ctx, look: Look, x: number, size: number, hand: Point): void {
  const color = sleeveOf(look) ?? look.skin;
  const elbow = { x: x - 74 * size, y: COUNTER_Y + 26 * size };
  const bend = { x: elbow.x - 14 * size, y: (elbow.y + hand.y) / 2 + 12 * size };
  for (const [c, w] of [[edge(color), 31], [color, 23]] as const) strokes(ctx, c, w * size, [[elbow.x, elbow.y, bend.x, bend.y, hand.x, hand.y]]);
  strokes(ctx, mix(color, '#ffffff', 0.18), 5 * size, [[elbow.x - 6 * size, elbow.y, bend.x - 6 * size, bend.y, hand.x - 5 * size, hand.y + 6 * size]]);
}

/** Seconds from letting go of a stick to it landing in the tin. */
export const TOSS = 0.5;
const TIN: Point = { x: 44, y: COUNTER_Y + 22 };

/** A stick on its way to the tin, `t` seconds after it was let go. */
export function drawToss(ctx: Ctx, from: Grip, t: number, calm: boolean): void {
  const k = clamp(t / TOSS, 0, 1);
  const to = { x: TIN.x, y: TIN.y - 22 };
  const spin = calm ? 0 : Math.PI * 2;
  const lean = from.lean + (Math.PI / 2 + spin - from.lean) * k;
  const at = { x: from.at.x + (to.x - from.at.x) * k, y: from.at.y + (to.y - from.at.y) * k - Math.sin(k * Math.PI) * 90 };
  held(ctx, { at, lean, scale: from.scale }, () => drawStick(ctx, STICK, HL + 110));
}

/** The tin for used sticks. It fills up over the evening. */
export function drawTin(ctx: Ctx, sticks: number, jolt: number): void {
  ellipse(ctx, TIN.x + 3, TIN.y, 28, 8, 'rgba(40,12,20,.35)');
  ctx.save();
  ctx.translate(TIN.x, TIN.y);
  ctx.rotate(Math.sin(jolt * 34) * 0.07 * clamp(1 - jolt / 0.35, 0, 1));
  ellipse(ctx, 0, -44, 23, 7, '#231a33');
  for (let i = 0; i < Math.min(sticks, 9); i++) {
    ctx.save();
    ctx.translate((noise(i * 3) - 0.5) * 26, -38);
    ctx.rotate(-Math.PI / 2 + (noise(i * 3 + 1) - 0.5) * 0.75);
    ctx.scale(0.3, 0.3);
    drawStick(ctx, 0, 118 + noise(i * 3 + 2) * 40);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(-23, -44); ctx.quadraticCurveTo(0, -32, 23, -44); ctx.lineTo(20, -2); ctx.quadraticCurveTo(0, 7, -20, -2); ctx.closePath();
  const g = ctx.createLinearGradient(-23, 0, 23, 0);
  g.addColorStop(0, '#f6a8c6'); g.addColorStop(0.35, '#d9486f'); g.addColorStop(1, '#8d2450');
  ctx.fillStyle = g; ctx.fill();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  strokes(ctx, '#ffd9e6', 2.5, [[-21, -41, 0, -29, 21, -41]]);
  box(ctx, { x: -16, y: -27, w: 32, h: 20 }, 4, '#fff3dc');
  text(ctx, '꼬치', 0, -16.5, 14, INK, { weight: 700 });
  ctx.restore();
}
