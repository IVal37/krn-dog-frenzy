import { customer } from '../data/customers';
import type { Shot } from '../data/cutscenes';
import { at, halo, oval, rod, rr } from '../render/art';
import { clamp, DISPLAY, ellipse, H, INK, mix, noise, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawKeepsake } from '../render/keepsake';
import { across, down, mass, shadow, sheet, soften, texture } from '../render/paint';
import { drawCat, drawHeart } from '../render/cats';
import { drawCustomer } from '../render/customer';
import { drawHat, photograph } from '../render/room';
import { COUNTER_Y } from '../render/scene';
import { coins, tipJar } from '../render/tales';
import { drawKeys } from './keys';
import { drawThen } from './then';
import { drawMe, drawOpening } from './you';

/** The shots with nobody in them: the envelope under the door, the old shutter, the shop itself, and the photograph. */

export const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;
const spring = (k: number): number => { const c = clamp(k, 0, 1) - 1; return 1 + 2.7 * c ** 3 + 1.7 * c ** 2; };

const painted = new Map<string, HTMLCanvasElement>();
/** Painted the first time it is needed. `forget` lets go of them again. */
export function once(name: string, scale: number, paint: (d: Ctx, k: number) => void): HTMLCanvasElement {
  let c = painted.get(name);
  if (!c) { const [canvas, d] = sheet(scale); paint(d, scale); painted.set(name, c = canvas); }
  return c;
}
export const forget = (): void => painted.clear();
export function lightUp(d: Ctx, base: string, pools: [x: number, y: number, rx: number, ry: number, color: string, a: number][]): void {
  const [shade, s] = sheet(0.25);
  s.fillStyle = base; s.fillRect(0, 0, W, H); s.globalCompositeOperation = 'lighter';
  for (const [x, y, rx, ry, c, a] of pools) at(s, x, y, 1, 0, () => { s.scale(1, ry / rx); const g = s.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.4})`); g.addColorStop(1, `rgba(${c},0)`); s.fillStyle = g; s.fillRect(-rx, -rx, rx * 2, rx * 2); });
  d.save(); d.globalCompositeOperation = 'multiply'; d.imageSmoothingQuality = 'high'; d.drawImage(shade, 0, 0, W, H); d.restore();
}

/** Late at night, at home. Somebody is on the other side of the door. */
function door(ctx: Ctx, t: number, scale: number): void {
  const room = once('door', scale, (d) => {
    d.fillStyle = '#6a4a58'; d.fillRect(0, 0, W, 420);
    for (let i = 0; i < 26; i++) { d.fillStyle = i % 2 ? '#74525f' : '#6a4a58'; d.fillRect(i * 52, 0, 52, 420); }
    mass(d, rr(-10, 372, W + 20, 50, 0), '#8f6a62', 1.4);
    mass(d, rr(330, -20, 620, 450, 0), '#7a4a34', 2);
    mass(d, rr(362, -20, 556, 436, 0), '#b87444', 2, () => { for (let i = 0; i < 26; i++) { const x = 366 + noise(i) * 550; rod(d, `M${x} -20C${x + 9} 120 ${x - 9} 260 ${x + 3} 420`, i % 2 ? 'rgba(60,24,20,.34)' : 'rgba(255,220,170,.16)', 1.6); } });
    for (const x of [404, 660]) mass(d, rr(x, 34, 216, 320, 5), '#a5643a', 1.6);
    mass(d, oval(880, 214, 15), '#e2b04e', 0.8);
    // Floorboards coming towards us, and a mat.
    for (let i = 0; i < 9; i++) { const y = 420 + i * i * 4.4; d.fillStyle = mix('#8a5a40', '#a5704c', noise(i + 40)); d.fillRect(0, y, W, 90); d.fillStyle = 'rgba(30,12,24,.6)'; d.fillRect(0, y, W, 2.4); }
    mass(d, 'M392 456H888L960 610H320z', '#4a6a7c', 1.6, () => { d.strokeStyle = 'rgba(230,240,255,.3)'; d.lineWidth = 6; d.stroke(new Path2D('M412 470H868L926 596H354z')); });
    texture(d, 0, 0, W, H, 0.3, 1);
    lightUp(d, '#3c3868', [[640, 440, 460, 160, '255,196,120', 0.9], [190, 120, 360, 330, '120,130,210', 0.34]]);
    d.fillStyle = down(d, 412, 424, '#ffe6b0', '#ffc070'); d.fillRect(366, 412, 548, 10);
  });
  ctx.drawImage(room, 0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const g = ctx.createRadialGradient(640, 424, 10, 640, 424, 420); g.addColorStop(0, 'rgba(255,190,110,.4)'); g.addColorStop(1, 'rgba(255,190,110,0)'); ctx.save(); ctx.translate(0, 424 * 0.6); ctx.scale(1, 0.4); ctx.fillStyle = g; ctx.fillRect(200, 0, 880, 900); ctx.restore();
  ctx.restore();
  // Two feet in the light, which go once it has been delivered.
  const gone = out((t - 1.5) / 0.6);
  if (gone < 1) for (const x of [592, 676]) { ctx.fillStyle = 'rgba(20,10,30,.86)'; ctx.fillRect(x + gone * 330 - 26, 411, 52, 12); ctx.fillStyle = down(ctx, 423, 540, `rgba(20,10,30,${0.5 * (1 - gone)})`, 'rgba(20,10,30,0)'); ctx.fillRect(x + gone * 330 - 30, 423, 60, 116); }
  const k = out((t - 0.35) / 0.8);
  if (k <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 420, W, H); ctx.clip();
  const y = 372 + k * 156;
  shadow(ctx, 650, y + 34, 130 * k, 22, 0.7);
  at(ctx, 648, y, 1.35 + k * 0.5, -0.1 * k, () => { ctx.scale(1, 0.8); drawKeepsake(ctx, 'shop', 0, 0, 1.3); });
  ctx.restore();
}

const MOUTH = { x: 250, y: 212, w: 780, h: 396 };
/** The shutter has been down for years. The key still turns. */
function shut(ctx: Ctx, t: number, scale: number, inside?: HTMLCanvasElement): void {
  const wall = once('wall', scale, (d) => {
    d.fillStyle = '#4a3646'; d.fillRect(0, 0, W, H);
    for (let r = 0; r < 34; r++) for (let i = -1; i < 26; i++) { const n = noise(r * 29 + i * 7); d.fillStyle = n > 0.84 ? '#c48672' : n < 0.18 ? '#7a4f5c' : '#a3685f'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 17); d.fillStyle = 'rgba(255,232,214,.14)'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 3); }
    for (let i = 0; i < 30; i++) { const x = noise(i + 80) * W; d.fillStyle = down(d, 90, 420, 'rgba(24,12,34,.4)', 'rgba(24,12,34,0)'); d.fillRect(x, 90, 6 + noise(i) * 20, 330); }
    // The sign over it, which nobody has lit for a long time, and what is left of the awning.
    mass(d, rr(352, 64, 576, 84, 8), '#5c4a50', 1.6); text(d, '원조 핫도그', 640, 109, 60, '#8c7a78', { font: DISPLAY }); drawHat(d, 884, 106, 1, 0.8);
    for (let i = 0; i < 16; i++) { const x = 222 + i * 52.2, torn = noise(i + 7) > 0.7; mass(d, torn ? `M${x} 162h52v18l-18 12l-10-9l-14 16l-10-12z` : `M${x} 162h52v34a26 18 0 0 1-52 0z`, i % 2 ? '#b8a894' : '#8a4a64', 1); }
    mass(d, rr(214, 154, 852, 14, 3), '#5a3c50', 1);
    mass(d, rr(MOUTH.x - 20, 150, 20, 470, 0), '#6a5a68', 1); mass(d, rr(MOUTH.x + MOUTH.w, 150, 20, 470, 0), '#6a5a68', 1);
    // Weeds, sacks, and a puddle.
    d.fillStyle = down(d, 608, H, '#6c6684', '#4c4668'); d.fillRect(0, 608, W, H);
    for (let i = 0; i < 40; i++) { const x = noise(i + 200) * W, s = 0.7 + noise(i + 220); for (let k = -2; k < 3; k++) rod(d, `M${x} 616Q${x + k * 4 * s} ${602 - 6 * s} ${x + k * 9 * s} ${600 - 16 * s}`, k % 2 ? '#5d7a4e' : '#7c8a52', 2.4 * s); }
    texture(d, 0, 0, W, H, 0.4, 1.4);
    d.clearRect(MOUTH.x, MOUTH.y - 18, MOUTH.w, MOUTH.h + 18);
  });
  const slats = once('slats', scale, (d) => {
    for (let y = 0; y < MOUTH.h; y += 20) { d.fillStyle = down(d, y, y + 20, '#b0aec8', '#8a88a6', '#5c5a7c'); d.fillRect(0, y, MOUTH.w, 19); d.fillStyle = 'rgba(20,14,40,.5)'; d.fillRect(0, y + 18, MOUTH.w, 2); }
    for (let i = 0; i < 40; i++) { const x = noise(i + 300) * MOUTH.w, y = noise(i + 340) * MOUTH.h, r = 10 + noise(i + 360) * 50, g = d.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(150,76,44,.6)'); g.addColorStop(1, 'rgba(150,76,44,0)'); d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2); }
    d.globalAlpha = 0.6; rod(d, 'M70 250C100 130 160 130 170 210C176 260 210 250 220 190M250 160L300 260M300 160L250 260', '#57a8a0', 12); rod(d, 'M560 150q40-40 60 10t70-10', '#c05a8a', 11); d.globalAlpha = 1;
    at(d, 206, 330, 1, -0.05, () => { mass(d, rr(-62, -44, 124, 88, 2), '#d9d0bc', 0.8); text(d, '임대', 0, 0, 56, '#8a2f38', { font: DISPLAY }); });
    mass(d, rr(0, MOUTH.h - 16, MOUTH.w, 16, 2), '#6a6886', 0.8);
    texture(d, 0, 0, MOUTH.w, MOUTH.h, 0.4, 1.2);
  });
  const up = clamp((t - 1.35) / 0.95, 0, 1) ** 1.6, shake = up > 0 && up < 1 ? Math.sin(t * 70) * 1.6 : 0;
  ctx.fillStyle = '#0a0820'; ctx.fillRect(0, 0, W, H);
  if (up > 0 && inside) ctx.drawImage(inside, MOUTH.x, MOUTH.y, MOUTH.w, MOUTH.w * (H / W));
  ctx.save(); ctx.beginPath(); ctx.rect(MOUTH.x, MOUTH.y - 18, MOUTH.w, MOUTH.h + 18); ctx.clip();
  ctx.drawImage(slats, 0, 0, slats.width * (MOUTH.w / W), slats.height * (MOUTH.h / H), MOUTH.x + shake, MOUTH.y - up * (MOUTH.h + 10), MOUTH.w, MOUTH.h);
  ctx.restore();
  ctx.drawImage(wall, 0, 0, W, H);
  // Moonlight, and one lamp down the street.
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; const g = ctx.createRadialGradient(640, 400, 60, 640, 400, 760); g.addColorStop(0, '#b0a8d8'); g.addColorStop(0.5, '#6a64a4'); g.addColorStop(1, '#28244e'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; halo(ctx, 1230, 120, 330, '150,100,50'); ctx.restore();
  // The lock, until it drops.
  const drop = clamp((t - 1.12) / 0.4, 0, 1), lock = { x: 640, y: 548 + drop * drop * 260 };
  if (drop < 1) at(ctx, lock.x, lock.y, 1.5, drop * 0.9, () => { rod(ctx, `M-13-6V-20C-13-40 13-40 13-20V${drop ? -14 : -6}`, '#c4c8dc', 6, INK); mass(ctx, rr(-22, -8, 44, 36, 6), '#d8a040', 1.2); ellipse(ctx, 0, 6, 4.4, 4.4, INK); ctx.fillStyle = INK; ctx.fillRect(-2, 6, 4, 12); });
  const slide = out((t - 0.25) / 0.45), turn = clamp((t - 0.78) / 0.26, 0, 1);
  if (drop <= 0 && slide > 0) at(ctx, 640 + (1 - slide) * 260, 566 + (1 - slide) * 180, 2.5, turn * 1.2, () => { ctx.translate(0, -3); drawKeys(ctx, Math.sin(t * 9) * 0.12); });
}

/** Where a shot of the shop starts from and what it turns into. */
export interface Rooms { from?: HTMLCanvasElement; to: HTMLCanvasElement }
/** A broom goes across, and what is behind it shines. `t` is in seconds. */
function room(ctx: Ctx, t: number, { from, to }: Rooms, mending: boolean, calm: boolean): void {
  if (!from) { ctx.drawImage(to, 0, 0, W, H); dust(ctx, t, calm); return; }
  const k = calm ? 1 : clamp((t - 0.45) / 1.35, 0, 1), x = -130 + (k * k * (3 - 2 * k)) * (W + 300);
  ctx.drawImage(from, 0, 0, W, H);
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x + 60, 0); ctx.lineTo(x - 60, H); ctx.lineTo(0, H); ctx.clip();
  ctx.drawImage(to, 0, 0, W, H); ctx.restore();
  if (k >= 1) { twinkles(ctx, t, calm); return; }
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  ctx.translate(x, H / 2); ctx.transform(1, 0, -120 / H, 1, 0, 0); ctx.fillStyle = across(ctx, -90, 40, 'rgba(255,236,170,0)', 'rgba(255,240,190,.75)', 'rgba(255,240,190,0)'); ctx.fillRect(-90, -H, 130, H * 2); ctx.restore();
  for (let i = 0; i < 26; i++) { const p = (t * 1.6 + noise(i)) % 1; star(ctx, x - 60 - noise(i + 20) * 230, noise(i + 40) * H - p * 50, (7 + noise(i + 60) * 13) * Math.sin(p * Math.PI)); }
  for (let i = 0; i < 12; i++) { const p = (t * 1.3 + i / 12) % 1; ctx.globalAlpha = (1 - p) * 0.32; ellipse(ctx, x + 60 + p * 150, 660 - noise(i + 70) * 150 - p * 90, 22 + p * 56, 18 + p * 42, '#c8bcd0'); } ctx.globalAlpha = 1;
  const swing = Math.sin(t * 11);
  if (mending) at(ctx, x + 30, 330 + swing * 130, 2.3, 0.18, () => { rod(ctx, 'M0 0V20H-26V70', '#aab0c8', 5, INK); mass(ctx, rr(-33, 66, 14, 74, 6), '#d8437f', 1); mass(ctx, rr(-40, -15, 80, 30, 9), '#f6d060', 1.2); });
  else at(ctx, x + 40, 612, 2.6, -0.24 + swing * 0.2, () => { rod(ctx, 'M0-190V0', '#c08a54', 9, INK); mass(ctx, 'M-15-6H15L34 48Q0 60-34 48z', '#e8bd5c', 1.2, () => { for (let i = -3; i < 4; i++) rod(ctx, `M${i * 4}-2L${i * 9} 52`, 'rgba(120,70,20,.5)', 2); }); mass(ctx, rr(-17, -9, 34, 13, 4), '#c9405a', 1); });
}
function star(ctx: Ctx, x: number, y: number, r: number): void {
  if (r <= 0.5) return;
  ctx.fillStyle = '#fff6cf'; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, d = i % 2 ? r * 0.24 : r; ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  ctx.fill();
}
function twinkles(ctx: Ctx, t: number, calm: boolean): void { for (let i = 0; i < 14; i++) { const p = calm ? 0.4 : (t * 0.7 + noise(i + 5)) % 1; star(ctx, noise(i + 25) * W, 90 + noise(i + 45) * 430, (6 + noise(i) * 12) * Math.sin(p * Math.PI)); } }
function dust(ctx: Ctx, t: number, calm: boolean): void { ctx.save(); for (let i = 0; i < 34; i++) { const p = calm ? 0.5 : (t * 0.05 + noise(i + 9)) % 1; ctx.globalAlpha = 0.55 * Math.sin(p * Math.PI); const r = 1.4 + noise(i) * 2; ellipse(ctx, noise(i + 21) * W + Math.sin(t * 0.5 + i) * 26, 60 + p * 480, r, r, '#f0e6ff'); } ctx.restore(); }

/** A flash, and then what he took. */
function photo(ctx: Ctx, t: number, calm: boolean, behind: HTMLCanvasElement): void {
  const soft = soften(behind, 0.06);
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(soft, 0, 0, W, H); ctx.fillStyle = 'rgba(20,10,46,.42)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  halo(ctx, 640, 330, 520, '255,214,150');
  const pop = calm ? 1 : spring((t - 0.2) / 0.4);
  at(ctx, 640, 330, 5.6 * Math.max(0.01, pop), -0.04, () => { ctx.save(); ctx.shadowColor = 'rgba(8,4,30,.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = INK; ctx.fill(rr(-51, -40, 102, 80, 4)); ctx.restore(); photograph(ctx, -45, -34, 90, 68, true, true); });
  if (!calm && t < 0.55) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.55})`; ctx.fillRect(0, 0, W, H); }
}

/** Late at night, with the tip jar left on the counter. First it is only a pair of ears. */
function jarNight(ctx: Ctx, t: number, calm: boolean, behind: HTMLCanvasElement, caught: boolean, pleased: boolean): void {
  const edge = 500, floor = 585;
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(soften(behind, 0.09), 0, 0, W, H); ctx.fillStyle = 'rgba(14,8,44,.72)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  halo(ctx, 330, 210, 460, '90,80,190');
  const counter = (): void => {
    ctx.fillStyle = down(ctx, edge, H, '#5a3040', '#2a1430'); ctx.fillRect(-60, edge, W + 120, H); ctx.fillStyle = '#9a5a54'; ctx.fillRect(-60, edge, W + 120, 6);
  };
  if (!caught) {
    const up = out((t - 0.55) / 0.5), reach = clamp((t - 1.35) / 0.5, 0, 1) - clamp((t - 2.2) / 0.5, 0, 1), took = t > 1.85;
    // Up it comes from behind the counter.
    drawCat(ctx, 'bandit', 850, 830 - up * 118, 'sit', calm ? 0 : t, { scale: 3, flip: true, face: 'calm', blink: !calm && t > 1.1 && t < 1.22, shadow: false, lit: 0.12 });
    counter();
    shadow(ctx, 520, floor, 110, 20, 0.7);
    at(ctx, 520, floor - 92, 5.2, 0, () => tipJar(ctx, 0.9));
    if (reach > 0) {
      const x = 800 - reach * 236, y = 500 - Math.sin(reach * Math.PI * 0.5) * 128;
      if (took) coins(ctx, [[x - 14, y + 18, t * 4]], 17);
      rod(ctx, `M812 512Q${(x + 830) / 2} ${y - 46} ${x} ${y}`, '#1d1540', 46); rod(ctx, `M812 512Q${(x + 830) / 2} ${y - 46} ${x} ${y}`, '#5b4a86', 36); ellipse(ctx, x, y, 24, 21, '#6d5b9a');
    }
    return;
  }
  counter();
  // Somebody has found the light switch.
  const g = ctx.createRadialGradient(690, 400, 40, 690, 400, 560); g.addColorStop(0, 'rgba(255,226,160,.62)'); g.addColorStop(0.55, 'rgba(255,190,110,.2)'); g.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
  shadow(ctx, 440, floor, 170, 22, 0.6);
  at(ctx, 430, floor - 62, 5, 1.42, () => tipJar(ctx, 0.4));
  coins(ctx, [[560, 588, 0], [596, 572, 0.3], [618, 596, -0.2], [930, 592, 0.2], [968, 576, 0], [530, 566, 0.5]], 17);
  const jump = calm || pleased ? 0 : Math.max(0, Math.sin(clamp((t - 0.1) / 0.42, 0, 1) * Math.PI)) * 46;
  drawCat(ctx, 'bandit', 770, floor + 8 - jump, 'sit', calm ? 0 : t, { scale: 3.3, flip: true, face: pleased ? 'happy' : 'wide', shadow: true });
  if (pleased) for (let i = 0; i < 4; i++) { const k = calm ? 0.3 + i * 0.14 : (t * 0.45 + i / 4) % 1; drawHeart(ctx, 770 + (i % 2 ? 1 : -1) * (150 + i * 22), 420 - k * 250, 3, Math.sin(k * Math.PI)); }
  else coins(ctx, [[770, 508 - jump, 0]], 18);
  if (!calm && !pleased && t < 0.4) { ctx.fillStyle = `rgba(255,250,235,${1 - t / 0.4})`; ctx.fillRect(-60, -60, W + 120, H + 120); }
}

/** The frame on the wall, close up: where the photo was, and what is left of the tape that held it. */
function emptyFrame(ctx: Ctx, t: number, calm: boolean, scale: number, behind: HTMLCanvasElement): void {
  const wall = once('frame', scale, (d) => {
    d.imageSmoothingQuality = 'high'; d.drawImage(soften(behind, 0.05), -2300, -330, W * 3, H * 3);
    d.fillStyle = 'rgba(40,18,44,.34)'; d.fillRect(0, 0, W, H);
    // Fresh paint on one side, and what was under it round the frame.
    d.save(); d.globalAlpha = 0.5; mass(d, 'M300 130L420 70L620 92L800 58L960 116L1010 260L980 430L1020 560L860 616L640 590L450 622L310 566L276 400L300 270z', '#8a6a62', 1); d.restore();
    texture(d, 0, 0, W, H, 0.3, 1.2);
  });
  ctx.drawImage(wall, 0, 0, W, H);
  halo(ctx, 640, 320, 500, '255,214,150');
  ctx.save(); ctx.shadowColor = 'rgba(8,4,30,.7)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = INK; ctx.fill(new Path2D(rr(388, 138, 504, 372, 14))); ctx.restore();
  mass(ctx, rr(388, 138, 504, 372, 14), '#c08a3e', 2.4); mass(ctx, rr(410, 160, 460, 328, 6), '#8a5c2c', 1.4);
  ctx.fillStyle = down(ctx, 172, 476, '#4d4055', '#66566a'); ctx.fillRect(422, 172, 436, 304);
  // Paler where it used to be.
  ctx.fillStyle = 'rgba(255,236,206,.2)'; ctx.fillRect(462, 204, 356, 240);
  for (const [x, y, sx, sy] of [[462, 204, 1, 1], [818, 204, -1, 1], [818, 444, -1, -1]] as const) at(ctx, x, y, 1, 0, () => { ctx.scale(sx, sy); mass(ctx, 'M-10-10H44L-10 44z', '#2a2038', 0.8); });
  // One corner of it is still there.
  mass(ctx, 'M462 444V352L486 364L494 390L522 396L530 420L560 428L566 444z', '#fbf3e0', 1.2, () => { ctx.fillStyle = '#efb98a'; ctx.fill(new Path2D('M474 432V372L488 382L496 402L518 406L528 432z')); });
  at(ctx, 474, 434, 1, -0.7, () => { ctx.fillStyle = 'rgba(244,232,190,.72)'; ctx.fillRect(-34, -11, 68, 22); });
  text(ctx, '?', 652, 328, 150, 'rgba(255,236,206,.34)', { font: DISPLAY });
  const sheen = calm ? 0.4 : clamp((t - 0.4) / 1.1, 0, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(422, 172, 436, 304); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(new Path2D(`M${330 + sheen * 420} 160h96l-150 330h-96z`)); ctx.restore();
  dust(ctx, t, calm);
}

/** Everybody who loves it here, along the counter, each hopping in their own time. */
function regulars(ctx: Ctx, t: number, calm: boolean): void {
  ctx.save(); ctx.beginPath(); ctx.rect(-40, -40, W + 80, COUNTER_Y + 40); ctx.clip();
  ['minji', 'gus', 'lucia', 'omar'].forEach((id, i) => {
    const k = calm ? 1 : out((t - 0.1 - i * 0.12) / 0.35), hop = calm ? 0 : Math.abs(Math.sin(t * 4.6 + i * 1.1)) * 12;
    drawCustomer(ctx, customer(id).look, 452 + i * 142, COUNTER_Y + 6 + (1 - k) * 260 - hop * k, 0.98, i % 2 ? 'happy' : 'glad', !calm && (t + i * 0.7) % 2.8 < 0.12);
  });
  ctx.restore();
}

/** Draws a shot with nobody in it. */
export function drawPlace(ctx: Ctx, shot: Shot, t: number, calm: boolean, scale: number, rooms: Rooms | null): void {
  ctx.save();
  const creep = calm ? 1 : 1 + Math.min(t, 5) * 0.012;
  ctx.translate(W / 2, 330); ctx.scale(creep, creep); ctx.translate(-W / 2, -330);
  if (shot.view === 'door') door(ctx, calm ? 1.4 : t, scale);
  else if (shot.view === 'you') drawOpening(ctx, t, calm, scale, false, 0.36);
  else if (shot.view === 'then') drawThen(ctx, shot.moment!, t, calm, scale, () => shut(ctx, 0, scale));
  else if (shot.view === 'shut') shut(ctx, calm ? 0.75 : t, scale, rooms!.to);
  else if (shot.view === 'jar' || shot.view === 'caught') jarNight(ctx, calm && shot.view === 'jar' ? 1.8 : t, calm, rooms!.to, shot.view === 'caught', shot.mood === 'glad');
  else if (shot.view === 'frame') emptyFrame(ctx, t, calm, scale, rooms!.to);
  else if (shot.view === 'photo') photo(ctx, t, calm, rooms!.to);
  else room(ctx, t, rooms!, !!shot.mend, calm);
  if (shot.crowd) regulars(ctx, t, calm);
  if (shot.you) drawMe(ctx, shot, t, calm);
  ctx.restore();
}
