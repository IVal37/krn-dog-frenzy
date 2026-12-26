import { BALANCE } from '../data/balance';
import { extraItem } from '../data/extras';
import type { Extra } from '../logic/extras';
import { COLS, FRONT_ROWS } from '../logic/grid';
import { at, oval, rod, rr, shine, stamp } from './art';
import { box, clamp, CREAM, ellipse, INK, mix, noise, PINK, TEAL } from './draw';
import type { Ctx, Rect } from './draw';
import { solid } from './solid';
import { lay, sunk } from './tin';

const GLASS = '#cfe4fb';
const PAN = '#3b3f58';
const ICE = '#e4f5ff';

/** The same lit, solid look as the ingredients. */
const lit = (ctx: Ctx, p: Path2D | string, fill: string, { line = 1.6, unit = 0.3, shade = 1, warm = false, inside }: { line?: number; unit?: number; shade?: number; warm?: boolean; inside?: (ctx: Ctx) => void } = {}): void =>
  solid(ctx, p, fill, { round: Math.max(1.4, unit * 24), tall: 0.8, gloss: 0.55 * shade, tight: 18, bump: warm ? 0.5 : 0.1, grain: 0.3, tone: warm ? 0.22 : 0.08, line: line * 0.62, dusk: warm ? '#8a3a12' : mix(fill, '#241040', 0.7), inside });

/** A cup with a domed lid and a straw, holding one of the drinks. */
function cup(ctx: Ctx, color: string, straw: string, inside: (ctx: Ctx) => void): void {
  rod(ctx, 'M4-12L9-25H13', straw, 3, INK);
  lit(ctx, 'M-13-9H13L10 21Q9.5 24 6 24H-6Q-9.5 24-10 21z', GLASS, { inside: (ctx) => {
    ctx.fillStyle = color; ctx.fill(new Path2D('M-14-4Q-7-6 0-4.4T14-4.6V26H-14z'));
    rod(ctx, 'M-13-4Q-7-6 0-4.4T13-4.6', mix(color, '#ffffff', 0.5), 1.4);
    inside(ctx);
  } });
  lit(ctx, 'M-15-8V-11.5H15V-8z', CREAM, { line: 1.5 });
  shine(ctx, 'M-9.5-3L-7.5 17', 2.4, 0.6);
}
const cubes = (ctx: Ctx, spots: readonly (readonly [number, number, number])[]): void => { for (const [x, y, t] of spots) at(ctx, x, y, 1, t, () => lit(ctx, rr(-3.6, -3.6, 7.2, 7.2, 1.8), ICE, { line: 1, shade: 0.3 })); };

/** A paper tray, seen from the front, with food heaped in it. */
function boat(ctx: Ctx, color: string, food: () => void): void {
  food();
  lit(ctx, 'M-22 5H22L17 21Q16 23 13 23H-13Q-16 23-17 21z', color);
  rod(ctx, 'M-18 11H18', mix(color, '#ffffff', 0.45), 2.2);
  shine(ctx, 'M-17 8L-14 18', 1.8, 0.5);
}

const ART: Record<string, (ctx: Ctx, color: string) => void> = {
  banana_milk: (ctx, c) => cup(ctx, c, '#2fc9bd', (ctx) => at(ctx, 1, 11, 0.62, -0.3, () => { lit(ctx, 'M-12-6C-8 6 6 9 13 0C14-2 12-3 10-2C4 3-5 1-8-8C-9-10-13-9-12-6z', '#ffd23f'); })),
  yuzu_ade: (ctx, c) => cup(ctx, c, PINK, (ctx) => { cubes(ctx, [[-5, 1, 0.3], [5, 3, -0.4]]); lit(ctx, oval(0, 12, 6.5), '#ffe08a', { line: 1.3 }); for (let i = 0; i < 6; i++) at(ctx, 0, 12, 1, i * 1.047, () => rod(ctx, 'M0-1V-5', '#f5a41f', 1)); }),
  strawberry_milk: (ctx, c) => cup(ctx, c, '#5b46c9', (ctx) => { lit(ctx, 'M0 18C-7 13-7 6 0 6C7 6 7 13 0 18z', '#e8384f', { line: 1.3 }); lit(ctx, 'M-4 6L0 3L4 6L0 8z', '#4fa84a', { line: 1 }); }),
  barley_tea: (ctx, c) => cup(ctx, c, '#ffc24b', (ctx) => cubes(ctx, [[-5, 0, 0.3], [4, 2, -0.4], [-1, 9, 0.8]])),
  tteokbokki: (ctx, c) => boat(ctx, '#f4f0ff', () => {
    lit(ctx, 'M-20 8C-20-6-8-13 0-13C8-13 20-6 20 8z', c);
    for (const [x, y, t] of [[-10, -4, 0.5], [2, -9, -0.3], [11, -2, 0.7], [-2, 2, -0.5]] as const) at(ctx, x, y, 1, t, () => { lit(ctx, rr(-8, -3.4, 16, 6.8, 3.4), mix(c, '#ffd9b0', 0.32), { line: 1.4 }); shine(ctx, 'M-5-1.4H3', 1.4, 0.6); });
    for (const [x, y] of [[-5, -8], [7, -6], [-13, 2], [6, 1]]) lit(ctx, rr(x, y, 4, 2.2, 1), '#4faa4a', { line: 0.8 });
  }),
  corn_cheese: (ctx, c) => { lit(ctx, oval(0, 8, 24, 14), PAN); rod(ctx, 'M-24 6H-29M24 6H29', PAN, 5, INK); lit(ctx, oval(0, 4, 20, 11), '#fff0b8', { warm: true, inside: (ctx) => { for (let i = 0; i < 46; i++) lit(ctx, oval(-18 + noise(i * 3) * 36, -5 + noise(i * 3 + 1) * 19, 2.6, 2), mix(c, '#f0a01e', noise(i) * 0.5), { line: 0.8, unit: 0.1 }); } }); rod(ctx, 'M-9 2Q-3-3 3 2T13 1', '#fffbe6', 2.6); },
  butter_fries: (ctx, c) => boat(ctx, '#ff6f9f', () => { for (let i = 0; i < 9; i++) at(ctx, -16 + i * 4, 8, 1, (i - 4) * 0.075, () => { lit(ctx, rr(-2.4, -24 - noise(i * 5) * 7, 4.8, 28, 1.2), mix(c, '#fff0b8', noise(i) * 0.4), { line: 1.3, warm: true }); }); }),
  spicy_chicken: (ctx, c) => boat(ctx, '#ffd257', () => { for (const [x, y, r] of [[-11, 0, 9], [11, 0, 9], [0, -7, 10], [-1, 4, 9]] as const) lit(ctx, oval(x, y, r, r * 0.85), mix(c, '#e8702a', 0.35), { warm: true, inside: (ctx) => { for (let i = 0; i < 9; i++) lit(ctx, oval(x - r + noise(i * 3) * r * 2, y - r + noise(i * 3 + 1) * r * 2, 1.4, 1), mix(c, '#ffb060', 0.6), { line: 0 }); } }); for (const [x, y] of [[-6, -9], [8, -3], [-12, 0]]) lit(ctx, oval(x, y, 1.6, 1), '#fff0c8', { line: 0.7 }); }),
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
      const turn = noise(k + 9) * 3;
      ellipse(ctx, x + 0.8, y + 1.6, size + 0.6, size * 0.7 + 0.6, 'rgba(60,20,30,.45)', turn);
      ellipse(ctx, x, y, size, size * 0.7, mix(color, '#7a3a1a', noise(k + 4) * 0.28), turn);
      ellipse(ctx, x - size * 0.22, y - size * 0.24, size * 0.5, size * 0.28, 'rgba(255,255,255,.5)', turn);
    }
  }
}

/** The far side of the glass, then the near side with the light on it. Both are painted round the middle of the glass. */
const SHAPE = `M${-CUP.high} -140L${-CUP.low} 118Q${-CUP.low + 2} 134 ${-CUP.low + 18} 134H${CUP.low - 18}Q${CUP.low - 2} 134 ${CUP.low} 118L${CUP.high} -140z`;
function glassBack(c: Ctx): void {
  const g = c.createLinearGradient(-CUP.high, 0, CUP.high, 0);
  for (const [p, q] of [[0, 'rgba(196,216,248,.72)'], [0.14, 'rgba(226,240,255,.36)'], [0.5, 'rgba(226,240,255,.24)'], [0.86, 'rgba(206,224,252,.4)'], [1, 'rgba(150,172,220,.75)']] as const) g.addColorStop(p, q);
  c.fillStyle = g; c.fill(new Path2D(SHAPE));
  c.fillStyle = 'rgba(70,84,150,.28)'; c.fill(oval(0, -140, CUP.high, 11));
  c.strokeStyle = '#4c5a90'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, Math.PI, Math.PI * 2); c.stroke();
}
function glassFront(c: Ctx): void {
  const shape = new Path2D(SHAPE);
  c.save(); c.clip(shape);
  // Thicker glass bends the light at the sides and in the base.
  const g = c.createLinearGradient(-CUP.high, 0, CUP.high, 0);
  for (const [p, q] of [[0, 'rgba(70,84,150,.5)'], [0.07, 'rgba(255,255,255,.12)'], [0.3, 'rgba(255,255,255,0)'], [0.72, 'rgba(255,255,255,0)'], [0.9, 'rgba(60,60,120,.16)'], [1, 'rgba(50,60,130,.52)']] as const) g.addColorStop(p, q);
  c.fillStyle = g; c.fillRect(-100, -150, 200, 300);
  const base = c.createLinearGradient(0, 112, 0, 134);
  base.addColorStop(0, 'rgba(255,255,255,.55)'); base.addColorStop(0.35, 'rgba(190,210,245,.35)'); base.addColorStop(1, 'rgba(70,84,150,.6)');
  c.fillStyle = base; c.fill(new Path2D('M-90 118Q0 130 90 118V140H-90z'));
  c.filter = `blur(${1.2 * c.getTransform().a}px)`;
  c.fillStyle = 'rgba(255,255,255,.62)'; c.fill(new Path2D('M-75-112Q-68-116-61-112L-50 78Q-54 86-59 78z'));
  c.fillStyle = 'rgba(255,255,255,.34)'; c.fill(new Path2D('M-50-108H-44L-38 40H-42z'));
  c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(new Path2D('M76-100L81-98L65 90L61 86z'));
  c.restore();
  c.lineJoin = 'round'; c.strokeStyle = '#4c5a90'; c.lineWidth = 3; c.stroke(new Path2D(SHAPE.replace('z', '')));
  c.strokeStyle = '#6f80b6'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, 0, Math.PI); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, 0.1, Math.PI - 0.1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -140, CUP.high, 11, 0, Math.PI + 0.1, Math.PI * 2 - 0.1); c.stroke();
}
/** Half as tall again as the glass is wide, so nothing is cut off. */
const pane = (ctx: Ctx, part: string, draw: (c: Ctx) => void): void => stamp(ctx, `glass:${part}`, CUP.x, 422, 1, draw, 104, { tall: 160, glow: false, most: 4 });

/** `glow` lights the line up while pouring, and `sway` tips the surface a little. `fall` is how far the last cube has dropped. */
export function drawCup(ctx: Ctx, e: Extra, { pouring = false, glow = 0, sway = 0, fall = 1 }: { pouring?: boolean; glow?: number; sway?: number; fall?: number } = {}): void {
  const { color } = extraItem(e.id);
  const { x, floor, rim, low, high } = CUP;
  const shape = new Path2D();
  shape.addPath(new Path2D(SHAPE), new DOMMatrix().translate(x, 422));
  ellipse(ctx, x + 8, floor + 14, low + 32, 15, 'rgba(20,15,46,.22)'); ellipse(ctx, x + 3, floor + 11, low + 8, 9, 'rgba(20,15,46,.4)');
  pane(ctx, 'back', glassBack);
  ctx.save();
  ctx.clip(shape);
  const top = cupY(e.fill);
  const cube = (i: number) => { const sunk = floor - 26 - i * 34; const y = e.fill > 0 ? Math.min(sunk, top + 16 + i * 5) : sunk; return { x: x + [-24, 26, -6][i % 3], y: Math.max(y, rim + 14) - (i === e.ice - 1 ? (1 - fall ** 2) * 230 : 0) }; };
  if (e.fill > 0) {
    const g = ctx.createLinearGradient(0, top, 0, floor);
    g.addColorStop(0, mix(color, '#ffffff', 0.24)); g.addColorStop(0.25, color); g.addColorStop(1, mix(color, '#7a3a1a', 0.26));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - high, top + sway); ctx.quadraticCurveTo(x, top - 6, x + high, top - sway); ctx.lineTo(x + high, floor + 10); ctx.lineTo(x - high, floor + 10); ctx.closePath(); ctx.fill();
    // Darker where it curves away.
    const round = ctx.createLinearGradient(x - high, 0, x + high, 0);
    round.addColorStop(0, 'rgba(90,30,30,.34)'); round.addColorStop(0.3, 'rgba(255,255,255,.1)'); round.addColorStop(0.62, 'rgba(90,30,30,0)'); round.addColorStop(1, 'rgba(90,30,30,.42)');
    ctx.fillStyle = round; ctx.fillRect(x - high, top, high * 2, floor + 10 - top);
    const half = halfAt(top);
    ellipse(ctx, x, top + 1.5, half, 10, mix(color, '#7a3a1a', 0.3)); ellipse(ctx, x, top, half, 9, mix(color, '#ffffff', 0.45)); ellipse(ctx, x - half * 0.3, top - 2, half * 0.45, 3.4, 'rgba(255,255,255,.4)');
  }
  for (let i = 0; i < e.ice; i++) {
    const c = cube(i);
    // Sunk in the drink, a cube takes on some of its colour.
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate([0.25, -0.3, 0.6][i % 3]); ctx.globalAlpha *= e.fill > 0 && c.y > top + 24 ? 0.55 : 0.88;
    stamp(ctx, 'cube', 0, 0, 1, (g) => {
      solid(g, rr(-19, -19, 38, 38, 9), '#dcefff', { round: 7, gloss: 0.9, tight: 16, tone: 0.12, grain: 0.12, line: 1.4, ink: '#6f9ac8', dusk: '#4a78b8', inside: (h) => { const f = h.createRadialGradient(3, 4, 1, 2, 3, 20); f.addColorStop(0, 'rgba(255,255,255,.85)'); f.addColorStop(1, 'rgba(180,214,246,.2)'); h.fillStyle = f; h.fillRect(-20, -20, 40, 40); } });
      for (const d of ['M-3 9L2 1L8-1', 'M2 1L-3-5']) rod(g, d, 'rgba(255,255,255,.8)', 1.1);
    }, 23, { glow: false, most: 4 });
    ctx.restore();
  }
  if (pouring) for (let i = 0; i < 9; i++) { const r = 2.5 + noise(i + 3) * 3; const bx = x + (noise(i + Math.floor(e.fill * 40)) - 0.5) * 70, by = top + 6 + noise(i * 3) * 30; ellipse(ctx, bx, by, r, r, 'rgba(255,255,255,.4)'); ellipse(ctx, bx - r * 0.3, by - r * 0.3, r * 0.35, r * 0.35, 'rgba(255,255,255,.95)'); }
  sprinkles(ctx, e, (u, v) => [x + (u * 2 - 1) * halfAt(top) * 0.88, top - 5 + v * 11], 4);
  ctx.restore();
  // Left too long, it runs over the rim.
  if (e.fill >= 1) for (const [d, len] of [[-0.97, 150], [-0.7, 70], [0.55, 90], [0.97, 190]]) { const r = { x: x + d * high - 7, y: rim - 16, w: 14, h: len }; box(ctx, r, 7, mix(color, '#7a3a1a', 0.35)); box(ctx, { ...r, w: 11.5, h: len - 2 }, 6, color); box(ctx, { x: r.x + 2.5, y: r.y + 5, w: 3, h: len - 16 }, 1.5, 'rgba(255,255,255,.6)'); }
  pane(ctx, 'front', glassFront);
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
      ctx.lineJoin = 'round'; ctx.fillStyle = '#27c46b'; ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke(); ctx.fill();
    }
  }
}

/** The flat pan sides warm up in. */
export const PANR = { x: 505, y: 420, rx: 188, ry: 122 };

/** A heavy black skillet with a wooden handle, painted round its middle. */
function skillet(c: Ctx): void {
  const { rx, ry } = PANR;
  const iron = { gloss: 0.5, tight: 12, dusk: '#0a0a20', ink: '#0d0c22' };
  ellipse(c, 10, 22, rx + 26, ry + 20, 'rgba(14,10,36,.22)'); ellipse(c, 6, 17, rx + 19, ry + 16, 'rgba(14,10,36,.4)');
  solid(c, rr(rx + 2, -13, 44, 26, 7), '#8f97b2', { ...iron, round: 9, gloss: 0.9, line: 2 });
  solid(c, rr(rx + 36, -19, 84, 38, 17), '#8a5836', { round: 17, gloss: 0.4, tight: 14, bump: 0.3, grain: 0.05, tone: 0.2, line: 2.4, ink: '#2e1812', dusk: '#3a1420', inside: (g) => { for (let i = 0; i < 9; i++) rod(g, `M${rx + 34} ${-17 + i * 4.4}q40 ${noise(i) * 8 - 4} 90 0`, i % 2 ? 'rgba(60,26,16,.4)' : 'rgba(232,176,120,.3)', 1.5); } });
  solid(c, oval(0, 0, rx + 25, ry + 23), '#474c68', { ...iron, round: 9, tall: 0.9, line: 2.6, tone: 0.1, grain: 0.03, inside: (g) => { const f = g.createLinearGradient(-rx, -ry, rx, ry); for (const [p, q] of [[0, 'rgba(255,255,255,.32)'], [0.3, 'rgba(20,20,50,.2)'], [0.55, 'rgba(255,255,255,.12)'], [1, 'rgba(8,8,30,.5)']] as const) f.addColorStop(p, q); g.fillStyle = f; g.fillRect(-240, -170, 480, 340); } });
  const well = c.createRadialGradient(20, 30, 40, 0, 0, rx + 12);
  well.addColorStop(0, '#34384e'); well.addColorStop(0.8, '#20233a'); well.addColorStop(1, '#0f1024');
  c.fillStyle = well; c.fill(oval(0, -2, rx + 11, ry + 10));
  for (const y of [-9.5, 9.5]) solid(c, oval(rx + 17, y * 1.1, 4, 3.4), '#c3c9e4', { round: 3, gloss: 0.9, line: 0.8, ink: '#0d0c22', reach: 220 });
}

export const drawSkillet = (ctx: Ctx): void => stamp(ctx, 'skillet', PANR.x + 40, PANR.y, 1, (c) => { c.translate(-40, 0); skillet(c); }, 274, { tall: 172, glow: false, most: 2 });

/** How pale a side is before it is warm. Rice cakes are in their sauce from the start, to look like their picture. */
const COLD: Record<string, number> = { tteokbokki: 0.3 };
/** Cold, warm or burnt colour, in steps so that each only has to be painted once. */
function doneness(e: Extra): { tone: string; step: string; warmth: number } {
  const { target, window, late } = BALANCE.extras.cook;
  const { color } = extraItem(e.id);
  const heat = Math.round(clamp(e.cook / target, 0, 1) * 6), burnt = Math.round(clamp((e.cook - target - window) / late, 0, 1) * 6);
  return { tone: mix(mix(mix(color, '#fff6e0', COLD[e.id] ?? 0.72), color, heat / 6), '#241014', (burnt / 6) * 0.85), step: `${heat}.${burnt}`, warmth: burnt ? 0 : heat / 6 };
}

const TURNS = 8;
/** One piece of a side, already turned, so that the light always comes from the same way. */
function morsel(ctx: Ctx, id: string, i: number, tone: string, step: string, x: number, y: number, scale = 1): void {
  const kind = i % TURNS;
  stamp(ctx, `morsel:${id}:${kind}:${step}`, x, y, scale, (c) => {
    const k = c.getTransform().a;
    const dye = mix(tone, kind % 2 ? '#ffffff' : '#5b2a10', noise(kind * 5 + 1) * 0.16);
    const look = { dusk: mix(dye, '#4a1020', 0.8), ink: mix(dye, '#2a0c18', 0.72), line: 1.2, gloss: 0.6, tight: 18 };
    const [d, o] = id === 'corn_cheese' ? ['M-9.5 2C-10-6-4-8.6 2-8C8-7.4 11-2 9 4C6 9-7 9-9.5 2z', { ...look, round: 6, tone: 0.14, grain: 0.2 }] as const
      : id === 'spicy_chicken' ? ['M-26 3C-29-9-18-20-6-19C2-25 20-20 24-9C31 0 25 14 13 16C5 23-8 20-13 17C-22 17-26 11-26 3z', { ...look, round: 15, bump: 3.2, grain: 0.2, tone: 0.5, gloss: 0.75 }] as const
      : id === 'butter_fries' ? ['M-37-5.5L36-6.5Q38.5-6 38 0L37 6L-36 6.5Q-38 6-37.6 0z', { ...look, round: 4, bump: 0.7, grain: 0.16, tone: 0.3, gloss: 0.4 }] as const
      : ['M-21-11.5H21Q31-11 31 0T21 11.5H-21Q-31 11-31 0T-21-11.5z', { ...look, round: 11, tone: 0.1, grain: 0.08, gloss: 0.85, tight: 22 }] as const;
    c.rotate((kind / TURNS) * Math.PI + noise(kind + 30) * 0.3);
    c.save(); c.shadowColor = 'rgba(40,8,20,.75)'; c.shadowBlur = 5 * k; c.shadowOffsetX = 1.5 * k; c.shadowOffsetY = 3.5 * k; c.fillStyle = dye; c.fill(new Path2D(d)); c.restore();
    solid(c, d, dye, { ...o, seed: kind + 3, inside: id === 'corn_cheese' ? (g) => { g.fillStyle = 'rgba(255,255,255,.4)'; g.fill(oval(-7, 3, 4, 3)); } : undefined });
  }, id === 'corn_cheese' ? 18 : 48, { glow: false, most: 2 });
}

/** A slice of spring onion. */
const scallion = (ctx: Ctx, i: number, x: number, y: number, scale: number): void => stamp(ctx, `scallion:${i % 4}`, x, y, scale, (c) => { c.rotate(i % 4); solid(c, 'M-9-3.5L7-5Q10 0 7 4.5L-9 4.5Q-11 0-9-3.5z', '#5cb04c', { round: 3.5, gloss: 0.6, tone: 0.2, line: 0.9, dusk: '#0c4a30', drop: 1, reach: 14, inside: (g) => { g.fillStyle = 'rgba(224,248,190,.75)'; g.fillRect(-9, -1.4, 18, 2.4); } }); }, 14, { glow: false, most: 2 });

/** Pale when cold, its own colour once ready, and black if it is forgotten. */
export function drawSidePan(ctx: Ctx, e: Extra, wobble = 0): void {
  const { x, y, rx, ry } = PANR;
  const { id } = e;
  drawSkillet(ctx);
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
  const { tone, step, warmth } = doneness(e);
  // What it is lying in: sauce, butter or melted cheese, darker towards the edge.
  const bed = ctx.createRadialGradient(x - 40, y - 40, 20, x, y, rx);
  bed.addColorStop(0, mix(tone, '#8a4a20', 0.16)); bed.addColorStop(0.75, mix(tone, '#6a2c18', 0.4)); bed.addColorStop(1, mix(tone, '#2a0c14', 0.68));
  ctx.fillStyle = bed; ctx.fillRect(x - rx, y - ry, rx * 2, ry * 2);
  const count = id === 'corn_cheese' ? 300 : id === 'butter_fries' ? 92 : id === 'spicy_chicken' ? 46 : 44;
  for (let i = 0; i < count; i++) {
    const a = noise(i * 3) * Math.PI * 2, d = Math.sqrt(noise(i * 3 + 1)) * 0.97;
    morsel(ctx, id, i, tone, step, x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry + Math.sin(wobble * 9 + i) * (wobble ? 2.5 : 0));
  }
  if (id === 'corn_cheese' && warmth) {
    // Cheese melts in between as it warms up.
    ctx.lineCap = 'round';
    for (let i = 0; i < 13; i++) { const a = noise(i + 40) * 6.3, d = Math.sqrt(noise(i + 60)) * 0.8; const cx = x + Math.cos(a) * d * rx, cy = y + Math.sin(a) * d * ry, l = 26 + noise(i + 80) * 40; for (const [w, tint, dy] of [[13, 'rgba(196,120,40,.35)', 2.5], [10, `rgba(255,244,206,${0.85 * warmth})`, 0], [3, `rgba(255,255,255,${0.8 * warmth})`, -2]] as const) { ctx.strokeStyle = tint; ctx.lineWidth = w * warmth; ctx.beginPath(); ctx.moveTo(cx - l, cy + dy); ctx.quadraticCurveTo(cx, cy - 12 + dy, cx + l, cy + 5 + dy); ctx.stroke(); } }
  }
  if (id === 'tteokbokki') for (let i = 0; i < 16; i++) { const a = noise(i + 140) * 6.3, d = Math.sqrt(noise(i + 160)) * 0.86; scallion(ctx, i, x + Math.cos(a) * d * rx, y + Math.sin(a) * d * ry, 1); }
  sprinkles(ctx, e, (u, v) => [x + (u * 2 - 1) * rx * 0.94, y + (v * 2 - 1) * ry * 0.9], 5);
  // The near wall of the pan shades the far edge.
  const shade = ctx.createLinearGradient(0, y - ry, 0, y - ry + 46);
  shade.addColorStop(0, 'rgba(14,8,30,.5)'); shade.addColorStop(1, 'rgba(14,8,30,0)');
  ctx.fillStyle = shade; ctx.fillRect(x - rx, y - ry, rx * 2, 48);
  ctx.restore();
}

/** What a side is made from, filling its tin before it goes in the pan. */
export function paintRaw(ctx: Ctx, id: string): void {
  const { color } = extraItem(id);
  const tone = id === 'tteokbokki' ? mix(color, '#fff6e0', COLD[id]) : id === 'spicy_chicken' ? mix(color, '#f0b060', 0.42) : mix(color, '#fff6e0', 0.2);
  sunk(ctx, mix(color, '#4a1420', 0.5), () => {
    lay({ corn_cheese: 160, butter_fries: 44, spicy_chicken: 27 }[id] ?? 34, (x, y, i) => morsel(ctx, id, Math.floor(noise(i * 5 + 3) * 64), tone, 'heap', x, y, 0.42), id === 'corn_cheese' ? -10 : -7);
    if (id === 'tteokbokki') for (let i = 0; i < 11; i++) scallion(ctx, i, -36 + noise(i + 11) * 72, -6 + noise(i + 71) * 24, 0.5);
    if (id === 'corn_cheese') for (let i = 0; i < 16; i++) solid(ctx, rr(-34 + noise(i + 5) * 58, -8 + noise(i + 25) * 27, 11, 3, 1.4), '#fff4cc', { round: 1.5, gloss: 0.4, line: 0.5, drop: 0.6, dusk: '#b06a20' });
  });
}

/** The same cup and pan at another place and size. A cup goes by the middle of its base, and a pan by its middle. */
export const cupAt = (ctx: Ctx, e: Extra, x: number, y: number, scale: number, look: Parameters<typeof drawCup>[2] = {}): void =>
  at(ctx, x, y, scale, 0, () => { ctx.translate(-CUP.x, -CUP.floor); drawCup(ctx, e, look); });
export const panAt = (ctx: Ctx, e: Extra, x: number, y: number, scale: number, wobble = 0): void =>
  at(ctx, x, y, scale, 0, () => { ctx.translate(-PANR.x, -PANR.y); drawSidePan(ctx, e, wobble); });

const STEEL = { gloss: 0.85, tight: 16, dusk: '#1c1c46', ink: '#2a2850' };
/** A panel of light down something smooth, `w` either side of the middle. */
const gleam = (c: Ctx, x: number, w: number, y: number, h: number, stops: readonly (readonly [number, string])[]): void => { const g = c.createLinearGradient(x - w, 0, x + w, 0); for (const [p, q] of stops) g.addColorStop(p, q); c.fillStyle = g; c.fillRect(x - w, y, w * 2, h); };

/** The alcove a cup stands in, with its drip tray. Painted round the middle of `w` by `h`. */
function alcove(c: Ctx, w: number, h: number, shut: boolean, lit: boolean): void {
  const l = -w / 2 + 4, t = -h / 2 + 94, W = w - 8, H = h - 98;
  const hole = rr(l, t, W, H, 10);
  const g = c.createLinearGradient(0, t, 0, t + H);
  g.addColorStop(0, lit ? '#0f3d48' : '#0c0a26'); g.addColorStop(1, lit ? '#2f8b8e' : '#3a3a68');
  c.fillStyle = g; c.fill(hole);
  c.save(); c.clip(hole);
  gleam(c, 0, W / 2, t, H, [[0, 'rgba(6,4,24,.65)'], [0.16, 'rgba(6,4,24,.1)'], [0.4, 'rgba(255,255,255,.1)'], [0.7, 'rgba(255,255,255,.02)'], [0.86, 'rgba(6,4,24,.1)'], [1, 'rgba(6,4,24,.6)']]);
  if (shut) for (let y = t; y < t + H; y += 12) {
    const s = c.createLinearGradient(0, y, 0, y + 12);
    s.addColorStop(0, '#9aa2c0'); s.addColorStop(0.35, '#7a82a4'); s.addColorStop(0.85, '#4c5278'); s.addColorStop(1, '#23254a');
    c.fillStyle = s; c.fillRect(l, y, W, 12);
  } else {
    // The floor of it is a steel grille for drips.
    const f = t + H - 24;
    const s = c.createLinearGradient(0, f, 0, f + 24);
    s.addColorStop(0, '#6d7596'); s.addColorStop(0.5, '#c2c9de'); s.addColorStop(1, '#7c84a4');
    c.fillStyle = s; c.fill(new Path2D(`M${l + 7} ${f}H${l + W - 7}L${l + W} ${f + 24}H${l}z`));
    for (let i = 1; i < 11; i++) { const x = l + (W * i) / 11; rod(c, `M${x * 0.93} ${f + 5}L${x} ${f + 17}`, '#23254a', 2.2); }
  }
  const shade = c.createLinearGradient(0, t, 0, t + 34);
  shade.addColorStop(0, 'rgba(6,4,24,.75)'); shade.addColorStop(1, 'rgba(6,4,24,0)');
  c.fillStyle = shade; c.fillRect(l, t, W, 34);
  c.restore();
  c.strokeStyle = lit ? TEAL : '#4a1838'; c.lineWidth = lit ? 5 : 2.5; c.stroke(hole);
  if (!lit) { c.strokeStyle = 'rgba(255,214,232,.6)'; c.lineWidth = 1.2; c.stroke(rr(l - 2, t - 1, W + 4, H + 3.5, 12)); }
  // The round button over it, in a steel ring.
  const y = -h / 2 + 41;
  solid(c, oval(0, y, 34, 34), shut ? '#7a82a4' : '#c6cde2', { ...STEEL, round: 5, line: 1.4, drop: 2 });
  if (shut) return;
  const d = c.createRadialGradient(-8, y - 10, 2, 0, y, 30);
  d.addColorStop(0, '#ffffff'); d.addColorStop(1, '#d3daf0');
  c.fillStyle = d; c.fill(oval(0, y, 29, 29));
  c.strokeStyle = 'rgba(42,40,80,.5)'; c.lineWidth = 1.2; c.stroke(oval(0, y, 29, 29));
}

/** One tap on the drinks machine: its button, its spout, and what is flowing out of it, down to `to`. */
export function drawBay(ctx: Ctx, r: Rect, id: string | null, { flow = false, to = 0, lit = false, wide = 13 } = {}): void {
  const x = r.x + r.w / 2;
  const ice = id === 'ice';
  stamp(ctx, `bay:${id ? 'open' : 'shut'}:${Math.round(r.w)}x${Math.round(r.h)}:${lit}`, x, r.y + r.h / 2, 1, (c) => alcove(c, r.w, r.h, !id, lit), Math.ceil(r.w / 2) + 4, { tall: Math.ceil(r.h / 2) + 4, glow: false, most: 2 });
  // Nothing to pour here yet: the shutter is down.
  if (!id) return;
  if (flow && !ice) {
    const { color } = extraItem(id);
    const g = ctx.createLinearGradient(x - wide / 2, 0, x + wide / 2, 0);
    g.addColorStop(0, mix(color, '#5a2010', 0.4)); g.addColorStop(0.28, mix(color, '#ffffff', 0.75)); g.addColorStop(0.45, color); g.addColorStop(1, mix(color, '#5a2010', 0.45));
    // It narrows a little as it falls.
    const top = r.y + 110;
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x - wide / 2, top); ctx.quadraticCurveTo(x - wide * 0.36, top + 24, x - wide * 0.38, to); ctx.lineTo(x + wide * 0.38, to); ctx.quadraticCurveTo(x + wide * 0.36, top + 24, x + wide / 2, top); ctx.fill();
  }
  stamp(ctx, ice ? 'spout:ice' : 'spout', x, r.y + 100, 1, (c) => {
    if (ice) { solid(c, 'M-23-13H23L18 15H-18z', '#b4bcd6', { ...STEEL, round: 6, line: 1.4 }); c.fillStyle = '#15132e'; c.fill(new Path2D('M-15 9H15L14 15H-14z')); return; }
    solid(c, rr(-14, -14, 28, 13, 4), '#aeb6d0', { ...STEEL, round: 5, line: 1.3 });
    solid(c, 'M-9-3H9L7.5 13Q0 16-7.5 13z', '#cfd6ea', { ...STEEL, round: 7, line: 1.3 });
    c.fillStyle = '#15132e'; c.fill(oval(0, 12.6, 5.6, 1.7));
  }, 28, { tall: 18, glow: false, most: 4 });
  if (flow) { ctx.save(); ctx.shadowColor = '#fff0b0'; ctx.shadowBlur = 16; ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, r.y + 41, 30, 30, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  if (ice) stamp(ctx, 'bay:cubes', x, r.y + 41, 1.15, (c) => { for (const [dx, dy, t] of [[-8, 4, 0.4], [8, 3, -0.3], [0, -8, 0.1]]) at(c, dx, dy, 1, t, () => solid(c, rr(-7.6, -7.6, 15.2, 15.2, 3.6), '#d3ebff', { round: 3.5, gloss: 0.9, tight: 16, line: 0.9, ink: '#5f8cbc', dusk: '#4a78b8', drop: 0.8 })); }, 24, { glow: false, most: 4 });
  else stamp(ctx, id, x, r.y + 41, 1.08, (c) => paintExtra(c, id));
}

/** The cabinet the taps are in: pink enamel over steel, standing on rubber feet. */
export function drawMachine(ctx: Ctx, r: Rect): void {
  const { w, h } = r;
  stamp(ctx, `machine:${Math.round(w)}x${Math.round(h)}`, r.x + w / 2, r.y + h / 2, 1, (c) => {
    const l = -w / 2, t = -h / 2, k = c.getTransform().a;
    c.save(); c.filter = `blur(${7 * k}px)`; c.fillStyle = 'rgba(16,14,44,.6)'; c.fillRect(l + 4, -t - 12, w + 4, 20); c.restore();
    for (const x of [l + 34, -l - 34]) solid(c, rr(x - 18, -t - 6, 36, 13, 4), '#2a2a44', { round: 5, gloss: 0.3, line: 1, ink: '#0f0e24' });
    const body = rr(l, t, w, h, 18);
    const g = c.createLinearGradient(0, t, 0, -t);
    for (const [p, q] of [[0, '#ffd3e4'], [0.035, '#ffb3d0'], [0.07, '#f58db6'], [0.3, '#fbaecb'], [0.325, '#d9648f'], [0.36, '#c9517f'], [1, '#8f2f5c']] as const) g.addColorStop(p, q);
    c.fillStyle = g; c.fill(body);
    c.save(); c.clip(body);
    // Round edges, and a soft reflection of the stall lights.
    gleam(c, 0, w / 2, t, h, [[0, 'rgba(90,16,60,.5)'], [0.018, 'rgba(255,240,248,.55)'], [0.05, 'rgba(255,255,255,.06)'], [0.95, 'rgba(90,16,60,0)'], [1, 'rgba(70,10,60,.6)']]);
    c.fillStyle = 'rgba(255,255,255,.16)'; c.fill(new Path2D(`M${l + w * 0.12} ${t}h${w * 0.16}l-34 88h${-w * 0.16}zM${l + w * 0.33} ${t}h${w * 0.04}l-34 88h${-w * 0.04}z`));
    c.restore();
    // A steel trim under the buttons.
    const trim = c.createLinearGradient(0, t + 90, 0, t + 96);
    trim.addColorStop(0, '#f4f6ff'); trim.addColorStop(0.5, '#a5adca'); trim.addColorStop(1, '#535a80');
    c.fillStyle = trim; c.fillRect(l + 2, t + 90, w - 4, 5);
    rod(c, `M${l + 18} ${t + 4}H${-l - 18}`, 'rgba(255,255,255,.9)', 2.4);
    c.strokeStyle = '#5a1840'; c.lineWidth = 2.4; c.stroke(body);
  }, Math.ceil(w / 2) + 14, { tall: Math.ceil(h / 2) + 18, glow: false, most: 2 });
}

/** The empty glass a drink starts with, standing on `y`. While it is `out`, only its place is left. */
export const drawFreshCup = (ctx: Ctx, x: number, y: number, scale: number, out: boolean): void => at(ctx, x, y, scale, 0, () => {
  ellipse(ctx, 8, 14, CUP.low + 32, 15, 'rgba(20,15,46,.22)'); ellipse(ctx, 3, 11, CUP.low + 8, 9, 'rgba(20,15,46,.4)');
  if (out) return;
  ctx.translate(-CUP.x, -CUP.floor);
  pane(ctx, 'back', glassBack); pane(ctx, 'front', glassFront);
});

/** The table-top stove: black glass in a steel frame, with a knob for each burner. */
export function drawHob(ctx: Ctx, r: Rect, lit: boolean): void {
  const { w, h } = r;
  stamp(ctx, `hob:${lit}`, r.x + w / 2, r.y + h / 2, 1, (c) => {
    const l = -w / 2, t = -h / 2, k = c.getTransform().a;
    const edge = rr(l, t, w, h, 16);
    c.save(); c.shadowColor = 'rgba(16,14,44,.65)'; c.shadowBlur = 11 * k; c.shadowOffsetX = 3 * k; c.shadowOffsetY = 7 * k; c.fillStyle = '#8a92ae'; c.fill(edge); c.restore();
    const g = c.createLinearGradient(l, t, -l, -t);
    for (const [p, q] of [[0, '#eef1fb'], [0.25, '#aab2cc'], [0.5, '#d9deee'], [0.75, '#949cba'], [1, '#c2c9de']] as const) g.addColorStop(p, q);
    c.fillStyle = g; c.fill(edge); c.strokeStyle = lit ? TEAL : '#2a2850'; c.lineWidth = lit ? 5 : 2; c.stroke(edge);
    const pane = rr(l + 9, t + 9, w - 18, h - 18, 10);
    const b = c.createLinearGradient(l, t, -l * 0.4, -t);
    b.addColorStop(0, '#34385a'); b.addColorStop(0.45, '#17182f'); b.addColorStop(1, '#10101f');
    c.fillStyle = b; c.fill(pane);
    c.save(); c.clip(pane); c.fillStyle = 'rgba(190,205,255,.07)'; c.fill(new Path2D(`M${l + 40} ${t}h90L${l + 10} ${-t}h-90zM${l + 230} ${t}h34L${l + 150} ${-t}h-34z`)); c.restore();
    c.strokeStyle = '#0a0a1c'; c.lineWidth = 1.6; c.stroke(pane);
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1; c.stroke(rr(l + 2.5, t + 2.5, w - 5, h - 5, 14));
  }, Math.ceil(w / 2) + 16, { tall: Math.ceil(h / 2) + 20, glow: false, most: 2 });
}

/** A black rubber bar mat, for whatever is waiting for its topping. */
export function drawBarMat(ctx: Ctx, r: Rect): void {
  const { w, h } = r;
  stamp(ctx, 'barmat', r.x + w / 2, r.y + h / 2, 1, (c) => {
    const l = -w / 2, t = -h / 2, k = c.getTransform().a;
    const edge = rr(l, t, w, h, 16);
    c.save(); c.shadowColor = 'rgba(16,14,44,.6)'; c.shadowBlur = 8 * k; c.shadowOffsetX = 2 * k; c.shadowOffsetY = 5 * k; c.fillStyle = '#1b1a34'; c.fill(edge); c.restore();
    const g = c.createLinearGradient(l, t, -l, -t); g.addColorStop(0, '#3a3a5e'); g.addColorStop(1, '#1d1c38');
    c.fillStyle = g; c.fill(edge);
    c.strokeStyle = 'rgba(170,176,220,.4)'; c.lineWidth = 1.4; c.stroke(rr(l + 2, t + 2, w - 4, h - 4, 14));
    const bed = rr(l + 10, t + 10, w - 20, h - 20, 9);
    c.fillStyle = '#17162e'; c.fill(bed);
    c.save(); c.clip(bed);
    for (let y = t + 17; y < -t - 10; y += 11) for (let x = l + 17; x < -l - 10; x += 11) { c.fillStyle = '#0e0d20'; c.beginPath(); c.arc(x + 0.8, y + 1.3, 3.8, 0, 7); c.fill(); c.fillStyle = '#292849'; c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); c.fillStyle = 'rgba(160,168,220,.3)'; c.beginPath(); c.arc(x - 1, y - 1.1, 1.3, 0, 7); c.fill(); }
    const lamp = c.createRadialGradient(l * 0.4, t * 0.5, 10, 0, 0, w * 0.6); lamp.addColorStop(0, 'rgba(150,160,230,.16)'); lamp.addColorStop(1, 'rgba(10,8,30,.3)');
    c.fillStyle = lamp; c.fillRect(l, t, w, h);
    c.restore();
  }, Math.ceil(w / 2) + 14, { tall: Math.ceil(h / 2) + 16, glow: false, most: 2 });
}

/** A burner under the glass, glowing under whatever is on it. */
export function drawBurner(ctx: Ctx, x: number, y: number, on: boolean, lit: boolean, t: number): void {
  stamp(ctx, `burner:${lit}`, x, y, 1, (c) => {
    const g = c.createRadialGradient(-20, -16, 4, 0, 0, 84); g.addColorStop(0, lit ? '#2c7a80' : '#33365a'); g.addColorStop(1, lit ? '#164950' : '#1a1b34');
    c.fillStyle = g; c.fill(oval(0, 0, 82, 54));
    c.strokeStyle = lit ? TEAL : '#9aa2c4'; c.lineWidth = lit ? 3.5 : 1.8; c.stroke(oval(0, 0, 82, 54));
    for (let i = 1; i < 8; i++) { c.strokeStyle = i % 2 ? 'rgba(120,70,90,.75)' : 'rgba(150,158,205,.28)'; c.lineWidth = 3.4; c.stroke(oval(0, 0, 9.6 * i, 6.3 * i)); }
  }, 88, { tall: 60, glow: false, most: 2 });
  if (!on) return;
  const beat = 0.8 + Math.sin(t * 3) * 0.2;
  ctx.save();
  ctx.translate(x, y); ctx.scale(1, 0.66);
  const heat = ctx.createRadialGradient(0, 0, 40, 0, 0, 94);
  heat.addColorStop(0, `rgba(255,120,50,${0.75 * beat})`); heat.addColorStop(0.72, `rgba(255,70,36,${0.6 * beat})`); heat.addColorStop(1, 'rgba(255,50,30,0)');
  ctx.fillStyle = heat; ctx.beginPath(); ctx.arc(0, 0, 94, 0, Math.PI * 2); ctx.fill();
  for (const r of [77, 67, 48, 29]) { ctx.strokeStyle = mix('#ff5a2c', '#ffc27a', beat * 0.6); ctx.lineWidth = 3.6; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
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
    solid(c, 'M-13-10H13L15 17Q15 23 9 23H-9Q-15 23-15 17z', mix(color, '#dfe8ff', 0.3), { round: 9, tall: 0.8, gloss: 0.7, tight: 20, line: 1.1, ink: '#3c4274', dusk: '#3a3a80', inside: (g) => {
      for (let i = 0; i < 90; i++) { const bx = -14 + noise(i * 3) * 28, by = -6 + noise(i * 3 + 1) * 28, turn = noise(i) * 3; for (const [d, s, tone] of [[0.4, 1.15, mix(color, '#3a1020', 0.6)], [0, 1, mix(color, '#5a2010', noise(i + 7) * 0.3)], [-0.5, 0.45, mix(color, '#ffffff', 0.6)]] as const) { g.fillStyle = tone; g.fill(oval(bx + d * 0.6, by + d, 2.1 * s, 1.4 * s, turn)); } }
      gleam(g, 0, 15, -12, 38, [[0, 'rgba(40,50,120,.35)'], [0.16, 'rgba(255,255,255,.1)'], [0.26, 'rgba(255,255,255,.8)'], [0.36, 'rgba(255,255,255,.05)'], [0.75, 'rgba(40,50,120,.05)'], [1, 'rgba(40,50,120,.4)']]);
    } });
    solid(c, 'M-14-10V-15Q-13-22 0-22Q13-22 14-15V-10z', PINK, { round: 6, gloss: 0.8, tight: 18, line: 1.1, dusk: '#6a1048' });
    for (const d of [-6, 0, 6]) { c.fillStyle = '#4a1236'; c.fill(oval(d, -17, 1.6, 1.1)); }
  });
  ctx.restore();
}
