import { customer } from '../data/customers';
import { at, form, halo, oval, rod, rr, shine } from './art';
import { drawCat } from './cats';
import { drawCustomer } from './customer';
import { AMBER, box, CREAM, DISPLAY, ellipse, H, INK, neon, noise, PINK, TEAL, text, W } from './draw';
import type { Ctx } from './draw';
import { drawNote } from './keepsake';
import { mass } from './paint';
import { drawHat } from './room';

/** Everything that the later stories need drawn. Whatever stands on the counter is about 48 across, round 0, 0. */

const TORN = 'M-23-18H13L17-12L12-6L18 0L13 7L17 13L12 18H-23z';
/** Him, when the shop was new, with somebody's arm round his shoulders. Whose it is has been torn off. */
export function tornPhoto(ctx: Ctx): void {
  form(ctx, TORN, '#fbf3e0', { line: 1.4, shade: 0.4 });
  ctx.save(); ctx.clip(new Path2D('M-21-16H11.6L15-12L10-6L15.6 0L10.6 7L14.4 12.4L12 14H-21z'));
  const sky = ctx.createLinearGradient(0, -16, 0, 14); sky.addColorStop(0, '#7a6a9c'); sky.addColorStop(1, '#efb98a');
  ctx.fillStyle = sky; ctx.fillRect(-24, -18, 48, 36);
  // The same shop, on its first day.
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#f4e8cf' : '#d0567a'; ctx.beginPath(); ctx.roundRect(-22 + i * 5, -17, 5, 7, [0, 0, 2.5, 2.5]); ctx.fill(); }
  for (let i = 0; i < 6; i++) ellipse(ctx, -19 + i * 6.4, -7.4, 1, 1, '#ffe49a');
  form(ctx, 'M-18 17C-18 4-11 2-4 2C3 2 10 4 10 17z', '#5f7d62', { line: 1 });
  form(ctx, 'M-9 4H1V17H-9z', '#e9dcc0', { line: 0.7 });
  form(ctx, oval(-4, -3.4, 6.2, 6.9), '#e2b088', { line: 1, warm: true });
  rod(ctx, 'M-9.6-4.6L-9.2-7M1.6-4.6L1.2-7', '#3a2a2c', 1.8);
  rod(ctx, 'M-7.6-3.4q1.3-1.8 2.6 0M-3-3.4q1.3-1.8 2.6 0', INK, 0.9);
  ctx.fillStyle = '#a02c40'; ctx.beginPath(); ctx.arc(-4, -0.8, 2.6, 0, Math.PI); ctx.fill();
  drawHat(ctx, -4, -9, 0.27);
  // The sleeve is what there is to go on.
  rod(ctx, 'M20 7Q7 1.4-8 7', '#7e3f8f', 6.6, INK);
  for (const [x, y] of [[12, 4.4], [6.6, 5.2], [1, 3.6], [-4.6, 6.4]]) { for (let i = 0; i < 5; i++) { const a = i * 1.257; ellipse(ctx, x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1, 0.75, 0.75, '#f8d8ec'); } ellipse(ctx, x, y, 0.6, 0.6, AMBER); }
  form(ctx, oval(-11, 8.4, 3.4, 2.8, 0.4), '#ecc29b', { line: 1, warm: true });
  rod(ctx, 'M-12.8 8.6h2M-12.4 9.9h2', 'rgba(90,40,30,.6)', 0.5);
  ctx.restore();
}

/** The rest of it, drawn round the same middle, so that the two fit together. */
function otherHalf(ctx: Ctx): void {
  form(ctx, 'M13-18H41V18H12L17 13L13 7L18 0L12-6L17-12z', '#fbf3e0', { line: 1.4, shade: 0.4 });
  ctx.save(); ctx.clip(new Path2D('M14.8-16H39V14H14.2L19.2 12.8L15.2 7L20.2 0L14.2-6L19.2-12z'));
  const sky = ctx.createLinearGradient(0, -16, 0, 14); sky.addColorStop(0, '#7a6a9c'); sky.addColorStop(1, '#efb98a');
  ctx.fillStyle = sky; ctx.fillRect(10, -18, 32, 36);
  for (let i = 7; i < 13; i++) { ctx.fillStyle = i % 2 ? '#f4e8cf' : '#d0567a'; ctx.beginPath(); ctx.roundRect(-22 + i * 5, -17, 5, 7, [0, 0, 2.5, 2.5]); ctx.fill(); }
  for (let i = 5; i < 10; i++) ellipse(ctx, -19 + i * 6.4, -7.4, 1, 1, '#ffe49a');
  form(ctx, 'M15 17C15 5 21 3 28 3C35 3 41 5 41 17z', '#7e3f8f', { line: 1 });
  for (const [x, y] of [[23, 9], [34, 8], [29, 12.6]]) { for (let i = 0; i < 5; i++) { const a = i * 1.257; ellipse(ctx, x + Math.cos(a) * 1.1, y + Math.sin(a) * 1.1, 0.75, 0.75, '#f8d8ec'); } ellipse(ctx, x, y, 0.6, 0.6, AMBER); }
  // Her hair was black then.
  for (const [x, y, w] of [[21.6, -4, 3.6], [22.4, -8.4, 3.8], [26.4, -11, 4], [30.8, -10.6, 3.9], [34, -7.4, 3.8], [34.6, -3, 3.4]]) form(ctx, oval(x, y, w), '#2c2230', { line: 0.8 });
  form(ctx, oval(28, -2.8, 6, 6.4), '#ecc29b', { line: 1, warm: true });
  for (const [x, y] of [[24.4, -8.2], [28.4, -9], [32, -8]]) form(ctx, oval(x, y, 2.6, 2.2), '#2c2230', { line: 0, shade: 0.4 });
  rod(ctx, 'M24.4-3q1.3-1.8 2.6 0M29.2-3q1.3-1.8 2.6 0', INK, 0.9);
  for (const x of [23.6, 32.6]) ellipse(ctx, x, -0.6, 1.3, 0.9, 'rgba(255,110,120,.55)');
  ctx.fillStyle = '#a02c40'; ctx.beginPath(); ctx.arc(28.2, -0.4, 2.4, 0, Math.PI); ctx.fill();
  rod(ctx, 'M23 9Q18 6 12 5.6', '#7e3f8f', 6.6, INK); rod(ctx, 'M23 9Q18 6 12 5.6', '#7e3f8f', 6.6);
  ctx.restore();
}
/** Both halves, about 48 across. `apart` is how far there is between them, and once there is nothing they are taped together. */
export function wholePhoto(ctx: Ctx, apart = 0): void {
  at(ctx, 0, 0, 0.74, 0, () => {
    at(ctx, -9 - apart, apart * 0.16, 1, -apart * 0.014, () => tornPhoto(ctx));
    at(ctx, -9 + apart, -apart * 0.1, 1, apart * 0.02, () => otherHalf(ctx));
    if (apart < 0.5) for (const [x, y, a] of [[6, -14, 0.2], [6, 12, -0.16]]) at(ctx, x, y, 1, a, () => { ctx.fillStyle = 'rgba(255,240,180,.82)'; ctx.fillRect(-8, -3, 16, 6); ctx.strokeStyle = 'rgba(120,90,40,.5)'; ctx.lineWidth = 0.6; ctx.strokeRect(-8, -3, 16, 6); });
  });
}

/** What Mr. Goh wants to put where the street is, and the stamp on it. `k` is how far along the stamp is. */
function plan(ctx: Ctx, k: number): void {
  form(ctx, rr(-23, -19, 46, 38, 1.5), '#f3f5fb', { line: 1.6, shade: 0.4 });
  ctx.fillStyle = '#c9d6f2'; ctx.fillRect(-20, -16, 40, 27);
  // One very big grey building, and one very small street.
  form(ctx, rr(-8, -14, 20, 25, 0.6), '#7d88a8', { line: 1 }); for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) { ctx.fillStyle = '#dfe8fb'; ctx.fillRect(-5.8 + x * 4.4, -11.6 + y * 3.8, 2.6, 2.2); }
  for (const [x, c] of [[-17.6, '#d0567a'], [-13, '#2fa99c'], [14.6, '#e0a13a']] as const) { form(ctx, rr(x, 5, 4, 6, 0.4), '#f4e8cf', { line: 0.7 }); ctx.fillStyle = c; ctx.fillRect(x - 0.5, 4, 5, 2.2); }
  rod(ctx, 'M-19 15H4', '#8a90ac', 1.3);
  if (k > 0) at(ctx, 8, 6, 2.2 - Math.min(1, k) * 1.2, -0.22, () => { ctx.globalAlpha = Math.min(1, k); form(ctx, rr(-14, -6, 28, 12, 2), 'rgba(224,32,44,.16)', { line: 0, shade: 0 }); ctx.strokeStyle = '#e0202c'; ctx.lineWidth = 1.8; ctx.stroke(rr(-14, -6, 28, 12, 2)); text(ctx, 'BUY', 0, 0.8, 9.5, '#e0202c', { font: DISPLAY, weight: 400 }); ctx.globalAlpha = 1; });
}
export const offer = (ctx: Ctx, k: number): void => plan(ctx, (k - 0.45) / 0.2);
/** The same, torn in two. */
export function tornOffer(ctx: Ctx, k: number): void {
  const wide = 1 - (1 - Math.min(1, Math.max(0, (k - 0.3) / 0.5))) ** 3;
  for (const s of [-1, 1]) at(ctx, s * wide * 11, wide * 5, 1, s * wide * 0.26, () => {
    ctx.save(); ctx.clip(new Path2D(s < 0 ? 'M-40-40H1L-3-12L3-5L-3 3L2 10L-1 40H-40z' : 'M40-40H1L-3-12L3-5L-3 3L2 10L-1 40H40z')); plan(ctx, 1); ctx.restore();
    if (wide > 0) rod(ctx, 'M1-19L-3-12L3-5L-3 3L2 10L0 19', '#ffffff', 1.4);
  });
}
/** A clipboard for people to sign, and a pen on a string. */
export function petition(ctx: Ctx, signed = false): void {
  at(ctx, -2, 1, 1, -0.06, () => {
    form(ctx, rr(-18, -20, 36, 42, 3), '#a8683a', { warm: true });
    form(ctx, rr(-15, -16, 30, 35, 1), '#fffaf0', { line: 1.2, shade: 0.4 });
    form(ctx, rr(-7, -23.5, 14, 6.5, 2), '#aab2ca', { line: 1.2 });
    // The street, as it is.
    for (const [x, c] of [[-12, PINK], [-4, TEAL], [4, AMBER]] as const) { form(ctx, rr(x, -9, 8, 7, 0.5), '#f4e8cf', { line: 0.9 }); form(ctx, `M${x - 0.8}-12.6h9.600v4h-9.600z`, c, { line: 0.9 }); }
    for (let i = 0; i < 4; i++) if (!signed) rod(ctx, `M-11.5 ${5 + i * 4.2}H11.5`, '#c9c0d8', 0.9); else rod(ctx, `M-11.5 ${3 + i * 4.2}q2-3.2 3.600 0t3.600 0t${[7, 4, 9, 5][i]} 0`, ['#3f55c8', '#c22a6b', '#3f55c8', '#1f8a4c'][i], 1.2);
  });
  rod(ctx, 'M8-18Q26-16 21 0', '#e8dcc0', 1.1);
  at(ctx, 19, 9, 1, 0.35, () => { form(ctx, rr(-2.4, -11, 4.8, 17, 1.4), PINK, { line: 1.1 }); form(ctx, 'M-2.4 6H2.4L0 11z', '#f0d8a8', { line: 1 }); });
}
/** Whoever has signed, as faces in a row of `most`. */
export function signatures(ctx: Ctx, who: string[], most: number, x: number, y: number, w: number): void {
  const step = w / most, r = step * 0.43;
  for (let i = 0; i < most; i++) {
    const cx = x + step * (i + 0.5), id = who[i];
    ctx.save(); ctx.beginPath(); ctx.arc(cx, y, r, 0, 7); ctx.fillStyle = id ? '#ffd9ea' : 'rgba(20,15,46,.1)'; ctx.fill();
    if (id) { ctx.clip(); drawCustomer(ctx, customer(id).look, cx - 2, y + r * 1.75, r / 74, 'happy'); }
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, y, r, 0, 7); ctx.strokeStyle = id ? INK : 'rgba(20,15,46,.35)'; ctx.lineWidth = id ? 3 : 2.4; if (!id) ctx.setLineDash([5, 5]); ctx.stroke(); ctx.restore();
  }
}
/** Flags over the street that nobody could buy, from one end to the other. */
export function streetFlags(ctx: Ctx, x0: number, x1: number, y: number, size = 1): void {
  const drop = 34 * size, n = Math.round((x1 - x0) / (31 * size)), on = (k: number) => y + 4 * drop * k * (1 - k);
  rod(ctx, `M${x0} ${y}Q${(x0 + x1) / 2} ${y + drop * 2} ${x1} ${y}`, '#1a1434', 2 * size);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n, s = size * 11; form(ctx, `M${x0 + (x1 - x0) * k - s} ${on(k)}h${s * 2}l${-s} ${s * 2.3}z`, [PINK, TEAL, AMBER, '#a97bff', '#7be06a'][i % 5], { line: 1.2 * size, shade: 0.5 }); }
}
/** Halmoni Park with a pot of tea, for whoever is waiting. She stands at the counter's edge. */
export function teaLady(ctx: Ctx, x: number, y: number, scale: number, t: number, calm: boolean): void {
  const sway = calm ? 0 : Math.sin(t * 1.6);
  drawCustomer(ctx, customer('halmoni').look, x, y + sway * 1.6, scale, 'happy', !calm && t % 4 < 0.13);
  at(ctx, x - 62 * scale, y - 40 * scale, scale * 1.7, -0.1 + sway * 0.07, () => {
    rod(ctx, 'M13-6C26-10 26 10 12 8', '#2f8f86', 4, INK); form(ctx, 'M-13-1L-25-10L-22-13L-11-7z', '#3bb0a4', { line: 1.4 });
    form(ctx, oval(0, 2, 15, 12.5), '#3bb0a4', { line: 1.6 }); form(ctx, oval(0, -9, 8.4, 3), '#58cdbf', { line: 1.3 }); form(ctx, oval(0, -13, 2.4), AMBER, { line: 1 });
    for (let i = 0; i < 5; i++) { const a = i * 1.257; ellipse(ctx, Math.cos(a) * 3.4, 3 + Math.sin(a) * 3.4, 2.2, 2.2, '#ffd9ea'); } ellipse(ctx, 0, 3, 1.8, 1.8, AMBER);
  });
  for (let i = 0; i < 3; i++) { const k = calm ? 0.3 + i * 0.2 : (t * 0.35 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI) * 0.6; rod(ctx, `M${x - 104 * scale + i * 7} ${y - (62 + k * 60) * scale}q6-7 0-14t0-14`, '#fff6e6', 3.4); ctx.restore(); }
}

/** Dark blue wax with a pen nib pressed into it. */
export function nibSeal(ctx: Ctx, x: number, y: number, r: number): void {
  form(ctx, oval(x, y, r, r * 0.96), '#3f55c8', { line: 1.3 });
  at(ctx, x, y, r / 8, 0.5, () => { form(ctx, 'M0 5.4L-3-1.4V-4.4H3V-1.4z', CREAM, { line: 0.5, shade: 0 }); rod(ctx, 'M0 4.6V0', '#3f55c8', 0.8); ellipse(ctx, 0, -0.6, 0.9, 0.9, '#3f55c8'); });
}
const OLD = '#e8d3a0';
const stains = (ctx: Ctx): void => { for (const [x, y, r] of [[-16, 8, 5], [13, 11, 4], [-9, -9, 3]]) ellipse(ctx, x, y, r, r * 0.8, 'rgba(150,98,48,.2)'); };
export function oldLetter(ctx: Ctx): void {
  form(ctx, rr(-24, -15, 48, 32, 2), OLD, { warm: true, inside: () => stains(ctx) });
  form(ctx, 'M-24-14L0 5L24-14z', '#f3e3ba', { line: 1.5 });
  nibSeal(ctx, 0, 4, 7.4);
}
/** What was in it. `up` is how far out it has come. */
function review(ctx: Ctx, up: number): void {
  at(ctx, 0, 6 - up * 25, 1, 0.03, () => {
    form(ctx, rr(-17, -14, 34, 34, 1), '#fffaf0', { line: 1.3, shade: 0.4 });
    fiveStars(ctx, 0, -8, 1);
    for (const [y, w] of [[-2, 24], [1.6, 21], [5.2, 25]]) rod(ctx, `M-12 ${y}q3-1.4 6 0t6 0t${w - 14} 0`, '#4a4468', 0.9);
  });
}
const STAR = 'M0-3L.9-1L3-.8L1.4.7L1.9 2.8L0 1.7L-1.9 2.8L-1.4.7L-3-.8L-.9-1z';
export function fiveStars(ctx: Ctx, x: number, y: number, scale: number): void { for (let i = 0; i < 5; i++) at(ctx, x + (i - 2) * 6 * scale, y, scale, 0, () => form(ctx, STAR, '#ffb52e', { line: 0.7, shade: 0.4 })); }
export function openLetter(ctx: Ctx, k: number): void {
  const flap = Math.min(1, Math.max(0, (k - 0.12) / 0.28)), up = 1 - (1 - Math.min(1, Math.max(0, (k - 0.32) / 0.6))) ** 3;
  form(ctx, rr(-24, -15, 48, 32, 2), '#c4ab74');
  if (flap >= 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, -(flap - 0.5) * 2 || -0.01); form(ctx, 'M-24 0L0 18L24 0z', '#dcc68e', { line: 1.5 }); });
  review(ctx, up);
  form(ctx, 'M-24-13L0 5L24-13V15Q24 17 22 17H-22Q-24 17-24 15z', OLD, { line: 1.5, warm: true, inside: () => stains(ctx) });
  if (flap < 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, 1 - flap * 2 || 0.01); form(ctx, 'M-24 0L0 19L24 0z', '#f3e3ba', { line: 1.5 }); nibSeal(ctx, 0, 18, 7); });
}
/** The same review in a frame, about 34 by 44 from its middle. */
export function framedReview(ctx: Ctx, x: number, y: number, scale: number): void {
  at(ctx, x, y, scale, 0, () => {
    mass(ctx, rr(-21, -26, 42, 52, 3), '#d8a03c', 0.7); mass(ctx, rr(-17, -22, 34, 44, 1), '#fffaf0', 0.3);
    fiveStars(ctx, 0, -14, 1); for (let i = 0; i < 5; i++) rod(ctx, `M-12 ${-6 + i * 4.4}q3-1.2 6 0t6 0t${[11, 8, 12, 9, 5][i]} 0`, '#4a4468', 1);
    nibSeal(ctx, 9, 16, 4);
  });
}

export function demoTape(ctx: Ctx): void {
  form(ctx, rr(-23, -15, 46, 31, 3.5), '#3a3350');
  form(ctx, rr(-19, -11.6, 38, 18, 2), PINK, { line: 1.2 });
  ctx.fillStyle = CREAM; ctx.fillRect(-17, -9.8, 34, 6.6); text(ctx, 'BURNT BATTER', 0, -6.2, 4.6, INK, { font: DISPLAY, weight: 400 });
  form(ctx, rr(-11.5, -1.6, 23, 7, 3.5), INK, { line: 0, shade: 0 });
  for (const x of [-7.4, 7.4]) { ellipse(ctx, x, 1.9, 2.7, 2.7, CREAM); for (let i = 0; i < 3; i++) at(ctx, x, 1.9, 1, i * 1.05, () => { ctx.fillStyle = INK; ctx.fillRect(-2.4, -0.4, 4.8, 0.8); }); }
  form(ctx, 'M-12 16L-9.6 9.4H9.6L12 16z', '#5a5174', { line: 1.1 });
  for (const x of [-19.6, 19.6]) ellipse(ctx, x, 12.4, 1.1, 1.1, '#8a80a8');
  form(ctx, 'M14 8L10 13.4H13L11.6 18.4L17.4 11.6H14.2L16.6 8z', AMBER, { line: 0.9 });
}

/** A jar of tips, about 34 by 34. `full` is how many of the coins are left. */
export function tipJar(ctx: Ctx, full = 1): void {
  const glass = 'M-12-13Q-17-9-17-3V13Q-17 18-12 18H12Q17 18 17 13V-3Q17-9 12-13z';
  form(ctx, glass, '#b9d7ea', { line: 1.6, shade: 0.6, inside: () => {
    ctx.fillStyle = 'rgba(40,60,120,.28)'; ctx.fillRect(-20, -14, 40, 34);
    for (let i = 0; i < 22 * full; i++) { const row = Math.floor(i / 5); at(ctx, -12 + (i % 5) * 6 + (row % 2) * 2, 15 - row * 4.4, 1, 0, () => form(ctx, oval(0, 0, 4, 2.7), i % 4 === 2 ? '#dfe4f6' : AMBER, { line: 0.7 })); }
    if (full > 0.6) at(ctx, 3, -8, 1, 0.3, () => { form(ctx, rr(-6, -8, 12, 15, 1), '#5fbf7a', { line: 0.9 }); text(ctx, '$', 0, 0, 8, '#1d5a35', { weight: 700 }); });
  } });
  form(ctx, rr(-13, -16.4, 26, 4.6, 2), '#dcebf6', { line: 1.3 });
  form(ctx, rr(-11, 0, 22, 9.4, 2), CREAM, { line: 1 }); text(ctx, 'TIPS', 0, 5, 8, '#c22a6b', { font: DISPLAY, weight: 400 });
  shine(ctx, 'M-13.4-5V9', 1.8, 0.6);
}
export function robbedJar(ctx: Ctx): void {
  at(ctx, -6, 0, 0.94, 0, () => tipJar(ctx, 0.45));
  at(ctx, 14, 5, 1, 0.16, () => { form(ctx, rr(-9, -11, 18, 22, 1), '#fffaf0', { line: 1.3 }); ctx.fillStyle = '#231d4e'; ctx.fillRect(-7, -9, 14, 13); text(ctx, '?', 0, -2, 12, PINK, { font: DISPLAY, weight: 400 }); });
}

/** What the camera caught on each night, 96 by 72 from its top left corner. The first could be anybody. */
export function clue(ctx: Ctx, n: number, seen: boolean): void {
  form(ctx, rr(-5, -5, 106, 90, 2), '#fffaf0', { line: 2, shade: 0.4 });
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 96, 72); ctx.clip();
  if (!seen) { ctx.fillStyle = '#2b2558'; ctx.fillRect(0, 0, 96, 72); text(ctx, '?', 48, 38, 44, '#5d55a8', { font: DISPLAY, weight: 400 }); ctx.restore(); return; }
  const g = ctx.createRadialGradient(34, 34, 6, 40, 36, 76); g.addColorStop(0, '#8f86d8'); g.addColorStop(1, '#2a2160'); ctx.fillStyle = g; ctx.fillRect(0, 0, 96, 72);
  ctx.fillStyle = '#6b3a3c'; ctx.fillRect(0, 56, 96, 20); ctx.fillStyle = '#a8603f'; ctx.fillRect(0, 56, 96, 2.5);
  if (n === 0) {
    // Big shoulders, long arms, and something sticking up. Hair? A bow?
    ctx.fillStyle = 'rgba(14,8,44,.78)'; ctx.fill(new Path2D('M44 58C43 47 47 42 56 39C50 35 48 27 50 20C50 15 52 11 55 9L53 1L61 6Q66 4.500 71 6L79 1L78 10C82 14 83 21 81 28C80 34 78 37 75 39C86 42 92 48 94 58z'));
    rod(ctx, 'M53 46Q44 42 40 33', 'rgba(14,8,44,.78)', 6);
    at(ctx, 22, 44, 0.78, 0, () => tipJar(ctx, 0.9)); coins(ctx, [[40, 26, 0.4], [32, 18, 1.2]]);
  } else if (n === 1) {
    at(ctx, 26, 46, 0.78, 1.2, () => tipJar(ctx, 0.3)); coins(ctx, [[48, 60, 0], [56, 64, 0.3], [41, 65, 0]]);
    for (const [x, y] of [[60, 52], [69, 60], [77, 51], [87, 58]]) { ctx.fillStyle = 'rgba(20,10,40,.85)'; ctx.fill(oval(x, y, 2.9, 2.3)); for (const d of [-2.8, 0, 2.8]) ctx.fill(oval(x + d, y - 3.7 + Math.abs(d) * 0.3, 1, 1.2)); }
    at(ctx, 80, 29, 0.9, -0.4, () => { rod(ctx, 'M-11 0H8M-6-4V4M-1-5V5M4-4V4', '#f4f0ff', 1.7); form(ctx, 'M8-4L15 0L8 4z', '#f4f0ff', { line: 0.8 }); rod(ctx, 'M-11 0L-15-4M-11 0L-15 4', '#f4f0ff', 1.7); });
  } else {
    // Caught in the flash, with a paw in the jar.
    const f = ctx.createRadialGradient(60, 30, 4, 60, 34, 46); f.addColorStop(0, 'rgba(255,244,206,.85)'); f.addColorStop(1, 'rgba(255,244,206,0)'); ctx.fillStyle = f; ctx.fillRect(0, 0, 96, 72);
    at(ctx, 21, 47, 0.78, -0.1, () => tipJar(ctx, 0.2));
    drawCat(ctx, 'bandit', 62, 66, 'play', 0.5, { scale: 0.58, flip: true, face: 'wide', shadow: false });
    coins(ctx, [[40, 60, 0], [33, 24, 0.9], [88, 62, 0.4]]);
  }
  ctx.restore();
}
export const coins = (ctx: Ctx, where: [x: number, y: number, turn: number][], r = 4.6): void => where.forEach(([x, y, a]) => at(ctx, x, y, r / 4.6, a, () => { form(ctx, oval(0, 0, 4.6, 3.6), AMBER, { line: 0.9 }); rod(ctx, 'M-1.4 0H1.4', '#a8641a', 1); }));

/** What each part of the band plays, about 40 across. */
export function instrument(ctx: Ctx, part: 'guitar' | 'beats' | 'records' | 'voice'): void {
  if (part === 'records') { form(ctx, oval(0, 0, 18), '#2b2440', { line: 1.4 }); for (const r of [14, 11]) { ctx.strokeStyle = 'rgba(190,180,240,.4)'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); } form(ctx, oval(0, 0, 7), AMBER, { line: 1 }); ellipse(ctx, 0, 0, 1.4, 1.4, INK); shine(ctx, 'M-12-7Q-8-12-3-13', 2, 0.5); }
  else if (part === 'voice') at(ctx, 0, 0, 1, 0.6, () => { form(ctx, 'M-3.6-2H3.6L2.4 19H-2.4z', '#4a4270', { line: 1.3 }); form(ctx, oval(0, -8, 8), '#c9d2ee', { line: 1.4 }); rod(ctx, 'M-6.6-11.6H6.6M-7.8-7.6H7.8M-3-15V-1.4M3-15V-1.4', 'rgba(50,40,100,.5)', 0.9); form(ctx, rr(-5.4, -2.2, 10.8, 3.4, 1), PINK, { line: 0.9 }); });
  else if (part === 'beats') { form(ctx, rr(-18, -13, 36, 27, 4), '#2fa9d8', { line: 1.5 }); for (let i = 0; i < 6; i++) form(ctx, rr(-14 + (i % 3) * 10, -9 + Math.floor(i / 3) * 10, 8, 8, 1.6), [PINK, AMBER, TEAL, CREAM, PINK, AMBER][i], { line: 0.8 }); }
  else at(ctx, 0, 0, 1, 0.75, () => { form(ctx, rr(-2, -26, 4, 26, 1), '#7a4a34', { line: 1.1 }); form(ctx, 'M-4-32H4L3-24H-3z', INK, { line: 1 }); form(ctx, 'M0-4C10-10 15-2 10 4C16 10 9 19 0 16C-9 19-16 10-10 4C-15-2-10-10 0-4z', PINK, { line: 1.5 }); form(ctx, rr(-4, 2, 8, 3, 1), CREAM, { line: 0.7 }); form(ctx, rr(-4, 8, 8, 3, 1), CREAM, { line: 0.7 }); rod(ctx, 'M-.9-24V10M.9-24V10', '#fff', 0.4); });
}

const LINE_UP = [{ id: 'kofi', x: 236, s: 1.06, plays: 'records' }, { id: 'bex', x: 480, s: 1.16, plays: 'guitar' }, { id: '', x: 730, s: 1.3, plays: 'voice' }, { id: 'dae', x: 1006, s: 1.06, plays: 'beats' }] as const;
/** The whole band, on a stage as wide as the screen with its front edge at `edge`. */
export function drawBand(ctx: Ctx, voice: string, t: number, calm: boolean, edge: number): void {
  const beat = calm ? 0 : t * Math.PI * 1.87;
  for (const [x, c, d] of [[180, '255,79,154', 1], [640, '255,214,120', 0], [1100, '46,230,214', -1]] as const) {
    const sway = calm ? 0 : Math.sin(t * 1.6 + x) * 90;
    const g = ctx.createLinearGradient(0, edge - 560, 0, edge); g.addColorStop(0, `rgba(${c},.5)`); g.addColorStop(1, `rgba(${c},.05)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 16, edge - 560); ctx.lineTo(x + 16, edge - 560); ctx.lineTo(x + d * 160 + sway + 150, edge); ctx.lineTo(x + d * 160 + sway - 150, edge); ctx.fill();
  }
  // Two stacks of speakers.
  for (const x of [66, 1214]) for (const y of [edge - 104, edge - 214]) { form(ctx, rr(x - 58, y, 116, 106, 8), '#2b2440', { line: 3, unit: 1.6 }); const r = 34 + (calm ? 0 : Math.abs(Math.sin(beat)) * 5); ellipse(ctx, x, y + 53, r + 7, r + 7, '#4a4270'); ellipse(ctx, x, y + 53, r, r, '#17122e'); ellipse(ctx, x, y + 53, 12, 12, x < 640 ? PINK : TEAL); }
  LINE_UP.forEach(({ id, x, s, plays }, i) => {
    const hop = calm ? 0 : Math.abs(Math.sin(beat + i * 0.7)) * 13;
    const sings = plays === 'voice', y = edge + 6 - hop;
    drawCustomer(ctx, customer(id || voice).look, x, y, s, 'glad', false, sings && !calm ? 0.25 + 0.35 * Math.abs(Math.sin(t * 7)) : null);
    if (plays === 'guitar') at(ctx, x + 8, y - 44, 3.5, calm ? 0 : Math.sin(beat * 2) * 0.05, () => instrument(ctx, 'guitar'));
    if (sings) { rod(ctx, `M${x + 66} ${edge}V${edge - 172}L${x + 40} ${edge - 196}`, '#8a93ad', 5, INK); at(ctx, x + 36, edge - 200, 1.7, -1.5, () => instrument(ctx, 'voice')); }
    if (plays === 'records' || plays === 'beats') {
      form(ctx, rr(x - 104, edge - 52, 208, 60, 8), plays === 'beats' ? '#3558a8' : '#8a4a2c', { line: 3, unit: 1.6 });
      for (const d of [-1, 1]) at(ctx, x + d * 52, edge - 52, plays === 'beats' ? 1.7 : 2.1, plays === 'records' && !calm ? t * 3 * d : 0, () => { if (plays === 'records') ctx.scale(1, 0.98); instrument(ctx, plays); });
    }
  });
  const g = ctx.createLinearGradient(0, edge, 0, H); g.addColorStop(0, '#3a2468'); g.addColorStop(1, '#150e38');
  ctx.fillStyle = g; ctx.fillRect(-60, edge, W + 120, H); ctx.fillStyle = PINK; ctx.fillRect(-60, edge, W + 120, 6);
  // Kept high, so that what is said never covers it.
  box(ctx, { x: 390, y: edge + 12, w: 500, h: 76 }, 12, '#0e0b2c', PINK, 4);
  neon(ctx, 'BURNT BATTER', 640, edge + 51, 54, PINK);
  for (let i = 0; i < 7; i++) {
    const k = calm ? 0.25 + i * 0.09 : (t * 0.5 + i / 7) % 1;
    ctx.save(); ctx.translate(150 + noise(i + 3) * 980 + Math.sin(k * 6 + i) * 20, edge - 250 - k * 260); ctx.scale(3, 3); drawNote(ctx, 0, 0, Math.sin(k * Math.PI), [PINK, TEAL, AMBER][i % 3]); ctx.restore();
  }
}
/** The band across the street on a festival night, small enough to see over everybody's shoulders. */
export function bandAcross(ctx: Ctx, voice: string, t: number, calm: boolean): void {
  ctx.save(); halo(ctx, 742, 330, 170, '255,120,190');
  ctx.beginPath(); ctx.rect(596, 200, 292, 216); ctx.clip();
  ctx.translate(596, 252); ctx.scale(0.228, 0.228); drawBand(ctx, voice, t, calm, 560);
  ctx.restore();
}
