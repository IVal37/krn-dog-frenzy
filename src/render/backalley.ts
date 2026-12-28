import { at, form, halo, oval, rod, rr } from './art';
import { AMBER, CREAM, DISPLAY, ellipse, H, mix, neon, noise, PINK, TEAL, text, W } from './draw';
import type { Ctx } from './draw';
import { drawDog } from './dog';
import { madeDog } from './made';
import { fluffy } from './people/brush';
import { solid } from './solid';

/** What has been got working again: the big cat sign, and the lights along the walls. Without them the alley is dark and run down. */
export interface Power { sign: boolean; street: boolean }
const ALL_ON: Power = { sign: true, street: true };

/**
 * The back alley behind the stall, at night. Everything is painted as if by day, then the light of the lamp, the signs
 * and the hatch decides how much of it can be seen. Glow, wet reflections and haze go on top. It takes a while, so it is
 * painted once and kept.
 */
export function drawBackAlley(ctx: Ctx, { sign, street }: Power = ALL_ON): void {
  // From falling apart, 1, to looked after, 0.
  const wear = (sign ? 0 : 0.5) + (street ? 0 : 0.5);
  const k = Math.hypot(ctx.getTransform().a, ctx.getTransform().b);
  const [day, d] = sheet(k);
  const [near, n] = sheet(k);
  const [lit, g] = sheet(k);
  ground(d);
  distance(d, g);
  leftWall(d, g, street);
  rightWall(d, g, sign, street);
  if (wear) neglect(d, wear);
  cables(d);
  // Whatever stands in front goes on a sheet of its own, so that nothing is reflected on it.
  props(n);
  if (wear) junk(n, wear);
  lampPole(n, g);
  stall(n, g);
  frontRight(n, g);
  crocks(n);
  shadows(d);
  if (wear) {
    // Faded, and grimy.
    d.save(); d.globalCompositeOperation = 'saturation'; d.globalAlpha = 0.5 * wear; d.fillStyle = '#808080'; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'multiply'; d.globalAlpha = 0.6 * wear; d.fillStyle = '#a89a90'; d.fillRect(0, 0, W, H); d.restore();
    texture(d, 0, 0, W, H, 0.3 * wear, 2.6);
  }
  d.drawImage(near, 0, 0, W, H);
  texture(d, 0, 0, W, H, 0.24, 1);

  const [shade, s] = sheet(0.25);
  lights(s, sign, street);
  d.globalCompositeOperation = 'multiply'; d.imageSmoothingQuality = 'high'; d.drawImage(shade, 0, 0, W, H);
  d.globalCompositeOperation = 'source-over'; d.drawImage(lit, 0, 0, W, H);
  ctx.drawImage(day, 0, 0, W, H);
  reflections(ctx, day, lit, near, k);
  ctx.save();
  // Bright things bleed into the air around them.
  ctx.globalCompositeOperation = 'screen';
  for (const [size, a] of [[0.25, 0.44], [0.08, 0.46], [0.03, 0.4]]) { ctx.globalAlpha = a; ctx.drawImage(soften(lit, size), 0, 0, W, H); }
  ctx.restore();
  haze(ctx, street);
  // Deepens the darks and lifts the lights.
  const [copy, c] = sheet(k);
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(ctx.canvas, 0, 0, copy.width, copy.height);
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.42; ctx.drawImage(copy, 0, 0, W, H); ctx.restore();
}

// Tools

function sheet(k: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
  const x = c.getContext('2d')!;
  x.scale(k, k);
  return [c, x];
}
/** A blurred copy, by shrinking it and letting it be stretched again. */
function soften(from: HTMLCanvasElement, size: number): HTMLCanvasElement {
  let now = from;
  for (let k = 0.5; ; k *= 0.5) {
    const to = Math.max(size, k), c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W * to)); c.height = Math.max(2, Math.round(H * to));
    const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(now, 0, 0, c.width, c.height);
    now = c;
    if (to === size) return now;
  }
}
let grit: HTMLCanvasElement | null = null;
/** Grain and stains, so that nothing is one flat colour. */
function texture(ctx: Ctx, x: number, y: number, w: number, h: number, strength: number, size: number): void {
  if (!grit) {
    grit = document.createElement('canvas'); grit.width = grit.height = 256;
    const c = grit.getContext('2d')!, img = c.createImageData(256, 256);
    let s = 9; const next = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const coarse = [8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, next) }));
    const smooth = (t: number) => t * t * (3 - 2 * t);
    for (let i = 0; i < 65536; i++) {
      const px = i % 256, py = i >> 8;
      let v = next() * 0.3;
      for (const { n, v: grid } of coarse) { const u = (px / 256) * n, w2 = (py / 256) * n, a = Math.floor(u), b = Math.floor(w2), p = smooth(u - a), q = smooth(w2 - b); const G = (ii: number, jj: number) => grid[(jj % n) * n + (ii % n)]; v += ((G(a, b) * (1 - p) + G(a + 1, b) * p) * (1 - q) + (G(a, b + 1) * (1 - p) + G(a + 1, b + 1) * p) * q) * 0.175; }
      const o = Math.max(0, Math.min(255, 128 + (v - 0.5) * 380));
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = o; img.data[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = strength;
  const p = ctx.createPattern(grit, 'repeat')!; p.setTransform(new DOMMatrix().scale(size)); ctx.fillStyle = p;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}
const down = (ctx: Ctx, y0: number, y1: number, ...stops: string[]): CanvasGradient => { const g = ctx.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
const across = (ctx: Ctx, x0: number, x1: number, ...stops: string[]): CanvasGradient => { const g = ctx.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
/** A shape with hardly any outline: the light has to show where it ends. */
const mass = (ctx: Ctx, p: Path2D | string, fill: string, unit = 0.6, inside?: () => void): void => form(ctx, p, fill, { line: 1.1, unit, shade: 1.5, inside });
function shadow(ctx: Ctx, x: number, y: number, rx: number, ry: number, a = 0.75): void {
  at(ctx, x, y, 1, 0, () => { ctx.scale(1, ry / rx); const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx); g.addColorStop(0, `rgba(8,5,26,${a})`); g.addColorStop(0.6, `rgba(8,5,26,${a * 0.62})`); g.addColorStop(1, 'rgba(8,5,26,0)'); ctx.fillStyle = g; ctx.fillRect(-rx, -rx, rx * 2, rx * 2); });
}
/** A glass tube of light: wide and coloured outside, thin and nearly white inside. */
function glow(ctx: Ctx, d: string, color: string, width = 4): void {
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  const p = new Path2D(d);
  ctx.shadowColor = color; ctx.shadowBlur = 9; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(p);
  ctx.shadowBlur = 0; ctx.strokeStyle = mix(color, '#ffffff', 0.72); ctx.lineWidth = width * 0.42; ctx.stroke(p);
  ctx.restore();
}

/** The same glass with nothing in it. */
function unlit(ctx: Ctx, d: string, color: string, width = 4): void { rod(ctx, d, mix(color, '#5c5674', 0.78), width); rod(ctx, d, 'rgba(214,218,245,.3)', width * 0.25); }
/** One of the repairs, about 120 across: the cat on the sign, or what is in the shop window. */
export function drawRepair(ctx: Ctx, id: 'sign' | 'street', x: number, y: number, scale: number, dead = false): void {
  const tube = dead ? unlit : glow;
  at(ctx, x, y, scale, 0, () => {
    if (id === 'sign') { waving(ctx, dead); return; }
    tube(ctx, 'M-60 4C-50-12-30-10-22 4C-30 18-50 20-60 4zM-22 4L-8-8V16z', '#8ff7ff', 4.5);
    tube(ctx, 'M22-14C10-34-6-14 22 6C50-14 34-34 22-14z', PINK, 5);
    tube(ctx, 'M46 6L51 17L63 18L54 26L57 38L46 31L35 38L38 26L29 18L41 17z', AMBER, 4.5);
    tube(ctx, 'M-58 36H12', '#b58cff', 5);
  });
}

// How far away things are. Both walls run off to one point, and `z` is how many times smaller something is there than up close.

const EYE = { x: 585, y: 322 };
const NEAR = { left: 196, right: 912, foot: 566 };
type Side = 'left' | 'right';
const on = (side: Side, z: number, h: number): [number, number] => [EYE.x + (NEAR[side] - EYE.x) / z, EYE.y + (NEAR.foot - h - EYE.y) / z];
function quad(side: Side, z0: number, h0: number, z1: number, h1: number): Path2D {
  const p = new Path2D();
  [on(side, z0, h0), on(side, z1, h0), on(side, z1, h1), on(side, z0, h1)].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const END = 4.6;
const TOP = 660;

// The scene, from the back to the front

function distance(d: Ctx, g: Ctx): void {
  // Sky between the roofs.
  d.fillStyle = down(d, 0, 330, '#1a1d56', '#4a2f86', '#a04f9c'); d.fillRect(150, 0, 830, 372);
  for (let i = 0; i < 40; i++) ellipse(g, 300 + noise(i + 5) * 520, noise(i + 60) * 180, 0.7 + noise(i + 9) * 0.6, 0.7 + noise(i + 9) * 0.6, `rgba(220,215,255,${0.2 + noise(i + 120) * 0.5})`);
  halo(g, 412, 58, 74, '70,62,120'); ellipse(g, 412, 58, 20, 20, '#c9bfae'); for (const [x, y, r] of [[405, 52, 5], [418, 63, 6.5], [408, 67, 3.4]]) ellipse(g, x, y, r, r * 0.9, '#a99f97');
  // The tower, and blocks of flats with a few people still up.
  mass(d, 'M491 262L497 156H503L509 262z', '#4d3d80', 0.2); mass(d, rr(488, 149, 24, 9, 4), '#5d4b94', 0.2); rod(d, 'M500 149V118', '#5d4b94', 2); ellipse(g, 500, 117, 2.2, 2.2, '#ff4a60');
  for (const [x, w, top, c] of [[494, 42, 190, '#3a2f74'], [606, 40, 168, '#33296a'], [532, 26, 238, '#2c2460'], [566, 46, 226, '#2a2159'], [640, 34, 208, '#2c2460']] as const) {
    d.fillStyle = c; d.fillRect(x, top, w, 374 - top);
    for (let y = top + 7; y < 330; y += 9) for (let i = 4; i < w - 5; i += 7) if (noise(Math.floor(x * 3 + i * 7 + y * 5)) > 0.66) { g.fillStyle = noise(Math.floor(i + y)) > 0.45 ? 'rgba(255,186,96,.66)' : 'rgba(90,200,220,.5)'; g.fillRect(x + i, y, 3.2, 4.4); }
  }
  // The street at the far end, out of focus.
  for (const [x, w, c] of [[520, 26, '#a8326a'], [552, 22, '#c9833a'], [580, 30, '#3a8f98'], [616, 24, '#a83a8c']] as const) { g.fillStyle = c; g.globalAlpha = 0.8; g.fillRect(x, 344, w, 14); g.globalAlpha = 1; } halo(g, 586, 352, 58, '120,44,92');
  for (let i = 0; i < 26; i++) { const x = 520 + noise(i + 300) * 132, y = 300 + noise(i + 340) * 56, r = 1.8 + noise(i + 380) * 4.4; ellipse(g, x, y, r, r, `rgba(${['255,120,170', '255,200,120', '110,230,220', '255,90,110'][i % 4]},${0.14 + noise(i + 420) * 0.32})`); }
}

/** Bricks, plaster or tiles along one wall. */
function courses(d: Ctx, side: Side, from: number, to: number, h0: number, h1: number, tall: number, long: number, color: (n: number) => string, joint: string): void {
  d.fillStyle = joint; d.fill(quad(side, from, h0, to, h1));
  for (let row = 0, h = h0; h < h1; h += tall, row++) for (let i = 0; ; i++) {
    const z0 = from + (i - (row % 2) * 0.5) * long, z1 = z0 + long * 0.94;
    if (z0 >= to) break;
    if (z1 <= from) continue;
    const n = noise(row * 47 + i * 13 + (side === 'left' ? 0 : 900));
    d.fillStyle = color(n); d.fill(quad(side, Math.max(from, z0), h + 1.1, Math.min(to, z1), h + tall - 1.1));
    d.fillStyle = 'rgba(255,238,224,.13)'; d.fill(quad(side, Math.max(from, z0), h + tall - 3.4, Math.min(to, z1), h + tall - 1.1));
    if (n > 0.7) { d.fillStyle = 'rgba(16,8,30,.2)'; d.fill(quad(side, Math.max(from, z0), h + 1.1, Math.min(to, z1), h + tall * 0.4)); }
  }
}
/** Dirt that has run down the wall. */
function streaks(d: Ctx, side: Side, seed: number, n: number): void {
  for (let i = 0; i < n; i++) {
    const z = 1 + noise(seed + i * 3) * 3, h = 160 + noise(seed + i * 5) * 420, w = 0.02 + noise(seed + i * 7) * 0.07, [, y0] = on(side, z, h), [, y1] = on(side, z, h - 60 - noise(seed + i) * 150);
    d.fillStyle = down(d, y0, y1, 'rgba(18,10,34,.42)', 'rgba(18,10,34,0)'); d.fill(quad(side, z, h - 210, z + w, h));
  }
}
/** A sign that sticks out over the alley and faces us. `out` is how wide it is, and `h` is how high up its foot is. */
function board(d: Ctx, g: Ctx, side: Side, z: number, h: number, out: number, tall: number, back: string, color: string, words: string, size: number, glass = false, live = true): void {
  const [wx, y0] = on(side, z, h), w = out / z, t = tall / z, x = side === 'left' ? wx + 5 / z : wx - w - 5 / z, y = y0 - t;
  for (const k of [0.16, 0.84]) rod(d, `M${wx} ${y + t * k}H${side === 'left' ? x : x + w}`, '#4c4668', 3.4 / z);
  mass(d, rr(x - 2 / z, y - 2 / z, w + 4 / z, t + 4 / z, 5 / z), '#2c2745', 0.3 / z);
  if (!live) { d.fillStyle = mix(back, '#2f2b40', 0.55); d.fill(rr(x, y, w, t, 3 / z)); d.strokeStyle = 'rgba(12,8,24,.7)'; d.lineWidth = 1.4 / z; d.stroke(new Path2D(`M${x + w * 0.2} ${y}L${x + w * 0.42} ${y + t * 0.3}L${x + w * 0.3} ${y + t * 0.5}M${x + w * 0.42} ${y + t * 0.3}L${x + w} ${y + t * 0.42}`)); }
  else if (glass) { g.fillStyle = down(g, y, y + t, mix(back, '#000000', 0.2), mix(back, '#000000', 0.36)); g.fill(rr(x, y, w, t, 3 / z)); }
  const vertical = tall > out * 1.2;
  [...words].forEach((ch, i, all) => {
    const cx = vertical ? x + w / 2 : x + (w / all.length) * (i + 0.5), cy = vertical ? y + (t / all.length) * (i + 0.5) : y + t / 2;
    if (!live) text(d, ch, cx, cy, size / z, mix(color, '#565070', 0.72), { font: DISPLAY });
    else if (glass) text(g, ch, cx, cy, size / z, color, { font: DISPLAY }); else neon(g, ch, cx, cy, size / z, color);
  });
}

function leftWall(d: Ctx, g: Ctx, on_: boolean): void {
  courses(d, 'left', 1, END, 0, TOP, 17, 0.11, (n) => (n > 0.86 ? '#c98a78' : n > 0.55 ? '#a86c68' : n < 0.13 ? '#6f4f66' : '#94605f'), '#3f3048');
  courses(d, 'left', 1, END, 0, 74, 37, 0.2, (n) => mix('#8b87a0', '#6d6a86', n), '#2c2740');
  streaks(d, 'left', 40, 18);
  // A lit window, with somebody's plants on the sill.
  const [a, b] = [1.3, 1.62];
  d.fillStyle = '#5b3432'; d.fill(quad('left', a - 0.035, 262, b + 0.045, 420));
  const pane = on_ ? g : d;
  pane.fillStyle = on_ ? across(g, 285, 346, '#9a5a24', '#c98a40') : '#1d1a33'; pane.fill(quad('left', a, 274, b, 410));
  if (on_) {
  g.fillStyle = 'rgba(112,28,44,.9)'; g.fill(quad('left', a, 300, a + 0.09, 410)); g.fill(quad('left', b - 0.1, 300, b, 410));
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const q of [quad('left', a + 0.145, 274, a + 0.163, 410), quad('left', a, 340, b, 346)]) g.fill(q);
  for (const [z, n] of [[a + 0.05, 5], [b - 0.09, 6]]) { const [x, y] = on('left', z, 274); for (let i = 0; i < n; i++) at(g, x + (i - n / 2) * 4, y, 1, (i - n / 2) * 0.2, () => { g.beginPath(); g.ellipse(0, -13, 3, 15 + (i % 2) * 5, 0, 0, 7); g.fill(); }); }
  g.globalCompositeOperation = 'source-over';
  } else {
    // Nobody is in. One of the panes is broken.
    d.strokeStyle = 'rgba(190,200,240,.4)'; d.lineWidth = 1; const [x, y] = on('left', a + 0.08, 330); for (let i = 0; i < 7; i++) { d.beginPath(); d.moveTo(x, y); d.lineTo(x + Math.cos(i * 0.9) * 17, y + Math.sin(i * 0.9) * 22); d.stroke(); }
    d.fillStyle = '#5b3432'; for (const q of [quad('left', a + 0.145, 274, a + 0.163, 410), quad('left', a, 340, b, 346)]) d.fill(q);
  }
  d.fillStyle = '#7a4a40'; d.fill(quad('left', a - 0.05, 252, b + 0.06, 266));
  // Pipes, and the ivy that has got hold of one.
  for (const [z, w, c] of [[1.78, 15, '#8b90b0'], [1.87, 8, '#a08a80'], [2.5, 13, '#7d82a4']] as const) {
    const [x, foot] = on('left', z, 0), [, top] = on('left', z, TOP); const pw = w / z;
    d.fillStyle = across(d, x, x + pw, mix(c, '#120c24', 0.55), c, mix(c, '#ffffff', 0.24), mix(c, '#120c24', 0.6)); d.fillRect(x, top, pw, foot - top);
    for (const h of [90, 280, 470]) { const [, y] = on('left', z, h); d.fillStyle = mix(c, '#120c24', 0.3); d.fillRect(x - 2, y, pw + 4, 8 / z); }
  }
  for (let i = 0; i < 90; i++) { const k = i / 90, h = 20 + k * 420, [x, y] = on('left', 1.8, h); const wide = 26 * (1 - k * 0.55); at(d, x + 5 + (noise(i * 3) - 0.5) * wide * 1.7, y, 0.36 + noise(i + 7) * 0.34, noise(i + 90) * 6, () => mass(d, 'M0 7C-11 2-10-7-4-7Q-2-13 0-13Q2-13 4-7C10-7 11 2 0 7z', mix('#2f6b4c', '#7cc47c', noise(i + 33)), 0.2)); }
  // Air conditioners.
  for (const [z, h] of [[2.05, 300], [2.75, 210], [3.3, 330]]) {
    const [x0, y0] = on('left', z, h), w = 62 / z, t = 58 / z;
    d.fillStyle = '#6a6780'; d.fill(quad('left', z - 0.12, h, z, h + 58));
    mass(d, rr(x0, y0 - t, w, t, 2), '#c9c6d2', 0.4 / z); ellipse(d, x0 + w * 0.42, y0 - t / 2, t * 0.37, t * 0.37, '#3f3c52'); d.strokeStyle = '#8f8ca0'; d.lineWidth = 0.9; for (let r = 1; r < 5; r++) { d.beginPath(); d.arc(x0 + w * 0.42, y0 - t / 2, (t * 0.36 * r) / 4.6, 0, 7); d.stroke(); }
    for (let i = 0; i < 4; i++) { d.fillStyle = '#8f8ca0'; d.fillRect(x0 + w * 0.8, y0 - t * 0.84 + i * t * 0.19, w * 0.13, t * 0.07); }
    d.fillStyle = down(d, y0, y0 + 60 / z, 'rgba(60,26,20,.5)', 'rgba(60,26,20,0)'); d.fillRect(x0 + w * 0.2, y0, w * 0.5, 60 / z);
  }
  // Two posters, one of them coming away.
  d.save(); { const [x, y] = on('left', 1.98, 168); d.setTransform(d.getTransform().multiply(new DOMMatrix([0.52, -0.33, 0, 0.62, x, y]))); }
  mass(d, 'M-28-42H34V30L22 42H-28z', '#ffdf9e', 0.4); d.fillStyle = '#d23b35'; d.fillRect(-28, -42, 62, 20); text(d, '핫도그', 3, -31, 15, CREAM, { font: DISPLAY });
  at(d, 3, 4, 0.13, -0.5, () => drawDog(d, madeDog({ top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup'] }), 0, 0, 1)); mass(d, 'M34 30L22 42L19 28z', '#c79a62', 0.2);
  d.restore();
  board(d, g, 'left', 1.16, 398, 60, 142, '#1a1030', PINK, '골목', 40, false, on_);
  board(d, g, 'left', 2.25, 236, 74, 74, '#1a747c', '#04262c', '술', 52, true, on_);
  board(d, g, 'left', 2.95, 236, 70, 168, '#93262f', '#ffd9a0', '라면', 54, true, on_);
  board(d, g, 'left', 3.75, 300, 108, 78, '#a87a30', '#3a1808', '약국', 46, true, on_);
}

/** A cat that waves you in, in glass tubes, about 120 across. */
function waving(g: Ctx, dead = false): void {
  const tube = dead ? unlit : glow;
  tube(g, 'M-34 58C-50 30-42 4-30-6L-36-44L-14-28Q0-33 14-28L36-44L30-6C36 0 40 10 41 20', PINK, 5);
  tube(g, 'M-34 58H30', PINK, 5);
  tube(g, 'M30 58C42 42 46 20 58-4C64-18 50-30 42-18C34-4 32 14 24 30', '#ff8a3c', 5);
  tube(g, 'M-20-8Q-13-17-6-8M8-8Q15-17 22-8M-5 6Q-2 11 1 6Q4 11 7 6', '#8ff7ff', 3.6);
  tube(g, 'M-24 4L-50 0M-24 11L-49 14M26 4L44 1M26 11L40 13', '#8ff7ff', 2.6);
  tube(g, 'M-24 26Q0 38 22 26', '#ff4a4a', 5); tube(g, 'M0 34a6 6 0 1 1-.1 0', AMBER, 3.4);
}

function rightWall(d: Ctx, g: Ctx, sign: boolean, street: boolean): void {
  courses(d, 'right', 1, END, 0, TOP, 30, 0.17, (n) => mix('#77789c', '#5b5b82', n), '#2b2844');
  streaks(d, 'right', 300, 16);
  // The neon shop: its window, full of things that glow, under a striped blind.
  const [a, b] = [1.03, 1.74];
  d.fillStyle = '#2a2140'; d.fill(quad('right', a - 0.02, 96, b + 0.05, 352));
  if (street) {
  g.fillStyle = across(g, on('right', b, 0)[0], on('right', a, 0)[0], '#260a34', '#641a50', '#3a1244'); g.fill(quad('right', a, 112, b, 322));
  g.save(); g.clip(quad('right', a, 112, b, 322));
  for (const [z, h, s, what] of [[1.6, 236, 0.44, 'fish'], [1.42, 240, 0.5, 'bowl'], [1.25, 232, 0.6, 'heart'], [1.12, 236, 0.66, 'star']] as const) { const [x, y] = on('right', z, h); at(g, x, y, s, 0, () => glow(g, { fish: 'M-30 0C-16-22 14-20 26 0C14 20-16 22-30 0zM26 0L46-16V16zM-14-4h.1', bowl: 'M-32-4H32C30 22 14 28 0 28C-14 28-30 22-32-4zM-12-14C-18-24-6-28-12-40M6-14C0-24 12-28 6-40', heart: 'M0 26C-36 4-28-24-12-24C-4-24 0-16 0-12C0-16 4-24 12-24C28-24 36 4 0 26z', star: 'M0-28L8-9L28-8L12 5L18 25L0 13L-18 25L-12 5L-28-8L-8-9z' }[what], { fish: TEAL, bowl: '#ffab4a', heart: '#ff4a78', star: '#ffe06a' }[what], 6)); }
  // Little cats on the shelf, dark against it.
  g.globalCompositeOperation = 'destination-out'; g.fill(quad('right', a, 158, b, 166)); for (const [z, s] of [[1.66, 0.5], [1.5, 0.62], [1.36, 0.6], [1.18, 0.74], [1.07, 0.7]]) { const [x, y] = on('right', z, 164); at(g, x, y, s, 0, () => { g.fill(new Path2D('M-13 0C-18-16-12-24-10-28L-12-44L-4-38H4L12-44L10-28C12-24 18-16 13 0z')); }); }
  g.fill(quad('right', 1.33, 112, 1.35, 322)); g.restore();
  g.globalAlpha = 0.07; g.fillStyle = '#cfe6ff'; g.fill(quad('right', 1.5, 112, 1.62, 322)); g.fill(quad('right', 1.08, 112, 1.13, 322)); g.globalAlpha = 1;
  } else boarded(d, a, b);
  for (let i = 0; i < 9; i++) { if (!street && (i === 3 || i === 7)) continue; const z0 = a - 0.03 + (i * (b - a + 0.1)) / 9, z1 = z0 + (b - a + 0.1) / 9; const [x0, y0] = on('right', z0, 380), [x1, y1] = on('right', z1, 380); const p = new Path2D(`M${x0} ${y0}L${x1} ${y1}L${x1 - 24 / z1} ${y1 + 52 / z1}Q${(x0 + x1) / 2 - 24 / z0} ${(y0 + y1) / 2 + 68 / z0} ${x0 - 24 / z0} ${y0 + 52 / z0}z`); mass(d, p, mix(i % 2 ? '#efe4da' : '#b03a72', '#5d566c', street ? 0 : 0.5), 0.4); }
  // A back door with a bulb over it, and signs all the way down.
  d.fillStyle = '#7b3b38'; d.fill(quad('right', 2.02, 0, 2.42, 250)); d.fillStyle = 'rgba(18,8,24,.4)'; d.fill(quad('right', 2.08, 130, 2.36, 230)); { const [x, y] = on('right', 2.2, 276); halo(g, x, y, 26, '255,170,90'); ellipse(g, x, y, 3, 3, '#ffe9c0'); }
  board(d, g, 'right', 2.35, 330, 76, 200, '#1a1030', '#4ad8ff', '노래방', 46, false, street);
  board(d, g, 'right', 2.9, 250, 118, 62, '#a8a098', '#7a1730', '네온', 48, true, street);
  board(d, g, 'right', 3.6, 330, 76, 170, '#5f2080', '#f2c0ff', '만두', 50, true, street);
  // The shop's own sign.
  const [wx, wy] = on('right', 1.24, 520);
  if (!sign) {
    // Dead, and hanging by one corner.
    rod(d, `M${wx + 4} ${wy + 16}H${wx - 26}`, '#57506f', 4); rod(d, `M${wx + 4} ${wy + 122}L${wx - 12} ${wy + 130}`, '#57506f', 4);
    rod(d, `M${wx - 120} ${wy + 140}Q${wx - 126} ${wy + 176} ${wx - 112} ${wy + 190}`, '#15112c', 2);
    at(d, wx - 22, wy + 10, 1, -0.09, () => {
      mass(d, rr(-128, -10, 128, 146, 12), '#3a344c', 0.5);
      at(d, -66, 52, 0.84, 0, () => waving(d, true)); text(d, '네온냥', -64, 117, 25, '#6f6a86', { font: DISPLAY });
      for (let i = 0; i < 7; i++) { const x = -120 + noise(i + 910) * 112, y = -4 + noise(i + 920) * 40; d.fillStyle = down(d, y, y + 80, 'rgba(110,58,34,.55)', 'rgba(110,58,34,0)'); d.fillRect(x, y, 2 + noise(i) * 5, 80); }
      d.strokeStyle = 'rgba(210,215,245,.3)'; d.lineWidth = 1; d.stroke(new Path2D('M0 20L-22 34L-14 58L-40 66M-22 34L-46 28'));
    });
    return;
  }
  for (const y of [wy + 16, wy + 122]) rod(d, `M${wx + 4} ${y}H${wx - 26}`, '#57506f', 4);
  mass(d, rr(wx - 150, wy, 128, 146, 12), '#231b3c', 0.5);
  at(g, wx - 88, wy + 62, 0.84, 0, () => waving(g)); text(g, '네온냥', wx - 86, wy + 127, 25, '#7df5ea', { font: DISPLAY });
}

/** The shop before anybody looked after it: dark, nailed shut and to let. */
function boarded(d: Ctx, a: number, b: number): void {
  d.fillStyle = '#131026'; d.fill(quad('right', a, 112, b, 322));
  d.fillStyle = 'rgba(190,205,250,.1)'; d.fill(quad('right', 1.5, 112, 1.58, 322));
  for (const [h0, h1, c] of [[142, 128, '#8a6a54'], [196, 214, '#75584a'], [262, 250, '#93725a']] as const) {
    const p = new Path2D(); [on('right', a - 0.02, h0), on('right', b + 0.05, h1), on('right', b + 0.05, h1 + 34), on('right', a - 0.02, h0 + 32)].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath();
    mass(d, p, c, 0.4);
    d.save(); d.clip(p); for (let i = 0; i < 6; i++) { const [x0, y0] = on('right', a, h0 + 3 + i * 5.4), [x1, y1] = on('right', b, h1 + 3 + i * 5.6); rod(d, `M${x0} ${y0}L${x1} ${y1}`, i % 2 ? 'rgba(40,20,20,.34)' : 'rgba(255,230,200,.14)', 1); } d.restore();
    for (const [z, h] of [[a + 0.02, h0 + 16], [b, h1 + 17]]) { const [x, y] = on('right', z, h); ellipse(d, x, y, 1.6, 1.6, '#241a26'); }
  }
  const [x, y] = on('right', 1.3, 234);
  at(d, x, y, 1, 0.05, () => { d.transform(1, 0.34, 0, 1, 0, 0); mass(d, 'M-24-24H24V20L16 26H-24z', '#d9d0bc', 0.3); text(d, '임대', 0, 0, 24, '#8a2f38', { font: DISPLAY }); });
}
/** What the walls and the ground look like when nobody has cared for them. */
function neglect(d: Ctx, wear: number): void {
  const some = (n: number) => Math.round(n * wear);
  streaks(d, 'left', 900, some(26)); streaks(d, 'right', 940, some(24));
  // Bricks that have dropped out, and bare patches.
  for (let i = 0; i < some(30); i++) { const z = 1.03 + noise(i * 3 + 960) ** 2 * 2.4, h = Math.floor((80 + noise(i * 7 + 961) * 380) / 17) * 17; d.fillStyle = 'rgba(16,9,26,.8)'; d.fill(quad('left', z, h + 1, z + 0.1, h + 16)); }
  for (let i = 0; i < some(10); i++) { const z = 1.8 + noise(i + 980) * 2, h = 60 + noise(i + 985) * 360; d.fillStyle = 'rgba(24,18,42,.5)'; d.fill(quad('right', z, h, z + 0.12 + noise(i) * 0.16, h + 29)); }
  // Cracks running up the shop.
  d.strokeStyle = 'rgba(10,6,22,.75)'; d.lineJoin = 'round';
  for (let i = 0; i < some(6); i++) { let z = 1.05 + noise(i + 990) * 1.4, h = 20 + noise(i + 995) * 60; d.lineWidth = 1.8; d.beginPath(); for (let k = 0; k < 9; k++) { const [x, y] = on(i % 2 ? 'left' : 'right', z, h); if (k) d.lineTo(x, y); else d.moveTo(x, y); z += (noise(i * 9 + k + 996) - 0.5) * 0.14; h += 10 + noise(i + k) * 18; } d.stroke(); }
  // Somebody has been round with a spray can.
  if (wear > 0.6) {
    const [x, y] = on('right', 1.86, 150);
    at(d, x, y, 0.5, 0, () => { d.globalAlpha = 0.5; rod(d, 'M-40 10C-30-30-10-30-6 0C-4 20 10 20 14-6M20-24L34 14M34-24L18 14', '#5fa6a0', 6); d.globalAlpha = 1; });
  }
  // Weeds along the foot of the walls, and rubbish that has blown in.
  for (let i = 0; i < some(34); i++) {
    const side = i % 2 ? 'left' : 'right', [x, y] = on(side, 1.02 + noise(i + 1010) * 2.6, 0), s = 0.4 + noise(i + 1020) * 0.5;
    for (let k = -2; k < 3; k++) rod(d, `M${x} ${y + 3}Q${x + k * 3 * s} ${y - 9 * s} ${x + k * 7 * s} ${y - (22 - Math.abs(k) * 4) * s}`, k % 2 ? '#5d7a4e' : '#7c8a52', 1.8 * s);
  }
  for (let i = 0; i < some(40); i++) at(d, 210 + noise(i + 1040) * 690, 470 + noise(i + 1080) * 230, 0.6 + noise(i) * 0.7, noise(i + 1120) * 6, () => { d.fillStyle = ['#c9c1ae', '#8f7a5c', '#6f6a80', '#a8564a'][i % 4]; d.fillRect(-6, -2.5, 12, 5); d.fillStyle = 'rgba(20,12,30,.4)'; d.fillRect(-6, 1, 12, 1.5); });
}
/** Things that have been dumped here. */
function junk(d: Ctx, wear: number): void {
  const bag = (x: number, y: number, s: number, c: string) => { shadow(d, x, y, 40 * s, 8 * s, 0.7); at(d, x, y, s, 0, () => solid(d, 'M-32 0C-42-22-34-42-14-50L-6-62L0-54L8-63L14-50C34-40 40-20 32 0Q0 7-32 0z', c, { round: 24, bump: 3, grain: 0.09, gloss: 0.8, tight: 12, line: 0.8, tone: 0.1 })); };
  bag(434, 478, 0.6, '#3f3c58');
  if (wear > 0.6) { bag(456, 496, 0.72, '#4a4662'); bag(176, 640, 0.9, '#3a3752'); }
  // An old tyre and a pallet against the wall.
  at(d, 806, 486, 1, 0.14, () => { for (const y of [-64, -46, -28, -10]) mass(d, rr(-30, y, 58, 12, 2), y % 4 ? '#7d6250' : '#8d705a', 0.4); for (const x of [-26, 16]) mass(d, rr(x, -68, 9, 72, 2), '#66503f', 0.4); });
  if (wear > 0.6) { shadow(d, 772, 494, 34, 7, 0.7); at(d, 772, 480, 1, 0, () => { d.scale(1, 0.92); solid(d, oval(0, -8, 24, 24), '#36334a', { round: 10, bump: 0.6, grain: 0.3, line: 0.8 }); ellipse(d, 0, -8, 11, 11, '#141024'); }); }
}

function cables(d: Ctx): void {
  d.save(); d.lineCap = 'round';
  for (const [x0, y0, x1, y1, sag, w] of [[180, 40, 930, 14, 74, 2.4], [180, 62, 930, 40, 96, 2], [250, 110, 830, 84, 60, 1.6], [360, 170, 720, 150, 34, 1.3]]) { d.strokeStyle = '#15112c'; d.lineWidth = w; d.beginPath(); d.moveTo(x0, y0); d.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1); d.stroke(); }
  d.restore();
}

const PUDDLES = [[770, 606, 116, 24], [566, 684, 150, 21], [268, 668, 92, 17], [602, 446, 44, 6], [552, 404, 28, 3.4], [1050, 646, 130, 22]];
const puddle = (x: number, y: number, rx: number, ry: number): Path2D => {
  const n = 16, p = new Path2D();
  const pt = (i: number) => { const a = (i / n) * Math.PI * 2, r = 0.68 + noise((i % n) * 3 + Math.floor(x)) * 0.5; return [x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]; };
  for (let i = 0; i <= n; i++) { const [ax, ay] = pt(i), [bx, by] = pt(i + 1); if (!i) p.moveTo((ax + bx) / 2, (ay + by) / 2); else p.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }
  p.closePath(); return p;
};

function ground(d: Ctx): void {
  d.fillStyle = down(d, 360, H, '#5d5a78', '#6c6885', '#535068'); d.fillRect(0, 340, W, H - 340);
  texture(d, 0, 340, W, H - 340, 0.34, 0.6); d.save(); d.scale(1, 0.4); texture(d, 0, 850, W, 1800, 0.26, 3.2); d.restore();
  // Old repairs and cracks, running off into the distance.
  d.save(); d.beginPath(); d.rect(0, 372, W, H); d.clip();
  for (const [x0, x1, y0, y1, c] of [[330, 470, 560, 720, 'rgba(26,20,48,.3)'], [690, 960, 470, 540, 'rgba(210,206,230,.1)']] as const) { const f = (x: number, y: number) => EYE.x + (x - EYE.x) * ((y - EYE.y) / (640 - EYE.y)); d.fillStyle = c; d.beginPath(); d.moveTo(f(x0, y0), y0); d.lineTo(f(x1, y0), y0); d.lineTo(f(x1, y1), y1); d.lineTo(f(x0, y1), y1); d.fill(); }
  d.strokeStyle = 'rgba(12,8,28,.6)'; d.lineJoin = 'round';
  for (let i = 0; i < 9; i++) { let x = 120 + noise(i + 500) * 900, y = 470 + noise(i + 520) * 220; d.lineWidth = 0.8 + noise(i) * 1.2; d.beginPath(); d.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (noise(i * 9 + k) - 0.42) * 46; y += (noise(i * 11 + k + 40) - 0.5) * 20; d.lineTo(x, y); } d.stroke(); }
  // The gutters.
  for (const side of ['left', 'right'] as const) { const p = new Path2D(); const o = side === 'left' ? 1 : -1; const pts = [on(side, 1, 0), on(side, END, 0), [on(side, END, 0)[0] + o * 5, on(side, END, 0)[1]], [on(side, 1, 0)[0] + o * 30, NEAR.foot]]; pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); d.fillStyle = 'rgba(14,9,34,.62)'; d.fill(p); }
  // A manhole.
  at(d, 448, 604, 0.94, 0, () => { d.scale(1, 0.26); ellipse(d, 0, 0, 60, 60, '#3d3950'); ellipse(d, 0, -3, 53, 53, '#69657e'); d.strokeStyle = 'rgba(20,14,38,.75)'; d.lineWidth = 4; for (const r of [40, 24]) { d.beginPath(); d.arc(0, -3, r, 0, 7); d.stroke(); } for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; d.beginPath(); d.moveTo(Math.cos(a) * 25, Math.sin(a) * 25); d.lineTo(Math.cos(a) * 50, Math.sin(a) * 50 - 3); d.stroke(); } });
  for (const [x, y, rx, ry] of PUDDLES) { d.fillStyle = 'rgba(16,12,38,.72)'; d.fill(puddle(x, y, rx, ry)); }
  for (let i = 0; i < 26; i++) { const x = 220 + noise(i + 700) * 660, y = 480 + noise(i + 730) * 220; at(d, x, y, 0.4 + noise(i) * 0.4, noise(i + 60) * 6, () => { d.fillStyle = ['#b98a4c', '#8f4a3c', '#d8d2c6'][i % 3]; d.fillRect(-5, -2, 10, 4); }); }
  d.restore();
}

/** A clay crock for kimchi, with its foot at 0, 0. */
const crock = (d: Ctx, color: string): void => {
  solid(d, 'M-20 0C-38-14-40-44-24-60H24C40-44 38-14 20 0Q0 5-20 0z', color, { round: 30, tall: 0.9, gloss: 0.8, tight: 30, line: 0.8, tone: 0.12, bump: 0.3, inside: (c) => { c.strokeStyle = mix(color, '#1c0f2b', 0.42); c.lineWidth = 2; c.stroke(new Path2D('M-40-40Q0-32 40-40M-40-33Q0-25 40-33')); } });
  solid(d, rr(-28, -67, 56, 11, 5), mix(color, '#1c0f2b', 0.16), { round: 5, gloss: 0.6, line: 0.8 }); solid(d, 'M-22-66Q0-82 22-66z', color, { round: 9, gloss: 0.8, line: 0.8 });
};

function crocks(d: Ctx): void { at(d, 842, 520, 0.8, 0, () => crock(d, '#b0644a')); at(d, 884, 536, 1.02, 0, () => crock(d, '#8a4a44')); }
/** Everything stands on something. */
function shadows(d: Ctx): void {
  for (const [x, y, rx, ry, a] of [[300, 536, 138, 24, 0.95], [446, 433, 40, 6, 0.75], [660, 474, 34, 6, 0.8], [100, 606, 190, 28, 0.9], [126, 606, 96, 14, 0.9], [1030, 578, 110, 14, 0.9], [866, 534, 74, 14, 0.9]]) shadow(d, x, y, rx, ry, a);
}

function props(d: Ctx): void {
  // The restaurant's bins, against the wall behind the stall.
  bin(d);
  // Bags and boxes that would not fit.
  for (const [x, y, s, c] of [[404, 500, 0.8, '#4a4668'], [206, 548, 1, '#403c5e']] as const) at(d, x, y, s, 0, () => { solid(d, 'M-32 0C-42-22-34-42-14-50L-6-62L0-54L8-63L14-50C34-40 40-20 32 0Q0 7-32 0z', c, { round: 24, bump: 3, grain: 0.09, gloss: 0.9, tight: 12, line: 0.8, tone: 0.1, carve: (k) => { k.lineWidth = 2.4; k.stroke(new Path2D('M-2-48L-18-14M2-48L10-10M4-48L24-24M-6-47L-28-28')); } }); });
  // Spring onions growing in a box, as every alley has.
  const [ox, oy] = [446, 432];
  for (let i = 0; i < 18; i++) at(d, ox - 26 + i * 3, oy - 17, 0.62, (noise(i + 7) - 0.5) * 0.7, () => mass(d, `M-3 4Q-5-${20 + noise(i) * 16} 1-${34 + noise(i + 3) * 20}Q5-20 3 4z`, i % 2 ? '#4fb06c' : '#8fdc94', 0.2));
  mass(d, `M${ox - 32} ${oy - 20}H${ox + 32}L${ox + 28} ${oy}H${ox - 28}z`, '#dfe4f2', 0.4);
}

function bin(d: Ctx): void {
  const green = '#4f9478';
  // The open lid, leaning on the wall.
  mass(d, 'M214 404L300 398L304 338L226 342z', mix(green, '#16102c', 0.25), 0.7);
  // What is in it.
  at(d, 246, 418, 0.8, -0.1, () => solid(d, 'M-32 0C-42-22-34-42-14-50L-6-60L8-60L14-50C34-40 40-20 32 0z', '#47435f', { round: 22, bump: 3, grain: 0.1, gloss: 0.9, tight: 12, line: 0.8 }));
  mass(d, 'M268 412L276 378L300 384L298 412z', '#c89a62', 0.4);
  solid(d, 'M202 412H384L374 526Q372 532 366 532H222Q215 532 214 526z', green, { round: 9, tall: 0.6, bump: 0.7, grain: 0.05, tone: 0.32, gloss: 0.25, line: 1, inside: (c) => {
    for (const x of [236, 280, 324, 360]) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x - 6, 430, 3, 88); c.fillStyle = 'rgba(8,20,24,.34)'; c.fillRect(x - 3, 430, 6, 88); }
    // Rust and dribbles.
    for (let i = 0; i < 26; i++) { const x = 206 + noise(i + 810) * 172, y = 414 + noise(i + 830) * 80, l = 14 + noise(i + 850) * 60; c.fillStyle = down(c, y, y + l, i % 3 ? 'rgba(120,56,28,.6)' : 'rgba(20,18,30,.5)', 'rgba(60,30,20,0)'); c.fillRect(x, y, 1.6 + noise(i) * 4, l); }
    c.fillStyle = down(c, 498, 532, 'rgba(24,16,26,0)', 'rgba(24,16,26,.75)'); c.fillRect(200, 498, 190, 36);
  } });
  solid(d, rr(196, 402, 194, 16, 4), mix(green, '#ffffff', 0.12), { round: 5, tone: 0.2, bump: 0.4, line: 1, gloss: 0.4 });
  // The closed half of the lid.
  solid(d, 'M298 404L304 388H378L388 404z', mix(green, '#16102c', 0.1), { round: 5, tone: 0.2, line: 1, gloss: 0.4 });
  for (const x of [194, 384]) solid(d, rr(x, 440, 12, 26, 3), '#6f6c80', { round: 4, line: 0.8 });
  mass(d, rr(290, 452, 46, 34, 2), '#e8c23f', 0.3); d.fillStyle = '#2a1c14'; text(d, '음식물', 313, 463, 12, '#2a1c14', { font: DISPLAY }); d.fillStyle = 'rgba(42,28,20,.8)'; for (const y of [472, 478]) d.fillRect(296, y, 34, 2.4);
  for (const x of [232, 356]) { ellipse(d, x, 535, 8, 8, '#1e1a30'); ellipse(d, x, 535, 3.4, 3.4, '#8a879c'); }
}

function lampPole(d: Ctx, g: Ctx): void {
  d.fillStyle = across(d, 648, 660, '#2a2742', '#8f8ba8', '#4a4664', '#1c1832'); d.fillRect(649, 70, 10, 402);
  solid(d, 'M643 474L647 430H661L665 474z', '#6a6682', { round: 6, line: 0.8, gloss: 0.4 });
  rod(d, 'M654 78C654 44 620 38 586 48', '#6a6682', 6.5); rod(d, 'M653 76C652 48 622 42 588 50', '#a6a2be', 1.8);
  for (const y of [150, 300]) { d.fillStyle = '#7d7996'; d.fillRect(646, y, 16, 7); }
  // Bills stuck to it, and a box of wires.
  mass(d, rr(645, 330, 19, 26, 1), '#e9ddc6', 0.2); mass(d, rr(646, 362, 17, 20, 1), '#e2a0b4', 0.2); mass(d, rr(660, 176, 26, 40, 3), '#8a879f', 0.4);
  mass(d, 'M560 60L574 42H598L612 60z', '#3b3756', 0.4);
  g.fillStyle = down(g, 58, 84, '#ffe9bd', '#f0b566'); g.fill(new Path2D('M563 60H609L600 80Q586 87 572 80z'));
  halo(g, 586, 72, 40, '190,130,70');
}

function stall(d: Ctx, g: Ctx): void {
  // The back of the restaurant over it, with its tiled eaves and the vent of the kitchen.
  d.fillStyle = '#8f7f92'; d.fillRect(0, 0, NEAR.left + 1, 170); texture(d, 0, 0, NEAR.left, 170, 0.5, 1.6);
  for (let i = 0; i < 7; i++) { const x = noise(i + 640) * 180; d.fillStyle = down(d, 20, 130, 'rgba(24,14,36,.4)', 'rgba(24,14,36,0)'); d.fillRect(x, 12, 4 + noise(i + 650) * 14, 60 + noise(i + 660) * 60); }
  mass(d, rr(34, 22, 84, 62, 3), '#b9bccb', 0.6); for (let i = 0; i < 6; i++) { d.fillStyle = 'rgba(20,14,38,.62)'; d.fillRect(42, 30 + i * 8.4, 68, 4.4); }
  for (let x = -8; x < 214; x += 21) mass(d, `M${x} 104H${x + 21}V130Q${x + 10.5} 140 ${x} 130z`, '#56639c', 0.4);
  for (let x = -8; x < 214; x += 21) { mass(d, rr(x - 5.5, 100, 11, 30, 4), '#7f8ec6', 0.35); mass(d, oval(x, 133, 7, 7), '#8f9dd4', 0.3); ellipse(d, x, 133, 2.6, 2.6, '#454f86'); }
  mass(d, rr(-10, 94, 226, 10, 4), '#6b79b2', 0.4);
  // Planks, worn and weathered.
  for (let i = 0; i < 5; i++) {
    const x = -22 + i * 43, c = mix('#c07a44', '#97603c', noise(i + 4));
    mass(d, rr(x, 150, 42.4, 452, 2), c, 0.6, () => {
      for (let k = 0; k < 16; k++) { const gx = x + 2 + noise(i * 19 + k) * 40; rod(d, `M${gx} 140C${gx + 6} 290 ${gx - 6} 430 ${gx + 2} 610`, k % 2 ? 'rgba(54,22,20,.34)' : 'rgba(255,220,170,.17)', 0.6 + noise(k + i) * 1.5); }
      for (const y of [402 + i * 24, 520 - i * 30]) { d.strokeStyle = 'rgba(46,18,16,.6)'; for (const r of [2, 4, 7]) { d.lineWidth = 1.2; d.beginPath(); d.ellipse(x + 20, y, r * 0.62, r, 0, 0, 7); d.stroke(); } }
      d.fillStyle = down(d, 520, 602, 'rgba(20,12,30,0)', 'rgba(20,12,30,.65)'); d.fillRect(x, 520, 44, 84);
    });
    d.fillStyle = 'rgba(16,8,20,.7)'; d.fillRect(x + 42, 150, 1.8, 452);
  }
  // The hatch, and what can be seen through it.
  mass(d, rr(8, 232, 140, 132, 4), '#5a2f2a', 0.6);
  g.fillStyle = down(g, 244, 352, '#c98a3e', '#97541e'); g.fillRect(19, 243, 118, 110);
  g.fillStyle = 'rgba(70,24,10,.6)'; g.fillRect(19, 243, 118, 8);
  const cut = (p: Path2D | string) => { g.save(); g.globalCompositeOperation = 'destination-out'; g.fill(typeof p === 'string' ? new Path2D(p) : p); g.restore(); };
  const sit = (p: Path2D | string, c: string) => { cut(p); mass(d, p, c, 0.45); };
  sit('M19 260H137V263H19z', '#6a3a24');
  for (const [x, h] of [[96, 24], [112, 30], [126, 20]]) { sit(rr(x - 1.4, 262, 2.8, h, 1), '#b9bdd4'); sit(oval(x, 264 + h, 6, 5), '#c9cde0'); }
  sit(rr(16, 322, 124, 9, 2), '#8a5232');
  for (const [x, c] of [[38, '#e0452f'], [62, '#f3c73a'], [86, '#6bb84e']] as const) { sit(`M${x - 9} 322V292Q${x - 9} 285 ${x - 4} 283L${x - 1.5} 268H${x + 1.5}L${x + 4} 283Q${x + 9} 285 ${x + 9} 292V322z`, c); g.fillStyle = 'rgba(255,240,210,.34)'; g.fillRect(x - 6, 292, 2, 24); }
  sit(rr(104, 298, 24, 24, 3), '#fff3dc');
  mass(d, rr(2, 358, 152, 12, 3), '#8a4a2c', 0.5);
  // The awning.
  for (let i = 0; i < 6; i++) mass(d, `M${-34 + i * 43} 160H${9 + i * 43}V199a21.5 20 0 0 1-43 0z`, i % 2 ? '#f2e4d2' : '#d8437f', 0.8, () => { d.fillStyle = down(d, 160, 206, 'rgba(30,6,40,.55)', 'rgba(30,6,40,0)'); d.fillRect(-40, 160, 280, 46); });
  mass(d, rr(-34, 146, 262, 20, 5), '#b32a66', 0.7);
  // A bulb under it.
  rod(d, 'M176 196V214', '#1c1730', 2); halo(g, 176, 222, 26, '170,100,40'); ellipse(g, 176, 222, 5, 6, '#ffe2ae');
  // A crate of cabbages and a sack of flour.
  for (const [i, x, y, s] of [[0, 92, 516, 1], [1, 158, 518, 0.98], [2, 126, 503, 1.08]]) at(d, x, y, s, 0, () => {
    solid(d, fluffy(0, 0, 24, 20, 9, 5), '#8fc95c', { round: 18, bump: 1.8, grain: 0.22, tone: 0.26, line: 0.8, gloss: 0.3, seed: 5 + i, reach: 40, carve: (k) => { k.lineWidth = 2; k.stroke(new Path2D('M-4 20Q-2-4 2-18M-3 4Q-14-2-19-9M-1-4Q10-8 17-13M-3 11Q9 6 19 3')); } });
    solid(d, fluffy(-1, 3, 14, 12, 7, 4), '#d3eda0', { round: 11, bump: 1.2, tone: 0.2, line: 0.6, gloss: 0.3, reach: 30, carve: (k) => { k.lineWidth = 1.8; k.stroke(new Path2D('M-1 14V-6M-1 4L-9-3M-1 2L7-4')); } });
  });
  mass(d, 'M64 524H190L184 602H70z', '#6a3a24', 0.6);
  for (const y of [528, 554, 580]) mass(d, rr(60, y, 134, 21, 2), mix('#d59a58', '#a87044', noise(y)), 0.5, () => { for (let k = 0; k < 9; k++) rod(d, `M58 ${y + 1 + k * 2.4}Q126 ${y - 1 + k * 3} 198 ${y + 2 + k * 2.4}`, k % 2 ? 'rgba(90,44,20,.36)' : 'rgba(255,226,170,.2)', 0.9); });
  for (const x of [72, 172]) { mass(d, rr(x - 3, 526, 16, 76, 2), '#c08a54', 0.45); for (const y of [538, 564, 590]) ellipse(d, x + 5, y, 1.8, 1.8, '#3a1c18'); }
  at(d, 22, 618, 1, 0, () => { solid(d, 'M-44 0C-52-26-46-58-34-70Q-40-82-24-80Q0-86 24-80Q40-82 34-70C46-58 52-26 44 0Q0 6-44 0z', '#e6d6b8', { round: 26, bump: 1.8, grain: 0.09, tone: 0.24, line: 0.8, gloss: 0.06, carve: (k) => { k.lineWidth = 3; k.stroke(new Path2D('M-34-70Q0-60 34-70M-28-66L-36-44M22-66L30-42M4-64L6-52')); } }); ellipse(d, 4, -32, 19, 16, '#b8385a'); text(d, '밀', 4, -31, 20, CREAM, { font: DISPLAY }); });
}

/** Beyond the shop: a shutter and a drinks machine. Only the night the first cat is found shows this much. */
function frontRight(d: Ctx, g: Ctx): void {
  d.fillStyle = '#4c4a70'; d.fillRect(NEAR.right, 0, W - NEAR.right, NEAR.foot);
  for (let y = 0; y < NEAR.foot; y += 11) { d.fillStyle = down(d, y, y + 11, '#8a88a8', '#57557a'); d.fillRect(NEAR.right + 14, y, W, 10); }
  mass(d, rr(956, 300, 140, 276, 6), '#c9405a', 0.9); g.fillStyle = down(g, 312, 430, '#3c6472', '#264a5c'); g.fillRect(968, 314, 116, 118);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { g.fillStyle = ['#d8483f', '#e0a83a', '#4fae74', '#4a78c8', '#c85a9a'][(i + r * 2) % 5]; g.fill(rr(973 + i * 18.6, 322 + r * 37, 12, 26, 3)); }
  g.fillStyle = 'rgba(200,170,130,.7)'; g.fillRect(968, 440, 116, 4); mass(d, rr(976, 520, 100, 30, 4), '#2c1c30', 0.4);
}

// Light

/** How much light there is everywhere. Whatever is painted by day is dimmed by this. */
function lights(s: Ctx, sign: boolean, street: boolean): void {
  // Where there is no neon, the lamp and the moon have to do.
  s.fillStyle = sign && street ? '#2c2a5a' : '#34345c'; s.fillRect(0, 0, W, H);
  // The sky and the far end keep their own.
  s.fillStyle = '#a8a2d8'; s.fill(new Path2D(`M${on('left', 1, TOP).join(' ')}L${on('left', END, TOP).join(' ')}L${on('left', END, 0).join(' ')}L${on('right', END, 0).join(' ')}L${on('right', END, TOP).join(' ')}L${on('right', 1, TOP).join(' ')}z`));
  s.globalCompositeOperation = 'lighter';
  const pool = (x: number, y: number, rx: number, ry: number, color: string, a: number) => at(s, x, y, 1, 0, () => { s.scale(1, ry / rx); const g = s.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(0.35, `rgba(${color},${a * 0.62})`); g.addColorStop(0.7, `rgba(${color},${a * 0.16})`); g.addColorStop(1, `rgba(${color},0)`); s.fillStyle = g; s.fillRect(-rx, -rx, rx * 2, rx * 2); });
  // The lamp: on the ground under it, and on the walls beside it.
  pool(566, 572, 470, 176, '255,212,156', 1); pool(586, 90, 250, 210, '255,200,140', 0.5); pool(610, 380, 260, 210, '255,206,150', 0.36);
  // The hatch and the bulb.
  pool(70, 60, 200, 120, '110,100,190', 0.34); pool(120, 330, 230, 230, '255,170,92', 0.7); pool(190, 600, 270, 120, '255,164,86', 0.6); pool(182, 224, 130, 120, '255,176,96', 0.6);
  pool(1026, 380, 220, 240, '120,190,220', 0.6);
  if (!sign && !street) pool(566, 540, 420, 200, '236,206,170', 0.22);
  // Cold light from the moon on whichever walls have none of their own.
  if (!street) { pool(300, 250, 230, 260, '120,136,196', 0.42); pool(860, 380, 200, 210, '120,136,196', 0.46); pool(480, 300, 130, 130, '120,136,196', 0.34); pool(690, 300, 90, 140, '120,136,196', 0.3); }
  if (!sign) pool(764, 170, 190, 170, '138,152,210', 0.72);
  // The neon.
  if (sign) { pool(770, 160, 270, 230, '255,64,150', 0.85); pool(800, 520, 240, 100, '236,70,170', street ? 0.3 : 0.4); }
  pool(690, 400, 70, 70, '255,170,100', 0.4);
  if (!street) return;
  pool(836, 330, 210, 190, '236,60,160', 0.66); pool(800, 520, 240, 100, '236,70,170', 0.3); pool(900, 480, 140, 130, '70,190,230', 0.3);
  pool(280, 180, 170, 190, '255,60,140', 0.72); pool(312, 430, 170, 100, '255,80,140', 0.3);
  pool(420, 260, 110, 110, '50,190,200', 0.6); pool(478, 276, 90, 120, '230,70,70', 0.45); pool(690, 262, 90, 120, '70,180,255', 0.55); pool(586, 380, 130, 70, '220,90,170', 0.5);
  pool(318, 262, 110, 110, '255,176,90', 0.5);
}

/** The lights again, in the wet ground: long and smeared, and sharp only where water stands. */
function reflections(ctx: Ctx, day: HTMLCanvasElement, lit: HTMLCanvasElement, near: HTMLCanvasElement, k: number): void {
  const flip = (from: HTMLCanvasElement, mask: (m: Ctx) => void, how: GlobalCompositeOperation, a: number) => {
    const [c, x] = sheet(k), q = from.height / H;
    x.imageSmoothingQuality = 'high';
    x.save(); x.translate(0, 372); x.scale(1, -1); x.drawImage(from, 0, 40 * q, from.width, 332 * q, 0, -348, W, 348); x.restore();
    x.globalCompositeOperation = 'destination-in'; mask(x);
    x.globalCompositeOperation = 'destination-out'; x.drawImage(near, 0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = how; ctx.globalAlpha = a; ctx.drawImage(c, 0, 0, W, H); ctx.restore();
  };
  // Stretched up and down much more than sideways.
  const thin = document.createElement('canvas'); thin.width = 200; thin.height = 16; const t = thin.getContext('2d')!; t.imageSmoothingQuality = 'high'; t.drawImage(soften(lit, 0.16), 0, 0, 200, 16);
  flip(thin, (m) => { m.fillStyle = down(m, 372, H, 'rgba(0,0,0,.25)', 'rgba(0,0,0,1)', 'rgba(0,0,0,.7)'); m.fillRect(0, 372, W, H - 372); }, 'screen', 0.75);
  flip(soften(day, 0.4), (m) => { const all = new Path2D(); for (const [x, y, rx, ry] of PUDDLES) all.addPath(puddle(x, y, rx, ry)); m.fill(all); }, 'source-over', 0.82);
  ctx.save(); ctx.strokeStyle = 'rgba(205,190,255,.2)'; ctx.lineWidth = 1; for (const [x, y, rx, ry] of PUDDLES) ctx.stroke(puddle(x, y, rx, ry));
  // Glints on the grit.
  for (let i = 0; i < 240; i++) { const x = 180 + noise(i * 3 + 9) * 740, y = 440 + noise(i * 5 + 77) * 270, near = Math.max(0, 1 - Math.hypot((x - 566) / 420, (y - 580) / 170)); if (near > 0.05) ellipse(ctx, x, y, 0.5 + noise(i) * 1.1, 0.4 + noise(i) * 0.5, `rgba(255,232,196,${near * 0.55 * noise(i + 11)})`); }
  ctx.restore();
}

function haze(ctx: Ctx, street: boolean): void {
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  // The lamp lights up the damp air under it.
  const [air, x] = sheet(0.12);
  const cone = x.createRadialGradient(586, 74, 8, 586, 74, 560);
  cone.addColorStop(0, 'rgba(255,214,150,.3)'); cone.addColorStop(0.35, 'rgba(255,200,140,.13)'); cone.addColorStop(1, 'rgba(255,190,140,0)');
  x.fillStyle = cone;
  for (const spread of [1, 0.8, 0.6, 0.4]) { x.globalAlpha = 0.5; x.beginPath(); x.moveTo(566, 80); x.lineTo(606, 80); x.lineTo(586 + 340 * spread, 640); x.lineTo(586 - 360 * spread, 640); x.fill(); }
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(soften(air, 0.05), 0, 0, W, H);
  const far = ctx.createRadialGradient(586, 330, 10, 586, 330, 210); far.addColorStop(0, street ? 'rgba(150,80,160,.3)' : 'rgba(92,92,150,.24)'); far.addColorStop(1, 'rgba(90,60,160,0)'); ctx.fillStyle = far; ctx.fillRect(350, 120, 480, 330);
  ctx.restore();
  const dim = ctx.createRadialGradient(560, 430, 300, 560, 430, 800);
  dim.addColorStop(0, 'rgba(6,4,22,0)'); dim.addColorStop(1, 'rgba(6,4,22,.7)');
  ctx.fillStyle = dim; ctx.fillRect(0, 0, W, H);
}
/** What moves in it: steam from the drain, and signs that hum. */
export function drawAir(ctx: Ctx, t: number, { sign, street }: Power = ALL_ON): void {
  // With nobody looking after it, even the lamp gives out for a moment now and then.
  if (!sign && !street && ((t % 7.3 > 6 && t % 7.3 < 6.07) || (t % 7.3 > 6.16 && t % 7.3 < 6.2))) { ctx.fillStyle = 'rgba(8,6,28,.3)'; ctx.fillRect(0, 0, W, H); }
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  const puff = (x: number, y: number, r: number, color: string, a: number) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${color},${a})`); g.addColorStop(1, `rgba(${color},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
  for (let i = 0; i < 6; i++) { const k = (t * 0.11 + i / 6) % 1; puff(448 + Math.sin(t * 0.5 + i * 2.4) * 10 + k * 34, 596 - k * 150, 20 + k * 46, '196,176,214', 0.16 * Math.sin(k * Math.PI)); }
  for (let i = 0; i < 4; i++) { const k = (t * 0.09 + i / 4) % 1; puff(118 + k * 70, 60 - k * 46, 16 + k * 40, '176,160,196', 0.13 * Math.sin(k * Math.PI)); }
  // The cat on the sign breathes, and the pink one next door has a loose wire.
  if (sign) puff(764, 160, 150, '255,80,160', 0.09 + Math.sin(t * 1.9) * 0.05);
  if (street && t % 5.3 > 0.09 && !(t % 5.3 > 0.2 && t % 5.3 < 0.27)) puff(280, 122, 84, '255,70,150', 0.16);
  ctx.restore();
}
/** What it is lit by, for whatever stands in it: 0 is dark and 1 is right under the lamp. */
export const lampAt = (x: number, y: number): number => Math.max(0, 1 - Math.hypot((x - 566) / 470, (y - 590) / 210));
