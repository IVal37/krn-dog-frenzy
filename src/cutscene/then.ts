import { MIRROR } from '../data/closet';
import { STRANGER } from '../data/customers';
import type { Moment } from '../data/cutscenes';
import type { Look } from '../data/looks';
import { USUAL } from '../data/stories';
import { at, form, halo, oval, rod, rr } from '../render/art';
import { drawCustomer } from '../render/customer';
import { AMBER, clamp, DISPLAY, ellipse, H, INK, mix, noise, PINK, TEAL, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawDog } from '../render/dog';
import { madeDog } from '../render/made';
import { down, mass, shadow, sheet, texture } from '../render/paint';
import { drawKeepsake } from '../render/keepsake';
import { drawHat } from '../render/room';
import { drawNapkin } from '../stations/napkin';
import { lightUp, once, out } from './home';
import { drawStreet, ofStreet } from './street';
import { drawOpening } from './you';

/**
 * What the shop meant to whoever had it before, without a word: drawing his usual on a napkin, putting up the first sign,
 * a busy night, the years when it got too much for him, a critic who had nothing to say, the night he shut it, all the years that he came back to look at it, and the night that he gave it away.
 */

/** Him, before the beard went white. */
const YOUNG: Look = { ...STRANGER.look, hair: '#3d2b30', beard: 'stubble', specs: 'none', extras: [], eyes: 'soft', top: '#5f7d62', trim: '#e9dcc0', age: 0, grime: 0 };
/** The way in, the same as in the `shut` shot. */
const IN = { x: 250, y: 212, w: 780, h: 396 };
const LEDGE = 506;

/** The front of the shop when it was new, with a hole where the way in is, and no sign yet. */
const front = (scale: number, lit: boolean): HTMLCanvasElement => once(`front${lit}`, scale, (d) => {
  d.fillStyle = '#4a3646'; d.fillRect(0, 0, W, H);
  for (let r = 0; r < 34; r++) for (let i = -1; i < 26; i++) { const n = noise(r * 29 + i * 7); d.fillStyle = n > 0.84 ? '#d2927a' : n < 0.18 ? '#8c5a62' : '#b5766a'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 17); d.fillStyle = 'rgba(255,232,214,.16)'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 3); }
  for (let i = 0; i < 16; i++) { const x = 222 + i * 52.2; mass(d, `M${x} 162h52v34a26 18 0 0 1-52 0z`, i % 2 ? '#fff0dc' : '#e8487f', 1); }
  mass(d, rr(214, 154, 852, 14, 3), '#8a4a64', 1);
  for (const x of [IN.x - 20, IN.x + IN.w]) mass(d, rr(x, 150, 20, 470, 0), '#a8683e', 1);
  d.fillStyle = down(d, 608, H, '#7c7698', '#544e74'); d.fillRect(0, 608, W, H);
  // Flower pots, and a board with the prices.
  for (const x of [96, 1176]) { for (let i = 0; i < 9; i++) ellipse(d, x + (noise(i + x) - 0.5) * 84, 548 - noise(i + 30) * 44, 15, 13, i % 3 ? '#5f9a5a' : '#ff8fb4'); mass(d, `M${x - 34} 566H${x + 34}L${x + 25} 622H${x - 25}z`, '#c9694a', 1.2); }
  texture(d, 0, 0, W, H, 0.3, 1.2);
  d.clearRect(IN.x, IN.y - 18, IN.w, IN.h + 18);
  for (let i = 0; i < 16; i++) if (i > 0 && i < 15) { const x = 222 + i * 52.2; mass(d, `M${x} 190h52v6a26 18 0 0 1-52 0z`, i % 2 ? '#fff0dc' : '#e8487f', 1); }
  // The light would fill the hole in, so it is cut out again.
  const [shape, s] = sheet(scale); s.drawImage(d.canvas, 0, 0, W, H);
  lightUp(d, lit ? '#6a5290' : '#38346a', lit ? [[640, 380, 760, 470, '255,190,120', 1], [120, 230, 260, 260, '255,150,90', 0.7], [1160, 230, 260, 260, '255,150,90', 0.7]] : [[1180, 150, 420, 420, '150,130,190', 0.6]]);
  d.save(); d.globalCompositeOperation = 'destination-in'; d.drawImage(shape, 0, 0, W, H); d.restore();
});

/** Behind the counter, warm and full of things. */
const inside = (scale: number): HTMLCanvasElement => once('inside', scale, (d) => {
  d.fillStyle = down(d, IN.y, LEDGE, '#8a4a34', '#e09a58'); d.fillRect(IN.x, IN.y - 20, IN.w, IN.h + 20);
  for (let i = 0; i < 16; i++) { d.fillStyle = `rgba(70,24,30,${0.1 + noise(i) * 0.16})`; d.fillRect(IN.x + i * 50, IN.y - 20, 47, IN.h); }
  for (const y of [312, 396]) {
    mass(d, rr(IN.x, y, IN.w, 10, 0), '#6a3524', 1);
    for (let i = 0; i < 17; i++) { const x = 274 + i * 46, n = noise(i * 3 + y); if (x > 520 && x < 760) continue; const tall = 24 + n * 26; mass(d, rr(x, y - tall, 28, tall, 5), ['#f2c25a', '#d9574a', '#fff0dc', '#7cbf8a', '#e88fb0'][Math.floor(n * 5)], 1); mass(d, rr(x + 3, y - tall - 7, 22, 8, 2), '#6a3a30', 0.8); }
  }
  // What there was to eat, on slips of paper.
  for (let i = 0; i < 4; i++) at(d, 300 + i * 52 + (i > 1 ? 480 : 0), 246, 1, (noise(i) - 0.5) * 0.14, () => { mass(d, rr(-19, -22, 38, 52, 1), '#fff6df', 0.8); for (let k = 0; k < 3; k++) rod(d, `M-11 ${-9 + k * 12}h${16 + noise(i + k) * 7}`, k ? '#5a4668' : '#c8385a', 3); });
  halo(d, 640, 330, 380, '255,220,150');
});

/** The first sign, about 576 across, round 0, 0. `k` is how brightly it is lit. */
function firstSign(ctx: Ctx, k: number): void {
  if (k > 0) { ctx.save(); ctx.globalAlpha = k * 0.8; ctx.globalCompositeOperation = 'screen'; for (const x of [-190, 0, 190]) halo(ctx, x, 0, 210, '255,170,80'); ctx.restore(); }
  mass(ctx, rr(-288, -42, 576, 84, 8), mix('#5c3a32', '#a5623a', k), 1.6);
  ctx.save(); ctx.shadowColor = '#ffb347'; ctx.shadowBlur = 26 * k; text(ctx, '원조 핫도그', -20, 3, 60, mix('#a58c74', '#ffe9b0', k), { font: DISPLAY }); ctx.restore();
  drawHat(ctx, 236, 2, 1.1);
  for (const x of [-266, 276]) for (const y of [-28, 28]) ellipse(ctx, x, y, 5, 5, mix('#7a6258', '#fff0b8', k));
}

/** Him, him when he was old, or the critic. */
type Back = 'young' | 'old' | 'critic';
/** Somebody from behind, about 200 tall, standing on x, y. `stride` is how far through a step they are, and `kneel` how far down on their knees, with a hand on `touch`. */
function fromBehind(ctx: Ctx, x: number, y: number, s: number, who: Back, { stride = 0, reach = 0, lean = 0, kneel = 0, touch }: { stride?: number; reach?: number; lean?: number; kneel?: number; touch?: [x: number, y: number] } = {}): void {
  const old = who === 'old', critic = who === 'critic', skin = critic ? '#f1cfae' : '#d9a47c';
  const coat = critic ? '#4d1f3d' : old ? '#5b4a3a' : '#5f7d62', hair = critic ? '#15151d' : old ? '#e9e6ef' : '#3d2b30', step = Math.sin(stride) * 13;
  shadow(ctx, x, y + 2, 46 * s, 9 * s, 0.6);
  at(ctx, x, y, s, lean, () => {
    if (kneel > 0.5) for (const k of [-1, 1]) { rod(ctx, `M${k * 12}-34Q${k * 34}-26 ${k * 25}-9`, '#2c2540', 22, INK); form(ctx, oval(k * 20, -5, 13, 8), '#241c30', { line: 1.4 }); }
    else for (const k of [-1, 1]) { rod(ctx, `M${k * 11}-66L${k * 13 + step * k}-6`, '#2c2540', 17, INK); form(ctx, rr(k * 13 + step * k - 12, -12, 24, 12, 5), '#241c30', { line: 1.4 }); }
    ctx.translate(0, kneel * 44);
    for (const k of [-1, 1]) { if (k > 0 && touch) { const [hx, hy] = [touch[0], touch[1] - kneel * 44]; rod(ctx, `M27-126Q${hx * 0.62 + 14} ${hy * 0.5 - 74} ${hx} ${hy}`, mix(coat, '#1d1530', 0.18), 17, INK); ellipse(ctx, hx + 4, hy + 3, 9, 8, skin); continue; } const up = k > 0 ? reach : 0; rod(ctx, `M${k * 28}-128Q${k * (42 + up * 8)} ${-100 - up * 40} ${k * (36 + up * 14) - step * 0.4 * k} ${-72 - up * 138}`, mix(coat, '#1d1530', 0.18), 17, INK); ellipse(ctx, k * (36 + up * 14) - step * 0.4 * k, -68 - up * 146, 8, 8, skin); }
    form(ctx, 'M-30-138Q0-154 30-138L38-54Q0-42-38-54z', coat, { line: 2 });
    rod(ctx, 'M0-140V-52', 'rgba(20,10,30,.3)', 2);
    form(ctx, rr(-11, -152, 22, 20, 5), skin, { line: 1.6 });
    for (const k of [-1, 1]) form(ctx, oval(k * 24, -164, 6, 9), skin, { line: 1.6 });
    form(ctx, 'M-24-168Q-24-190 0-190Q24-190 24-168Q24-146 11-142L6-147L0-141L-6-147L-11-142Q-24-146-24-168z', hair, { line: 2 });
    if (old) { form(ctx, 'M-25-150Q0-134 25-150L27-138Q0-122-27-138z', '#b5564a', { line: 1.6 }); form(ctx, 'M8-138L22-141L26-96L12-94z', '#b5564a', { line: 1.6 }); }
    if (!critic) { drawHat(ctx, 0, -190, 1.4); return; }
    form(ctx, 'M-25-182C-27-214-20-226-9-222Q0-216 9-222C20-226 27-214 25-182z', '#2a2138', { line: 2 });
    rod(ctx, 'M-25-187Q0-180 25-187', '#ffd36b', 5);
    form(ctx, 'M-44-184Q0-168 44-184Q40-172 0-168Q-40-172-44-184z', '#2a2138', { line: 2 });
  });
}

/** The backs of a crowd, close to us, each one bobbing. */
function crowd(ctx: Ctx, t: number): void {
  [[110, 1.12, 0], [292, 0.98, 2], [452, 0.8, 1], [846, 0.84, 3], [1010, 1.04, 4], [1188, 1.14, 5]].forEach(([x, s, kind], i) => {
    at(ctx, x, 690 + Math.sin(t * 2.4 + i * 1.9) * 5, s, Math.sin(t * 1.6 + i) * 0.025, () => {
      const color = ['#3a1f56', '#2c2a62', '#4a2350', '#27305e', '#46204a', '#312460'][i];
      form(ctx, 'M-92 40Q-88-72 0-78Q88-72 92 40z', color, { line: 2 });
      if (kind === 2 || kind === 5) form(ctx, oval(0, -196, 22), mix(color, '#120a26', 0.35), { line: 2 });
      form(ctx, oval(0, -128, 48, 56), mix(color, '#120a26', 0.35), { line: 2 });
      if (kind === 1) form(ctx, 'M-52-132Q-50-190 0-188Q50-190 52-132z', '#7a3a6a', { line: 2 });
      // The light of the shop round their edges.
      rod(ctx, 'M-47-146Q-34-184 0-184Q34-184 47-146', 'rgba(255,190,120,.75)', 4);
      rod(ctx, 'M-84-22Q-68-64-34-74M84-22Q68-64 34-74', 'rgba(255,170,110,.55)', 4);
    });
  });
}

function lanterns(ctx: Ctx, t: number): void {
  for (const [x, y, c] of [[70, 262, PINK], [170, 306, AMBER], [1110, 306, AMBER], [1210, 262, TEAL]] as const) {
    rod(ctx, `M${x} 0V${y - 34}`, '#2a1a3a', 2.4);
    at(ctx, x, y - 34, 1, Math.sin(t * 1.3 + x) * 0.05, () => { halo(ctx, 0, 34, 84, '255,180,110'); form(ctx, oval(0, 34, 28, 33), c, { line: 2, warm: true }); form(ctx, rr(-12, -4, 24, 8, 2), '#4a2440', { line: 1.4 }); form(ctx, rr(-12, 63, 24, 8, 2), '#4a2440', { line: 1.4 }); });
  }
}

/** A night when everybody came. Somebody else is helping, but only an arm of them can be seen. */
function busy(ctx: Ctx, t: number, scale: number): void {
  ctx.drawImage(inside(scale), 0, 0, W, H);
  drawCustomer(ctx, YOUNG, 640, 520 - Math.abs(Math.sin(t * 5)) * 5, 1.02, 'glad', t % 2.2 > 1.4 && t % 2.2 < 1.52, null);
  // The sleeve is the same one as in the photo.
  const pass = Math.sin(t * 1.8) * 16;
  rod(ctx, `M1046 432Q960 402 ${866 + pass} 446`, '#7e3f8f', 46, INK);
  for (let i = 0; i < 5; i++) { const x = 896 + i * 32 + pass * (1 - i / 5), y = 434 - Math.sin(i * 0.8) * 13 + (i % 2) * 14; for (let k = 0; k < 5; k++) { const a = k * 1.257; ellipse(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 5, 3.8, 3.8, '#f8d8ec'); } ellipse(ctx, x, y, 2.8, 2.8, AMBER); }
  ellipse(ctx, 846 + pass, 450, 21, 18, '#ecc29b');
  at(ctx, 800 + pass, 440, 1, -0.5, () => drawDog(ctx, madeDog(USUAL), 0, 0, 0.2));
  mass(ctx, rr(IN.x - 8, LEDGE, IN.w + 16, 22, 3), '#c9794a', 1.6); mass(ctx, rr(IN.x, LEDGE + 22, IN.w, 90, 0), '#8a4a2c', 1.4);
  for (const x of [330, 420, 510]) { ellipse(ctx, x, LEDGE + 2, 40, 7, '#fff0dc'); drawDog(ctx, madeDog(USUAL), x, LEDGE - 8, 0.15); }
  for (let i = 0; i < 9; i++) { const k = (t * 0.32 + i / 9) % 1; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.26; ellipse(ctx, 330 + (i % 3) * 90 + Math.sin(k * 5 + i) * 14, LEDGE - 20 - k * 170, 14 + k * 26, 12 + k * 22, '#fff4e4'); } ctx.globalAlpha = 1;
  ctx.drawImage(front(scale, true), 0, 0, W, H);
  at(ctx, 640, 106, 1, -0.02, () => firstSign(ctx, 1));
  lanterns(ctx, t);
  crowd(ctx, t);
}

/** The day the sign went up. It has never been straight. */
function hanging(ctx: Ctx, t: number, scale: number): void {
  ctx.drawImage(inside(scale), 0, 0, W, H);
  mass(ctx, rr(IN.x - 8, LEDGE, IN.w + 16, 22, 3), '#c9794a', 1.6); mass(ctx, rr(IN.x, LEDGE + 22, IN.w, 90, 0), '#8a4a2c', 1.4);
  ctx.drawImage(front(scale, true), 0, 0, W, H);
  // It flickers twice before it stays on.
  const on = t > 1.7 ? 1 : t > 1.45 ? 0.1 : t > 1.3 ? 0.8 : 0, push = Math.sin(clamp(t / 1.2, 0, 1) * Math.PI * 2);
  at(ctx, 600, 106, 1, 0.055 - 0.02 * push, () => firstSign(ctx, on));
  for (const x of [896, 976]) rod(ctx, `M${x} 640L${936 + (x - 936) * 0.7} 150`, '#d9a35c', 11, INK);
  for (let y = 210; y < 640; y += 54) { const w = 28 + ((y - 150) / 490) * 12; rod(ctx, `M${936 - w} ${y}H${936 + w}`, '#c08a48', 8, INK); }
  fromBehind(ctx, 936, 378, 1.22, 'young', { reach: 0.8, lean: -0.07 + push * 0.02 });
  lanterns(ctx, t);
}

/** Old, by himself, and more to mend than he can manage: the sign is hanging off, the light is going, and the roof lets the rain in. With `guest`, on the night that a critic ate there and went without a word. */
function tired(ctx: Ctx, t: number, scale: number, guest = false): void {
  // Somebody important! He stands up straight for it, until he is left with an empty plate.
  const proud = guest && t < 2.7;
  const dim = Math.sin(t * 23) > 0.2 && t % 1.7 > 1.35 ? 0.62 : 0.3;
  ctx.drawImage(inside(scale), 0, 0, W, H);
  ctx.fillStyle = `rgba(34,20,62,${dim + 0.12})`; ctx.fillRect(IN.x, IN.y - 20, IN.w, IN.h);
  // Cobwebs.
  for (const [x, y] of [[262, 232], [1018, 232]]) { ctx.strokeStyle = 'rgba(236,230,255,.4)'; ctx.lineWidth = 1.6; const k = x < 640 ? 1 : -1; for (let i = 0; i < 4; i++) ctx.stroke(new Path2D(`M${x - 12 * k} ${y - 22 + i * 26}Q${x + 14 * k} ${y - 10 + i * 14} ${x + (26 + i * 22) * k} ${y - 24}`)); }
  // He gets his breath back on his broom.
  const breath = Math.sin(t * 1.7) * 4;
  at(ctx, 640, 530 + breath, 1, proud ? 0 : -0.05, () => drawCustomer(ctx, STRANGER.look, 0, 0, 1.02, proud ? 'glad' : 'sad', t % 2.6 > 1.5 && t % 2.6 < 2.05, null));
  if (!guest) at(ctx, 752, 520, 1, 0.1, () => {
    rod(ctx, 'M0 40V-196', '#c08a48', 13, INK);
    for (const y of [-128, -98]) { rod(ctx, `M${-74 + breath * 0.3} ${y + 84}Q-46 ${y + 40} -4 ${y + breath * 0.4}`, '#5b4a3a', 25, INK); form(ctx, oval(0, y + breath * 0.4, 17, 14), '#d9a47c', { line: 2 }); }
  });
  mass(ctx, rr(IN.x - 8, LEDGE, IN.w + 16, 22, 3), '#a5623f', 1.6); mass(ctx, rr(IN.x, LEDGE + 22, IN.w, 90, 0), '#6e3a2a', 1.4);
  // Every drop lands in the bucket.
  const fall = ((t + 0.5) % 1.1) / 1.1, by = LEDGE - 62;
  if (fall < 0.55) { const y = IN.y - 10 + (fall / 0.55) ** 2 * (by - IN.y + 10); ctx.fillStyle = '#bfe4ff'; ctx.fill(new Path2D(`M400 ${y - 15}Q411 ${y + 1} 400 ${y + 6}Q389 ${y + 1} 400 ${y - 15}z`)); }
  mass(ctx, `M346 ${by}H454L440 ${LEDGE + 8}H360z`, '#8fa3b8', 2); mass(ctx, oval(400, by, 54, 11), '#5f7690', 1.6); ellipse(ctx, 400, by + 2, 44, 7, '#9fd0ee');
  if (fall >= 0.55) { const k = (fall - 0.55) / 0.45; ctx.strokeStyle = `rgba(235,248,255,${1 - k})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(400, by + 2, 8 + k * 34, 2 + k * 5, 0, 0, 7); ctx.stroke(); for (const s of [-1, 1]) ellipse(ctx, 400 + s * (8 + k * 22), by - 8 - Math.sin(k * Math.PI) * 22, 3, 4, `rgba(191,228,255,${1 - k})`); }
  if (guest) { mass(ctx, oval(790, LEDGE + 4, 50, 9), '#fff0dc', 1.6); if (t < 1.1) drawDog(ctx, madeDog(USUAL), 790, LEDGE - 6, 0.17); else { rod(ctx, `M762 ${LEDGE + 2}L818 ${LEDGE - 3}`, '#e8c890', 5, INK); for (const x of [774, 799, 808]) ellipse(ctx, x, LEDGE + 6, 2.4, 1.8, '#c98a3a'); } }
  // Nobody has washed up either.
  for (let i = 0; i < 6; i++) { mass(ctx, oval(930 + (noise(i + 2) - 0.5) * 16, LEDGE - 4 - i * 13, 52, 9), i % 2 ? '#e8dccb' : '#d5c6b8', 1.4); }
  ctx.drawImage(front(scale, true), 0, 0, W, H);
  ctx.fillStyle = 'rgba(30,20,70,.3)'; ctx.fill(new Path2D(`M0 0H${W}V${H}H0zM${IN.x} ${IN.y - 18}V${IN.y + IN.h}H${IN.x + IN.w}V${IN.y - 18}z`), 'evenodd');
  // A hole in the awning, and a patch that didn't hold.
  mass(ctx, 'M826 172l34-6 10 24-16-4-10 14-8-13-14 3z', '#3a2440', 1); at(ctx, 456, 180, 1, 0.14, () => { mass(ctx, rr(-22, -14, 44, 30, 2), '#7c9a8a', 1.2); for (const x of [-14, 0, 14]) rod(ctx, `M${x} -18v8M${x} 11v8`, '#2a1a3a', 2); });
  rod(ctx, 'M890 20V96', '#2a1a3a', 3);
  at(ctx, 640, 106, 1, 0.075 + Math.sin(t * 1.2) * 0.008, () => firstSign(ctx, dim > 0.5 ? 0.12 : 0.5));
  if (guest) {
    const gone = Math.max(0, t - 1.6), x = 930 + gone * 215;
    fromBehind(ctx, x, 690, 1.75, 'critic', { stride: gone * 7.5, lean: gone ? 0.05 : -0.03 });
  }
  rain(ctx, t, 0.24);
}

/** The last night. The light goes off, the shutter comes down, and he doesn't look back. */
function leaving(ctx: Ctx, t: number, scale: number): void {
  const off = t > 0.7, fall = clamp((t - 1) / 0.6, 0, 1) ** 2;
  if (off) { ctx.fillStyle = '#1a1230'; ctx.fillRect(0, 0, W, H); } else ctx.drawImage(inside(scale), 0, 0, W, H);
  mass(ctx, rr(IN.x, LEDGE, IN.w, 110, 0), off ? '#2a1c38' : '#8a4a2c', 1.4);
  if (fall > 0) {
    ctx.save(); ctx.beginPath(); ctx.rect(IN.x, IN.y - 18, IN.w, IN.h + 18); ctx.clip();
    const end = IN.y - 18 + fall * (IN.h + 18);
    for (let y = end; y > IN.y - 40; y -= 20) { ctx.fillStyle = down(ctx, y - 20, y, '#6c6a92', '#4a4870', '#2e2c52'); ctx.fillRect(IN.x, y - 20, IN.w, 19); }
    ctx.fillStyle = '#3a3860'; ctx.fillRect(IN.x, end - 14, IN.w, 14); ctx.restore();
  }
  ctx.drawImage(front(scale, !off), 0, 0, W, H);
  at(ctx, 640, 106, 1, -0.02, () => firstSign(ctx, off ? 0 : 1));
  if (off) { ctx.fillStyle = 'rgba(16,12,50,.42)'; ctx.fillRect(0, 0, W, H); halo(ctx, 1210, 150, 300, '120,110,190'); }
  const gone = Math.max(0, t - 1.9);
  // He isn't quick any more.
  fromBehind(ctx, 700 + gone * 105, 668, 1.5, 'old', { stride: gone * 4.6, lean: gone ? 0.09 : 0.04 });
  rain(ctx, t, off ? 0.5 : 0.28);
}
function rain(ctx: Ctx, t: number, a: number): void {
  ctx.save(); ctx.strokeStyle = `rgba(200,215,255,${a})`; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < 90; i++) { const x = noise(i + 11) * (W + 160), y = ((t * 1.5 + noise(i + 71)) % 1) * (H + 80) - 60; ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 34); }
  ctx.stroke(); ctx.restore();
}

/** Years later, across the road from it, whatever the weather. `shop` draws it with the shutter down. */
function watching(ctx: Ctx, t: number, shop: () => void): void {
  shop();
  const season = Math.min(3, Math.floor(t / 1.15)), since = t - season * 1.15;
  ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = ['rgba(255,150,190,.5)', 'rgba(90,150,255,.5)', 'rgba(255,150,60,.55)', 'rgba(210,235,255,.6)'][season]; ctx.fillRect(0, 0, W, H); ctx.restore();
  if (season === 3) { ctx.fillStyle = '#e4ecff'; ctx.fill(new Path2D('M0 622Q180 602 360 618T720 616T1060 614T1280 620V720H0z')); ctx.fillStyle = 'rgba(228,236,255,.92)'; ctx.fillRect(212, 146, 856, 12); ctx.fillRect(350, 56, 580, 11); }
  if (season === 1) rain(ctx, t, 0.6);
  else for (let i = 0; i < 70; i++) {
    const k = (t * (season === 2 ? 0.28 : 0.2) + noise(i + 5)) % 1, x = noise(i + 33) * (W + 200) - 100 + Math.sin(k * 7 + i) * 40, y = k * (H + 40) - 20;
    at(ctx, x, y, 1, season === 3 ? 0 : t * 1.4 + i, () => ellipse(ctx, 0, 0, season === 3 ? 4.5 : 9, season === 3 ? 4.5 : 5, season === 0 ? '#ffc4d8' : season === 2 ? ['#e8803a', '#d9543a', '#f2b84a'][i % 3] : '#ffffff'));
  }
  fromBehind(ctx, 640, 700, 2.1, 'old', { lean: Math.sin(t * 1.1) * 0.008 });
  if (since < 0.14 && season) { ctx.fillStyle = `rgba(20,14,48,${0.5 * (1 - since / 0.14)})`; ctx.fillRect(0, 0, W, H); }
}

const SILL = 446, PANES = { x: 912, y: 150, w: 196, h: 196 };
/** Somebody's front door from outside, in the middle of the night, with a hole where the window is. */
const doorstep = (scale: number): HTMLCanvasElement => once('doorstep', scale, (d) => {
  for (let r = 0; r < 25; r++) for (let i = -1; i < 26; i++) { const n = noise(r * 23 + i * 5); d.fillStyle = '#5a3f4e'; d.fillRect(i * 52 + (r % 2) * 26, r * 19, 52, 19); d.fillStyle = n > 0.84 ? '#b98a86' : n < 0.18 ? '#7d5a68' : '#97707a'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 17); d.fillStyle = 'rgba(255,232,224,.14)'; d.fillRect(i * 52 + (r % 2) * 26 + 1, r * 19 + 1, 49, 3); }
  // The door, which is the same one as from inside.
  mass(d, rr(478, 34, 344, SILL - 30, 4), '#7a4a34', 2);
  mass(d, rr(500, 56, 300, SILL - 56, 0), '#b87444', 2, () => { for (let i = 0; i < 14; i++) { const x = 504 + noise(i) * 290; rod(d, `M${x} 50C${x + 7} 160 ${x - 7} 300 ${x + 3} ${SILL}`, i % 2 ? 'rgba(60,24,20,.34)' : 'rgba(255,220,170,.16)', 1.6); } });
  for (const x of [524, 660]) for (const [y, h] of [[84, 132], [240, 166]]) mass(d, rr(x, y, 116, h, 5), '#a5643a', 1.6);
  mass(d, oval(778, 262, 12), '#e2b04e', 0.8);
  mass(d, rr(836, 176, 44, 34, 4), '#f4ead6', 1); text(d, '24', 858, 194, 22, '#4a2a3a', { font: DISPLAY });
  mass(d, rr(PANES.x - 16, PANES.y - 16, PANES.w + 32, PANES.h + 32, 5), '#b87444', 1.6); mass(d, rr(PANES.x - 28, PANES.y + PANES.h + 14, PANES.w + 56, 16, 4), '#a5643a', 1.2);
  // Paving, a mat and a plant.
  for (let i = 0; i < 6; i++) { const y = SILL + i * i * 8 + i * 6; d.fillStyle = mix('#6c6684', '#7f7898', noise(i + 40)); d.fillRect(0, y, W, 330); d.fillStyle = 'rgba(30,16,44,.55)'; d.fillRect(0, y, W, 2.4); for (let k = 0; k < 9; k++) rod(d, `M${640 + (k - 4 + (i % 2) * 0.5) * (150 + i * 34)} ${y}L${640 + (k - 4 + (i % 2) * 0.5) * (162 + i * 40)} ${y + 20 + i * 16}`, 'rgba(30,16,44,.4)', 2); }
  mass(d, `M514 ${SILL + 12}H786L820 ${SILL + 84}H480z`, '#4a6a7c', 1.6, () => { d.strokeStyle = 'rgba(230,240,255,.3)'; d.lineWidth = 5; d.stroke(new Path2D(`M526 ${SILL + 21}H774L800 ${SILL + 74}H500z`)); });
  for (let i = 0; i < 11; i++) ellipse(d, 1010 + (noise(i + 4) - 0.5) * 96, 420 - noise(i + 30) * 52, 17, 14, i % 3 ? '#5f9a5a' : '#ff8fb4');
  mass(d, 'M970 432H1050L1040 494H980z', '#c9694a', 1.2);
  // The lamp beside it.
  mass(d, rr(408, 150, 34, 12, 3), '#3a2a4a', 1); mass(d, 'M404 162H446L438 212H412z', '#ffe2a0', 1.4); mass(d, rr(410, 210, 30, 8, 3), '#3a2a4a', 1);
  texture(d, 0, 0, W, H, 0.3, 1);
  lightUp(d, '#4c4886', [[425, 210, 420, 400, '255,200,130', 1], [640, 470, 460, 210, '255,190,130', 0.5], [1180, 100, 380, 420, '130,130,220', 0.35]]);
  d.clearRect(PANES.x, PANES.y, PANES.w, PANES.h);
});

/** Down on his knees, though they aren't what they were, he slips it under the door. A light comes on, and off he goes. */
function giving(ctx: Ctx, t: number, scale: number): void {
  const k = clamp((t - 0.7) / 1.2, 0, 1), push = k * k * (3 - 2 * k), up = clamp((t - 2.15) / 0.5, 0, 1), lit = clamp((t - 2.95) / 0.15, 0, 1), gone = Math.max(0, t - 3.45);
  ctx.fillStyle = mix('#1c1a48', '#ffc46a', lit); ctx.fillRect(PANES.x, PANES.y, PANES.w, PANES.h);
  for (const [x, s] of [[PANES.x, 1], [PANES.x + PANES.w, -1]]) { ctx.fillStyle = mix('#3a2a5e', '#e8716a', lit); ctx.fill(new Path2D(`M${x} ${PANES.y}h${s * 84}Q${x + s * 66} ${PANES.y + 110} ${x + s * 34} ${PANES.y + PANES.h}H${x}z`)); }
  for (const p of [rr(PANES.x + PANES.w / 2 - 5, PANES.y, 10, PANES.h, 0), rr(PANES.x, PANES.y + 92, PANES.w, 10, 0)]) mass(ctx, p, '#b87444', 1);
  ctx.drawImage(doorstep(scale), 0, 0, W, H);
  halo(ctx, 425, 188, 150, '255,214,140');
  ctx.fillStyle = mix('#1a1030', '#ffe6a8', lit); ctx.fillRect(500, SILL - 5, 300, 8);
  if (lit) {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = lit; halo(ctx, PANES.x + PANES.w / 2, PANES.y + PANES.h / 2, 260, '255,180,90');
    ctx.fillStyle = down(ctx, SILL, SILL + 120, 'rgba(255,200,110,.6)', 'rgba(255,200,110,0)'); ctx.fill(new Path2D(`M500 ${SILL}H800L870 ${SILL + 120}H430z`)); ctx.restore();
  }
  // Under it goes.
  const x = 684, y = SILL + 66 - push * 98;
  if (push < 1) {
    ctx.save(); ctx.beginPath(); ctx.rect(0, SILL, W, H); ctx.clip();
    shadow(ctx, x, y + 20, 50, 8, 0.6); at(ctx, x, y, 1.35, -0.04, () => { ctx.scale(1, 0.72); drawKeepsake(ctx, 'shop', 0, 0, 1.3); }); ctx.restore();
  }
  const s = 1.85, mx = 510, my = 604, back = clamp((t - 1.85) / 0.3, 0, 1), hand = Math.max(SILL + 10, y + 24);
  fromBehind(ctx, mx - gone * 150, my, s, 'old', { kneel: 1 - up, lean: gone ? -0.07 : 0.13 * (1 - up), stride: gone * 6, ...(up ? {} : { touch: [(x - 34 - mx) / s - back * 34, (hand - my) / s + back * 14] as [number, number] }) });
}

/** Drawing what he always has, late one night, for somebody else to make. */
function sketching(ctx: Ctx, t: number, scale: number): void {
  ctx.drawImage(once('desk', scale, (d) => {
    d.fillStyle = '#a5623a'; d.fillRect(0, 0, W, H);
    for (let i = 0; i < 7; i++) { d.fillStyle = mix('#9a5834', '#bb7848', noise(i + 3)); d.fillRect(0, i * 106, W, 103); for (let k = 0; k < 5; k++) rod(d, `M${noise(i * 9 + k) * W} ${i * 106 + 14 + k * 18}q90 ${noise(k + i) * 12 - 6} 260 0`, 'rgba(70,28,20,.25)', 2); }
    texture(d, 0, 0, W, H, 0.35, 1.3);
    shadow(d, 1080, 176, 120, 36, 0.5); mass(d, oval(1080, 150, 112, 74), '#f4ead6', 2); mass(d, oval(1080, 146, 80, 50), '#fffaf0', 1); at(d, 1070, 142, 1, -0.4, () => drawDog(d, madeDog(USUAL), 0, 0, 0.36));
    mass(d, oval(168, 178, 76, 70), '#7cbfae', 2); mass(d, oval(168, 174, 58, 52), '#5a2c1c', 1);
    lightUp(d, '#5a4478', [[640, 330, 760, 520, '255,205,140', 1]]);
  }), 0, 0, W, H);
  const w = 740, h = 356, k = clamp((t - 0.25) / 2.3, 0, 1), x = -w / 2 + k * w, sway = k < 1 ? Math.sin(t * 13) * 92 : 40;
  at(ctx, 620, 330, 1, -0.045, () => {
    ctx.save(); ctx.shadowColor = 'rgba(30,8,20,.6)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12; ctx.fillStyle = '#fbf6ea'; ctx.fill(new Path2D(rr(-w / 2, -h / 2, w, h, 8))); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, k * w, h); ctx.clip(); ctx.translate(-w / 2, -h / 2); drawNapkin(ctx, USUAL, w, h, true, 'new'); ctx.restore();
    // His hand, and the pencil in it.
    const rest = k < 1 ? 0 : out((t - 2.6) / 0.5), hx = x + 8 + rest * 90, hy = sway + rest * 110;
    rod(ctx, `M${hx + 74} ${hy + 86}Q${hx + 190} ${hy + 220} ${hx + 330} ${hy + 520}`, '#5f7d62', 104, INK);
    rod(ctx, `M${hx + 60} ${hy + 72}L${hx + 88} ${hy + 104}`, '#d9a47c', 72, INK); ellipse(ctx, hx + 46, hy + 52, 38, 34, '#d9a47c');
    rod(ctx, `M${hx + 4} ${hy + 5}L${hx + 78} ${hy - 62}`, AMBER, 13, INK); rod(ctx, `M${hx} ${hy + 9}L${hx + 9} ${hy + 1}`, INK, 6);
    for (const [a, b] of [[14, 24], [22, 44], [36, 62]]) rod(ctx, `M${hx + a + 34} ${hy + b + 4}L${hx + a} ${hy + b - 12}`, '#e2b088', 19, 'rgba(60,24,34,.75)');
  });
}

/** Draws a memory. They are warmer than now, and darker round the edges. */
export function drawThen(ctx: Ctx, moment: Moment, t: number, calm: boolean, scale: number, shop: () => void): void {
  const still = { sketch: 3.2, busy: 0.4, sign: 2.2, tired: 0.4, critic: 2.9, leaving: 2.6, watching: 0.4, chosen: MIRROR ? 2.6 : 1.15, fading: 9, tower: 9 }[moment], at = calm ? still : t;
  if (ofStreet(moment)) drawStreet(ctx, moment, at, scale); else if (moment === 'sketch') sketching(ctx, at, scale); else if (moment === 'busy') busy(ctx, at, scale); else if (moment === 'sign') hanging(ctx, at, scale); else if (moment === 'tired') tired(ctx, at, scale); else if (moment === 'critic') tired(ctx, at, scale, true);
  else if (moment === 'leaving') leaving(ctx, at, scale); else if (moment === 'chosen') { if (MIRROR) drawOpening(ctx, at, calm, scale, true); else giving(ctx, at, scale); } else watching(ctx, at, shop);
  ctx.save();
  if (!['watching', 'leaving', 'tired', 'critic', 'fading', 'tower'].includes(moment)) { ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,190,110,.4)'; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.globalCompositeOperation = 'source-over'; }
  const g = ctx.createRadialGradient(W / 2, 330, 380, W / 2, 330, 800); g.addColorStop(0, 'rgba(26,10,40,0)'); g.addColorStop(1, 'rgba(26,10,40,.82)'); ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, H + 80);
  if (!calm && t < 0.35) { ctx.fillStyle = `rgba(255,240,210,${0.8 * (1 - t / 0.35)})`; ctx.fillRect(-40, -40, W + 80, H + 80); }
  ctx.restore();
}
