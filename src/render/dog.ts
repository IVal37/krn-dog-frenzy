import { BALANCE } from '../data/balance';
import { FRY_LEVELS, item } from '../data/ingredients';
import { lengthOf, slotsOf } from '../logic/dog';
import type { Dog } from '../logic/dog';
import { COLS, FRONT_ROWS, mean, rowAngle, ROWS } from '../logic/grid';
import type { Grid } from '../logic/grid';
import { ellipse, mix, noise } from './draw';
import type { Ctx } from './draw';
import { stamp } from './art';
import { path, strokes } from './people/brush';
import { solid } from './solid';

/** Half length and radius of a battered dog, before scaling. */
export const HL = 190;
export const R = 48;
const FILL_R = 31;
/** Half the length of this one, and how far its stick reaches. */
export const halfOf = (dog: Dog): number => HL * lengthOf(dog);
export const stickOf = (dog: Dog): number => halfOf(dog) + (dog.xl ? 100 : 110);
/** Where a dog is drawn at a fixed size, an XL one is drawn a little smaller so that it still fits. */
export const roomFor = (dog: Dog): number => (dog.xl ? 0.86 : 1);

/** Past this a side is burning. */
export const BURNT = BALANCE.fry.target.extra + BALANCE.fry.part / 2;

/** Pale, through the colour of each level, to burnt. */
export function cookColor(base: string, secs: number, strength = 1): string {
  const stops: [number, string][] = [[0, base], ...FRY_LEVELS.map((l): [number, string] => [BALANCE.fry.target[l.id], l.color]), [BURNT + 3, '#3d1c12'], [BURNT + 9, '#1d1210']];
  let out = stops[stops.length - 1][1];
  for (let i = 1; i < stops.length; i++) {
    if (secs <= stops[i][0]) {
      const [t0, c0] = stops[i - 1];
      out = mix(c0, stops[i][1], (secs - t0) / (stops[i][0] - t0));
      break;
    }
  }
  return strength === 1 ? out : mix(base, out, strength);
}

const radiusAt = (x: number, hl: number, r = R): number => {
  const over = Math.abs(x) - (hl - r);
  return over <= 0 ? r : r * Math.sqrt(Math.max(0, 1 - (over / r) ** 2));
};

const capsule = (ctx: Ctx, hl: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(-hl, -r, hl * 2, r * 2, r);
};

/** Half the length of one filling on the skewer. */
export const FILL_HL = 89;

/** One piece of filling from x0 to x1, the same on the skewer, in the hand and in its pile. */
export function paintFilling(ctx: Ctx, id: string, x0: number, x1: number): void {
  const len = x1 - x0;
  stamp(ctx, `filling:${id}:${Math.round(len)}`, (x0 + x1) / 2, 0, 1, (c) => FILLINGS[id](c, item(id).color, -len / 2, len / 2), Math.ceil(len / 2) + 6, { tall: FILL_R + 6, glow: false, most: 4 });
}

const cut = (x0: number, x1: number, r: number): Path2D => path((p) => p.roundRect(x0, -FILL_R, x1 - x0, FILL_R * 2, r));
/** A scorch mark: a soft brown edge, and darker down the middle. */
const scorch = (ctx: Ctx, rows: number[][], wide: number, light: string, dark: string): void => {
  for (const [w, color, a] of [[wide * 1.9, light, 0.35], [wide * 1.25, light, 0.75], [wide * 0.62, dark, 0.8]] as const) { ctx.globalAlpha = a; strokes(ctx, color, w, rows); }
  ctx.globalAlpha = 1;
};
const specks = (x0: number, x1: number, count: number, seed: number, draw: (x: number, y: number, n: number) => void): void => {
  for (let i = 0; i < count; i++) draw(x0 + noise(seed + i * 3) * (x1 - x0), (noise(seed + i * 3 + 1) - 0.5) * FILL_R * 1.9, noise(seed + i * 3 + 2));
};

const FILLINGS: Record<string, (ctx: Ctx, color: string, x0: number, x1: number) => void> = {
  sausage(ctx, color, x0, x1) {
    const cuts: number[][] = [];
    for (let x = x0 + 26; x < x1 - 18; x += 32) cuts.push([x - 2, -17, x + 3, 0, x + 11, 17]);
    solid(ctx, cut(x0, x1, FILL_R * 0.92), mix(color, '#f0643c', 0.3), {
      round: 31, bump: 0.26, grain: 0.09, tone: 0.2, gloss: 0.7, tight: 30, dusk: '#7a1a1e', line: 2.2, depth: 3.2,
      inside: (c) => {
        // Browner towards the ends, where the skin gathers.
        for (const [x, to] of [[x0, x0 + 40], [x1, x1 - 40]]) { const g = c.createLinearGradient(x, 0, to, 0); g.addColorStop(0, 'rgba(96,22,14,.55)'); g.addColorStop(1, 'rgba(96,22,14,0)'); c.fillStyle = g; c.fillRect(x0, -40, x1 - x0, 80); }
        specks(x0, x1, 60, 11, (x, y, n) => ellipse(c, x, y, 1.2 + n * 2.2, 1 + n * 1.2, n > 0.5 ? 'rgba(255,170,120,.22)' : 'rgba(90,16,12,.25)'));
        scorch(c, cuts, 6, '#7c2414', '#3f1009');
      },
      carve: (c) => { strokes(c, '#ffffff', 4.6, cuts); for (const [x, d] of [[x0 + 5, 1], [x1 - 5, -1]]) for (const y of [-12, -4, 5, 13]) strokes(c, 'rgba(255,255,255,.5)', 1.8, [[x, y * 0.6, x + d * 5, y * 0.8, x + d * 11, y]]); },
    });
  },
  mozzarella(ctx, color, x0, x1) {
    const len = x1 - x0;
    const pulls = ([[-13, 4, 30], [-4, 26, 2], [6, 2, 18], [15, 20, 4]] as const).map(([y, from, to]) => [x0 + from, y, x0 + len * 0.5, y + (y > 0 ? 3 : -3), x1 - to, y]);
    solid(ctx, cut(x0, x1, 11), mix(color, '#fffaea', 0.55), {
      round: 21, tall: 0.8, bump: 0.35, grain: 0.05, tone: 0.1, gloss: 0.5, tight: 16, line: 2, dusk: '#c48a4a', ink: '#a47a48', depth: 0.9,
      inside: (c) => {
        // Fine threads from end to end.
        for (let i = 0; i < 30; i++) { const y = -FILL_R + 3 + i * 2; const n = noise(i * 7 + 3); strokes(c, n > 0.5 ? 'rgba(255,255,255,.5)' : 'rgba(214,160,70,.28)', 0.8 + n, [[x0 + n * len * 0.4, y, x0 + len * 0.5, y + n * 5 - 2.5, x1 - noise(i + 70) * len * 0.35, y + 1]]); }
        strokes(c, 'rgba(226,172,88,.5)', 2.2, pulls);
      },
      carve: (c) => { strokes(c, '#ffffff', 2.6, pulls); for (let i = 0; i < 14; i++) { const y = -26 + i * 4; strokes(c, 'rgba(255,255,255,.12)', 1.2, [[x0 + noise(i + 5) * 50, y, 0, y + noise(i) * 4 - 2, x1 - noise(i + 9) * 50, y]]); } },
    });
  },
  cheddar(ctx, color, x0, x1) {
    const holes: [number, number, number, number][] = [];
    for (let x = x0 + 26, i = 0; x < x1 - 14; x += 32, i++) holes.push([x + 4, i % 2 ? 11 : -8, 6.5 + noise(i + 3) * 3, 5 + noise(i + 8) * 2]);
    specks(x0 + 14, x1 - 14, 6, 41, (x, y, n) => holes.push([x, y * 0.85, 1.6 + n * 1.4, 1.4 + n]));
    solid(ctx, cut(x0, x1, 9), color, {
      round: 12, tall: 0.95, bump: 0.42, grain: 0.1, tone: 0.16, gloss: 0.38, tight: 14, line: 2, dusk: '#9a340e', depth: 4.4,
      inside: (c) => {
        const g = c.createLinearGradient(0, -FILL_R, 0, FILL_R); g.addColorStop(0, 'rgba(255,206,84,.55)'); g.addColorStop(0.5, 'rgba(255,170,40,0)'); g.addColorStop(1, 'rgba(206,92,14,.42)'); c.fillStyle = g; c.fillRect(x0, -40, x1 - x0, 80);
        for (const [x, y, rx, ry] of holes) ellipse(c, x, y, rx, ry, 'rgba(176,76,10,.62)');
        // Where the knife dragged.
        for (let i = 0; i < 9; i++) strokes(c, 'rgba(255,226,140,.35)', 1, [[x0 + 8 + noise(i) * 40, -24 + i * 6, 0, -25 + i * 6 + noise(i + 4) * 3, x1 - 8 - noise(i + 20) * 60, -24 + i * 6]]);
      },
      carve: (c) => { for (const [x, y, rx, ry] of holes) { ellipse(c, x, y, rx, ry, 'rgba(255,255,255,.5)'); ellipse(c, x, y, rx * 0.72, ry * 0.72, '#ffffff'); } },
    });
  },
  /** Three plump rice cakes in a row, white and glossy, toasted brown where they touched the grill. */
  rice_cake(ctx, color, x0, x1) {
    const w = (x1 - x0) / 3;
    for (let i = 0; i < 3; i++) {
      const x = x0 + i * w;
      const mark = [[x + w * 0.52 - 2, -FILL_R + 4, x + w * 0.56, 0, x + w * 0.58 + 3, FILL_R - 4]];
      solid(ctx, path((p) => p.roundRect(x + 1, -FILL_R, w - 2, FILL_R * 2, Math.min(w / 2 - 2, FILL_R * 0.72))), mix(color, '#fff3df', 0.45), {
        round: 23, bump: 0.7, grain: 0.1, tone: 0.07, gloss: 0.72, tight: 30, line: 2, dusk: '#5a4a86', ink: '#6b5a72', depth: 2.4, seed: 7 + i,
        inside: (c) => {
          scorch(c, mark, 8, '#c98238', '#5f2c10');
          for (let n = 0; n < 9; n++) ellipse(c, x + w * (0.3 + noise(n + i * 9) * 0.5), (noise(n * 2 + i) - 0.5) * 46, 1.4 + noise(n) * 1.8, 1.2, 'rgba(178,106,40,.35)');
        },
        carve: (c) => strokes(c, '#ffffff', 5, mark),
      });
    }
  },
  fish_cake(ctx, color, x0, x1) {
    const folds: number[][] = [];
    for (let x = x0 + 20; x < x1 - 16; x += 32) folds.push([x - 3, -24, x + 14, 0, x - 3, 24]);
    solid(ctx, cut(x0, x1, 11), color, {
      round: 15, tall: 0.85, bump: 0.62, grain: 0.09, tone: 0.3, gloss: 0.5, tight: 18, line: 2.1, dusk: '#7a3212', depth: 2.4,
      inside: (c) => {
        // Fried skin: blistered, and darker at the corners.
        specks(x0, x1, 80, 23, (x, y, n) => ellipse(c, x, y, 1.5 + n * 4.5, 1.2 + n * 3, n > 0.55 ? 'rgba(134,70,24,.26)' : 'rgba(255,222,160,.24)'));
        c.strokeStyle = 'rgba(126,62,20,.34)'; c.lineWidth = 12; c.stroke(cut(x0, x1, 11));
        strokes(c, 'rgba(120,58,20,.6)', 3.2, folds);
      },
      carve: (c) => { strokes(c, '#ffffff', 3, folds); specks(x0 + 6, x1 - 6, 16, 77, (x, y, n) => ellipse(c, x, y, 1.4 + n * 1.6, 1.2 + n, 'rgba(255,255,255,.45)')); },
    });
  },
};

interface BitStyle { per: number; size: number; front?: boolean; draw: (ctx: Ctx, s: number, n: number) => void }

const chunk = (points: number, wobble: number) => (ctx: Ctx, s: number, n: number) => {
  ctx.beginPath();
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const r = s * (1 - wobble + noise(n + i * 7) * wobble * 2);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8);
  }
  ctx.closePath();
  ctx.fill();
};
const slab = (ratio: number, round = 1) => (ctx: Ctx, s: number) => {
  ctx.beginPath();
  ctx.roundRect(-s, -s * ratio, s * 2, s * ratio * 2, round);
  ctx.fill();
};
const grain = (ctx: Ctx, s: number) => ctx.fillRect(-s / 2, -s / 2, s, s);

const BITS: Record<string, BitStyle> = {
  panko: { per: 5, size: 6, draw: chunk(5, 0.35) },
  potato: { per: 2.4, size: 11, draw: slab(0.85, 4) },
  ramen: {
    per: 3.4, size: 11,
    draw: (ctx, s) => {
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-s, 0);
      ctx.bezierCurveTo(-s * 0.4, -s, s * 0.1, s, s, -s * 0.2);
      ctx.stroke();
    },
  },
  // Dust, which also colours what is under it.
  spicy_chips: { per: 11, size: 3.8, draw: grain },
  // Round, with a toasted rim.
  cornflakes: {
    per: 2.6, size: 10.5,
    draw: (ctx, s) => {
      ctx.beginPath(); ctx.arc(0, 0, s, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(112,48,8,.5)'; ctx.lineWidth = s * 0.2; ctx.beginPath(); ctx.arc(0, 0, s * 0.9, 0, 7); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,196,.5)'; ctx.lineWidth = s * 0.16; ctx.beginPath(); ctx.arc(0, 0, s * 0.52, 0.4, 2.6); ctx.stroke();
    },
  },
  sugar: { per: 8, size: 3, draw: grain },
  cinnamon: { per: 9, size: 3, draw: grain },
  cheese_powder: { per: 11, size: 3, draw: grain },
  injeolmi: { per: 11, size: 3, draw: grain },
  parmesan: { per: 5, size: 7, front: true, draw: slab(0.25) },
  seaweed: { per: 4, size: 6, front: true, draw: slab(0.5) },
  green_onion: {
    per: 3, size: 6, front: true,
    draw: (ctx, s) => { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.75, 0, 0, 7); ctx.stroke(); },
  },
  // Curved slivers, with a pale inner edge.
  crispy_onion: {
    per: 3.4, size: 7.5, front: true,
    draw: (ctx, s) => {
      ctx.lineCap = 'round';
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = s * 0.5; ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.95, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,255,.6)'; ctx.lineWidth = s * 0.14; ctx.beginPath(); ctx.arc(0, s * 0.35, s * 0.82, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    },
  },
  sesame: { per: 6, size: 4, front: true, draw: (ctx, s) => { ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, 7); ctx.fill(); } },
};

/** How far a coating browns as it fries. Spicy chips stay red. */
const BROWNS: Record<string, number> = { spicy_chips: 0.36 };

/** One crumb, flake or seed at the current origin. */
export function drawBit(ctx: Ctx, id: string, n: number, color = item(id).color, scale = 1): void {
  const style = BITS[id];
  const dark = id === 'cinnamon' ? noise(n + 3) > 0.45 : id === 'sesame' && noise(n + 3) > 0.7;
  const base = dark ? (id === 'sesame' ? '#2b2430' : '#fff4e4') : color;
  ctx.fillStyle = mix(base, noise(n + 9) > 0.5 ? '#ffffff' : '#5b2a10', noise(n + 11) * 0.28);
  style.draw(ctx, style.size * scale * (0.75 + noise(n + 5) * 0.5), n);
}

function bits(ctx: Ctx, id: string, grid: Grid, roll: number, cook: [number, number] | null, hl: number): void {
  const style = BITS[id];
  const rows = style.front ? FRONT_ROWS : ROWS;
  const seed = id.length * 977 + id.charCodeAt(0) * 31;
  const lift = style.size * 0.35;
  const now = ctx.getTransform();
  // Too small to see on the rack.
  const raised = style.size >= 5 && Math.hypot(now.a, now.b) > 0.45;
  if (id === 'spicy_chips') stain(ctx, id, grid, roll, cook, hl);
  for (let r = 0; r < rows; r++) {
    if (Math.cos(rowAngle(r) + roll) < -0.45) continue;
    const base = item(id).color;
    const color = cook ? cookColor(base, cook[r < FRONT_ROWS ? 0 : 1], BROWNS[id] ?? 0.78) : base;
    for (let c = 0; c < COLS; c++) {
      const want = Math.min(grid[r * COLS + c], 2.4) * style.per * (hl / HL);
      const cell = seed + (r * COLS + c) * 53;
      const count = Math.floor(want + noise(cell));
      for (let i = 0; i < count; i++) {
        const n = cell + i * 13;
        const a = rowAngle(r) + roll + (noise(n) - 0.5) * (Math.PI / 4);
        const face = Math.cos(a);
        if (face < 0.02) continue;
        const x = -hl + 6 + ((c + noise(n + 1)) / COLS) * (hl * 2 - 12);
        ctx.save();
        ctx.translate(x, Math.sin(a) * (radiusAt(x, hl) + lift));
        ctx.scale(1, 0.45 + face * 0.55);
        const turn = noise(n + 2) * Math.PI;
        // Bigger pieces stand up off the dog a little.
        if (raised) { ctx.save(); ctx.translate(0.8, 2.4); ctx.rotate(turn); ctx.globalAlpha *= 0.26; drawBit(ctx, id, n, '#3a1420'); ctx.restore(); }
        ctx.rotate(turn);
        drawBit(ctx, id, n, color);
        ctx.restore();
      }
    }
  }
}

/** A layer of colour, stronger where there is more of it. Bare patches still show through. */
function stain(ctx: Ctx, id: string, grid: Grid, roll: number, cook: [number, number] | null, hl: number): void {
  const cw = (hl * 2) / COLS;
  ctx.save();
  capsule(ctx, hl, R + 1); ctx.clip();
  for (let r = 0; r < ROWS; r++) {
    const a = rowAngle(r) + roll;
    if (Math.cos(a) < -0.5) continue;
    const base = cook ? cookColor(item(id).color, cook[r < FRONT_ROWS ? 0 : 1], BROWNS[id]) : item(id).color;
    const tone = mix(mix(base, '#ffffff', Math.max(0, -Math.sin(a)) * 0.16), '#4a0818', Math.max(0, Math.sin(a)) * 0.3);
    for (let c = 0; c < COLS; c++) {
      const amount = grid[r * COLS + c];
      if (amount < 0.05) continue;
      ctx.globalAlpha = Math.min(0.66, amount * 0.55);
      ellipse(ctx, -hl + (c + 0.5) * cw, Math.sin(a) * (R - 8), cw * 0.8, 21, tone);
    }
  }
  ctx.restore();
}

function batter(ctx: Ctx, dog: Dog, grid: Grid, id: string, roll: number): void {
  const { color } = item(id);
  const strength = id === 'classic' ? 1 : id === 'squid_ink' ? 0.35 : 0.75;
  const { cook } = dog;
  const hl = halfOf(dog);
  const cw = (hl * 2) / COLS;
  ctx.save();
  capsule(ctx, hl, R);
  ctx.clip();
  for (let r = 0; r < ROWS; r++) {
    const a = rowAngle(r) + roll;
    if (Math.cos(a) < -0.5) continue;
    const y = Math.sin(a) * (R - 6);
    const base = cookColor(color, cook[r < FRONT_ROWS ? 0 : 1], strength);
    const lit = mix(mix(base, '#ffffff', Math.max(0, -Math.sin(a)) * 0.18), '#3a0f28', Math.max(0, Math.sin(a)) * 0.3);
    for (let c = 0; c < COLS; c++) {
      const amount = grid[r * COLS + c];
      if (amount < 0.05) continue;
      ctx.globalAlpha = Math.min(1, amount * 1.15);
      ellipse(ctx, -hl + (c + 0.5) * cw, y, cw * 0.82, 23, lit);
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Too much batter hangs off as drips.
  for (let c = 0; c < COLS; c++) {
    let most = 0;
    for (let r = 0; r < ROWS; r++) most = Math.max(most, grid[r * COLS + c]);
    const { rolled } = BALANCE.spread;
    if (most > rolled) {
      const x = -hl + (c + 0.5) * cw;
      const y = radiusAt(x, hl);
      const len = Math.min(26, (most - rolled) * 30 + 8);
      ellipse(ctx, x, y + len * 0.4, 9, len * 0.6 + 4, mix(cookColor(color, cook[0], strength), '#3a0f28', 0.25));
    }
  }

  const cover = mean(grid);
  if (cover > 0.5) {
    ctx.globalAlpha = Math.min(0.4, (cover - 0.5) * 0.8);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.roundRect(-hl + 36, -R + 11, hl * 2 - 90, 7, 4);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

export function drawStick(ctx: Ctx, from: number, to: number): void {
  const wood = ctx.createLinearGradient(0, -7, 0, 7);
  wood.addColorStop(0, '#f3d9a4');
  wood.addColorStop(1, '#b98a4c');
  ctx.fillStyle = wood;
  ctx.beginPath();
  ctx.roundRect(from, -7, to - from, 14, 6);
  ctx.fill();
}

/** Draws a dog lying on its side: top end on the left, stick on the right. */
export function drawDog(
  ctx: Ctx, dog: Dog, x: number, y: number, scale: number, roll = 0, slots = false,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  const hl = halfOf(dog);
  const spots = slotsOf(dog);
  drawStick(ctx, spots.every((s) => dog[s]) ? hl - 30 : -hl + 10, stickOf(dog));

  const each = (hl * 2 - 20) / spots.length;
  spots.forEach((slot, i) => {
    const id = dog[slot];
    const x0 = -hl + 10 + i * each + (i ? 2 : 0);
    const x1 = -hl + 10 + (i + 1) * each - (i < spots.length - 1 ? 2 : 0);
    if (id) paintFilling(ctx, id, x0, x1);
    else if (slots) {
      ctx.save();
      ctx.setLineDash([10, 8]);
      // The next one to fill stands out.
      if (slot !== spots.find((s) => !dog[s])) ctx.globalAlpha *= 0.45;
      ctx.strokeStyle = '#2ee6d6';
      ctx.fillStyle = 'rgba(20,15,46,.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x0, -FILL_R - 6, x1 - x0, FILL_R * 2 + 12, 16);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#d8fffb';
      ctx.lineCap = 'round';
      const mid = (x0 + x1) / 2;
      ctx.beginPath(); ctx.moveTo(mid - 13, 0); ctx.lineTo(mid + 13, 0); ctx.moveTo(mid, -13); ctx.lineTo(mid, 13); ctx.stroke();
      ctx.restore();
    }
  });

  if (dog.batter && dog.layers[dog.batter]) batter(ctx, dog, dog.layers[dog.batter], dog.batter, roll);
  if (dog.coating && dog.layers[dog.coating]) bits(ctx, dog.coating, dog.layers[dog.coating], roll, dog.cook, hl);

  // Finishing goes on in the order it was used, so later items sit on top.
  for (const id of dog.log) {
    if (item(id).category === 'sauce') {
      if (Math.cos(roll) > 0) sauce(ctx, dog, id);
    } else bits(ctx, id, dog.layers[id], roll, null, hl);
  }
  ctx.restore();
}

function sauce(ctx: Ctx, dog: Dog, id: string): void {
  const { color } = item(id);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // A dark edge keeps it clear of whatever it lies on.
  for (const [w, c, dy] of [[14.5, mix(color, '#2a0a18', 0.66), 1.6], [9.5, color, 0], [2.5, mix(color, '#ffffff', 0.55), -2]] as const) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    for (const d of dog.drizzles) {
      if (d.item !== id) continue;
      ctx.beginPath();
      for (let i = 0; i < d.pts.length; i += 2) {
        const x = d.pts[i];
        const lim = radiusAt(x, halfOf(dog)) - 5;
        ctx.lineTo(x, Math.max(-lim, Math.min(lim, d.pts[i + 1])) + dy);
      }
      ctx.stroke();
    }
  }
}
