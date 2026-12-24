import { BALANCE } from '../data/balance';
import { extraItem } from '../data/extras';
import type { Extra } from '../logic/extras';
import { COLS, FRONT_ROWS } from '../logic/grid';
import { at, form, oval, rod, rr, shine, stamp } from './art';
import { box, clamp, CREAM, ellipse, INK, mix, noise, PINK, TEAL, text } from './draw';
import type { Ctx, Rect } from './draw';

const GLASS = '#cfe4fb';
const PAN = '#3b3f58';
const ICE = '#e4f5ff';

/** A cup with a domed lid and a straw, holding one of the drinks. */
function cup(ctx: Ctx, color: string, straw: string, inside: () => void): void {
  rod(ctx, 'M4-12L9-25H13', straw, 3, INK);
  form(ctx, 'M-13-9H13L10 21Q9.5 24 6 24H-6Q-9.5 24-10 21z', GLASS, { inside: () => {
    ctx.fillStyle = color; ctx.fill(new Path2D('M-14-4Q-7-6 0-4.4T14-4.6V26H-14z'));
    rod(ctx, 'M-13-4Q-7-6 0-4.4T13-4.6', mix(color, '#ffffff', 0.5), 1.4);
    inside();
  } });
  form(ctx, 'M-15-8V-11.5H15V-8z', CREAM, { line: 1.5 });
  shine(ctx, 'M-9.5-3L-7.5 17', 2.4, 0.6);
}
const cubes = (ctx: Ctx, spots: readonly (readonly [number, number, number])[]): void => { for (const [x, y, t] of spots) at(ctx, x, y, 1, t, () => form(ctx, rr(-3.6, -3.6, 7.2, 7.2, 1.8), ICE, { line: 1, shade: 0.3 })); };

/** A paper tray, seen from the front, with food heaped in it. */
function boat(ctx: Ctx, color: string, food: () => void): void {
  food();
  form(ctx, 'M-22 5H22L17 21Q16 23 13 23H-13Q-16 23-17 21z', color);
  rod(ctx, 'M-18 11H18', mix(color, '#ffffff', 0.45), 2.2);
  shine(ctx, 'M-17 8L-14 18', 1.8, 0.5);
}

const ART: Record<string, (ctx: Ctx, color: string) => void> = {
  banana_milk: (ctx, c) => cup(ctx, c, '#2fc9bd', () => at(ctx, 1, 11, 0.62, -0.3, () => { form(ctx, 'M-12-6C-8 6 6 9 13 0C14-2 12-3 10-2C4 3-5 1-8-8C-9-10-13-9-12-6z', '#ffd23f'); })),
  yuzu_ade: (ctx, c) => cup(ctx, c, PINK, () => { cubes(ctx, [[-5, 1, 0.3], [5, 3, -0.4]]); form(ctx, oval(0, 12, 6.5), '#ffe08a', { line: 1.3 }); for (let i = 0; i < 6; i++) at(ctx, 0, 12, 1, i * 1.047, () => rod(ctx, 'M0-1V-5', '#f5a41f', 1)); }),
  strawberry_milk: (ctx, c) => cup(ctx, c, '#5b46c9', () => { form(ctx, 'M0 18C-7 13-7 6 0 6C7 6 7 13 0 18z', '#e8384f', { line: 1.3 }); form(ctx, 'M-4 6L0 3L4 6L0 8z', '#4fa84a', { line: 1 }); }),
  barley_tea: (ctx, c) => cup(ctx, c, '#ffc24b', () => cubes(ctx, [[-5, 0, 0.3], [4, 2, -0.4], [-1, 9, 0.8]])),
  tteokbokki: (ctx, c) => boat(ctx, '#f4f0ff', () => {
    form(ctx, 'M-20 8C-20-6-8-13 0-13C8-13 20-6 20 8z', c);
    for (const [x, y, t] of [[-10, -4, 0.5], [2, -9, -0.3], [11, -2, 0.7], [-2, 2, -0.5]] as const) at(ctx, x, y, 1, t, () => { form(ctx, rr(-8, -3.4, 16, 6.8, 3.4), mix(c, '#ffd9b0', 0.32), { line: 1.4 }); shine(ctx, 'M-5-1.4H3', 1.4, 0.6); });
    for (const [x, y] of [[-5, -8], [7, -6], [-13, 2], [6, 1]]) form(ctx, rr(x, y, 4, 2.2, 1), '#4faa4a', { line: 0.8 });
  }),
  corn_cheese: (ctx, c) => { form(ctx, oval(0, 8, 24, 14), PAN); rod(ctx, 'M-24 6H-29M24 6H29', PAN, 5, INK); form(ctx, oval(0, 4, 20, 11), '#fff0b8', { warm: true, inside: () => { for (let i = 0; i < 46; i++) form(ctx, oval(-18 + noise(i * 3) * 36, -5 + noise(i * 3 + 1) * 19, 2.6, 2), mix(c, '#f0a01e', noise(i) * 0.5), { line: 0.8, unit: 0.1 }); } }); rod(ctx, 'M-9 2Q-3-3 3 2T13 1', '#fffbe6', 2.6); },
  butter_fries: (ctx, c) => boat(ctx, '#ff6f9f', () => { for (let i = 0; i < 9; i++) at(ctx, -16 + i * 4, 8, 1, (i - 4) * 0.075, () => { form(ctx, rr(-2.4, -24 - noise(i * 5) * 7, 4.8, 28, 1.2), mix(c, '#fff0b8', noise(i) * 0.4), { line: 1.3, warm: true }); }); }),
  spicy_chicken: (ctx, c) => boat(ctx, '#ffd257', () => { for (const [x, y, r] of [[-11, 0, 9], [11, 0, 9], [0, -7, 10], [-1, 4, 9]] as const) form(ctx, oval(x, y, r, r * 0.85), mix(c, '#e8702a', 0.35), { warm: true, inside: () => { for (let i = 0; i < 9; i++) form(ctx, oval(x - r + noise(i * 3) * r * 2, y - r + noise(i * 3 + 1) * r * 2, 1.4, 1), mix(c, '#ffb060', 0.6), { line: 0 }); } }); for (const [x, y] of [[-6, -9], [8, -3], [-12, 0]]) form(ctx, oval(x, y, 1.6, 1), '#fff0c8', { line: 0.7 }); }),
};

export const paintExtra = (ctx: Ctx, id: string): void => { ctx.save(); ART[id](ctx, extraItem(id).color); ctx.restore(); };

// The big versions, being made

/** The glass on the counter: its middle, the inside floor and rim, and half its width at each. */
export const CUP = { x: 505, floor: 548, rim: 296, low: 68, high: 92 };
export const cupY = (fill: number): number => CUP.floor - fill * (CUP.floor - CUP.rim);
/** Half the width of the glass at a height. */
export const halfAt = (y: number): number => CUP.low + ((CUP.floor - y) / (CUP.floor - CUP.rim)) * (CUP.high - CUP.low);

/** Bits shaken over a surface, thicker where more has landed. */
function sprinkles(ctx: Ctx, e: Extra, spot: (u: number, v: number) => [number, number], size: number): void {
  const { color } = extraItem(e.id).top;
  for (let r = 0; r < FRONT_ROWS; r++) for (let c = 0; c < COLS; c++) {
    const n = Math.min(9, Math.round(e.top[r * COLS + c] * 5));
    for (let i = 0; i < n; i++) {
      const k = (r * COLS + c) * 11 + i;
      const [x, y] = spot((c + noise(k)) / COLS, (r + noise(k + 500)) / FRONT_ROWS);
      ellipse(ctx, x, y, size + 1, size * 0.7 + 1, mix(color, INK, 0.45), noise(k + 9) * 3);
      ellipse(ctx, x, y, size, size * 0.7, color, noise(k + 9) * 3);
    }
  }
}

/** `glow` lights the line up while pouring, and `sway` tips the surface a little. `fall` is how far the last cube has dropped. */
export function drawCup(ctx: Ctx, e: Extra, { pouring = false, glow = 0, sway = 0, fall = 1 }: { pouring?: boolean; glow?: number; sway?: number; fall?: number } = {}): void {
  const { color } = extraItem(e.id);
  const { x, floor, rim, low, high } = CUP;
  const shape = new Path2D(`M${x - high} ${rim - 14}L${x - low} ${floor - 8}Q${x - low + 2} ${floor + 8} ${x - low + 18} ${floor + 8}H${x + low - 18}Q${x + low - 2} ${floor + 8} ${x + low} ${floor - 8}L${x + high} ${rim - 14}z`);
  ellipse(ctx, x, floor + 14, low + 34, 15, 'rgba(20,15,46,.32)');
  ctx.save();
  ctx.fillStyle = 'rgba(222,238,255,.42)'; ctx.fill(shape);
  ctx.clip(shape);
  const top = cupY(e.fill);
  const cube = (i: number) => { const sunk = floor - 26 - i * 34; const y = e.fill > 0 ? Math.min(sunk, top + 16 + i * 5) : sunk; return { x: x + [-24, 26, -6][i % 3], y: Math.max(y, rim + 14) - (i === e.ice - 1 ? (1 - fall ** 2) * 230 : 0) }; };
  if (e.fill > 0) {
    const g = ctx.createLinearGradient(0, top, 0, floor);
    g.addColorStop(0, mix(color, '#ffffff', 0.3)); g.addColorStop(0.25, color); g.addColorStop(1, mix(color, '#7a3a1a', 0.18));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - high, top + sway); ctx.quadraticCurveTo(x, top - 6, x + high, top - sway); ctx.lineTo(x + high, floor + 10); ctx.lineTo(x - high, floor + 10); ctx.closePath(); ctx.fill();
    ellipse(ctx, x, top, halfAt(top), 9, mix(color, '#ffffff', 0.55));
  }
  for (let i = 0; i < e.ice; i++) {
    const c = cube(i);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate([0.25, -0.3, 0.6][i % 3]);
    box(ctx, { x: -19, y: -19, w: 38, h: 38 }, 9, 'rgba(236,248,255,.78)', '#8fb9dd', 3);
    ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, -9); ctx.lineTo(-10, 4); ctx.stroke();
    ctx.restore();
  }
  if (pouring) for (let i = 0; i < 7; i++) ellipse(ctx, x + (noise(i + Math.floor(e.fill * 40)) - 0.5) * 60, top + 8 + noise(i * 3) * 26, 4, 4, 'rgba(255,255,255,.55)');
  sprinkles(ctx, e, (u, v) => [x + (u * 2 - 1) * halfAt(top) * 0.88, top - 5 + v * 11], 4);
  ctx.restore();
  // Left too long, it runs over the rim.
  if (e.fill >= 1) for (const [d, len] of [[-0.97, 150], [-0.7, 70], [0.55, 90], [0.97, 190]]) box(ctx, { x: x + d * high - 7, y: rim - 16, w: 14, h: len }, 7, color);
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(shape);
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - high + 20, rim + 14); ctx.lineTo(x - low + 14, floor - 34); ctx.stroke();
  // The line to stop at, on both sides so a finger can't hide it.
  const { line, full } = BALANCE.extras.pour;
  if (e.score === null && e.steps[e.at] !== 'shake') {
    const y = cupY(line);
    const w = halfAt(y);
    const near = (cupY(line - full) - cupY(line + full)) / 2;
    ctx.save(); ctx.globalAlpha = 0.35 + glow * 0.35;
    box(ctx, { x: x - w, y: y - near, w: w * 2, h: near * 2 }, 4, '#27c46b'); ctx.restore();
    for (const d of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(x + d * (w + 5), y); ctx.lineTo(x + d * (w + 27), y - 13); ctx.lineTo(x + d * (w + 27), y + 13); ctx.closePath();
      ctx.fillStyle = '#27c46b'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.fill();
    }
  }
}

/** The flat pan sides warm up in. */
export const PANR = { x: 505, y: 420, rx: 188, ry: 122 };

/** Pale when cold, its own colour once ready, and black if it is forgotten. */
export function drawSidePan(ctx: Ctx, e: Extra, wobble = 0): void {
  const { x, y, rx, ry } = PANR;
  const { color } = extraItem(e.id);
  const { target, window, late } = BALANCE.extras.cook;
  ellipse(ctx, x + 6, y + 18, rx + 24, ry + 20, 'rgba(20,15,46,.35)');
  box(ctx, { x: x + rx + 4, y: y - 19, w: 116, h: 38 }, 17, '#6b4a3a', INK, 5);
  ellipse(ctx, x, y, rx + 25, ry + 23, INK);
  ellipse(ctx, x, y, rx + 20, ry + 18, PAN);
  ellipse(ctx, x, y - 3, rx + 9, ry + 8, '#262a40');
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const plain = mix(color, '#fff6e0', 0.72);
  const burnt = clamp((e.cook - target - window) / late, 0, 1);
  const base = mix(mix(plain, color, clamp(e.cook / target, 0, 1)), '#241014', burnt * 0.85);
  ctx.fillStyle = mix(base, '#8a4a20', 0.3); ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  const chicken = e.id === 'spicy_chicken', corn = e.id === 'corn_cheese', fries = e.id === 'butter_fries';
  const count = corn ? 330 : fries ? 74 : 46;
  for (let i = 0; i < count; i++) {
    const a = noise(i * 3) * Math.PI * 2, d = Math.sqrt(noise(i * 3 + 1));
    const dye = mix(base, noise(i * 5) > 0.5 ? '#ffffff' : '#5b2a10', noise(i * 5 + 1) * 0.16);
    ctx.save(); ctx.translate(x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry + Math.sin(wobble * 9 + i) * (wobble ? 2.5 : 0)); ctx.rotate(noise(i * 7) * Math.PI);
    const line = mix(dye, INK, 0.55);
    if (corn) { ellipse(ctx, 0, 0, 10, 8, line); ellipse(ctx, 0, 0, 8, 6, dye); }
    else if (chicken) { ellipse(ctx, 0, 0, 27, 21, line); ellipse(ctx, 0, 0, 24, 18, dye); ellipse(ctx, -6, -6, 7, 4, mix(dye, '#ffffff', 0.35)); }
    else { const w = fries ? 74 : 62, h = fries ? 13 : 23; box(ctx, { x: -w / 2, y: -h / 2, w, h }, fries ? 3 : 11, dye, line, 3); box(ctx, { x: -w / 2 + 8, y: -h / 2 + 3, w: w - 22, h: 3.5 }, 2, 'rgba(255,255,255,.45)'); }
    ctx.restore();
  }
  sprinkles(ctx, e, (u, v) => [x + (u * 2 - 1) * rx * 0.94, y + (v * 2 - 1) * ry * 0.9], 5);
  ctx.restore();
}

/** The same cup and pan at another place and size. A cup goes by the middle of its base, and a pan by its middle. */
export const cupAt = (ctx: Ctx, e: Extra, x: number, y: number, scale: number, look: Parameters<typeof drawCup>[2] = {}): void =>
  at(ctx, x, y, scale, 0, () => { ctx.translate(-CUP.x, -CUP.floor); drawCup(ctx, e, look); });
export const panAt = (ctx: Ctx, e: Extra, x: number, y: number, scale: number, wobble = 0): void =>
  at(ctx, x, y, scale, 0, () => { ctx.translate(-PANR.x, -PANR.y); drawSidePan(ctx, e, wobble); });

/** One tap on the drinks machine: its button, its spout, and what is flowing out of it, down to `to`. */
export function drawBay(ctx: Ctx, r: Rect, id: string | null, { name = '', flow = false, to = 0, lit = false, wide = 13 } = {}): void {
  const x = r.x + r.w / 2;
  const ice = id === 'ice';
  // The alcove the cup stands in, and the grille under it.
  box(ctx, { x: r.x + 4, y: r.y + 94, w: r.w - 8, h: r.h - 98 }, 10, lit ? '#1f5a63' : '#1c1a4c', lit ? TEAL : INK, lit ? 5 : 3);
  box(ctx, { x: r.x + 12, y: r.y + r.h - 20, w: r.w - 24, h: 10 }, 4, '#59608c', INK, 2);
  if (!id) {
    // Nothing to pour here yet: the shutter is down.
    box(ctx, { x: r.x + 8, y: r.y + 98, w: r.w - 16, h: r.h - 106 }, 8, '#59608c', INK, 2);
    for (let y = r.y + 110; y < r.y + r.h - 14; y += 13) { ctx.fillStyle = 'rgba(20,15,46,.4)'; ctx.fillRect(r.x + 10, y, r.w - 20, 3); }
    ellipse(ctx, x, r.y + 40, 24, 24, INK); ellipse(ctx, x, r.y + 40, 20, 20, '#59608c');
    return;
  }
  if (flow && !ice) {
    const { color } = extraItem(id);
    ctx.fillStyle = mix(color, INK, 0.25); ctx.fillRect(x - wide / 2 - 2, r.y + 112, wide + 4, to - r.y - 112);
    ctx.fillStyle = color; ctx.fillRect(x - wide / 2, r.y + 112, wide, to - r.y - 112);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - 3, r.y + 112, 2.5, to - r.y - 112);
  }
  box(ctx, { x: x - (ice ? 20 : 11), y: r.y + 88, w: ice ? 40 : 22, h: 26 }, 6, '#c3c9e4', INK, 3);
  ellipse(ctx, x, r.y + 34, 30, 30, INK); ellipse(ctx, x, r.y + 34, 26.5, 26.5, flow ? '#fff3dc' : '#dfe4f6');
  if (ice) for (const [dx, dy, t] of [[-8, 3, 0.4], [8, 2, -0.3], [0, -9, 0.1]]) at(ctx, x + dx, r.y + 34 + dy, 1.9, t, () => form(ctx, rr(-4, -4, 8, 8, 2), ICE, { line: 1, shade: 0.3 }));
  else stamp(ctx, id, x, r.y + 34, 0.92, (c) => paintExtra(c, id));
  text(ctx, name, x, r.y + 75, 16, INK, { weight: 700 });
}

/** The cabinet the taps are in. */
export function drawMachine(ctx: Ctx, r: Rect): void {
  box(ctx, { x: r.x + 4, y: r.y + 8, w: r.w, h: r.h }, 20, 'rgba(20,15,46,.4)');
  const g = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, '#ff9cc4'); g.addColorStop(0.32, '#ffc9dd'); g.addColorStop(0.36, '#e0709c'); g.addColorStop(1, '#b8497a');
  box(ctx, r, 20, g, INK, 4);
  box(ctx, { x: r.x + 12, y: r.y + 6, w: r.w - 24, h: 5 }, 2.5, 'rgba(255,255,255,.7)');
}

/** A stack of empty cups, one shorter when one is `out`. */
export function drawCups(ctx: Ctx, x: number, y: number, out: boolean): void {
  ellipse(ctx, x + 3, y + 4, 44, 11, 'rgba(20,15,46,.35)');
  for (let i = 0; i < (out ? 10 : 11); i++) {
    const top = y - 74 - i * 19;
    const cup = new Path2D(`M${x - 38} ${top}L${x - 29} ${top + 70}Q${x - 28} ${top + 76} ${x - 20} ${top + 76}H${x + 20}Q${x + 28} ${top + 76} ${x + 29} ${top + 70}L${x + 38} ${top}z`);
    ctx.fillStyle = mix('#cfe4fb', '#8fa6d8', i % 2 ? 0.1 : 0.32); ctx.fill(cup);
    ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(cup);
    ellipse(ctx, x, top, 39.5, 10, INK); ellipse(ctx, x, top, 36.5, 7.6, '#eef6ff'); ellipse(ctx, x, top + 1.5, 31, 5.4, '#a9bfe2');
  }
}

/** A burner, glowing under whatever is on it. */
export function drawBurner(ctx: Ctx, x: number, y: number, on: boolean, lit: boolean, t: number): void {
  ellipse(ctx, x, y, 84, 56, INK); ellipse(ctx, x, y, 80, 52, lit ? '#1f5a63' : '#2b2f48');
  for (const [k, w] of [[0.84, 7], [0.56, 7], [0.28, 6]]) {
    ctx.beginPath(); ctx.ellipse(x, y, 80 * k, 52 * k, 0, 0, Math.PI * 2);
    ctx.strokeStyle = on ? mix('#ff5a2c', '#ffb056', 0.5 + Math.sin(t * 6 + k * 5) * 0.3) : '#4b5170'; ctx.lineWidth = w; ctx.stroke();
  }
}

/** How a side is coming along: warming up, ready for a good while in the green, then burning. */
export function drawHeat(ctx: Ctx, r: Rect, secs: number, flash: number): void {
  const { target, window, late } = BALANCE.extras.cook;
  const end = target + window + late * 0.6;
  const px = (s: number) => r.x + (clamp(s, 0, end) / end) * r.w;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.clip();
  const g = ctx.createLinearGradient(r.x, 0, r.x + r.w, 0);
  g.addColorStop(0, '#f5ead3'); g.addColorStop(target / end, '#f3b04a'); g.addColorStop((target + window) / end, '#a34a1c'); g.addColorStop(1, '#2a1218');
  ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.restore();
  box(ctx, r, 8, undefined, INK, 3);
  const win = { x: px(target), y: r.y - 4, w: px(target + window) - px(target), h: r.h + 8 };
  box(ctx, win, 6, mix('#27c46b', '#c8ffdc', flash * 0.6), INK, 3);
  const n = clamp(px(secs), r.x + 4, r.x + r.w - 4);
  ctx.beginPath(); ctx.moveTo(n - 9, r.y - 13); ctx.lineTo(n + 9, r.y - 13); ctx.lineTo(n + 2.5, r.y - 2); ctx.lineTo(n + 2.5, r.y + r.h + 5); ctx.lineTo(n - 2.5, r.y + r.h + 5); ctx.lineTo(n - 2.5, r.y - 2); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fill();
}

/** A shaker for the topping, `tip`ped from upright to upside down. Its lid is at the end that pours. */
export function drawTopper(ctx: Ctx, id: string, x: number, y: number, tip: number, scale = 1.7): void {
  const { color } = extraItem(id).top;
  ctx.save(); ctx.translate(x, y); ctx.rotate(tip * Math.PI);
  stamp(ctx, `topper:${id}`, 0, 0, scale, (c) => {
    form(c, 'M-13-10H13L15 17Q15 23 9 23H-9Q-15 23-15 17z', mix(color, '#dfe8ff', 0.3), { inside: () => { for (let i = 0; i < 60; i++) form(c, oval(-14 + noise(i * 3) * 28, -6 + noise(i * 3 + 1) * 28, 2, 1.4, noise(i) * 3), mix(color, INK, noise(i + 7) * 0.22), { line: 0.5, unit: 0.08 }); } });
    form(c, 'M-14-10V-15Q-13-22 0-22Q13-22 14-15V-10z', PINK);
    for (const d of [-6, 0, 6]) form(c, oval(d, -17, 1.5, 1.1), '#3a3f63', { line: 0 });
    shine(c, 'M-10-4L-11 14', 2.6, 0.6);
  });
  ctx.restore();
}
