import type { StallLook } from '../data/decor';
import type { Stage } from '../data/fixup';
import { at, halo, oval, rod, rr } from './art';
import { AMBER, DISPLAY, ellipse, H, INK, mix, neon, noise, PINK, TEAL, text, W } from './draw';
import type { Ctx } from './draw';
import { COUNTER_TOP, drawBuddy, signColor } from './decor';
import { customer, STRANGER } from '../data/customers';
import { drawCustomer, heightOf } from './customer';
import { myLook } from './me';
import { framedReview, streetFlags, wholePhoto } from './tales';
import { across, down, glow, mass, shadow, sheet, soften, texture } from './paint';

/**
 * The shop from the inside, painted like the alley behind it. It starts out worn and gets better a state at a time, and
 * whatever has been bought for it can be seen in it. Both views take a while, so they are painted once and kept.
 */
export interface Room { stage: Stage; has: string[]; look: StallLook; charms: string[]; photo: boolean; /** There are three people in it. */ trio?: boolean; /** The old one is in the frame, in one piece, and the review is up beside it. */ mended?: boolean; review?: boolean; /** The street has its flags up. */ flags?: boolean; /** As it was found, before anybody had swept. */ found?: boolean }

/** The way out to the street, between the two posts. */
const GAP = { left: 118, right: 898, top: 110 };
type Paint = [d: Ctx, g: Ctx];

/** Lays the light over what was painted by day, and lets whatever glows bleed into the air. */
function develop(ctx: Ctx, day: HTMLCanvasElement, d: Ctx, lit: HTMLCanvasElement, light: (s: Ctx) => void, strength = 1): void {
  const [shade, s] = sheet(0.25);
  light(s);
  d.save(); d.globalCompositeOperation = 'multiply'; d.imageSmoothingQuality = 'high'; d.drawImage(shade, 0, 0, W, H); d.restore();
  d.drawImage(lit, 0, 0, W, H);
  ctx.drawImage(day, 0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (const [size, a] of [[0.25, 0.4], [0.08, 0.42], [0.03, 0.36]]) { ctx.globalAlpha = a * strength; ctx.drawImage(soften(lit, size), 0, 0, W, H); }
  ctx.restore();
}
/** Deepens the darks and lifts the lights. */
function deepen(ctx: Ctx, k: number, a: number, y1 = H): void {
  const [copy, c] = sheet(k);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ctx.canvas, 0, 0, copy.width, copy.height);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, y1); ctx.clip(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a; ctx.drawImage(copy, 0, 0, W, H); ctx.restore();
}
const scaleOf = (ctx: Ctx): number => Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
function pool(s: Ctx, x: number, y: number, rx: number, ry: number, color: string, a: number): void {
  at(s, x, y, 1, 0, () => { s.scale(1, ry / rx); const g = s.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [k, m] of [[0, 1], [0.35, 0.62], [0.7, 0.16], [1, 0]]) g.addColorStop(k, `rgba(${color},${a * m})`); s.fillStyle = g; s.fillRect(-rx, -rx, rx * 2, rx * 2); });
}

/** The green hat, which is on everything that was ever his. About 60 across. */
export function drawHat(ctx: Ctx, x: number, y: number, scale: number, alpha = 1): void {
  ctx.save(); ctx.globalAlpha *= alpha;
  at(ctx, x, y, scale, -0.06, () => {
    mass(ctx, 'M-17 4C-17-13-13-19 0-19C13-19 17-13 17 4z', '#4fae62', 0.7);
    mass(ctx, 'M-17-1H17L30 13Q0 22-30 13z', '#3f9a55', 0.7);
    rod(ctx, 'M-17 0Q0 6 17 0', '#256b3b', 2.4);
  });
  ctx.restore();
}

// Bits of wall

function bricks(d: Ctx, x: number, y: number, w: number, h: number, seed: number): void {
  d.save(); d.beginPath(); d.rect(x, y, w, h); d.clip();
  d.fillStyle = '#4a3646'; d.fillRect(x, y, w, h);
  for (let r = 0; r * 15 < h + 15; r++) for (let i = -1; i * 34 < w + 34; i++) {
    const n = noise(seed + r * 29 + i * 7), bx = x + i * 34 + (r % 2) * 17;
    d.fillStyle = n > 0.8 ? '#c48672' : n < 0.18 ? '#7a4f5c' : '#a3685f'; d.fillRect(bx + 1, y + r * 15 + 1, 32, 13);
    d.fillStyle = 'rgba(255,232,214,.16)'; d.fillRect(bx + 1, y + r * 15 + 1, 32, 2.4);
  }
  d.restore();
}
/** Where the plaster has come away. */
function hole(x: number, y: number, rx: number, ry: number, seed: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = 0.72 + noise(seed + i) * 0.4; p.lineTo(x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r); }
  p.closePath();
  return p;
}
function crack(d: Ctx, x: number, y: number, len: number, seed: number): void {
  d.save(); d.lineJoin = 'round';
  for (const [c, w, o] of [['rgba(255,240,225,.22)', 1.4, 1.4], ['rgba(26,14,34,.8)', 1.7, 0]] as const) {
    let [px, py] = [x + o, y + o];
    d.strokeStyle = c; d.lineWidth = w; d.beginPath(); d.moveTo(px, py);
    for (let i = 0; i < 8; i++) { px += (noise(seed + i) - 0.5) * 22; py += len / 8; d.lineTo(px, py); if (i === 4) { d.lineTo(px + 14, py + 9); d.moveTo(px, py); } }
    d.stroke();
  }
  d.restore();
}
function drips(d: Ctx, x: number, y: number, w: number, h: number, seed: number, n: number): void {
  for (let i = 0; i < n; i++) { const dx = x + noise(seed + i) * w, dy = y + noise(seed + i * 3) * h * 0.4, l = h * (0.25 + noise(seed + i * 5) * 0.4); d.fillStyle = down(d, dy, dy + l, 'rgba(34,20,34,.4)', 'rgba(34,20,34,0)'); d.fillRect(dx, dy, 3 + noise(i + seed) * 9, l); }
}
function plank(d: Ctx, x0: number, y0: number, x1: number, y1: number, wide: number, color: string, seed: number): void {
  const len = Math.hypot(x1 - x0, y1 - y0);
  at(d, x0, y0, 1, Math.atan2(y1 - y0, x1 - x0), () => {
    d.fillStyle = 'rgba(8,5,22,.4)'; d.fillRect(3, -wide / 2 + 5, len, wide);
    mass(d, rr(0, -wide / 2, len, wide, 2), color, 0.8, () => { for (let i = 0; i < 6; i++) { const y = -wide / 2 + noise(seed + i) * wide; rod(d, `M0 ${y}Q${len / 2} ${y + (noise(seed + i + 9) - 0.5) * 9} ${len} ${y}`, i % 2 ? 'rgba(52,24,22,.36)' : 'rgba(255,230,190,.2)', 1.1); } });
    for (const x of [8, len - 8]) for (const y of [-wide / 4, wide / 4]) ellipse(d, x, y, 2, 2, '#2a1c28');
  });
}
export function cobweb(ctx: Ctx, x: number, y: number, r: number, sx: 1 | -1, a = 0.5): void {
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.strokeStyle = `rgba(226,226,246,${a})`; ctx.lineWidth = 1;
  const spoke = (i: number, k: number): [number, number] => { const t = (i / 5) * Math.PI / 2; return [Math.cos(t) * r * k * (1 - (i % 2) * 0.12), Math.sin(t) * r * k * (1 - (i % 2) * 0.12)]; };
  for (let i = 0; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(...spoke(i, 1)); ctx.stroke(); }
  for (const k of [0.25, 0.45, 0.66, 0.88]) { ctx.beginPath(); ctx.moveTo(...spoke(0, k)); for (let i = 1; i <= 5; i++) { const [ax, ay] = spoke(i - 1, k), [bx, by] = spoke(i, k); ctx.quadraticCurveTo((ax + bx) * 0.44, (ay + by) * 0.44, bx, by); } ctx.stroke(); }
  ctx.restore();
}
function plant(d: Ctx, x: number, y: number, s: number, seed: number, pot = '#c46a4a'): void {
  for (let i = 0; i < 13; i++) { const a = -Math.PI / 2 + (i / 12 - 0.5) * 2.5, r = 20 + noise(seed + i) * 12; at(d, x + Math.cos(a) * r * 0.6 * s, y - 18 * s + Math.sin(a) * r * 0.7 * s, s, a + Math.PI / 2, () => mass(d, 'M0 10C-9 2-6-9 0-14C6-9 9 2 0 10z', mix('#2f7a52', '#8bd07c', noise(seed + i * 3)), 0.3)); }
  mass(d, `M${x - 12 * s} ${y - 20 * s}H${x + 12 * s}L${x + 9 * s} ${y}H${x - 9 * s}z`, pot, 0.4);
}
function jar(d: Ctx, x: number, y: number, h: number, color: string): void {
  mass(d, rr(x - 11, y - h, 22, h, 5), mix(color, '#dfe8f6', 0.25), 0.4, () => { d.fillStyle = color; d.fillRect(x - 11, y - h * 0.72, 22, h); d.fillStyle = 'rgba(255,255,255,.4)'; d.fillRect(x - 8, y - h + 4, 3, h - 10); });
  mass(d, rr(x - 10, y - h - 5, 20, 7, 2), '#b98a4c', 0.3);
}
/** What is in the frame on the wall. The old one stays in the corner once there is a new one. */
function framed(d: Ctx, x: number, y: number, w: number, h: number, room: Room): void {
  photograph(d, x, y, w, h, room.photo, room.trio);
  if (!room.mended) return;
  if (room.photo) at(d, x + w - 2, y + h + 2, 0.86, 0.12, () => wholePhoto(d));
  else at(d, x + w / 2, y + h / 2, w / 52, -0.02, () => wholePhoto(d));
}
/** Whoever had the shop before, and whoever has it now, in front of it. `trio` has both of the old partners in it. Without `full` it is only the frame. */
export function photograph(d: Ctx, x: number, y: number, w: number, h: number, full: boolean, trio = false): void {
  mass(d, rr(x - 7, y - 7, w + 14, h + 14, 4), '#c08a3e', 0.7);
  d.fillStyle = full ? down(d, y, y + h, '#8a7ab0', '#e2b890') : '#5a4c5e'; d.fillRect(x, y, w, h);
  if (!full) { d.fillStyle = 'rgba(255,255,255,.12)'; d.fill(new Path2D(`M${x + w * 0.2} ${y}H${x + w * 0.5}L${x + w * 0.2} ${y + h}H${x}V${y + h * 0.7}z`)); return; }
  d.save(); d.beginPath(); d.rect(x, y, w, h); d.clip();
  const [a, b, foot] = trio ? [x + w * 0.21, x + w * 0.5, y + h] : [x + w * 0.32, x + w * 0.7, y + h], her = x + w * 0.79;
  // She is on the other side, in the same sleeves as ever.
  for (const [who, px] of [[STRANGER.look, a], ...(trio ? [[customer('halmoni').look, her] as const] : []), [myLook(), b]] as const) drawCustomer(d, who, px, foot + 3, Math.min(0.2, 58 / heightOf(who)), 'glad');
  for (const [px, s] of (trio ? [[a - 14, -0.2], [her + 14, 0.2]] : [[a - 17, -0.2], [b + 17, 0.2]]) as [number, number][]) at(d, px, foot - 12, 0.5, s, () => { rod(d, 'M0 0V22', '#e8c890', 3); mass(d, rr(-7, -26, 14, 30, 7), '#d98a2b', 0.4); rod(d, 'M-4-20L4-16L-4-11L4-6L-4-2', '#e0302b', 2.2); });
  d.restore();
}

// The street

const STALLS = [
  { x: 122, w: 150, wall: '#8a5a62', awn: '#d8437f', word: '만두', c: PINK, from: 1 }, { x: 274, w: 128, wall: '#5f6496', awn: '#2fa39a', word: '라면', c: TEAL, from: 0 },
  { x: 404, w: 168, wall: '#9a6a52', awn: '#e0913a', word: '노래방', c: '#ff8a5c', from: 3 }, { x: 574, w: 150, wall: '#6a5288', awn: '#8a5ad0', word: '약국', c: '#7dffb0', from: 0 }, { x: 726, w: 178, wall: '#7d5058', awn: '#d64a4a', word: '국밥', c: AMBER, from: 2 },
];
/** Where each stall across the way starts, and where the last one ends. */
export const STALL_EDGES = [...STALLS.map((s) => s.x - 1), 906];
/** The market across the way, a little out of focus. More of it is open the better the shop looks. */
function street([d, g]: Paint, stage: number): void {
  d.fillStyle = down(d, 40, 380, '#1c2060', '#4a3088', '#a04f9c'); d.fillRect(0, 0, W, 480);
  for (let i = 0; i < 40; i++) ellipse(g, 110 + noise(i + 5) * 800, 70 + noise(i + 60) * 130, 1, 1, `rgba(225,220,255,${0.25 + noise(i + 9) * 0.5})`);
  halo(g, 806, 150, 70, '90,80,140'); ellipse(g, 806, 150, 19, 19, '#e2d6be'); ellipse(g, 800, 146, 5, 5, '#c4b8a8'); ellipse(g, 812, 157, 6, 5, '#c4b8a8');
  for (let i = 0; i < 12; i++) {
    const x = 100 + i * 70, w = 44 + noise(i + 3) * 34, top = 186 + noise(i + 30) * 70;
    d.fillStyle = mix('#33296a', '#4a3a86', noise(i + 12)); d.fillRect(x, top, w, 300);
    for (let y = top + 8; y < 330; y += 11) for (let k = 5; k < w - 5; k += 9) if (noise(Math.floor(x + k * 7 + y * 5)) > 0.68) { g.fillStyle = noise(Math.floor(k + y)) > 0.4 ? 'rgba(255,190,104,.7)' : 'rgba(96,206,226,.55)'; g.fillRect(x + k, y, 4, 5.4); }
  }
  STALLS.forEach(({ x, w, wall, awn, word, c, from }, i) => {
    const live = stage >= from, top = 244 + noise(i + 71) * 34;
    // Nothing behind it shines through.
    g.clearRect(x, top, w, 206);
    d.fillStyle = wall; d.fillRect(x, top, w, 206); d.fillStyle = 'rgba(255,240,230,.16)'; d.fillRect(x, top, w, 5); d.fillStyle = 'rgba(14,8,30,.4)'; d.fillRect(x + w - 6, top, 6, 206);
    for (let y = top + 12; y < 342; y += 9) { d.fillStyle = 'rgba(18,10,34,.2)'; d.fillRect(x, y, w, 1.4); }
    for (const k of [0.2, 0.7]) {
      const on = live && noise(i * 5 + k * 10) > 0.24, wx = x + w * k - 13;
      d.fillStyle = '#2a2140'; d.fillRect(wx - 3, top + 16, 32, 36); (on ? g : d).fillStyle = on ? '#d99a4e' : '#3a3560'; (on ? g : d).fillRect(wx, top + 19, 26, 30);
      d.fillStyle = '#2a2140'; g.clearRect(wx + 12, top + 19, 2, 30);
    }
    // Open for business, or a shutter with the lease on it.
    if (live) {
      g.fillStyle = down(g, 356, 416, '#ffcf80', '#c8702e'); g.fillRect(x + 12, 358, w - 24, 56);
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(110,40,20,.6)'; g.beginPath(); g.ellipse(x + 26 + k * ((w - 52) / 4), 410, 8, 9 + noise(i * 7 + k) * 13, 0, 0, 7); g.fill(); }
    } else { for (let y = 356; y < 440; y += 7) { d.fillStyle = down(d, y, y + 7, '#8684a4', '#5c5a80'); d.fillRect(x + 10, y, w - 20, 6.4); } mass(d, rr(x + w / 2 - 19, 380, 38, 26, 2), '#d9d0bc', 0.4); text(d, '임대', x + w / 2, 394, 17, '#8a2f38', { font: DISPLAY }); }
    mass(d, rr(x + 6, 414, w - 12, 34, 3), mix(awn, '#4a2a40', 0.5), 0.8);
    for (let k = 0; k < 6; k++) { const s = (w - 4) / 6; mass(d, `M${x + 2 + k * s} 336H${x + 2 + (k + 1) * s}V360a${s / 2} 9 0 0 1${-s} 0z`, live ? (k % 2 ? '#f0e2d0' : awn) : mix(k % 2 ? '#f0e2d0' : awn, '#5a5470', 0.6), 0.6); }
    const sx = x + w * 0.45, sw = [...word].length * 25 + 12;
    mass(d, rr(sx - sw / 2, 302, sw, 32, 5), '#1c1836', 0.5);
    [...word].forEach((ch, n) => { const cx = sx - sw / 2 + 18 + n * 25; if (live) neon(g, ch, cx, 319, 22, c); else text(d, ch, cx, 319, 22, mix(c, '#565070', 0.75), { font: DISPLAY }); });
  });
  // The wet road, with all of it smeared in it.
  d.fillStyle = down(d, 446, 482, '#4a4470', '#6a6290'); d.fillRect(0, 446, W, 40);
  STALLS.forEach(({ x, w, from, c }) => { if (stage < from) return; g.fillStyle = across(g, x, x + w, 'rgba(255,180,96,0)', 'rgba(255,180,96,.5)', 'rgba(255,180,96,0)'); g.fillRect(x, 450, w, 30); g.globalAlpha = 0.35; g.fillStyle = c; g.fillRect(x + w * 0.4, 448, 22, 32); g.globalAlpha = 1; });
  // Lanterns strung over it.
  for (let i = 0; i < 9; i++) { const x = 150 + i * 90, y = 262 + Math.sin(i * 1.3) * 9; if (i) rod(d, `M${x - 90} ${262 + Math.sin((i - 1) * 1.3) * 9 - 10}Q${x - 45} ${y + 4} ${x} ${y - 10}`, '#1a1434', 1.6); const on = stage > 0 && (stage > 1 || i % 2); if (on) { halo(g, x, y, 24, '200,80,40'); ellipse(g, x, y, 8, 9.5, '#ff8450'); } else ellipse(d, x, y, 8, 9.5, '#7a4a52'); }
}

/** All of the market by itself, `k` times the size, with every stall open or none at all. */
export function marketStreet(k: number, open: boolean): HTMLCanvasElement {
  const [canvas, ctx] = sheet(k), [day, d] = sheet(k), [lit, g] = sheet(k);
  street([d, g], open ? 4 : -1);
  develop(ctx, day, d, lit, (s) => frontLight(s, 4), 0.8);
  return canvas;
}

// The front of the shop

/** A post beside the way out. */
function post([d]: Paint, x: number, w: number, stage: number, seed: number): void {
  const paint = ['#a8988c', '#b3a8a4', '#9c6f9a', '#8f5f9c', '#94589c'][stage];
  bricks(d, x, 40, w, 460, seed);
  // Plaster over the bricks, and what has come off it.
  const p = new Path2D(); p.rect(x, 40, w, 460);
  if (stage === 0) for (const [k, y, rx, ry] of [[0.18, 150, 30, 40], [0.86, 268, 27, 58], [0.3, 430, 52, 46], [0.8, 108, 30, 22]] as const) p.addPath(hole(x + w * k, y, rx, ry, seed + y));
  d.fillStyle = paint; d.fill(p, 'evenodd');
  if (stage === 0) { d.save(); d.strokeStyle = 'rgba(40,22,36,.6)'; d.lineWidth = 2; d.stroke(p); d.restore(); crack(d, x + w * 0.55, 180, 190, seed); crack(d, x + w * 0.3, 60, 90, seed + 20); drips(d, x, 100, w, 360, seed, 9); }
  if (stage === 1) for (const [k, y, rx, ry] of [[0.18, 150, 34, 44], [0.86, 268, 30, 62], [0.3, 430, 56, 50]] as const) { d.save(); d.clip(new Path2D(`M${x} 40h${w}v460h${-w}z`)); d.fillStyle = '#cfc4bd'; d.fill(hole(x + w * k, y, rx, ry, seed + y)); d.restore(); }
  if (stage <= 1) drips(d, x, 100, w, 300, seed + 60, 4);
  if (stage >= 2) {
    // Tiles up to the height of a hand, and a rail over them.
    d.save(); d.beginPath(); d.rect(x, 384, w, 110); d.clip();
    for (let r = 0; r < 5; r++) for (let i = -1; i * 26 < w; i++) { const n = noise(seed + r * 9 + i * 3); mass(d, rr(x + i * 26 + (r % 2) * 13, 390 + r * 21, 24, 19, 2), mix('#2f9c9a', stage > 3 ? '#7ce8d6' : '#54b8b0', n), 0.4); }
    d.restore();
    mass(d, rr(x - 2, 378, w + 4, 10, 3), stage > 3 ? '#e2b04e' : '#a8683a', 0.6);
  }
  if (stage > 3) for (const y of [118, 372]) mass(d, rr(x - 2, y, w + 4, 6, 2), '#e2b04e', 0.4);
}

/** The signs on the two posts: 야시장 is the first to be mended. */
function postSigns([d, g]: Paint, stage: number): void {
  for (const [words, x, y, color, live, tilt] of [['야시장', 34, 168, PINK, stage > 0, 0], ['핫도그', 912, 158, TEAL, stage > 1, stage ? 0 : 0.07]] as const) {
    at(d, x + 33, y, 1, tilt, () => {
      mass(d, rr(-33, 0, 66, 210, 10), '#15132e', 0.8);
      if (!live) { d.save(); d.strokeStyle = mix(color, '#5c5674', 0.7); d.lineWidth = 3; d.stroke(rr(-27, 6, 54, 198, 7)); [...words].forEach((ch, i) => text(d, ch, 0, 70 * (i + 0.5), 46, mix(color, '#565070', 0.72), { font: DISPLAY })); d.restore(); }
    });
    if (!live) continue;
    g.save(); g.shadowColor = color; g.shadowBlur = 18; g.strokeStyle = color; g.lineWidth = 3; g.stroke(rr(x + 6, y + 6, 54, 198, 7)); g.restore();
    [...words].forEach((ch, i) => neon(g, ch, x + 33, y + 70 * (i + 0.5), 46, color));
  }
}

/** What stands beyond the right post, which only the cutscenes and the title show. */
function sideWall(at_: Paint, room: Room): void {
  const [d, g] = at_, { stage } = room;
  post(at_, 1008, W - 1008, stage, 500);
  shadow(d, 1012, 300, 26, 260, 0.6);
  for (const [y, n] of [[238, 4], [330, 5]] as const) {
    const tilt = stage ? 0 : y === 238 ? 0.09 : -0.03;
    at(d, 1040, y, 1, tilt, () => {
      if (stage > 0) for (let i = 0; i < n; i++) if (stage > 1 || i % 2) { if ((i + n) % 4 === 3) plant(d, 24 + i * 42, 0, 0.8, 40 + i); else jar(d, 24 + i * 42, 0, 30 + noise(i + n) * 16, ['#d8574a', '#e8b54a', '#6cae58', '#b56bc4', '#5a9ad0'][(i + n) % 5]); }
      mass(d, rr(0, 0, 214, 11, 2), stage ? '#a8683a' : '#7d5f50', 0.6); for (const x of [20, 186]) mass(d, `M${x} 11h8v20z`, '#4a3a4e', 0.3);
    });
    if (!stage) cobweb(d, 1046, y + 12, 50, 1, 0.5);
  }
  if (stage > 1) framed(d, 1096, 128, 92, 66, room);
  if (room.review) framedReview(d, 1234, 168, 1);
  if (stage > 2) glow(g, 'M1040 346H1250', PINK, 4);
}

function frontLight(s: Ctx, stage: number): void {
  s.fillStyle = ['#4e4a72', '#524c7a', '#5a5080', '#625488', '#6a5a90'][stage]; s.fillRect(0, 0, W, H);
  s.fillStyle = ['#8a86b8', '#9a94c4', '#aaa2d2', '#b4aadc', '#beb2e4'][stage]; s.fillRect(GAP.left, 0, GAP.right - GAP.left, 482);
  s.globalCompositeOperation = 'lighter';
  if (stage) { pool(s, 67, 270, 190, 250, '255,80,150', 0.5); } else pool(s, 60, 220, 180, 260, '130,146,206', 0.36);
  if (stage > 1) pool(s, 945, 270, 190, 250, '60,220,210', 0.5); else pool(s, 950, 220, 180, 260, '130,146,206', 0.36);
  STALLS.forEach(({ x, w, from }) => { if (stage >= from) pool(s, x + w / 2, 400, 130, 90, '255,190,110', 0.5); });
  if (stage) pool(s, 58, 424, 90, 80, '255,220,160', 0.8);
  pool(s, 505, 110, 520, 110, '255,206,140', [0.24, 0.4, 0.5, 0.56, 0.62][stage]);
  pool(s, 1140, 250, 230, 230, '255,190,120', [0.16, 0.4, 0.56, 0.6, 0.66][stage]);
}

/** Looking out over the counter. The decorations go on top of it, in `scene.ts`. */
export function paintFront(ctx: Ctx, room: Room): void {
  const { stage, has } = room, k = scaleOf(ctx);
  // The street has a sheet of its own, so that it can be out of focus.
  const [far, fd] = sheet(k), [farLit, fg] = sheet(k);
  street([fd, fg], stage);
  const [day, d] = sheet(k), [lit, g] = sheet(k), both: Paint = [d, g];
  d.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
  d.drawImage(soften(far, 0.55), 0, 0, W, H); g.drawImage(soften(farLit, 0.55), 0, 0, W, H);
  g.clearRect(0, 482, W, H);
  d.fillStyle = '#3a2438'; d.fillRect(0, 482, W, H);
  g.clearRect(0, 0, GAP.left, H); g.clearRect(GAP.right, 0, W, H); g.clearRect(0, 0, W, GAP.top);
  if (!stage) { plank(d, 700, 136, 908, 118, 30, '#8f6e58', 3); plank(d, 742, 176, 906, 190, 26, '#7a5c4e', 9); }
  if (room.flags) streetFlags(d, GAP.left - 6, GAP.right + 6, 178);
  post(both, -6, GAP.left + 6, stage, 100); post(both, GAP.right, 112, stage, 300);
  sideWall(both, room);
  // The edges that turn away from us, and the beam over it all.
  for (const [x, a, b] of [[GAP.left - 10, 'rgba(12,8,28,0)', 'rgba(12,8,28,.7)'], [GAP.right, 'rgba(12,8,28,.7)', 'rgba(12,8,28,0)']] as const) { d.fillStyle = across(d, x, x + 10, a, b); d.fillRect(x, 60, 10, 424); }
  mass(d, rr(-10, 40, W + 20, GAP.top - 40, 0), ['#7a5a4c', '#8f6448', '#a8683a', '#a8683a', '#b0703c'][stage], 1.2, () => { for (let i = 0; i < 12; i++) { const y = 44 + noise(i + 700) * 64; rod(d, `M0 ${y}Q640 ${y + (noise(i + 720) - 0.5) * 16} 1280 ${y}`, i % 2 ? 'rgba(50,22,20,.4)' : 'rgba(255,226,180,.18)', 1.6); } });
  if (!stage) { rod(d, 'M420 60L452 80L440 92L486 110', 'rgba(24,12,26,.9)', 3); mass(d, rr(560, 88, 96, 18, 1), '#c9bfa8', 0.5); }
  if (stage > 2) { d.fillStyle = '#e2b04e'; if (stage > 3) d.fillRect(0, GAP.top - 7, W, 5); glow(g, `M${GAP.left + 5} 470V${GAP.top + 6}H${GAP.right - 5}V470`, signColor(room.look), 4); }
  postSigns(both, stage);
  if (stage) drawHat(d, 58, 424, 1.25, stage > 1 ? 1 : 0.75);
  if (has.includes('chime')) { rod(d, 'M888 112V132', '#e2b04e', 2.4); mass(d, 'M876 156C876 140 880 132 888 132C896 132 900 140 900 156L904 160H872z', '#f0c050', 0.5); ellipse(d, 888, 163, 3.6, 3.6, '#a8701e'); }
  if (has.includes('stools')) for (const [x, c] of [[164, '#e0486a'], [840, '#35b6c4']] as const) { for (const o of [0, 7, 14]) mass(d, `M${x - 21} ${424 - o}H${x + 21}L${x + 24} ${431 - o}H${x - 24}z`, mix(c, '#ffffff', o / 40), 0.5); for (const o of [-17, 17]) mass(d, `M${x + o - 4} 430h8l${o / 5} 50h-8z`, mix(c, INK, 0.2), 0.4); }
  if (has.includes('reader')) { mass(d, 'M935 482L941 462H965L971 482z', '#4a50a0', 0.4); mass(d, rr(933, 418, 40, 52, 6), '#6a70c8', 0.5); halo(g, 953, 434, 26, '80,255,170'); d.fillStyle = g.fillStyle = '#7dffb0'; d.fillRect(939, 425, 28, 17); g.globalAlpha = 0.6; g.fillRect(939, 425, 28, 17); g.globalAlpha = 1; for (const c of both) text(c, '$', 953, 434, 15, '#0f3d22', { weight: 700 }); for (let i = 0; i < 6; i++) { d.fillStyle = i === 5 ? '#2fbf71' : '#f4ead8'; d.fillRect(939 + (i % 3) * 10, 448 + Math.floor(i / 3) * 8, 7, 5); } }
  if (stage > 1) for (const x of [140, 868]) plant(d, x, 480, 1.1, x, stage > 3 ? '#e2b04e' : '#c46a4a');
  texture(d, 0, 0, W, 482, stage ? 0.2 : 0.34, 1);
  if (!stage) { d.save(); d.globalCompositeOperation = 'saturation'; d.globalAlpha = 0.35; d.fillStyle = '#808080'; d.fillRect(0, 0, W, 482); d.restore(); cobweb(d, GAP.left, GAP.top, 78, 1); cobweb(d, GAP.right, GAP.top, 62, -1); }
  develop(ctx, day, d, lit, (s) => frontLight(s, stage), 0.8);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const mist = ctx.createRadialGradient(505, 400, 10, 505, 400, 420); mist.addColorStop(0, stage ? 'rgba(170,90,150,.26)' : 'rgba(100,100,160,.24)'); mist.addColorStop(1, 'rgba(90,60,160,0)');
  ctx.fillStyle = mist; ctx.fillRect(GAP.left, GAP.top, GAP.right - GAP.left, 372); ctx.restore();
  deepen(ctx, k, 0.36, 482);
}

/** What has happened to the plain counter over the years. A new top hides all of it. */
export function wearCounter(ctx: Ctx, stage: number): void {
  if (stage > 1) { if (stage > 2) { ctx.fillStyle = down(ctx, COUNTER_TOP, COUNTER_TOP + 70, 'rgba(255,226,170,.34)', 'rgba(255,226,170,0)'); ctx.fillRect(0, COUNTER_TOP + 5, W, 70); } return; }
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < (stage ? 12 : 34); i++) { const x = noise(i + 800) * W, y = COUNTER_TOP + 16 + noise(i + 840) * 200, l = 14 + noise(i + 880) * 60; ctx.strokeStyle = i % 3 ? 'rgba(48,18,20,.38)' : 'rgba(255,220,170,.26)'; ctx.lineWidth = 1 + noise(i) * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + (noise(i + 9) - 0.5) * 14); ctx.stroke(); }
  if (!stage) {
    for (const [x, y, r] of [[212, 560, 27], [806, 604, 34], [1112, 566, 30]]) { ctx.strokeStyle = 'rgba(48,18,20,.34)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.5, 0, 0.3, 6); ctx.stroke(); }
    plank(ctx, 590, 622, 770, 612, 46, '#b98a5e', 21);
  }
  ctx.restore();
}

/** As it was when the envelope came: boarded up, and years of dust on everything. */
export function neglectFront(ctx: Ctx): void {
  ctx.save();
  ctx.fillStyle = 'rgba(16,14,44,.42)'; ctx.fillRect(0, 0, W, H);
  // What the street sends in through the gaps.
  ctx.globalCompositeOperation = 'screen';
  for (const [x, w, a] of [[250, 60, 0.3], [470, 90, 0.36], [700, 70, 0.28]]) { ctx.fillStyle = down(ctx, 180, H, `rgba(150,150,230,${a})`, 'rgba(150,150,230,0)'); ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x + w, 180); ctx.lineTo(x + w * 2.4 - 60, H); ctx.lineTo(x - w - 60, H); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  plank(ctx, 100, 226, 912, 204, 50, '#6a5250', 31); plank(ctx, 96, 300, 916, 322, 54, '#5e4a50', 37); plank(ctx, 104, 408, 908, 388, 46, '#6a5250', 43); plank(ctx, 236, 470, 300, 120, 40, '#56444c', 47);
  // A sheet over half of the counter, boxes, and rubbish.
  mass(ctx, 'M-10 486C80 470 210 494 330 480C366 520 356 600 372 640C300 622 250 668 180 640C110 664 40 634-10 660z', '#8f8a9c', 1.4, () => { for (let i = 0; i < 9; i++) rod(ctx, `M${20 + i * 40} 484Q${14 + i * 42} 560 ${26 + i * 40} 654`, i % 2 ? 'rgba(40,30,60,.4)' : 'rgba(255,255,255,.16)', 5); });
  for (const [x, y, w, h, c] of [[930, 400, 130, 96, '#8a6448'], [966, 330, 104, 74, '#7a563e'], [1068, 424, 120, 80, '#93694a']] as const) { mass(ctx, rr(x, y, w, h, 3), c, 1); ctx.fillStyle = 'rgba(220,190,140,.35)'; ctx.fillRect(x + w / 2 - 9, y, 18, h); }
  for (let i = 0; i < 46; i++) at(ctx, noise(i + 1040) * W, 520 + noise(i + 1080) * 180, 0.7 + noise(i), noise(i + 1120) * 6, () => { ctx.fillStyle = ['#8a8496', '#6c5a52', '#5a5670'][i % 3]; ctx.fillRect(-7, -3, 14, 6); });
  cobweb(ctx, GAP.left, GAP.top, 190, 1, 0.55); cobweb(ctx, GAP.right, GAP.top, 170, -1, 0.55); cobweb(ctx, W, 40, 180, -1, 0.4); cobweb(ctx, 0, 100, 130, 1, 0.4);
  ctx.fillStyle = 'rgba(150,140,160,.14)'; ctx.fillRect(0, COUNTER_TOP, W, H);
  texture(ctx, 0, 0, W, H, 0.4, 2.2);
  ctx.restore();
}

// The kitchen

/** How far down the wall can be seen over the table. */
const FOOT = 226;
const CLOTH: Record<string, [string, string]> = { awning_pink: ['#d8437f', '#f4e6d4'], awning_teal: ['#1fa39a', '#a8f0e6'], awning_gold: ['#e0a030', '#f8ecc0'], awning_hanok: ['#434d78', '#8a96c8'] };

function tiles(d: Ctx, stage: number): void {
  const base = (n: number) => [mix('#a39a90', '#857c7c', n), mix('#b8b2b6', '#9d98a6', n), mix('#6a86b4', '#5a74a4', n), mix('#4a9aa8', '#3c8698', n), mix('#3fa8a8', '#2f929a', n)][stage];
  d.fillStyle = ['#4c4048', '#5a5462', '#3c4470', '#2c5668', '#2a5a68'][stage]; d.fillRect(0, 0, W, FOOT);
  for (let r = 0; r < 6; r++) for (let i = -1; i < 25; i++) {
    const n = noise(r * 41 + i * 3 + 60), x = i * 54 + (r % 2) * 27, y = 94 + r * 24;
    // Some have fallen off, and the first ones to be put back don't match.
    const gone = noise(r * 17 + i * 7 + 400) > 0.86;
    if (gone && stage === 0) { d.fillStyle = '#5a4a50'; d.fillRect(x, y, 54, 24); d.fillStyle = 'rgba(16,8,24,.5)'; d.fillRect(x + 1, y, 52, 4); for (let q = 0; q < 3; q++) { d.fillStyle = 'rgba(200,184,170,.24)'; d.fillRect(x + 6 + q * 15, y + 9, 10, 2); } continue; }
    const c = gone && stage === 1 ? ['#c86a8a', '#d8a850', '#5aa89c'][Math.floor(n * 3)] : stage === 4 && r === 3 ? '#e2b456' : base(n);
    d.fillStyle = c; d.fill(rr(x + 1.4, y + 1.4, 51, 21, 2));
    d.fillStyle = `rgba(255,255,255,${stage > 2 ? 0.26 : 0.14})`; d.fillRect(x + 3, y + 3, 47, 2.4); d.fillStyle = 'rgba(20,12,40,.2)'; d.fillRect(x + 3, y + 19, 47, 2.6);
    if (!stage && n > 0.8) crack(d, x + 24, y + 2, 20, r * 9 + i);
  }
  if (stage < 2) drips(d, 0, 90, W, 130, 210, stage ? 9 : 34);
}

function kitchenWall([d, g]: Paint, room: Room): void {
  const { stage, has, look } = room;
  tiles(d, stage);
  // The window.
  mass(d, rr(38, 106, 166, 94, 3), stage ? '#a8683a' : '#7d5f50', 0.8);
  if (!stage) {
    d.fillStyle = '#b08a60'; d.fillRect(46, 114, 150, 78); for (let i = 0; i < 9; i++) { d.fillStyle = 'rgba(70,40,24,.2)'; d.fillRect(46, 116 + i * 9, 150, 2); }
    for (const [x, y, w, r] of [[40, 128, 46, -0.5], [156, 118, 46, 0.6], [44, 186, 44, 0.5], [160, 190, 42, -0.5]]) at(d, x, y, 1, r, () => { d.fillStyle = '#c4c6d4'; d.fillRect(0, -6, w, 12); });
  } else {
    g.fillStyle = down(g, 114, 192, '#28286a', '#8a4490'); g.fillRect(46, 114, 150, 78);
    for (let i = 0; i < 18; i++) { const r = 3 + noise(i + 640) * 7; ellipse(g, 52 + noise(i + 610) * 138, 146 + noise(i + 620) * 42, r, r, `rgba(${['255,110,170', '255,200,110', '90,230,220'][i % 3]},.42)`); }
    g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(118, 114, 5, 78); g.fillRect(46, 150, 150, 4); g.restore();
    d.fillStyle = '#7a4a34'; d.fillRect(118, 114, 5, 78); d.fillRect(46, 150, 150, 4);
    if (stage > 1) {
      // Curtains cut from the same cloth as the awning.
      const [a, b] = CLOTH[look.awning ?? ''] ?? ['#c8587c', '#f0dcc8'];
      for (const [x, s] of [[46, 1], [196, -1]] as const) for (let i = 0; i < 4; i++) { const p = `M${x + s * i * 10} 112h${s * 10}v${76 - i * 5}q${-s * 5} 7${-s * 10} 0z`; g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(new Path2D(p)); g.restore(); mass(d, p, i % 2 ? b : a, 0.4); }
      rod(d, 'M38 112H204', '#e2b04e', 4);
    }
  }
  // The shelf, and what has collected on it.
  const y = 192;
  at(d, 326, y, 1, stage ? 0 : 0.05, () => {
    mass(d, rr(0, 0, 334, 11, 2), stage ? '#b0703c' : '#80604e', 0.6);
    for (const x of [26, 296]) mass(d, `M${x} 11h9v16z`, '#3c3048', 0.3);
  });
  if (!stage) { cobweb(d, 330, y + 14, 56, 1, 0.55); jar(d, 612, y + 12, 26, '#8a7f7a'); mass(d, 'M372 194l10-22l18 6l-6 18z', '#8a7f7a', 0.4); }
  else {
    const shelf = ['#d8574a', '#e8b54a', '#6cae58', '#b56bc4', '#5a9ad0'];
    for (let i = 0; i < [0, 3, 5, 6, 6][stage]; i++) jar(d, 350 + i * 27, y, 28 + noise(i + 77) * 15, shelf[i % 5]);
    if (stage > 1) { plant(d, 640, y, 1, 61); mass(d, 'M524 192C516 178 522 162 540 162C558 162 564 178 556 192z', '#e0e4f2', 0.5); rod(d, 'M526 172L514 166M530 162Q540 146 550 162', '#c4cae0', 4); }
    if (has.includes('steady')) { mass(d, rr(575, y - 34, 15, 34, 4), '#e0402e', 0.4); mass(d, `M577 ${y - 34}h11l-4-13h-3z`, '#f0e0d0', 0.3); }
    if (has.includes('shaker')) { mass(d, `M598 ${y}l3-26h14l3 26z`, '#e4e8f4', 0.4); mass(d, rr(599, y - 33, 18, 8, 3), '#a8aec4', 0.3); }
  }
  if (stage > 2) { glow(g, `M334 ${y + 17}H652`, signColor(look), 4); }
  // The hat was there all along.
  if (stage) drawHat(d, 706, 158, 1.15, stage > 1 ? 0.95 : 0.6); else drawHat(d, 706, 158, 1.15, 0.1);
  if (stage > 1) framed(d, 768, 118, 92, 70, room);
  if (room.review) framedReview(d, 902, 153, 1.04);
  if (has.includes('bell')) { mass(d, oval(706, 118, 13), '#d8323c', 0.5); mass(d, oval(706, 118, 4.5), '#f0c050', 0.3); mass(d, rr(716, 124, 14, 5, 2), '#8a8ea8', 0.3); }
  if (has.includes('thermo')) { mass(d, oval(674, 124, 14), '#a8aec4', 0.4); ellipse(d, 674, 124, 10.5, 10.5, '#fff2d8'); d.lineWidth = 4; for (const [a, b, c] of [[-3, -2.3, '#ffb84d'], [-2.3, -0.8, '#2fbf71'], [-0.8, -0.1, '#e0402e']] as const) { d.strokeStyle = c; d.beginPath(); d.arc(674, 126, 7.5, a, b); d.stroke(); } rod(d, 'M674 127L673 118', INK, 2); }
  if (has.includes('baskets')) { halo(g, 744, 118, 18, '190,40,40'); mass(d, rr(735, 118, 18, 8, 2), '#8a8ea8', 0.3); g.fillStyle = '#ff6a5a'; g.beginPath(); g.arc(744, 118, 7, Math.PI, 0); g.fill(); }
  if (stage > 2) { mass(d, rr(214, 128, 100, 42, 8), '#15132e', 0.5); neon(g, '영업중', 264, 150, 27, signColor(look)); }
  if (has.includes('specials')) { mass(d, rr(884, 110, 104, 84, 4), '#a8683a', 0.7); d.fillStyle = '#2a3a3c'; d.fillRect(892, 118, 88, 68); for (let i = 0; i < 4; i++) rod(d, `M${902} ${146 + i * 10}h${40 + noise(i + 5) * 26}`, ['#f0e8d8', '#ffb0c8', '#a8f0e0', '#ffe08a'][i], 2.4); text(d, '★', 936, 131, 15, AMBER); }
  // A pipe with a bad joint, until somebody sees to it.
  if (stage < 2) { d.fillStyle = down(d, 94, 106, '#c4a08c', '#8a6456', '#5a4044'); d.fillRect(0, 95, W, 10); for (const x of [250, 566, 900]) mass(d, rr(x, 92, 14, 16, 2), '#9a7466', 0.4); if (!stage) for (const x of [556, 578]) { d.fillStyle = '#c4c6d4'; d.fillRect(x, 93, 9, 14); } }
}

/** The wall behind the counters, down to where the table starts. */
export function paintKitchen(ctx: Ctx, room: Room, lights: (ctx: Ctx, y: number) => void): void {
  const { stage } = room, k = scaleOf(ctx);
  const [day, d] = sheet(k), [lit, g] = sheet(k);
  kitchenWall([d, g], room);
  texture(d, 0, 0, W, FOOT, stage ? 0.18 : 0.34, 1);
  develop(ctx, day, d, lit, (s) => {
    s.fillStyle = ['#5a5478', '#605888', '#645c94', '#6e64a0', '#7a6eac'][stage]; s.fillRect(0, 0, W, H);
    s.globalCompositeOperation = 'lighter';
    if (!stage) { pool(s, 520, 120, 330, 150, '255,206,150', 0.62); return; }
    for (const x of [130, 400, 660, 920, 1180]) pool(s, x, 116, 210, 150, '255,204,146', 0.28 + stage * 0.08);
    if (stage > 2) pool(s, 490, 214, 230, 50, '255,120,180', 0.4);
  }, 0.7);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, FOOT); ctx.clip();
  if (stage) lights(ctx, 98); else { rod(ctx, 'M520 96V112', '#15112c', 2.4); halo(ctx, 520, 120, 66, '255,200,130'); ellipse(ctx, 520, 120, 6.5, 8, '#fff0c8'); }
  if (stage > 1 && room.look.buddy) drawBuddy(ctx, room.look.buddy, 312 + 0, 224, 0.5);
  ctx.restore();
}

/** The steel top, over whatever it has been through. The middle is left alone, as that is where the food goes. */
export function wearBench(ctx: Ctx, stage: number, top: number, foot: number): void {
  ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, foot - top); ctx.clip();
  if (stage < 2) {
    for (let i = 0; i < (stage ? 10 : 26); i++) {
      const x = noise(i + 1300) ** (i % 2 ? 0.3 : 2.6) * 1010, y = top + 12 + noise(i + 1340) * (foot - top - 20), r = 9 + noise(i + 1360) * 26;
      const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(140,74,44,${stage ? 0.2 : 0.36})`); g.addColorStop(0.6, `rgba(140,74,44,${stage ? 0.1 : 0.2})`); g.addColorStop(1, 'rgba(140,74,44,0)'); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.lineCap = 'round';
    for (let i = 0; i < (stage ? 12 : 30); i++) { const x = noise(i + 1400) * 1010, y = top + noise(i + 1430) * (foot - top), a = noise(i + 1460) * 3; ctx.strokeStyle = i % 2 ? 'rgba(40,44,76,.32)' : 'rgba(255,255,255,.34)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 18); ctx.stroke(); }
    if (!stage) {
      // A patch, riveted on.
      for (const [x, y, w, h] of [[24, foot - 96, 116, 70], [896, top + 92, 100, 84]]) { ctx.fillStyle = 'rgba(30,30,60,.3)'; ctx.fillRect(x + 2, y + 4, w, h); ctx.fillStyle = down(ctx, y, y + h, '#8d8a98', '#77748a'); ctx.fillRect(x, y, w, h); for (const [px, py] of [[7, 7], [w - 7, 7], [7, h - 7], [w - 7, h - 7]]) ellipse(ctx, x + px, y + py, 3, 3, '#4c4a62'); }
    }
  } else if (stage > 2) {
    // Polished enough for the lights to show in it.
    ctx.globalCompositeOperation = 'screen';
    for (const [x, c] of [[130, '255,190,110'], [500, '255,110,170'], [880, '90,220,220']] as const) { const g = ctx.createRadialGradient(x, top, 4, x, top, 190); g.addColorStop(0, `rgba(${c},${stage > 3 ? 0.4 : 0.26})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(x - 190, top, 380, 120); }
  }
  ctx.restore();
  if (stage > 3) { ctx.fillStyle = down(ctx, top - 5, top + 3, '#ffe9a8', '#c08a34'); ctx.fillRect(0, top - 5, W, 6); }
}

// What moves

const puff = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number): void => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
/** On for a while, with a stutter as it starts. */
const stutter = (t: number, every: number): boolean => { const k = t % every; return k < 0.07 || (k > 0.16 && k < 0.24) || (k > 0.34 && k < 1.1); };

/** People going by on the far side, steam, and signs that hum. Goes under the customers. */
export function streetAir(ctx: Ctx, t: number, { stage }: Room): void {
  ctx.save();
  ctx.beginPath(); ctx.rect(GAP.left + 12, 230, GAP.right - GAP.left - 24, COUNTER_TOP - 230); ctx.clip();
  for (let i = 0; i < 2 + stage; i++) {
    const way = i % 2 ? 1 : -1, k = (t * (0.022 + noise(i + 90) * 0.016) + noise(i + 50) * 3) % 1, x = way > 0 ? 60 + k * 900 : 960 - k * 900;
    const step = Math.sin(t * 5 + i * 2), tall = 0.9 + noise(i + 33) * 0.22;
    ctx.globalAlpha = 0.62;
    at(ctx, x, 462 - Math.abs(step) * 1.6, tall, 0, () => {
      const c = ['#251a48', '#2c1c46', '#1f1e4c'][i % 3];
      for (const s of [step, -step]) rod(ctx, `M0-34L${s * 9} 0`, c, 8);
      ellipse(ctx, 0, -50, 13, 23, c); ellipse(ctx, 0, -80, 9.5, 10.5, c);
      if (i % 3 === 1) { rod(ctx, `M${way * 8}-58L${way * 17}-44`, c, 5); ellipse(ctx, way * 19, -40, 5, 7, '#ff9a5a'); }
    });
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'screen';
  STALLS.forEach(({ x, w, from }, n) => { if (stage < from) return; for (let i = 0; i < 3; i++) { const k = (t * 0.13 + i / 3 + n * 0.21) % 1; puff(ctx, x + w * 0.6 + Math.sin(t * 0.6 + i * 2) * 7 + k * 16, 372 - k * 90, 14 + k * 30, '214,190,220', 0.15 * Math.sin(k * Math.PI)); } });
  ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  // A sign that hasn't been mended still tries now and then.
  if (stage === 0 && stutter(t, 6.4)) puff(ctx, 67, 270, 130, '255,79,154', 0.42);
  if (stage < 2 && stutter(t + 2.7, 7.9)) puff(ctx, 945, 262, 130, '46,230,214', 0.36);
  if (stage) puff(ctx, 67, 270, 150, '255,79,154', 0.07 + Math.sin(t * 1.9) * 0.05);
  if (stage > 1) puff(ctx, 945, 262, 150, '46,230,214', 0.07 + Math.sin(t * 1.6 + 2) * 0.05);
  if (stage < 2) for (let i = 0; i < 16; i++) { const k = (t * 0.03 + noise(i + 11)) % 1; ctx.globalAlpha = 0.5 * Math.sin(k * Math.PI); ellipse(ctx, noise(i + 21) * 1000 + Math.sin(t * 0.4 + i) * 20, 130 + k * 330, 1.5, 1.5, '#e8dcff'); }
  ctx.restore();
}

/** What moves on the wall: a bulb that isn't sure of itself and a drip, and later the kettle. */
export function kitchenAir(ctx: Ctx, t: number, { stage }: Room): void {
  ctx.save(); ctx.beginPath(); ctx.rect(0, 94, W, FOOT - 96); ctx.clip();
  if (!stage) {
    if (stutter(t, 8.3) && t % 0.2 < 0.1) { ctx.fillStyle = 'rgba(10,8,34,.38)'; ctx.fillRect(0, 94, W, 140); }
    const k = (t % 2.6) / 2.6; if (k > 0.5) ellipse(ctx, 570, 108 + ((k - 0.5) * 2) ** 2 * 112, 2, 3.4, 'rgba(170,210,255,.8)');
  }
  ctx.globalCompositeOperation = 'screen';
  // Lights going past outside the window.
  if (stage) { ctx.save(); ctx.beginPath(); ctx.rect(stage > 1 ? 86 : 46, 114, stage > 1 ? 70 : 150, 78); ctx.clip(); const x = 20 + ((t * 26) % 220); puff(ctx, x, 172, 24, '255,220,150', 0.5); ctx.restore(); }
  if (stage > 1) for (let i = 0; i < 3; i++) { const k = (t * 0.22 + i / 3) % 1; puff(ctx, 512 - k * 12, 162 - k * 46, 8 + k * 15, '224,214,240', 0.24 * Math.sin(k * Math.PI)); }
  if (stage > 2) puff(ctx, 490, 208, 190, '255,110,170', 0.06 + Math.sin(t * 1.8) * 0.045);
  ctx.restore();
}
