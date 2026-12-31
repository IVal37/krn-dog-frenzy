import type { Eyes, FaceShape, Look, Nose, Temper } from '../../data/looks';
import { ellipse, mix, noise } from '../draw';
import type { Ctx } from '../draw';
import { edge, part, path, strokes } from './brush';
import { drawLucha } from './costumes';

/** Everyone faces a little to the left, so the far eye is at -34 and the near one at 6. */
export type Mood = 'calm' | 'waiting' | 'happy' | 'sad' | 'wow' | 'glad';

/** Half width of the skull and of the jaw, and how low the chin is. */
const SHAPES: Record<FaceShape, { w: number; j: number; c: number }> = {
  round: { w: 55, j: 50, c: 51 }, oval: { w: 51, j: 38, c: 57 }, long: { w: 47, j: 33, c: 68 },
  square: { w: 51, j: 49, c: 58 }, heart: { w: 55, j: 27, c: 55 }, jowly: { w: 49, j: 57, c: 59 },
};
export const shapeOf = (l: Look) => SHAPES[l.face];
export const MOUTH_X = -18;
/** Where the middle of each eye is, across. They are at 0 from top to bottom. */
export const EYES_AT = [-34, 6];
export const mouthY = (l: Look): number => 15 + (shapeOf(l).c - 15) * 0.56;

export const headPath = (l: Look, grow = 0): Path2D => path((p) => {
  const { w, j, c } = shapeOf(l);
  const g = grow;
  p.moveTo(-w - g, -6);
  p.bezierCurveTo(-w - g, -75 - g, w + g, -75 - g, w + g, -6);
  p.bezierCurveTo(w + g, 20, j + 4 + g, c - 16, j * 0.55 - 4, c - 4 + g);
  p.quadraticCurveTo(-8, c + 7 + g, -j * 0.6 - 6, c - 5 + g);
  p.bezierCurveTo(-j - 6 - g, c - 16, -w - 1 - g, 18, -w - g, -6);
  p.closePath();
});

/** The parts of a head that never move. */
export function drawHead(ctx: Ctx, l: Look): void {
  const { w, j, c } = shapeOf(l);
  const line = edge(l.skin);
  const warm = mix(l.skin, '#c8323c', 0.34);
  const old = mix(l.skin, '#5a2030', 0.42);
  const head = headPath(l);
  part(ctx, head, l.skin, {
    inside: () => {
      for (const [x, a] of [[24, 1], [-w + 6, 0.8]] as const) {
        const g = ctx.createRadialGradient(x, 24, 1, x, 24, 19);
        g.addColorStop(0, `${warm}${l.temper === 'shy' ? 'e6' : a === 1 ? '99' : '80'}`); g.addColorStop(1, `${warm}00`);
        ctx.fillStyle = g; ctx.fillRect(x - 20, 4, 40, 40);
      }
      if (l.beard === 'stubble' || l.grime === 2) {
        ctx.fillStyle = `${mix(l.hair, l.skin, 0.35)}66`;
        ctx.beginPath(); ctx.moveTo(-w - 4, 14); ctx.quadraticCurveTo(-34, 32, -30, 25); ctx.quadraticCurveTo(-18, 20, -4, 26);
        ctx.quadraticCurveTo(24, 36, w + 4, 6); ctx.lineTo(w, 90); ctx.lineTo(-w, 90); ctx.fill();
      }
      if (l.extras.includes('freckles')) for (const [x, y] of [[14, 17], [21, 22], [29, 17], [24, 12], [-42, 16], [-37, 21]]) ellipse(ctx, x, y, 1.9, 1.9, old);
      if (l.age) {
        strokes(ctx, old, 2.4, [[2, 24, 9, 30, 6, mouthY(l) + 6], [22, 8, 27, 7, 31, 4], [-2, 15, 6, 19, 15, 15]]);
        if (l.age === 2) strokes(ctx, old, 2.4, [[-36, -38, -14, -43, 14, -37], [-30, -31, -12, -35, 8, -31], [23, 12, 28, 13, 33, 12], [-36, 26, -41, 32, -38, mouthY(l) + 5], [12, c - 14, 22, c - 16, j - 10, c - 24]]);
      }
      if (l.grime) {
        ctx.fillStyle = 'rgba(70,48,44,.38)';
        for (const [x, y, rx, ry, r] of [[27, 27, 13, 6, -0.4], [20, 33, 8, 4, -0.4], [-30, -34, 10, 5, 0.3]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r, 0, 7); ctx.fill(); }
      }
    },
  });
  // The near ear.
  const ear = path((p) => p.ellipse(w - 9, 9, 9.5, 14, 0.12, 0, 7));
  part(ctx, ear, mix(l.skin, '#a03040', 0.1), { line: 3.5, shade: 0.5 });
  strokes(ctx, line, 2.4, [[w - 12, 2, w - 1, 5, w - 9, 16]]);
  if (l.extras.includes('mole')) ellipse(ctx, 2, mouthY(l) - 5, 2.4, 2.4, line);
  if (l.extras.includes('plaster')) {
    ctx.save(); ctx.translate(24, 20); ctx.rotate(-0.5);
    part(ctx, path((p) => p.roundRect(-13, -5, 26, 10, 5)), '#f7c98b', { line: 2.5, shade: 0 });
    ctx.fillStyle = '#e4a35f'; ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  drawBeard(ctx, l);
  if (l.extras.includes('lucha')) drawLucha(ctx, l, head, w, MOUTH_X, mouthY(l));
}

function drawBeard(ctx: Ctx, l: Look): void {
  const { w, j, c } = shapeOf(l);
  const y = mouthY(l);
  const strand = mix(l.hair, '#1c0f2b', 0.35);
  if (l.beard === 'goatee') {
    part(ctx, path((p) => { p.moveTo(-31, y + 7); p.quadraticCurveTo(-18, y + 13, -5, y + 7); p.quadraticCurveTo(-4, c + 6, -17, c + 13); p.quadraticCurveTo(-32, c + 6, -31, y + 7); }), l.hair, { line: 3 });
    strokes(ctx, l.hair, 4.5, [[-34, y + 1, -28, y - 11, -18, y - 8], [-18, y - 8, -8, y - 11, -2, y + 1]]);
  } else if (l.beard === 'beard' || l.beard === 'long') {
    const low = l.beard === 'long' ? 58 : 13;
    part(ctx, path((p) => {
      p.moveTo(w - 3, 4); p.bezierCurveTo(w + 7, 26, j + 9, c - 8, l.beard === 'long' ? 18 : 26, c + low * 0.6);
      p.quadraticCurveTo(-4, c + low + 8, -12, c + low); p.quadraticCurveTo(-34, c + low * 0.5, -j - 5, c - 12); p.quadraticCurveTo(-w - 5, 24, -w + 1, 12);
      p.quadraticCurveTo(-41, 27, -31, y - 9); p.quadraticCurveTo(-18, y - 15, -4, y - 9); p.quadraticCurveTo(22, 34, w - 17, 2); p.closePath();
    }), l.hair);
    strokes(ctx, strand, 2.6, [[-26, y + 12, -27, c, -22, c + low * 0.7], [-10, y + 13, -8, c, -12, c + low * 0.8], [8, y + 6, 12, c - 6, 4, c + low * 0.5], [28, 26, 26, c - 12, 16, c - 2]]);
  }
}

/** Goes over the mouth. */
export function drawMustache(ctx: Ctx, l: Look): void {
  const y = mouthY(l) - 6;
  if (l.beard === 'mustache' || l.beard === 'beard' || l.beard === 'long') {
    part(ctx, path((p) => {
      p.moveTo(-19, y - 7); p.bezierCurveTo(-32, y - 11, -43, y - 2, -44, y + 9); p.quadraticCurveTo(-30, y + 9, -19, y + 3);
      p.quadraticCurveTo(-4, y + 10, 13, y + 9); p.bezierCurveTo(12, y - 3, -4, y - 11, -19, y - 7);
    }), mix(l.hair, '#ffffff', 0.08), { line: 3, shade: 0.6 });
  } else if (l.beard === 'handlebar') {
    strokes(ctx, l.hair, 5, [[-19, y - 4, -32, y - 5, -40, y + 3], [-19, y - 4, -6, y - 6, 6, y + 3]]);
    strokes(ctx, l.hair, 3, [[-40, y + 3, -50, y + 6, -47, y - 7], [6, y + 3, 17, y + 6, 14, y - 8]]);
  }
}

interface Face { inner: number; outer: number; lid: number; /** Raises the near brow. */ lift: number; mouth: Mouth; arcs?: boolean; gaze: number; /** How much bigger the eyes are. */ wide?: number }
type Mouth = 'grin' | 'smile' | 'small' | 'flat' | 'frown' | 'smirk' | 'purse' | 'grit' | 'wail' | 'gasp';

const REST: Record<Temper, Face> = {
  sunny: { inner: -2, outer: 0, lid: 0, lift: 0, mouth: 'smile', gaze: 0 },
  content: { inner: 0, outer: 0, lid: 0.08, lift: 0, mouth: 'small', gaze: 0 },
  shy: { inner: -5, outer: 2, lid: 0.08, lift: 0, mouth: 'small', gaze: 2 },
  sly: { inner: 2, outer: -1, lid: 0.18, lift: 6, mouth: 'smirk', gaze: 0 },
  tired: { inner: -2, outer: 3, lid: 0.26, lift: 0, mouth: 'flat', gaze: 1 },
  gloomy: { inner: -8, outer: 5, lid: 0.2, lift: 0, mouth: 'frown', gaze: 2.5 },
  grumpy: { inner: 7, outer: -3, lid: 0.16, lift: 0, mouth: 'frown', gaze: 0 },
  snooty: { inner: 1, outer: -2, lid: 0.3, lift: 8, mouth: 'purse', gaze: 0.5 },
};

function faceFor(temper: Temper, mood: Mood): Face {
  const rest = REST[temper];
  const cross = temper === 'grumpy' || temper === 'snooty' || temper === 'sly';
  if (mood === 'happy') return cross ? { ...rest, inner: rest.inner * 0.5, lid: 0.22, mouth: 'grin', gaze: 0 } : { inner: -5, outer: -3, lid: 0, lift: 0, mouth: 'grin', arcs: true, gaze: 0 };
  // Whatever they are usually like.
  if (mood === 'glad') return { inner: -6, outer: -3, lid: 0, lift: 0, mouth: 'grin', arcs: true, gaze: 0 };
  if (mood === 'wow') return { inner: -9, outer: -7, lid: -1, lift: 0, mouth: 'gasp', gaze: -0.5, wide: 1.24 };
  if (mood === 'sad') return cross ? { inner: 9, outer: -4, lid: 0.2, lift: 0, mouth: 'grit', gaze: 1 } : { inner: -10, outer: 5, lid: 0.12, lift: 0, mouth: 'wail', gaze: 3 };
  if (mood === 'waiting') return temper === 'gloomy' || temper === 'shy' ? { ...rest, inner: -9, mouth: 'wail' } : { ...rest, inner: 6, outer: -1, lift: 0, lid: rest.lid + 0.08, mouth: temper === 'grumpy' ? 'grit' : 'flat' };
  return rest;
}

const EYES: Record<Eyes, { rx: number; ry: number; lid: number }> = {
  round: { rx: 11, ry: 12.5, lid: 0.06 }, lidded: { rx: 12, ry: 11, lid: 0.26 }, soft: { rx: 11.5, ry: 9, lid: 0.1 },
  baggy: { rx: 11, ry: 11, lid: 0.2 }, lashes: { rx: 12, ry: 12.5, lid: 0.12 },
};
const FAR = -34;
const NEAR = 6;

function drawEye(ctx: Ctx, l: Look, near: boolean, f: Face, blink: boolean): void {
  const kind = EYES[l.eyes];
  const x = near ? NEAR : FAR;
  const { wide = 1 } = f;
  const rx = kind.rx * (near ? 1 : 0.82) * Math.sqrt(wide);
  const ry = Math.max(kind.ry, wide > 1 ? 11.5 : 0) * wide;
  const line = mix(l.skin, '#160a22', 0.86);
  const out = near ? 1 : -1;
  if (l.eyes === 'baggy') strokes(ctx, mix(l.skin, '#5a2060', 0.42), 3, [[x - rx * 0.8, ry + 4, x, ry + 9, x + rx * 0.8, ry + 3]]);
  if (f.arcs || blink) {
    strokes(ctx, line, 4.5, [f.arcs ? [x - rx, 5, x, -11, x + rx, 5] : [x - rx, 1, x, 7, x + rx, 1]]);
    if (l.eyes === 'lashes') strokes(ctx, line, 3, [[x + out * rx, f.arcs ? 4 : 2, x + out * (rx + 3), 2, x + out * (rx + 5), -3]]);
    return;
  }
  const lid = Math.max(0, Math.min(0.62, kind.lid + f.lid));
  const ly = -ry + 2 * ry * lid;
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, 0, rx, ry, 0, 0, 7);
  ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.clip();
  const r = Math.min(7.4, ry * 0.76);
  const iy = Math.max(f.gaze, ly + r * 0.35);
  ellipse(ctx, x - 2, iy, r * 0.92, r, mix(l.hair, '#4a2c1c', 0.6));
  ellipse(ctx, x - 2.4, iy, r * 0.6, r * 0.68, '#140a1c');
  ellipse(ctx, x + 0.6, iy - r * 0.4, 2.3, 2.6, '#ffffff');
  ctx.fillStyle = l.eyes === 'lashes' && l.lips === 'painted' ? mix(l.skin, l.lipColor, 0.35) : mix(l.skin, '#6a2440', 0.2);
  ctx.fillRect(x - rx, -ry - 1, rx * 2, ly + ry + 1);
  ctx.restore();
  ctx.strokeStyle = mix(l.skin, '#1c0f2b', 0.6); ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.ellipse(x, 0, rx, ry, 0, 0, 7); ctx.stroke();
  const half = rx * Math.sqrt(Math.max(0, 1 - (ly / ry) ** 2));
  if (lid > 0.14) strokes(ctx, line, 4, [[x - half, ly + 0.5, x, ly - 1.5, x + half, ly + 0.5]]);
  else { ctx.strokeStyle = line; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, 0, rx, ry, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
  if (l.eyes === 'lashes') strokes(ctx, line, 3, [[x + out * rx * 0.94, -4, x + out * (rx + 3), -6, x + out * (rx + 6), -11], [x + out * rx * 0.68, -9, x + out * rx * 0.86, -12, x + out * (rx - 0.5), -17]]);
}

function drawNose(ctx: Ctx, l: Look): void {
  const size: Record<Nose, [number, number]> = { button: [7, 0], long: [12, 6], wide: [11, 3], hook: [15, 6], pointy: [18, 2] };
  const [out, down] = size[l.nose];
  const tip = -17 - out;
  const base = 20 + down;
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  if (l.nose === 'hook') ctx.bezierCurveTo(-30, 2, tip - 3, 8, tip, base - 4);
  else if (l.nose === 'button') ctx.quadraticCurveTo(-18, 9, tip, base - 5);
  else ctx.quadraticCurveTo(-20, 8, tip, base - 6);
  ctx.quadraticCurveTo(tip - 2, base + 2, -18, base);
  if (l.nose === 'wide') ctx.quadraticCurveTo(-3, base + 2, -5, base - 8);
  else ctx.quadraticCurveTo(-9, base, -10, base - 6);
  ctx.fillStyle = mix(l.skin, '#d8404a', l.temper === 'gloomy' || l.temper === 'tired' ? 0.24 : 0.13);
  ctx.fill();
  strokes(ctx, mix(l.skin, '#1c0f2b', 0.58), 3, [
    l.nose === 'button' ? [-20, 9, tip - 1, base - 7, tip, base - 3] : l.nose === 'hook' ? [-20, 3, tip - 5, 6, tip, base - 3] : [-19, 5, -22, 10, tip, base - 5],
    [tip, base - 4, tip - 1, base + 2, -18, base],
    l.nose === 'wide' ? [-9, base, -2, base - 1, -5, base - 8] : [-13, base - 1, -8, base - 2, -9, base - 7],
  ]);
}

function drawMouth(ctx: Ctx, l: Look, kind: Mouth, chew: number | null): void {
  const y = mouthY(l);
  const x = MOUTH_X;
  const dark = '#6b1830';
  const lip = l.lips === 'painted' ? l.lipColor : mix(l.skin, '#a02c44', 0.45);
  const lined = l.lips !== 'line';
  const line = lined ? mix(lip, '#1c0f2b', 0.5) : mix(l.skin, '#2a0a1c', 0.8);
  if (chew !== null) {
    if (lined) ellipse(ctx, x, y, 12 + chew * 3, 6 + chew * 9, lip);
    ellipse(ctx, x, y, 9 + chew * 3, 2.5 + chew * 9, dark);
    if (chew > 0.5) ellipse(ctx, x, y + 5, 7, 4, '#e0596e');
    return;
  }
  if (kind === 'grin' || kind === 'wail') {
    const open = path((p) => {
      if (kind === 'grin') { p.moveTo(x - 17, y - 6); p.quadraticCurveTo(x, y - 1, x + 19, y - 8); p.bezierCurveTo(x + 17, y + 15, x - 13, y + 16, x - 17, y - 6); }
      else { p.moveTo(x - 10, y + 6); p.bezierCurveTo(x - 10, y - 9, x + 11, y - 10, x + 12, y + 5); p.quadraticCurveTo(x + 1, y, x - 10, y + 6); }
      p.closePath();
    });
    ctx.fillStyle = dark; ctx.fill(open);
    ctx.save(); ctx.clip(open);
    if (kind === 'grin') { ctx.fillStyle = '#fffaf0'; ctx.fillRect(x - 20, y - 10, 42, 10); ellipse(ctx, x + 2, y + 12, 9, 6, '#e0596e'); }
    ctx.restore();
    ctx.strokeStyle = lined ? lip : line; ctx.lineWidth = lined ? 5 : 3.5; ctx.lineJoin = 'round'; ctx.stroke(open);
    return;
  }
  if (kind === 'gasp') {
    ellipse(ctx, x, y + 3, 12.5, 14, lined ? lip : line); ellipse(ctx, x, y + 3, 9, 10.5, dark); ellipse(ctx, x, y + 9, 6, 4, '#e0596e');
    return;
  }
  if (kind === 'grit') {
    const teeth = path((p) => { p.moveTo(x - 14, y + 5); p.quadraticCurveTo(x, y - 8, x + 15, y + 5); p.quadraticCurveTo(x, y + 4, x - 14, y + 5); p.closePath(); });
    ctx.fillStyle = '#fffaf0'; ctx.fill(teeth); ctx.strokeStyle = lined ? lip : line; ctx.lineWidth = 3.6; ctx.stroke(teeth);
    return;
  }
  const curves: Record<string, number[]> = {
    smile: [x - 14, y - 4, x, y + 11, x + 15, y - 5], small: [x - 9, y - 1, x, y + 6, x + 10, y - 2], flat: [x - 10, y + 1, x, y - 1, x + 10, y + 1],
    frown: [x - 11, y + 4, x, y - 7, x + 11, y + 4], smirk: [x - 10, y + 2, x + 4, y + 6, x + 14, y - 6], purse: [x - 6, y + 1, x, y - 2, x + 6, y + 1],
  };
  const m = curves[kind];
  if (lined) {
    const [x0, y0, cx, cy, x1, y1] = m;
    ctx.fillStyle = lip;
    ctx.beginPath(); ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(x - 6, cy - 9, x - 1, (y0 + cy) / 2 - 4); ctx.quadraticCurveTo(x + 5, cy - 9, x1, y1);
    ctx.quadraticCurveTo(cx, cy + 14, x0, y0); ctx.fill();
  }
  strokes(ctx, line, lined ? 2.6 : 4, [m]);
}

/** The parts that move: eyes, brows, nose and mouth. */
export function drawFace(ctx: Ctx, l: Look, mood: Mood, blink: boolean, chew: number | null): void {
  const f = faceFor(l.temper, mood);
  drawMouth(ctx, l, f.mouth, chew);
  drawEye(ctx, l, false, f, blink);
  drawEye(ctx, l, true, f, blink);
  drawNose(ctx, l);
  const wide = { thin: 3.6, thick: 6, bushy: 8.5 }[l.brows];
  const by = l.eyes === 'soft' ? -19 : -21;
  const color = mix(l.hair, '#1c0f2b', 0.42);
  strokes(ctx, color, wide, [
    [-24, by + f.inner, -33, by - 5, -44, by + 2 + f.outer],
    [-7, by + f.inner - f.lift * 0.6, 6, by - 6 - f.lift, 20, by + 2 + f.outer - f.lift * 0.5],
  ]);
  if (l.brows === 'bushy') for (let i = 0; i < 6; i++) {
    const x = (i < 2 ? -40 + i * 9 : -20 + i * 8);
    strokes(ctx, color, 3, [[x, by - 2, x + 2, by - 6, x + 3 + noise(i) * 3, by - 9]]);
  }
}
