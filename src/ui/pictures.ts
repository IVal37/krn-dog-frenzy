import { decor } from '../data/decor';
import type { Spot } from '../data/decor';
import { newDog, startLayer } from '../logic/dog';
import type { Dog } from '../logic/dog';
import type { Ticket } from '../logic/tickets';
import { BALANCE } from '../data/balance';
import { item } from '../data/ingredients';
import { drawBuddy } from '../render/decor';
import { drawDog } from '../render/dog';
import { drawStall } from '../render/scene';
import { h } from './h';

export function sketch(w: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = h('canvas', { width: w * 2, height: height * 2, style: `width:${w}px;height:${height}px`, 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  draw(ctx);
  return canvas;
}

/** The part of the stall that shows each spot, as x, y and width. */
const CROPS: Record<Exclude<Spot, 'buddy'>, [number, number, number]> = {
  awning: [120, 97, 190], lights: [108, 100, 160], counter: [560, 474, 190], sign: [286, 112, 438],
};
export function decorPicture(spot: Spot, id: string | null, w: number, height: number): HTMLElement {
  return sketch(w, height, (ctx) => {
    if (spot === 'buddy') {
      if (id) drawBuddy(ctx, id, w / 2, height - 5, (height - 8) / 128);
      return;
    }
    // The crown stands above its sign.
    const [x, y, wide] = id === 'sign_crown' ? [286, 86, 438] : CROPS[spot];
    ctx.scale(w / wide, w / wide);
    ctx.translate(-x, -y);
    drawStall(ctx, id ? { [spot]: id } : {}, []);
  });
}
export const spotOf = (id: string): Spot => decor(id)!.spot;

/** A ticket made perfectly. */
function madeDog(t: Ticket): Dog {
  const dog = newDog(!!t.middle);
  dog.middle = t.middle ?? null;
  dog.top = t.top;
  dog.bottom = t.bottom;
  for (const id of [t.batter, ...(t.coating === 'plain' ? [] : [t.coating]), ...t.finish]) startLayer(dog, id)?.fill(1);
  dog.cook = [BALANCE.fry.target[t.fry], BALANCE.fry.target[t.fry]];
  t.finish.filter((id) => item(id).category === 'sauce').forEach((id, n) => {
    const pts: number[] = [];
    for (let i = 0; i <= 160; i++) pts.push(-170 + i * 2.1, Math.sin(i * 0.3 + n * 2.2) * 27);
    dog.drizzles.push({ item: id, pts });
  });
  return dog;
}
export const dogPicture = (t: Ticket, w: number, height: number): HTMLCanvasElement =>
  sketch(w, height, (ctx) => drawDog(ctx, madeDog(t), w * 0.44, height / 2, w / 530));
