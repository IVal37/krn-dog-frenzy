import type { StallLook } from '../data/decor';
import { drawCharms } from './charms';
import { COUNTER_TOP, drawAwning, drawBuddy, drawCounter, drawLights, oldSign, signBulbs, signColor, signCrown } from './decor';
import { box, DISPLAY, H, INK, mix, neon, W } from './draw';
import type { Ctx } from './draw';
import { drawBackAlley } from './backalley';
import type { Power } from './backalley';
import { down } from './paint';
import { myVersion } from './me';
import { neglectFront, paintFront, paintKitchen, wearBench, wearCounter } from './room';
import type { Room } from './room';
import { drawTable, TABLE } from './table';

export const COUNTER_Y = COUNTER_TOP;

let room: Room = { stage: 0, has: [], look: {}, charms: [], photo: false };
/** Shows the shop as it is now, with the player's decorations up. */
export function dress(now: Room): void { room = now; }
export const roomNow = (): Room => room;

/** Backgrounds hardly ever change, so each is painted once and kept until something in it does. */
const cache = new Map<string, { of: string; canvas: HTMLCanvasElement }>();
let cachedScale = 0;
export type Place = 'street' | 'kitchen' | 'table' | 'alley';

function kept(name: string, of: string, scale: number, paint: (ctx: Ctx) => void): HTMLCanvasElement {
  if (scale !== cachedScale) { cache.clear(); cachedScale = scale; }
  const had = cache.get(name);
  // The browser may drop a picture when it runs short of graphics memory. It is painted again then.
  if (had?.of === of && !had.canvas.getContext('2d')?.isContextLost?.()) return had.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(W * scale); canvas.height = Math.ceil(H * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  paint(c);
  cache.set(name, { of, canvas });
  return canvas;
}
/** What is seen past the counter. Trying on decorations doesn't change it, so it is kept by itself. */
const front = (r: Room, scale: number): HTMLCanvasElement =>
  kept('front', [r.stage, r.photo && myVersion(), r.photo, r.trio, r.mended, r.review, r.flags, r.has.filter((id) => id === 'chime' || id === 'stools' || id === 'reader'), r.stage > 2 && r.look.sign].join(), scale, (c) => paintFront(c, r));

export function backdrop(ctx: Ctx, name: Place, scale: number, power?: Power): void {
  const { look, charms } = room;
  const canvas = name === 'alley' ? kept(`alley${power?.sign}${power?.street}`, '', scale, (c) => drawBackAlley(c, power))
    : name === 'street' ? kept(name, JSON.stringify([room, room.photo && myVersion()]), scale, (c) => { c.drawImage(front(room, scale), 0, 0, W, H); decorate(c, look, charms, room.stage); })
    : kept(name, JSON.stringify({ ...room, charms: 0, me: room.photo && myVersion() }), scale, name === 'table' ? table : kitchen);
  ctx.drawImage(canvas, 0, 0, W, H);
}
export const clearBackdrops = (): void => cache.clear();

/** The whole room in any state, for a cutscene. It isn't kept. */
export function paintRoom(r: Room, scale: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(W * scale); canvas.height = Math.ceil(H * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  if (scale === cachedScale) c.drawImage(front(r, scale), 0, 0, W, H); else paintFront(c, r);
  // Nobody has hung anything up yet when it is found.
  if (r.found) { drawCounter(c, undefined, W, H); wearCounter(c, 0); neglectFront(c); } else decorate(c, r.look, r.charms, r.stage);
  return canvas;
}

function sign(ctx: Ctx, s: string, x: number, y: number, w: number, h: number, size: number, color: string, dead: string): void {
  box(ctx, { x, y, w, h }, 10, '#0a0b26');
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  box(ctx, { x: x + 6, y: y + 6, w: w - 12, h: h - 12 }, 7, undefined, color, 3);
  ctx.restore();
  neon(ctx, s, x + w / 2, y + h / 2 + 2, size, color);
  if (!dead) return;
  // The letters that have gone. Each is where it would be in the whole name.
  ctx.save(); ctx.font = `400 ${size}px ${DISPLAY}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const from = x + w / 2 - ctx.measureText(s).width / 2;
  [...s].forEach((ch, i) => {
    if (!dead.includes(String.fromCharCode(97 + i))) return;
    const at = from + ctx.measureText(s.slice(0, i)).width, wide = ctx.measureText(ch).width;
    ctx.fillStyle = '#0a0b26'; ctx.fillRect(at - 1, y + 12, wide + 1, h - 24);
    ctx.fillStyle = mix(color, INK, 0.66); ctx.fillText(ch, at, y + h / 2 + 2);
  });
  ctx.restore();
}

/** Everything that hangs up or stands on the counter. */
function decorate(ctx: Ctx, look: StallLook, charms: string[], stage: number): void {
  // The lights and signs hang from the awning when there is one.
  const drop = drawAwning(ctx, look.awning);
  const color = signColor(look);
  const y = 126 + drop * 0.35;
  const line = 104 + drop * 0.7;
  drawLights(ctx, look.lights, line, stage === 0);
  if (look.sign === 'sign_old') oldSign(ctx, 296, y, 418, 72); else sign(ctx, 'KRN DOG FRENZY', 296, y, 418, 72, 40, color, stage || look.sign ? '' : 'cgm');
  if (look.sign === 'sign_gold') signBulbs(ctx, 296, y, 418, 72);
  if (look.sign === 'sign_crown') signCrown(ctx, 505, y + 4);
  drawCharms(ctx, charms, line);
  drawCounter(ctx, look.counter, W, H);
  if (!look.counter) wearCounter(ctx, stage);
  if (look.buddy) drawBuddy(ctx, look.buddy, 948, 644, 0.98);
}

/** The view over the counter, dressed up, for the shop to show. `whole` has the shop round it, and without that there is only the night. */
export function drawStall(ctx: Ctx, look: StallLook, charms: string[], whole = false): void {
  if (whole) ctx.drawImage(front({ ...room, look }, cachedScale || 1), 0, 0, W, H);
  else { ctx.fillStyle = down(ctx, 90, COUNTER_Y, '#14123c', '#3a2068', '#6a2f78'); ctx.fillRect(0, 0, W, H); }
  decorate(ctx, look, charms, whole ? room.stage : 2);
}

const wall = (ctx: Ctx): void => paintKitchen(ctx, room, (c, y) => drawLights(c, room.look.lights, y));
function table(ctx: Ctx): void {
  drawTable(ctx, wall);
  wearBench(ctx, room.stage, TABLE.back, TABLE.front);
}

function kitchen(ctx: Ctx): void {
  wall(ctx);
  // Stainless steel, a grey no dog has, so the food stands out.
  const bench = ctx.createLinearGradient(0, 210, 0, H);
  bench.addColorStop(0, '#98a1ba'); bench.addColorStop(0.35, '#7c849f'); bench.addColorStop(0.7, '#5b627d'); bench.addColorStop(1, '#3d4360');
  ctx.fillStyle = bench; ctx.fillRect(0, 210, W, H - 210);
  const lamp = ctx.createRadialGradient(520, 340, 40, 520, 340, 480);
  lamp.addColorStop(0, 'rgba(225,232,255,.28)'); lamp.addColorStop(1, 'rgba(225,232,255,0)');
  ctx.fillStyle = lamp; ctx.fillRect(0, 210, W, H - 210);
  wearBench(ctx, room.stage, 210, H);
  ctx.fillStyle = INK; ctx.fillRect(0, 207, W, 3);
}
