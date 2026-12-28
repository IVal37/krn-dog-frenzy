import type { StallLook } from '../data/decor';
import { drawCharms } from './charms';
import { COUNTER_TOP, drawAwning, drawBuddy, drawCounter, drawLights, oldSign, signBulbs, signColor, signCrown } from './decor';
import { box, H, neon, noise, PINK, TEAL, W } from './draw';
import type { Ctx } from './draw';
import { drawBackAlley } from './backalley';
import type { Power } from './backalley';
import { drawTable } from './table';

export const COUNTER_Y = COUNTER_TOP;

let worn: { look: StallLook; charms: string[] } = { look: {}, charms: [] };
/** Puts up the player's decorations. */
export function dress(look: StallLook, charms: string[]): void {
  worn = { look: { ...look }, charms: [...charms] };
  cache.delete('street');
}

/** Backgrounds never change, so each is painted once and reused. */
const cache = new Map<string, HTMLCanvasElement>();
let cachedScale = 0;

export function backdrop(ctx: Ctx, name: 'street' | 'kitchen' | 'table' | 'alley', scale: number, power?: Power): void {
  if (scale !== cachedScale) { cache.clear(); cachedScale = scale; }
  // The alley is kept once for each set of lights that work.
  const key = power ? `${name}${power.sign}${power.street}` : name;
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = Math.ceil(W * scale);
    canvas.height = Math.ceil(H * scale);
    const c = canvas.getContext('2d')!;
    c.scale(scale, scale);
    if (name === 'street') drawStall(c, worn.look, worn.charms); else if (name === 'table') drawTable(c, tiles); else if (name === 'alley') drawBackAlley(c, power); else kitchen(c);
    cache.set(key, canvas);
  }
  ctx.drawImage(canvas, 0, 0, W, H);
}
export const clearBackdrops = (): void => cache.clear();

function sign(ctx: Ctx, s: string, x: number, y: number, w: number, h: number, size: number, color: string, vertical = false): void {
  box(ctx, { x, y, w, h }, 10, '#0a0b26');
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  box(ctx, { x: x + 6, y: y + 6, w: w - 12, h: h - 12 }, 7, undefined, color, 3);
  ctx.restore();
  if (vertical) [...s].forEach((ch, i, all) => neon(ctx, ch, x + w / 2, y + (h / all.length) * (i + 0.5), size, color));
  else neon(ctx, s, x + w / 2, y + h / 2 + 2, size, color);
}

/** The view over the counter, dressed up. The shop draws this too, as a preview. */
export function drawStall(ctx: Ctx, look: StallLook, charms: string[]): void {
  const sky = ctx.createLinearGradient(0, 0, 0, COUNTER_Y);
  sky.addColorStop(0, '#090b2a'); sky.addColorStop(0.6, '#1c1650'); sky.addColorStop(1, '#4a1f63');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  for (let layer = 0; layer < 2; layer++) {
    let x = -20 - layer * 30;
    for (let i = 0; x < W; i++) {
      const n = i + layer * 50;
      const w = 90 + noise(n) * 90;
      const top = 130 + layer * 60 + noise(n + 9) * 120;
      ctx.fillStyle = layer ? '#0f1136' : '#17174a';
      ctx.fillRect(x, top, w - 6, COUNTER_Y - top);
      for (let wy = top + 16; wy < COUNTER_Y - 40; wy += 26)
        for (let wx = x + 12; wx < x + w - 24; wx += 24) {
          const lit = noise(Math.floor(wx * 3 + wy * 7));
          if (lit > 0.68) {
            ctx.fillStyle = lit > 0.9 ? 'rgba(46,230,214,.45)' : lit > 0.8 ? 'rgba(255,79,154,.4)' : 'rgba(255,205,120,.45)';
            ctx.fillRect(wx, wy, 11, 14);
          }
        }
      x += w;
    }
  }
  // The lights and signs hang from the awning when there is one.
  const drop = drawAwning(ctx, look.awning);
  const color = signColor(look);
  sign(ctx, '야시장', 34, 168, 66, 210, 46, PINK, true);
  sign(ctx, '핫도그', 912, 158, 66, 210, 46, TEAL, true);
  const y = 126 + drop * 0.35;
  const line = 104 + drop * 0.7;
  drawLights(ctx, look.lights, line);
  if (look.sign === 'sign_old') oldSign(ctx, 296, y, 418, 72); else sign(ctx, 'KRN DOG FRENZY', 296, y, 418, 72, 40, color);
  if (look.sign === 'sign_gold') signBulbs(ctx, 296, y, 418, 72);
  if (look.sign === 'sign_crown') signCrown(ctx, 505, y + 4);
  drawCharms(ctx, charms, line);
  drawCounter(ctx, look.counter, W, H);
  if (look.buddy) drawBuddy(ctx, look.buddy, 948, 644, 0.98);
}

/** The tiled wall behind the counters. */
function tiles(ctx: Ctx): void {
  const wall = ctx.createLinearGradient(0, 0, 0, 260);
  wall.addColorStop(0, '#0d0f34'); wall.addColorStop(1, '#241b5a');
  ctx.fillStyle = wall; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(130,120,255,.13)'; ctx.lineWidth = 2;
  for (let y = 100; y < 300; y += 28)
    for (let x = ((y / 28) % 2 | 0) * 38 - 40; x < W; x += 76) ctx.strokeRect(x, y, 76, 28);
}

function kitchen(ctx: Ctx): void {
  tiles(ctx);
  // Stainless steel, a grey no dog has, so the food stands out.
  const bench = ctx.createLinearGradient(0, 210, 0, H);
  bench.addColorStop(0, '#98a1ba'); bench.addColorStop(0.35, '#7c849f'); bench.addColorStop(0.7, '#5b627d'); bench.addColorStop(1, '#3d4360');
  ctx.fillStyle = bench; ctx.fillRect(0, 210, W, H - 210);
  const lamp = ctx.createRadialGradient(520, 340, 40, 520, 340, 480);
  lamp.addColorStop(0, 'rgba(225,232,255,.28)'); lamp.addColorStop(1, 'rgba(225,232,255,0)');
  ctx.fillStyle = lamp; ctx.fillRect(0, 210, W, H - 210);
  ctx.save();
  ctx.shadowColor = PINK; ctx.shadowBlur = 20;
  ctx.fillStyle = '#ffb3d1'; ctx.fillRect(0, 206, W, 4);
  ctx.restore();
}
