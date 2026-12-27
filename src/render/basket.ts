import { stamp } from './art';
import { box, DISPLAY, ellipse, INK, mix, noise, text } from './draw';
import type { Ctx, Rect } from './draw';
import { solid } from './solid';

const WIRE = '#e6eaf8';
const SHADE = '#59608c';
/** How far the basket hangs above the oil when nothing is frying. */
export const LIFT = 13;

/** The steel tank that a basket hangs in, full of hot oil or drained. */
export function drawTank(ctx: Ctx, r: Rect, drained = false): void {
  const steel = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  steel.addColorStop(0, '#dfe4f5'); steel.addColorStop(0.5, '#aab1d0'); steel.addColorStop(1, '#7f87ae');
  box(ctx, r, 12, steel, INK, 2);
  const well = { x: r.x + 6, y: r.y + 6, w: r.w - 12, h: r.h - 12 };
  if (drained) {
    const bare = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
    bare.addColorStop(0, '#2b3050'); bare.addColorStop(0.45, '#4f5778'); bare.addColorStop(1, '#6d7596');
    box(ctx, well, 8, bare, '#23273f', 2);
    return;
  }
  const oil = ctx.createLinearGradient(0, r.y, 0, r.y + r.h);
  oil.addColorStop(0, '#b56c1f'); oil.addColorStop(0.3, '#eaa93a'); oil.addColorStop(1, '#b06a20');
  box(ctx, well, 8, oil, '#5b3413', 2);
}

/** Wires across the floor, and up the four sloping sides to the rim. */
function mesh(ctx: Ctx, rim: Rect, floor: Rect): void {
  const across = 15;
  const down = 5;
  ctx.beginPath();
  for (let i = 0; i <= across; i++) {
    const top = rim.x + (rim.w * i) / across;
    const low = floor.x + (floor.w * i) / across;
    ctx.moveTo(top, rim.y); ctx.lineTo(low, floor.y);
    ctx.lineTo(low, floor.y + floor.h); ctx.lineTo(top, rim.y + rim.h);
  }
  for (let i = 0; i <= down; i++) {
    const top = rim.y + (rim.h * i) / down;
    const low = floor.y + (floor.h * i) / down;
    ctx.moveTo(rim.x, top); ctx.lineTo(floor.x, low);
    ctx.lineTo(floor.x + floor.w, low); ctx.lineTo(rim.x + rim.w, top);
  }
  // One more ring halfway up the sides.
  ctx.rect((rim.x + floor.x) / 2, (rim.y + floor.y) / 2, (rim.w + floor.w) / 2, (rim.h + floor.h) / 2);
}

/**
 * A wire fryer basket seen from above.
 * `r` is the rim when the basket is down in the oil; `up` goes from 0 (in the oil) to 1 (hanging above it).
 */
export function drawBasket(ctx: Ctx, r: Rect, up: number): void {
  const rim = { ...r, y: r.y - up * LIFT };
  const floor = { x: rim.x + 13, y: rim.y + 15, w: rim.w - 26, h: rim.h - 25 };
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  if (up > 0.02) {
    ctx.globalAlpha = up * 0.32;
    box(ctx, { x: r.x + 8, y: r.y + 10, w: r.w - 16, h: r.h - 10 }, 8, '#3d1c08');
    ctx.globalAlpha = 1;
  }

  mesh(ctx, rim, floor);
  ctx.strokeStyle = 'rgba(66,34,14,.6)'; ctx.lineWidth = 3.6; ctx.stroke();
  ctx.strokeStyle = mix('#c79a5c', WIRE, 0.35 + up * 0.65); ctx.lineWidth = 1.7; ctx.stroke();

  for (const [color, w] of [[INK, 9], [SHADE, 6.5], [WIRE, 3.5]] as const) {
    ctx.beginPath(); ctx.roundRect(rim.x, rim.y, rim.w, rim.h, 10);
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke();
  }
  ctx.restore();
}

/** Worn yellow tape, round 0, 0 and `reach` long either way: pulled tight, torn along its edges, creased and rubbed. */
function paintTape(c: Ctx, reach: number): void {
  const H = 34;
  // Stretched thinner in the middle.
  const wide = (x: number) => H * (0.93 + 0.14 * (x / reach) ** 2);
  // Places where it has torn, as how far along and how deep.
  const edge = (way: number, tears: [number, number][], seed: number) => {
    const line: [number, number][] = [];
    const put = (x: number, k: number) => line.push([x, way * wide(x) * k]);
    for (let x = -reach, i = 0; x < reach + 14; x += 9 + noise(seed + i) * 9, i++) put(x, 1 - noise(seed + i + 40) * 0.08);
    for (const [x, deep] of tears) { put(x - 5, 0.97); put(x - 1, 1 - deep * 0.55); put(x + 1.5, 1 - deep); put(x + 3, 1 - deep * 0.4); put(x + 8, 0.93); }
    return line.sort((a, b) => a[0] - b[0]);
  };
  const pts = [...edge(-1, [[-146, 0.55], [-88, 0.4], [22, 0.34], [118, 0.5], [160, 0.36]], 3), ...edge(1, [[-124, 0.42], [-52, 0.36], [66, 0.46], [142, 0.6]], 23).reverse()];
  const crease = ['M-104-38L-92 0L-99 38', 'M46-38L41-4L52 38', 'M138-38L130 6L136 38', 'M-24-38L-31 4L-25 38', 'M-160-38L-151 2L-158 38'];
  // Where it goes over the edges it is pulled into long folds.
  const folds = [-1, 1].flatMap((d) => [-20, -7, 8, 21].map((y, i) => `M${d * 205} ${y}Q${d * 180} ${y * 0.8} ${d * (150 + (i % 2) * 14)} ${y * 0.62}`));
  // The hole is cut the other way round, so that it is left empty.
  const shape = `M${pts.map((p) => p.join(' ')).join('L')}zM168-6L162 2L169 8L176 4L174-5z`;
  solid(c, shape, '#f2bd2e', {
    round: 5, tall: 0.55, bump: 0.8, grain: 0.07, tone: 0.24, gloss: 0.32, tight: 14, line: 2.2, ink: INK, dusk: '#7a3218', drop: 7, depth: 2.2,
    inside: (g) => {
      text(g, 'OUT OF ORDER', 0, 2, 38, INK, { font: DISPLAY, weight: 400 });
      // The print has rubbed off in flecks and long scratches, most of all along the creases.
      for (let i = 0; i < 260; i++) {
        const x = (noise(i * 3 + 1) - 0.5) * reach * 1.9, y = (noise(i * 3 + 2) - 0.5) * H * 1.7, n = noise(i * 3 + 3);
        g.save(); g.translate(x, y); g.rotate(n * 6); g.fillStyle = '#f2bd2e'; g.fillRect(0, 0, 1 + n * 4.2, 0.8 + noise(i + 7) * 1.7); g.restore();
      }
      g.lineCap = 'round';
      for (let i = 0; i < 13; i++) {
        const x = (noise(i + 60) - 0.5) * reach * 1.7, y = (noise(i + 80) - 0.5) * H * 1.4;
        g.strokeStyle = '#f2bd2e'; g.lineWidth = 0.8 + noise(i + 90) * 1.3;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14 + noise(i + 5) * 26, y - 5 + noise(i + 15) * 10); g.stroke();
      }
      for (const d of crease) { g.strokeStyle = 'rgba(255,222,130,.8)'; g.lineWidth = 2.2; g.stroke(new Path2D(d)); }
      for (const d of folds) { g.strokeStyle = 'rgba(150,84,20,.4)'; g.lineWidth = 3; g.stroke(new Path2D(d)); }
      // Grease and dirt, thickest at the ends.
      for (let i = 0; i < 26; i++) { const n = noise(i + 200); const x = (n < 0.5 ? -1 : 1) * reach * (0.35 + noise(i + 220) * 0.65); g.globalAlpha = 0.07; ellipse(g, x, (noise(i + 240) - 0.5) * H * 2, 8 + n * 22, 5 + n * 9, '#4a2410', n * 3); }
      g.globalAlpha = 1;
    },
    carve: (g) => { g.lineCap = 'round'; g.strokeStyle = '#ffffff'; g.lineWidth = 1.8; for (const d of [...crease, ...folds]) g.stroke(new Path2D(d)); },
  });
}

/** A strip of old tape stretched from corner to corner over a fryer that has not been bought yet, and round its edges. */
export function drawTape(ctx: Ctx, r: Rect): void {
  const [half, tall] = [r.w / 2, r.h / 2];
  ctx.save();
  ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 18); ctx.clip();
  stamp(ctx, 'out-of-order', r.x + half, r.y + tall, 1, (c) => { c.rotate(-Math.atan2(r.h, r.w)); paintTape(c, Math.hypot(half, tall) + 36); }, half, { tall, glow: false, most: 3 });
  ctx.restore();
}
