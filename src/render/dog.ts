import { BALANCE } from '../data/balance';
import { FRY_LEVELS, item } from '../data/ingredients';
import { lengthOf, slotsOf } from '../logic/dog';
import type { Dog } from '../logic/dog';
import { COLS, FRONT_ROWS, mean, rowAngle, ROWS } from '../logic/grid';
import type { Grid } from '../logic/grid';
import { BODY, ellipse, mix, noise } from './draw';
import type { Ctx } from './draw';
import { part, path, strokes } from './people/brush';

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
  const stops: [number, string][] = [[0, base], ...FRY_LEVELS.map((l): [number, string] => [BALANCE.fry.target[l.id], l.color]), [BURNT + 4, '#3d1c12'], [BURNT + 14, '#1d1210']];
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
  const { color } = item(id);
  if (id === 'rice_cake') { paintRiceCake(ctx, color, x0, x1); return; }
  const round = id === 'sausage';
  const deep = mix(color, '#7a3a14', 0.38);
  part(ctx, path((p) => p.roundRect(x0, -FILL_R, x1 - x0, FILL_R * 2, round ? FILL_R * 0.92 : 10)), color, {
    line: 4, unit: 0.62, warm: true, inside: () => {
      for (let x = x0 + 24; x < x1 - 14; x += 32) {
        if (id === 'sausage') strokes(ctx, deep, 5, [[x, -16, x + 4, 0, x + 12, 16]]);
        if (id === 'fish_cake') strokes(ctx, deep, 4, [[x - 4, -22, x + 14, 0, x - 4, 22]]);
        if (id === 'cheddar') ellipse(ctx, x + 6, (x - x0) % 64 < 32 ? -7 : 10, 7, 5.5, mix(color, '#7a3a14', 0.24));
      }
      // String cheese: long strands from end to end.
      if (id === 'mozzarella') for (const [y, from, to] of [[-13, 4, 30], [-4, 26, 2], [6, 2, 18], [15, 20, 4]]) strokes(ctx, '#d9a94e', 3.2, [[x0 + from, y, x0 + (x1 - x0) * 0.35, y - 3, x0 + (x1 - x0) * 0.7, y + 3, x1 - to, y]]);
    },
  });
  strokes(ctx, 'rgba(255,255,255,.6)', 6, [[x0 + 20, -FILL_R + 12, (x0 + x1) / 2, -FILL_R + 10, x1 - 34, -FILL_R + 12]]);
}

/** Three plump rice cakes in a row, white and glossy, toasted brown where they touched the grill. */
function paintRiceCake(ctx: Ctx, color: string, x0: number, x1: number): void {
  const w = (x1 - x0) / 3;
  for (let i = 0; i < 3; i++) {
    const x = x0 + i * w;
    part(ctx, path((p) => p.roundRect(x + 1, -FILL_R, w - 2, FILL_R * 2, Math.min(w / 2 - 2, FILL_R * 0.72))), color, {
      line: 4, unit: 0.5, inside: () => {
        for (const d of [0.56]) {
          strokes(ctx, '#ecbd80', 13, [[x + w * d - 3, -FILL_R + 6, x + w * d, 0, x + w * d + 3, FILL_R - 6]]);
          strokes(ctx, '#a35f28', 5, [[x + w * d - 3, -FILL_R + 9, x + w * d, 0, x + w * d + 3, FILL_R - 9]]);
        }
      },
    });
    strokes(ctx, 'rgba(255,255,255,.95)', 5, [[x + w * 0.24, -FILL_R + 11, x + w * 0.42, -FILL_R + 9, x + w * 0.62, -FILL_R + 10]]);
  }
}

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
  cornflakes: { per: 2.6, size: 11, draw: chunk(7, 0.3) },
  crispy_rice: { per: 6, size: 6, draw: (ctx, s) => { ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.5, 0, 0, 7); ctx.fill(); } },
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
  hot_chips: { per: 5, size: 5.5, front: true, draw: chunk(4, 0.4) },
  sesame: { per: 6, size: 4, front: true, draw: (ctx, s) => { ctx.beginPath(); ctx.ellipse(0, 0, s, s * 0.55, 0, 0, 7); ctx.fill(); } },
};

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
  for (let r = 0; r < rows; r++) {
    if (Math.cos(rowAngle(r) + roll) < -0.45) continue;
    const base = item(id).color;
    const color = cook ? cookColor(base, cook[r < FRONT_ROWS ? 0 : 1], 0.8) : base;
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
        ctx.rotate(noise(n + 2) * Math.PI);
        drawBit(ctx, id, n, color);
        ctx.restore();
      }
    }
  }
}

function batter(ctx: Ctx, dog: Dog, grid: Grid, id: string, roll: number): void {
  const { color } = item(id);
  const strength = id === 'classic' ? 1 : id === 'squid_ink' ? 0.35 : 0.6;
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
    if (most > 1.4) {
      const x = -hl + (c + 0.5) * cw;
      const y = radiusAt(x, hl);
      const len = Math.min(26, (most - 1.4) * 30 + 8);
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
    const label = { top: 'LEFT', middle: 'MIDDLE', bottom: 'RIGHT' }[slot];
    if (id) paintFilling(ctx, id, x0, x1);
    else if (slots) {
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#2ee6d6';
      ctx.fillStyle = 'rgba(20,15,46,.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x0, -FILL_R - 6, x1 - x0, FILL_R * 2 + 12, 16);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#d8fffb';
      ctx.font = `700 22px ${BODY}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, (x0 + x1) / 2, 1);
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
  for (const [w, c, dy] of [[12, mix(color, '#2a0a18', 0.45), 2], [9.5, color, 0], [2.5, mix(color, '#ffffff', 0.55), -2]] as const) {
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
