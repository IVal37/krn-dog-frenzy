import { INGREDIENTS, item } from '../data/ingredients';
import { isDrinkPicture, paintDrinkPart } from './drinks';
import { at, form, oval, rod, rr, shine, stamp } from './art';
import { drawBit, FILL_HL, paintFilling } from './dog';
import { mix, noise } from './draw';
import type { Ctx } from './draw';
import { edge } from './people/brush';
import { solid, strand } from './solid';
import { lay, paintTin, sunk } from './tin';

const STEEL = '#c3c9e4';
const LEAF = '#4fa84a';
const dark = (c: string, k = 0.35) => mix(c, '#5b2a10', k);

/** Scatters small pieces over a mound, the ones at the back and the top first. */
function scatter(ctx: Ctx, count: number, seed: number, draw: (i: number, n: number) => void, { top = -8, base = 15, wide = 21, scale = 1 }: { top?: number; base?: number; wide?: number; scale?: number } = {}): void {
  for (let i = 0; i < count; i++) {
    const down = Math.sqrt((i + 0.5) / count);
    const across = noise(seed + i * 5) * 2 - 1;
    at(ctx, across * (3 + down * (wide - 3)), top + down * (base - top) * (1 - across * across * 0.28) - 1, scale * (0.85 + noise(seed + i * 5 + 1) * 0.3), (noise(seed + i * 5 + 2) - 0.5) * 6.2, () => draw(i, noise(seed + i * 5 + 3)));
  }
}

/** What is under a heap of loose pieces, so that nothing shows through the gaps. */
const under = (ctx: Ctx, color: string): void => form(ctx, 'M-19 13C-18 4-11-3-5-9Q0-13 5-9C11-3 18 4 19 13Q0 21-19 13z', color, { line: 0, warm: true });

/** A mound of powder: soft, clumped and grainy. */
function mound(ctx: Ctx, color: string, y: number, { grains, spark = 0, dusk = '#7a3a1c' }: { grains: string[]; spark?: number; dusk?: string }): void {
  ctx.save(); ctx.translate(0, y);
  solid(ctx, 'M-22 14C-21 7-14 5-10-1C-6-9 5-10 10-2C14 5 21 7 22 14C15 20-15 20-22 14z', color, {
    round: 15, tall: 0.85, bump: 1.5, grain: 0.42, tone: 0.24, gloss: 0.06, line: 0.7, dusk,
    inside: (c) => { for (let i = 0; i < 420; i++) { const n = noise(i * 3 + 2); c.fillStyle = grains[i % grains.length]; c.globalAlpha = 0.35 + n * 0.55; const s = 0.5 + n * 0.75; c.fillRect(noise(i * 3) * 46 - 23, noise(i * 3 + 1) * 30 - 11, s, s); } c.globalAlpha = 1; },
  });
  for (let i = 0; i < spark; i++) form(ctx, oval((noise(i * 3 + 31) - 0.5) * 30, 1 + noise(i * 3 + 32) * 13, 0.55), '#ffffff', { line: 0, shade: 0 });
  ctx.restore();
}

const chilli = (ctx: Ctx, color = '#e0322b'): void => {
  form(ctx, 'M-7-3C-4-8 3-6 5-1C6 3 9 6 13 7C6 11-6 9-8 2C-9 0-8-2-7-3z', color, { line: 1.2 });
  rod(ctx, 'M-5-3Q0-5 3 1', 'rgba(255,255,255,.55)', 1.2);
  rod(ctx, 'M-6-4Q-8-8-5-10', LEAF, 2.4, edge(LEAF));
};

/** What is on the label of each bottle. */
const LABELS: Record<string, [cap: string, draw: (ctx: Ctx) => void]> = {
  ketchup: ['#fff3dc', (ctx) => { form(ctx, oval(0, 1, 7, 6), '#e0322b', { line: 1.1 }); form(ctx, 'M0-3L-5-6L-2-6L0-9L2-6L5-6z', LEAF, { line: 0.8 }); rod(ctx, 'M-4-1Q-3-3-1-3', 'rgba(255,255,255,.7)', 1.2); }],
  mustard: ['#c8372d', (ctx) => { for (let i = 0; i < 5; i++) at(ctx, 0, 0, 1, i * 1.257, () => form(ctx, oval(0, -4.6, 2.8, 3.6), '#ffd23f', { line: 1, unit: 0.1 })); form(ctx, oval(0, 0, 2.6), '#a8641c', { line: 0.8 }); }],
  // A wasabi root, green with a leafy top.
  wasabi_mayo: ['#2f7d3a', (ctx) => at(ctx, 0, 1, 1, 0.35, () => { form(ctx, 'M-4-4C-6 2-4 8 0 10C4 8 6 2 4-4C2-6-2-6-4-4z', '#8ccb45', { line: 1.1 }); rod(ctx, 'M-4 0H1M-1 4H4', '#4f8f2a', 1); for (const t of [-0.6, 0, 0.6]) at(ctx, 0, -5, 1, t, () => form(ctx, oval(0, -3.4, 1.9, 3.6), LEAF, { line: 0.8 })); })],
  gochujang: ['#ffc24b', (ctx) => { for (const [x, t] of [[-3, 0.9], [3, 0.5]]) at(ctx, x, 0, 0.6, t, () => chilli(ctx, '#b8201c')); }],
  // Grilled chicken on a stick, shining with it.
  teriyaki: ['#f4efe4', (ctx) => at(ctx, 0, 0, 1, 0.7, () => { rod(ctx, 'M0-11V11', '#d9b070', 1.6, edge('#d9b070')); for (const y of [-6, 0, 6]) { form(ctx, rr(-5, y - 2.6, 10, 5.2, 1.8), '#8a451c', { line: 1 }); rod(ctx, `M-3 ${y - 1}H1`, 'rgba(255,225,180,.75)', 1); } })],
  // A corn chip.
  nacho_cheese: ['#2f6fdb', (ctx) => { form(ctx, 'M-1-8Q1-9 2-7L9 6Q9 8 7 8H-7Q-9 8-8 6z', '#ffd34a', { line: 1.2 }); for (const [x, y] of [[0, -2], [-3, 4], [3, 3]]) form(ctx, oval(x, y, 1), '#c97a12', { line: 0 }); }],
  garlic_mayo: ['#7fa85a', (ctx) => { form(ctx, 'M0-9C1-5 7-3 7 2C7 7-7 7-7 2C-7-3-1-5 0-9z', '#fffaf0', { shade: 0.4, line: 1.1 }); rod(ctx, 'M0-4V5M-3-1Q-4 2-3 5M3-1Q4 2 3 5', '#b9a5c0', 0.9); }],
};

/** A squeeze bottle: see-through plastic with the sauce showing, a ribbed cap and a paper label. Its nozzle ends at 0, -26. */
function bottle(ctx: Ctx, id: string): void {
  const { color } = item(id);
  const [cap, label] = LABELS[id];
  const plastic = { gloss: 0.55, tight: 22, line: 0.9 };
  solid(ctx, 'M-1.7-25Q0-27 1.7-25L4.8-12H-4.8z', cap, { ...plastic, round: 4, inside: (c) => { c.fillStyle = color; c.globalAlpha = 0.75; c.fillRect(-2, -27, 4, 2.4); c.globalAlpha = 1; }, carve: (c) => rod(c, 'M-5-13.6H5', '#ffffff', 0.8), depth: 0.7 });
  solid(ctx, 'M-6.5-8C-11-7-12-4-12 0V19.5Q-12 25-7 25H7Q12 25 12 19.5V0C12-4 11-7 6.5-8z', mix(color, '#ffffff', 0.45), {
    round: 11, tall: 0.95, gloss: 0.75, tight: 24, line: 1.1, dusk: mix(color, '#2a0a24', 0.72),
    inside: (c) => {
      c.fillStyle = color; c.fill(new Path2D('M-14-3.4Q-6-5.4 0-3.8T14-4.2V28H-14z'));
      // Thicker low down, with bubbles caught at the top and streaks where it ran back.
      const g = c.createLinearGradient(0, -4, 0, 25); g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(0.4, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(50,8,20,.3)');
      c.fillStyle = g; c.fillRect(-14, -4, 28, 32);
      for (const [x, y, l] of [[-7, -5.6, 2], [-2, -6.2, 1.8], [4, -5.8, 2.2], [8, -5, 1.4]]) rod(c, `M${x} ${y}v${l}`, color, 1.6);
      rod(c, 'M-12-3.4Q-6-5.4 0-3.8T12-4.2', mix(color, '#ffffff', 0.45), 0.9);
      for (const [x, y] of [[-6, -2], [-3, -1.2], [5, -2.2], [7, -0.6], [1, -2]]) { c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(oval(x, y, 0.6)); }
      // The label wraps round, so its edges curve with the bottle.
      c.fillStyle = '#fff6e4'; c.fill(new Path2D('M-13 1.5Q0 4.5 13 1.5V17.5Q0 20.5-13 17.5z'));
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(160,120,80,.12)'; c.fillRect(noise(i) * 24 - 12, 3 + noise(i + 40) * 15, 2.5, 0.4); }
      rod(c, 'M-13 2.6Q0 5.6 13 2.6M-13 16.4Q0 19.4 13 16.4', mix(cap, '#5b2a10', 0.12), 1.5);
      at(c, 0, 11, 0.62, 0, () => label(c));
      rod(c, 'M-13 18.1Q0 21.1 13 18.1', 'rgba(40,10,24,.35)', 0.7);
    },
    carve: (c) => { rod(c, 'M-13 1Q0 4 13 1M-13 18Q0 21 13 18', '#ffffff', 0.7); rod(c, 'M-11 22.6Q0 24.4 11 22.6', 'rgba(255,255,255,.7)', 1); }, depth: 0.5,
  });
  solid(ctx, rr(-8, -13.5, 16, 6.5, 1.8), cap, { ...plastic, round: 5, depth: 1, carve: (c) => rod(c, 'M-6.4-13V-7.6M-4.3-13V-7.6M-2.1-13V-7.6M0-13V-7.6M2.1-13V-7.6M4.3-13V-7.6M6.4-13V-7.6', '#ffffff', 0.8) });
  // The window it stands by.
  shine(ctx, 'M-8.8-2.6Q-9.5 4-9 19', 1.7, 0.55);
  shine(ctx, 'M-6.4-4Q-6.8-1-6.8 0.6', 1, 0.45);
  shine(ctx, 'M9.8 1V15', 0.7, 0.4);
}

/** How bottles and shakers stand on the shelf: their size there, and how far down their base is. */
export const SHELF = { sauce: { scale: 2, base: 25 }, topping: { scale: 1.4, base: 23 } };

/** Batter filling that tin, with a whisk left in it. */
export function paintBatter(ctx: Ctx, id: string): void {
  const { color } = item(id);
  const dusk = id === 'classic' ? '#9a5420' : mix(color, '#1a0a2a', 0.75);
  const deep = mix(dark(color, 0.3), '#2a0a24', 0.3);
  // Light shows much more on something as dark as squid ink.
  const k = id === 'squid_ink' ? 0.5 : 1;
  // Rings left by the whisk, wider and fainter further out.
  const rings = (c: Ctx, dy: number, tone: (i: number) => string, width: number) => [[9, 4], [17, 8], [26, 12], [35, 16]].forEach(([rx, ry], i) => { c.strokeStyle = tone(i); c.lineWidth = width; c.lineCap = 'round'; c.beginPath(); c.ellipse(4, 6 + dy, rx, ry, 0, 0.35 + i * 0.5, 5.2 + i * 0.4); c.stroke(); });
  solid(ctx, rr(-37, -13, 74, 36, 7), color, {
    round: 5, tall: 0.5, bump: 0.3, grain: 0.06, tone: 0.08, gloss: 0.55, tight: 16, line: 1, dusk, ink: deep, depth: 0.8,
    inside: (c) => {
      rings(c, 1.6, (i) => mix(color, dusk, 0.2 - i * 0.04), 2.4);
      rings(c, 0, (i) => mix(color, '#ffffff', (0.4 - i * 0.07) * k), 2.6);
      // The back wall of the tin shades it.
      const g = c.createLinearGradient(0, -13, 0, -4); g.addColorStop(0, 'rgba(30,10,40,.42)'); g.addColorStop(1, 'rgba(30,10,40,0)'); c.fillStyle = g; c.fillRect(-40, -14, 80, 12);
    },
    carve: (c) => rings(c, 1.8, (i) => `rgba(255,255,255,${0.5 - i * 0.1})`, 2.2),
  });
  for (const [x, y, r] of [[-28, 13, 1.7], [-24, 16.5, 1.1], [29, 14, 1.6], [25, 17, 1], [-30, -3, 1.1]]) form(ctx, oval(x, y, r, r * 0.7), mix(color, '#ffffff', 0.45 * k), { line: 0.5, shade: 0 });
  // The whisk leans on the far corner.
  at(ctx, 4, 5, 1.5, 0.85, () => {
    for (const d of ['M0-13C-9-9-8-2-4 1M0-13C9-9 8-2 4 1', 'M0-13C-4-8-4-3-2 1M0-13C4-8 4-3 2 1']) strand(ctx, d, '#dfe4f6', 1.15, { gloss: 0.9, line: 0.55, ink: '#4b4a6e' });
    solid(ctx, rr(-2.3, -16, 4.6, 4, 1), STEEL, { round: 3, gloss: 0.9, line: 0.7 });
    solid(ctx, rr(-2.8, -28, 5.6, 13.6, 2.7), '#d8553f', { round: 3, gloss: 0.6, line: 0.9, carve: (c) => rod(c, 'M-3-18H3M-3-20H3', '#ffffff', 0.7), depth: 0.7 });
  });
  // The wires sink into it.
  solid(ctx, 'M-8 6C-7 2-2 3 2 1.5C7 0 14 2 15 6C16 10 9 12 3 12C-3 12-9 10-8 6z', mix(color, '#ffffff', 0.1 * k), { round: 5, tall: 0.45, gloss: 0.5, tight: 16, line: 0, dusk });
  rod(ctx, 'M-7 4.4C-4 2.6-1 2.8 2 1.5C7 0 13 1.4 14.6 4.6', mix(color, dusk, 0.45), 0.8);
  // Some has run over the front.
  const run = 'C-31 24-28 25.5-25.5 25C-22.5 24.6-22 26-22 28.5C-22 32.8-15.5 32.8-15.5 28.5C-15.5 25-15 23.4-12.5 23.2C-10 23-9 22-9 20';
  solid(ctx, `M-31 19${run}z`, color, { round: 3.5, gloss: 0.75, tight: 16, line: 0, dusk, drop: 1 });
  rod(ctx, `M-31 21.5${run.replace('C-31 24', 'C-31 24.6')}`, deep, 1);
}
const batter = (id: string) => (ctx: Ctx): void => at(ctx, 0, 1, 0.52, 0, () => { paintTin(ctx); paintBatter(ctx, id); });

/** A wedge of cheese. */
function wedge(ctx: Ctx, c: string): void {
  solid(ctx, 'M-22 5L10-16Q21-14 22 1z', mix(c, '#ffffff', 0.3), { round: 3, bump: 0.3, tone: 0.12, gloss: 0.35, line: 0.9, dusk: '#9a4a10' });
  const holes = [[-10, 12, 3.4], [4, 8, 2.6], [14, 11, 3.8], [-3, 14.5, 1.2]];
  solid(ctx, 'M-22 5L22 1V14L-22 18z', c, {
    round: 2.5, bump: 0.3, tone: 0.14, gloss: 0.3, line: 0.9, dusk: '#9a340e', depth: 2.4,
    inside: (x) => { for (const [hx, hy, r] of holes) { x.fillStyle = 'rgba(166,76,14,.6)'; x.fill(oval(hx, hy, r, r * 0.9)); } },
    carve: (x) => { for (const [hx, hy, r] of holes) x.fill(oval(hx, hy, r * 0.8, r * 0.72)); },
  });
  solid(ctx, oval(8, -6, 4, 2.4, -0.3), dark(c, 0.3), { round: 1.6, tall: -0.8, line: 0.5 });
}

const seedShape = 'M0-5C4-3 4 3 0 5C-4 3-4-3 0-5z';
/** Small pieces piled on each other. */
const PIECE = { reach: 13, drop: 0.7, line: 0.6 };
/** Dark side of things made of dough or grain. */
const TOAST = '#7a3212';

const SHARDS = ['M-4-1L-1-4L4-3L5 1L1 3L-4 2z', 'M-5 0L-1-2L5-2L4 1L-2 2.4z', 'M-3-3L2-3L4 1L0 4L-4 1z'];
/** One crumb of panko. In all of these, `n` is chance from 0 to 1. */
const shard = (ctx: Ctx, c: string, i: number, n: number): void => solid(ctx, SHARDS[i % 3], mix(c, n > 0.8 ? '#d9a465' : '#fff6e0', n > 0.8 ? 0.35 : 0.4), { ...PIECE, line: 0.45, ink: '#8a4c1c', round: 1.6, bump: 0.5, grain: 0.7, gloss: 0.12, dusk: TOAST, seed: i, reach: 8 });
function potatoCube(ctx: Ctx, c: string, i: number): void {
  const face = (d: string, color: string, s: number) => solid(ctx, d, color, { round: 1.8, tall: 0.7, bump: 0.35, grain: 0.35, tone: 0.24, gloss: 0.3, tight: 14, line: 0.7, reach: 14, dusk: TOAST, seed: i * 3 + s, ink: '#7d431a',
    // Browned along the edges.
    inside: (g) => { g.strokeStyle = 'rgba(176,92,24,.55)'; g.lineWidth = 1.7; g.lineJoin = 'round'; g.stroke(new Path2D(d)); } });
  form(ctx, oval(1, 11, 10, 3), 'rgba(50,20,40,.3)', { line: 0, shade: 0 });
  face('M-9-3L0-8L9-3L0 2z', mix(c, '#fff0b0', 0.42), 0); face('M-9-3L0 2V11L-9 6z', mix(c, '#f0a83a', 0.18), 1); face('M9-3L0 2V11L9 6z', dark(c, 0.28), 2);
}
const noodle = (ctx: Ctx, d: string, color: string): void => strand(ctx, d, color, 2.3, { line: 0.5, gloss: 0.42, dusk: TOAST, drop: 0.8 });
/** Wavy strands lying side by side, one layer over another. */
function noodles(ctx: Ctx, c: string, { from, to, left, waves }: { from: number; to: number; left: number; waves: number }): void {
  const row = (y: number, dx: number) => `M${dx} ${y}${'q2-3.6 4 0t4 0'.repeat(waves)}`;
  for (let y = from + 2; y < to - 1; y += 4.4) strand(ctx, row(y, left + noise(y + 30) * 2), mix(c, '#c8701c', 0.25), 2.3, { line: 0.5, gloss: 0.3, dusk: TOAST, drop: 0.5 });
  for (let y = from, i = 0; y < to; y += 4.4, i++) noodle(ctx, row(y, left + noise(i + 3) * 3), mix(c, '#fff0b8', 0.12 + noise(i) * 0.25));
}
const DISC = oval(0, 0, 7.6, 7.4);
/** One cornflake: round, toasted at the rim and cupped in the middle. */
const flake = (ctx: Ctx, c: string, i: number, n: number): void => solid(ctx, DISC, mix(c, n > 0.7 ? '#b8641c' : '#ffd070', n > 0.7 ? 0.35 : n * 0.5), {
  ...PIECE, round: 2.4, tall: 0.8, bump: 1.1, grain: 0.27, tone: 0.26, gloss: 0.42, tight: 16, dusk: '#8a3c08', seed: i * 4, depth: 1.6, line: 0.8, ink: '#6e3208',
  inside: (g) => { g.strokeStyle = 'rgba(140,66,10,.6)'; g.lineWidth = 2.2; g.stroke(DISC); },
  carve: (g) => { g.globalAlpha = 0.6; g.fill(oval(0, 0, 4, 3.6)); g.globalAlpha = 1; },
});
/** A curly corn chip, caked in chilli dust. */
const curl = (ctx: Ctx, c: string, i: number): void => solid(ctx, i % 2 ? 'M-12 0C-9-6-3-1 1-4C6-7 12-3 12 1C10 5 5 2 1 4C-4 6-11 5-12 0z' : 'M-12 1C-11-4-6-5-2-3C2-1 5-5 9-4C13-2 12 3 8 4C4 5 1 2-3 4C-7 6-12 5-12 1z', mix(c, i % 2 ? '#ff7a22' : '#c0140f', 0.3), {
  round: 4, bump: 1.6, grain: 0.42, tone: 0.4, gloss: 0.22, line: 0.7, dusk: '#5a0410', drop: 1, reach: 16, seed: i * 5,
  inside: (g) => { for (let k = 0; k < 60; k++) { g.fillStyle = k % 3 ? 'rgba(120,6,14,.6)' : 'rgba(255,170,70,.7)'; g.fill(oval(noise(i * 60 + k) * 26 - 13, noise(i * 60 + k + 31) * 14 - 7, 0.3 + noise(k) * 0.55)); } },
});
function sugarCube(ctx: Ctx, c: string): void {
  const face = (d: string, color: string, s: number) => solid(ctx, d, color, { round: 1.2, tall: 0.7, bump: 0.7, grain: 0.9, gloss: 0.2, line: 0.7, reach: 12, dusk: '#5a5a96', ink: '#6d6f9c', seed: s });
  face('M-7-4L0-8L7-4L0 0z', c, 1); face('M-7-4L0 0V8L-7 4z', '#e9ebf8', 2); face('M7-4L0 0V8L7 4z', '#c3c9e4', 3);
}
/** A cinnamon stick, standing up. */
function stick(ctx: Ctx): void {
  solid(ctx, rr(-4.5, -16, 9, 30, 3), '#9a5528', {
    round: 4.4, bump: 0.8, grain: 0.3, tone: 0.4, gloss: 0.16, line: 0.9, dusk: '#3a0f0c', depth: 1.4,
    inside: (g) => { for (let i = 0; i < 12; i++) rod(g, `M${noise(i) * 9 - 4.5} -16q${noise(i + 5) * 1.6 - 0.8} 15 0 30`, i % 2 ? 'rgba(70,28,10,.4)' : 'rgba(220,150,90,.35)', 0.5); },
    carve: (g) => rod(g, 'M1-15Q1.8 0 1 15', '#ffffff', 1.3),
  });
  // The bark curls in on itself.
  form(ctx, oval(0, -15, 4.1, 1.9), '#6b3416', { line: 0.7 }); rod(ctx, 'M-2.8-15q1.3-1.4 2.6 0t2.6 0', '#c98a55', 0.8);
}
/** A soft square of rice cake, rolled in bean powder. */
const riceBlock = (ctx: Ctx, c: string): void => solid(ctx, rr(-9, -8, 18, 16, 5), mix(c, '#fff3dc', 0.45), {
  round: 6, bump: 0.8, grain: 0.35, tone: 0.2, gloss: 0.1, line: 0.8, dusk: TOAST,
  inside: (g) => { for (let i = 0; i < 90; i++) { g.fillStyle = i % 3 ? 'rgba(150,100,50,.4)' : 'rgba(255,248,226,.7)'; g.fill(oval(noise(i) * 18 - 9, noise(i + 200) * 16 - 8, 0.3 + noise(i + 90) * 0.5)); } },
});
const GRAINS: Record<string, string[]> = {
  sugar: ['#ffffff', '#ffffff', '#c4c9e6', '#dfe3f6'],
  spicy_chips: ['#ff7a2e', '#ff5a1e', '#b8200c', '#ffa04a'],
  cinnamon: ['#fff4e4', '#fff4e4', '#6b3416', '#d99a5a'],
  cheese_powder: ['#ffd873', '#ffbe3a', '#d97a10'],
  injeolmi: ['#f3dfb4', '#e0c08a', '#94683a'],
};

const FOOD: Record<string, (ctx: Ctx, color: string) => void> = {
  classic: batter('classic'),
  squid_ink: batter('squid_ink'),
  sweet_potato: batter('sweet_potato'),
  plain(ctx, c) {
    ctx.rotate(-0.35);
    solid(ctx, rr(10, -2.5, 15, 5, 2.5), '#dcb672', { round: 2.5, line: 1, dusk: TOAST, carve: (x) => rod(x, 'M12-0.8H25M14 1H24', '#ffffff', 0.4), depth: 0.5 });
    solid(ctx, rr(-23, -9.5, 38, 19, 9.5), c, { round: 9.5, bump: 0.35, grain: 0.18, tone: 0.16, gloss: 0.45, tight: 18, line: 1.2, dusk: '#9a5420' });
  },
  panko(ctx, c) { under(ctx, '#b98f5e'); scatter(ctx, 80, 5, (i, n) => shard(ctx, c, i, n), { scale: 0.86, top: -12, base: 17, wide: 23 }); },
  potato(ctx, c) { [[-2, -10], [-11, -3], [8, -4], [-17, 6], [-2, 3], [14, 6], [-10, 12], [6, 13]].forEach(([x, y], i) => at(ctx, x, y, 0.82, (noise(i * 3 + 1) - 0.5) * 0.8, () => potatoCube(ctx, c, i))); },
  ramen(ctx, c) {
    ctx.rotate(-0.12);
    solid(ctx, rr(-20, -14, 40, 29, 7), dark(c, 0.62), { round: 4, line: 1 });
    noodles(ctx, c, { from: -13, to: 17, left: -21, waves: 5 });
    for (const d of ['M-14-13q4 5 1 10t2 9', 'M6-14q-4 6 0 11t-1 9', 'M16 12q4-4 6 0t5-1', 'M-20 9q-4 1-3 4t4 2']) noodle(ctx, d, mix(c, '#fff0b8', 0.3));
  },
  spicy_chips(ctx, c) {
    mound(ctx, c, 1, { grains: GRAINS.spicy_chips, dusk: '#6a0a0c' });
    at(ctx, 2, -2, 0.95, -0.35, () => curl(ctx, c, 1));
  },
  cornflakes(ctx, c) { under(ctx, '#8a4a10'); scatter(ctx, 20, 31, (i, n) => flake(ctx, c, i, n), { scale: 1.02, top: -12, base: 14, wide: 20 }); },
  sugar(ctx, c) {
    mound(ctx, '#f1f1fa', 1, { grains: GRAINS.sugar, spark: 16, dusk: '#5a5a96' });
    for (const [x, y, t] of [[-8, -6, -0.25], [8, -3, 0.3]]) at(ctx, x, y, 1, t, () => sugarCube(ctx, c));
  },
  cinnamon(ctx, c) {
    for (const [x, t] of [[-2, -0.5], [5, 0.35]]) at(ctx, x, -6, 1, t, () => stick(ctx));
    mound(ctx, c, 2, { grains: GRAINS.cinnamon, spark: 8, dusk: '#4a1408' });
  },
  cheese_powder(ctx, c) {
    at(ctx, 1, -7, 0.72, -0.1, () => wedge(ctx, '#ffc93f'));
    mound(ctx, c, 3, { grains: GRAINS.cheese_powder, dusk: '#94380a' });
  },
  injeolmi(ctx, c) {
    for (const [x, y, t] of [[-8, -5, -0.15], [8, -4, 0.18]]) at(ctx, x, y, 1, t, () => riceBlock(ctx, c));
    mound(ctx, c, 3, { grains: GRAINS.injeolmi, dusk: TOAST });
  },
  parmesan(ctx, c) {
    at(ctx, 0, -6, 0.8, 0, () => {
      solid(ctx, 'M-20 6L12-14Q21-10 21 2V9L-20 15z', '#ffe08a', { round: 3, bump: 1.1, grain: 0.3, tone: 0.2, gloss: 0.16, line: 1, dusk: '#9a5a14', depth: 1, inside: (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,250,224,.6)'; g.fill(oval(noise(i) * 40 - 20, noise(i + 60) * 28 - 13, 0.4 + noise(i + 9) * 0.5)); } }, carve: (g) => rod(g, 'M-14 9Q-4 4 3 6M0-2L8 1L9 8M-6 11L2 12', '#ffffff', 0.6) });
      solid(ctx, 'M12-14Q21-10 21 2V9L15 9.5V0Q14-9 12-14z', '#c07f2c', { round: 2.6, bump: 0.4, tone: 0.2, gloss: 0.4, line: 1, dusk: '#5a1c08' });
    });
    scatter(ctx, 26, 63, (i, n) => strand(ctx, i % 2 ? 'M-6 0Q0-3.4 6 0' : 'M-5 1Q-1-2 2 0T7-1', mix(c, n > 0.7 ? '#f0c86a' : '#ffffff', 0.35), 2, { ...PIECE, line: 0.5, gloss: 0.3, dusk: '#a8702a', reach: 11 }), { top: 1, base: 16, wide: 20, scale: 0.9 });
  },
  seaweed(ctx, c) {
    const sheetOf = (g: Ctx) => { for (let i = 0; i < 70; i++) { const n = noise(i * 3); g.fillStyle = n > 0.5 ? 'rgba(96,190,120,.28)' : 'rgba(2,20,16,.4)'; g.fill(oval(noise(i * 3 + 1) * 34 - 17, noise(i * 3 + 2) * 32 - 17, 0.6 + n * 1.6, 0.4 + n)); } };
    at(ctx, -2, -5, 1, -0.32, () => solid(ctx, 'M-15-13L14-14L15 11L-14 12z', mix(c, '#0c2a20', 0.3), { round: 2, tall: 0.5, bump: 0.4, grain: 0.3, gloss: 0.2, tight: 10, line: 0.8, dusk: '#04161c', inside: sheetOf }));
    at(ctx, 0, -4, 1, -0.16, () => solid(ctx, 'M-15-14L-3-15L15-14L14 0L15 11L0 12L-14 11L-15 0z', mix(c, '#2a6a3c', 0.3), { round: 2, tall: 0.6, bump: 0.62, grain: 0.24, tone: 0.4, gloss: 0.26, tight: 9, line: 0.8, dusk: '#04201c', drop: 1.2, inside: sheetOf }));
    scatter(ctx, 17, 44, (i, n) => solid(ctx, i % 2 ? 'M-7-2L6-3L7 1L-6 3z' : 'M-5-3L5-2L4 3L-6 2z', mix(c, '#2f7a48', n * 0.6), { ...PIECE, round: 1.2, bump: 0.45, grain: 0.35, gloss: 0.28, tight: 9, dusk: '#04161c', seed: i, reach: 10 }), { top: 5, base: 16, wide: 21, scale: 0.9 });
  },
  green_onion(ctx, c) {
    at(ctx, 3, -6, 1, 0.75, () => {
      const veins = (g: Ctx) => { const f = g.createLinearGradient(0, -14, 0, 16); f.addColorStop(0, 'rgba(24,96,44,.55)'); f.addColorStop(0.6, 'rgba(120,200,90,0)'); f.addColorStop(1, 'rgba(244,251,230,.95)'); g.fillStyle = f; g.fillRect(-12, -20, 24, 40); for (let i = -3; i < 4; i++) rod(g, `M${i * 1.2} 16V-6L${i * 2.4}-18`, 'rgba(20,80,40,.28)', 0.4); };
      solid(ctx, 'M-4 16V-6L-9-16L-2-9L1-18L3-8L9-14L4-4V16z', c, { round: 3.4, bump: 0.2, tone: 0.14, gloss: 0.6, tight: 18, line: 0.8, dusk: '#0c3a2c', inside: veins, depth: 0.7, carve: (g) => rod(g, 'M-1 14V-7M2 14V-5', '#ffffff', 0.5) });
      solid(ctx, rr(-4.2, 8, 8.4, 10, 3.4), '#f6fbea', { round: 4, gloss: 0.6, line: 0.8, dusk: '#6b8a5a', carve: (g) => rod(g, 'M-1.4 8V17M1.6 8V17', '#ffffff', 0.4), depth: 0.5 });
    });
    // Sliced rings, one inside the other.
    [[-14, 0], [-17, 9], [-9, 7], [-5, 14], [4, 11], [12, 13], [6, 17], [-12, 16], [16, 6]].forEach(([x, y], i) => at(ctx, x, y, 0.9, i, () => {
      solid(ctx, oval(0, 0, 5.4, 4.6), mix(c, '#2f8a3a', noise(i) * 0.4), { ...PIECE, round: 2.2, gloss: 0.6, dusk: '#0c3a2c' });
      solid(ctx, oval(0, 0, 3.5, 2.9), '#d9f0a8', { round: 1.2, line: 0.4, reach: 7, gloss: 0.3, dusk: '#3a7a34' });
      solid(ctx, oval(0.2, 0.2, 1.7, 1.3), '#4a8a3a', { round: 1.2, tall: -1, line: 0.3, reach: 5 });
    }));
  },
  crispy_onion: (ctx, c) => {
    under(ctx, '#4a1a66');
    for (let i = 0; i < 17; i++) {
      const n = noise(i * 5 + 2), k = noise(i * 5 + 3);
      at(ctx, (n * 2 - 1) * (6 + i * 0.75), -10 + i * 1.5, 1, (k - 0.5) * 2.6, () => {
        strand(ctx, 'M-8 3C-7-6 7-6 8 3', mix(c, k > 0.6 ? '#e6b0ff' : '#5a1478', 0.3), 3.4, { line: 0.7, gloss: 0.7, dusk: '#2c0840', drop: 1 });
        rod(ctx, 'M-6 2C-5-3.6 5-3.6 6 2', 'rgba(255,232,255,.75)', 0.9);
      });
    }
  },
  sesame: (ctx, c) => { under(ctx, '#a8763a'); scatter(ctx, 84, 88, (i, n) => solid(ctx, seedShape, i % 5 === 1 ? '#3a3042' : mix(c, n > 0.5 ? '#d9963c' : '#f7dca4', 0.25 + n * 0.35), { ...PIECE, line: 0.5, round: 2.6, bump: 0.2, tone: 0.1, gloss: 0.5, tight: 14, dusk: i % 5 === 1 ? '#0c0616' : '#94551f', seed: i, reach: 7 }), { scale: 0.92, top: -13, base: 17, wide: 23 }); },
};
for (const id of Object.keys(LABELS)) FOOD[id] = (ctx) => bottle(ctx, id);
// A filling is a shorter cut of the very piece that goes on the skewer.
for (const { id, category } of INGREDIENTS) if (category === 'filling') FOOD[id] = (ctx) => { ctx.scale(0.36, 0.36); paintFilling(ctx, id, -62, 62); };

/** Size of the pieces in a pile, next to one on the skewer. */
export const IN_PILE = 0.44;
/** From the bottom up. The last is the one that gets picked. */
const PILE = [[0, -13, 0.03], [-27, 10, -0.05], [28, 11, 0.06], [-13, -3, 0.07], [16, -10, -0.09], [2, 2, -0.03]] as const;
/** A pile of one filling, with the top piece gone when `taken`. */
export const drawPile = (ctx: Ctx, id: string, x: number, y: number, taken: boolean): void => stamp(ctx, `pile:${id}:${taken}`, x, y, 1, (c) => {
  c.save(); c.shadowColor = 'rgba(24,14,40,.6)'; c.shadowBlur = 12; form(c, oval(0, 23, 62, 5), 'rgba(24,14,40,.4)', { line: 0, shade: 0 }); c.restore();
  const k = c.getTransform().a;
  for (const [px, py, turn] of taken ? PILE.slice(0, -1) : PILE) {
    c.save();
    c.shadowColor = 'rgba(44,12,30,.7)'; c.shadowBlur = 5 * k; c.shadowOffsetY = 2.4 * k;
    at(c, px, py, IN_PILE, turn, () => paintFilling(c, id, -FILL_HL, FILL_HL));
    c.restore();
  }
}, 72, { tall: 42 });

/** The bare painting, for use inside another picture. */
export const paintFood = (ctx: Ctx, id: string): void => {
  if (isDrinkPicture(id)) { paintDrinkPart(ctx, id); return; }
  ctx.save(); FOOD[id](ctx, item(id).color); ctx.restore();
};

/** Loose powder filling a tin, raked into soft ridges, and banked up at the front. */
function powder(ctx: Ctx, id: string, color: string, dusk: string, lying: () => void): void {
  const bed = (d: string, seed: number) => solid(ctx, d, color, {
    round: 7, tall: 0.6, bump: 1.7, grain: 0.2, tone: 0.2, gloss: 0.06, line: 0, dusk, seed,
    inside: (g) => { for (let i = 0; i < 900; i++) { const n = noise(i * 3 + 2 + seed); g.fillStyle = GRAINS[id][i % GRAINS[id].length]; g.globalAlpha = 0.3 + n * 0.55; const s = 0.6 + n * 0.9; g.fillRect(noise(i * 3 + seed) * 84 - 42, noise(i * 3 + 1 + seed) * 42 - 14, s, s); } g.globalAlpha = 1; },
  });
  bed('M-42-8C-34-13-26-9-16-11C-6-14 4-9 14-11C24-14 34-9 42-11V30H-42z', 0);
  lying();
  bed('M-42 9C-32 5-26 10-18 8C-10 5-4 11 5 10C14 9 20 5 28 8C34 10 38 8 42 7V32H-42z', 40);
}

/** Covers a tin in small pieces. A few are painted, each turned its own way, and used over and over, as painting every one is slow. */
const spread = (ctx: Ctx, id: string, count: number, scale: number, draw: (ctx: Ctx, i: number) => void, top?: number): void =>
  lay(count, (x, y, i) => { const kind = Math.floor(noise(i * 5 + 3) * 18); stamp(ctx, `piece:${id}:${kind}`, x, y, 1, (g) => at(g, 0, 0, scale, noise(kind + 70) * 6.2, () => draw(g, kind)), 18, { glow: false, most: 4 }); }, top);

/** What fills the tin of a coating or a dusting. */
const FILL: Record<string, (ctx: Ctx, color: string) => void> = {
  panko: (ctx, c) => sunk(ctx, '#b98f5e', () => spread(ctx, 'panko', 104, 1.35, (g, i) => shard(g, c, i, noise(i + 5)))),
  potato: (ctx, c) => sunk(ctx, '#8a4a1c', () => [[-29, -5], [-9, -7], [11, -5], [30, -7], [-37, 5], [-18, 6], [2, 5], [21, 6], [39, 5], [-28, 17], [-8, 18], [12, 17], [31, 18]].forEach(([x, y], i) => at(ctx, x, y, 1.18, (noise(i * 3 + 1) - 0.5) * 0.7, () => potatoCube(ctx, c, i)))),
  ramen: (ctx, c) => sunk(ctx, dark(c, 0.62), () => at(ctx, 0, 4, 1.5, 0, () => {
    noodles(ctx, c, { from: -8, to: 16, left: -29, waves: 8 });
    for (const d of ['M-19-9q4 5 1 10t2 9', 'M-3-9q-4 6 0 11t-1 9', 'M14-9q4 5 1 9t2 10', 'M4 10q4-4 6 0t6-1t6 1', 'M-24 5q4-4 6 0t6-1']) noodle(ctx, d, mix(c, '#fff0b8', 0.3));
  })),
  spicy_chips: (ctx, c) => sunk(ctx, dark(c), () => powder(ctx, 'spicy_chips', c, '#6a0a0c', () => { for (const [x, y, t] of [[-15, 3, -0.3], [14, 4, 0.25]]) at(ctx, x, y, 1.1, t, () => curl(ctx, c, x > 0 ? 1 : 2)); })),
  cornflakes: (ctx, c) => sunk(ctx, '#8a4a10', () => {
    spread(ctx, 'cornflakes', 30, 1.35, (g, i) => flake(g, c, i, noise(i + 31)), -6);
    // Some lie on top, so that their round shape shows.
    for (const [x, y, i] of [[-27, 0, 3], [-6, 3, 8], [16, -1, 1], [31, 9, 5], [-18, 15, 6], [8, 16, 2]]) at(ctx, x, y, 1.4, i, () => flake(ctx, c, i, i / 12));
  }),
  sugar: (ctx, c) => sunk(ctx, '#c4c9e6', () => powder(ctx, 'sugar', '#f1f1fa', '#5a5a96', () => { for (const [x, y, t] of [[-15, 3, -0.25], [4, 5, 0.3], [19, 2, -0.1]]) at(ctx, x, y, 1.35, t, () => sugarCube(ctx, c)); })),
  cinnamon: (ctx, c) => sunk(ctx, dark(c), () => powder(ctx, 'cinnamon', c, '#4a1408', () => { for (const [x, y, t] of [[-4, 0, -1.3], [5, 6, 1.15]]) at(ctx, x, y, 1.35, t, () => stick(ctx)); })),
  cheese_powder: (ctx, c) => sunk(ctx, dark(c), () => powder(ctx, 'cheese_powder', c, '#94380a', () => at(ctx, 3, 4, 0.86, -0.1, () => wedge(ctx, '#ffc93f')))),
  injeolmi: (ctx, c) => sunk(ctx, dark(c), () => powder(ctx, 'injeolmi', c, TOAST, () => { for (const [x, y, t] of [[-18, 3, -0.15], [4, 5, 0.18], [23, 2, -0.1]]) at(ctx, x, y, 1.15, t, () => riceBlock(ctx, c)); })),
};
export const paintFill = (ctx: Ctx, id: string): void => FILL[id](ctx, item(id).color);

/** Picture of an ingredient, or of something in a drink, used in bins and on tickets. Fits a 48px square at scale 1. */
export const drawIcon = (ctx: Ctx, id: string, x: number, y: number, scale = 1): void => stamp(ctx, id, x, y, scale, (c) => paintFood(c, id));

/** A glass shaker with a steel lid, full of one topping. The lid is up. */
export function paintShaker(ctx: Ctx, id: string): void {
  const { color } = item(id);
  solid(ctx, 'M-13-10H13L15 17Q15 23 9 23H-9Q-15 23-15 17z', mix(color, '#dfe8ff', 0.4), {
    round: 10, tall: 0.7, gloss: 0.8, tight: 26, line: 1.1, ink: '#4b4a6e', dusk: mix(color, '#241440', 0.75), depth: 0.6,
    inside: (c) => {
      // Filled to just under the lid, with a glass wall and a thick glass foot.
      for (let i = 0; i < 150; i++) at(c, -14 + noise(i * 3) * 28, -5 + noise(i * 3 + 1) * 26, 0.5, noise(i) * 3, () => {
        if (i % 2) { c.save(); c.globalAlpha = 0.35; c.translate(0.8, 1.6); drawBit(c, id, i * 17, '#2a1030'); c.restore(); }
        drawBit(c, id, i * 17);
      });
      rod(c, 'M-15 21.4H15', 'rgba(226,238,255,.75)', 2.6);
      c.strokeStyle = 'rgba(226,238,255,.6)'; c.lineWidth = 2.2; c.stroke(new Path2D('M-13-10L-15 17M13-10L15 17'));
    },
    carve: (c) => rod(c, 'M-14 19.6H14M-13-7.6H13', '#ffffff', 0.6),
  });
  shine(ctx, 'M-10-5L-11.2 15', 2, 0.6); shine(ctx, 'M-7.4-5L-7.8 3', 0.9, 0.5); shine(ctx, 'M11-4L12.2 12', 0.8, 0.4);
  solid(ctx, 'M-14-10V-15Q-13-22 0-22Q13-22 14-15V-10z', STEEL, {
    round: 6, tall: 0.9, bump: 0.08, grain: 0.6, gloss: 0.95, tight: 20, line: 1.1, ink: '#3c3d5e', dusk: '#1c1c46', depth: 0.8,
    inside: (c) => { const g = c.createLinearGradient(-14, 0, 14, 0); for (const [p, q] of [[0, 'rgba(40,44,86,.45)'], [0.25, 'rgba(255,255,255,.4)'], [0.5, 'rgba(60,64,110,.25)'], [0.75, 'rgba(255,255,255,.2)'], [1, 'rgba(30,32,70,.5)']] as const) g.addColorStop(p, q); c.fillStyle = g; c.fillRect(-15, -23, 30, 14); },
    carve: (c) => rod(c, 'M-15-14.4H15M-15-11.6H15', '#ffffff', 0.7),
  });
  for (const x of [-7.5, -2.5, 2.5, 7.5]) form(ctx, oval(x, -17.8, 1.3, 0.9), '#23264a', { line: 0.4 });
}
/** A topping's shaker, upright on the shelf or tipped over in the hand. */
export const drawShaker = (ctx: Ctx, id: string, x: number, y: number, scale = 1): void => stamp(ctx, `shaker:${id}`, x, y, scale, (c) => paintShaker(c, id));

const iconCache = new Map<string, string>();
/** The same picture as an image URL, for the HTML tickets. */
export function iconUrl(id: string): string {
  let url = iconCache.get(id);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 104;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(2, 2);
    drawIcon(ctx, id, 26, 26);
    url = canvas.toDataURL();
    iconCache.set(id, url);
  }
  return url;
}
