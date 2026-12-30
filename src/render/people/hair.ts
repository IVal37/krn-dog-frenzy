import type { Hat, Look } from '../../data/looks';
import { ellipse, mix, noise } from '../draw';
import type { Ctx } from '../draw';
import { edge, fluffy, part, path, strokes } from './brush';
import { bunsBack, bunsFront } from './costumes';
import { headPath, shapeOf } from './face';

/** Hair is drawn for a skull 51 wide and stretched to fit. */
const CROWN = (p: Path2D, top = 82): void => { p.moveTo(-50, -14); p.bezierCurveTo(-60, -top + 4, 62, -top - 2, 59, 0); p.quadraticCurveTo(59, 20, 50, 30); p.quadraticCurveTo(45, 18, 47, 2); p.quadraticCurveTo(39, -9, 32, 4); };
const curl = (ctx: Ctx, x: number, y: number, r: number, color: string): void => {
  part(ctx, path((p) => p.arc(x, y, r, 0, 7)), color, { line: 3.4, shade: 0.6 });
  strokes(ctx, mix(color, '#1c0f2b', 0.38), 2.4, [[x - r * 0.45, y + 1, x - r * 0.2, y - r * 0.75, x + r * 0.45, y - r * 0.1]]);
};
const rope = (ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string): void => {
  part(ctx, path((p) => { p.moveTo(x0 - 6, y0); p.quadraticCurveTo(x0 - 3, (y0 + y1) / 2, x1 - 6, y1); p.quadraticCurveTo(x1, y1 + 9, x1 + 6, y1); p.quadraticCurveTo(x0 + 10, (y0 + y1) / 2, x0 + 7, y0); p.closePath(); }), color, { line: 3, shade: 0.5 });
  const rows: number[][] = [];
  for (let y = y0 + 12; y < y1 - 2; y += 11) { const x = x0 + (x1 - x0) * ((y - y0) / (y1 - y0)) ** 1.5; rows.push([x - 4, y + 2, x + 1, y + 3, x + 6, y - 2]); }
  strokes(ctx, mix(color, '#b98a5c', 0.28), 2, rows);
};

/** Behind the head and shoulders. */
export function hairBack(ctx: Ctx, l: Look): void {
  const c = mix(l.hair, '#1c0f2b', 0.22);
  switch (l.style) {
    case 'long':
      part(ctx, path((p) => { p.moveTo(-40, -40); p.bezierCurveTo(-20, -84, 74, -84, 70, 4); p.bezierCurveTo(72, 50, 86, 84, 74, 122); p.quadraticCurveTo(20, 134, -34, 118); p.bezierCurveTo(-60, 80, -46, 30, -50, -4); p.closePath(); }), c);
      break;
    case 'bob':
      part(ctx, path((p) => { p.moveTo(-40, -40); p.bezierCurveTo(-20, -84, 74, -84, 68, 6); p.quadraticCurveTo(72, 44, 56, 62); p.lineTo(-40, 58); p.quadraticCurveTo(-58, 30, -50, -6); p.closePath(); }), c);
      break;
    case 'curls':
      for (const [x, y, r] of [[-46, 24, 17], [-50, 48, 16], [62, -26, 22], [70, 4, 23], [68, 34, 23], [58, 62, 21], [36, 74, 18]]) curl(ctx, x, y, r, c);
      break;
    case 'ponytail':
      part(ctx, path((p) => { p.moveTo(44, -44); p.bezierCurveTo(104, -52, 112, 20, 84, 78); p.quadraticCurveTo(76, 58, 66, 62); p.bezierCurveTo(82, 20, 66, -10, 46, -14); p.closePath(); }), l.hair);
      strokes(ctx, mix(l.hair, '#1c0f2b', 0.35), 2.6, [[62, -34, 96, -14, 82, 52], [58, -22, 84, 0, 76, 46]]);
      break;
    case 'pigtails':
      for (const s of [-1, 1]) {
        const x = s > 0 ? 58 : -48;
        part(ctx, path((p) => { p.moveTo(x - s * 12, 10); p.bezierCurveTo(x + s * 40, 8, x + s * 32, 72, x + s * 12, 100); p.bezierCurveTo(x - s * 14, 74, x - s * 14, 42, x - s * 12, 10); p.closePath(); }), l.hair);
        strokes(ctx, mix(l.hair, '#1c0f2b', 0.35), 2.6, [[x, 28, x + s * 12, 56, x + s * 5, 84]]);
      }
      break;
    case 'locs':
      for (const [x0, y0, x1, y1] of [[-42, 0, -52, 60], [66, -8, 78, 70], [56, 0, 64, 84], [44, 10, 48, 86], [32, 20, 30, 76]]) rope(ctx, x0, y0, x1, y1, c);
      break;
    case 'spacebuns': bunsBack(ctx, l); break;
    case 'bun': {
      const p = fluffy(24, -78, 22, 20, 9, 5);
      part(ctx, p, l.hair);
      strokes(ctx, mix(l.hair, '#1c0f2b', 0.35), 2.6, [[8, -78, 22, -98, 38, -80], [14, -70, 24, -84, 34, -70]]);
      break;
    }
  }
}

/** Over the forehead and round the ear. */
export function hairFront(ctx: Ctx, l: Look): void {
  const c = l.hair;
  const dark = mix(c, '#1c0f2b', 0.36);
  const light = mix(c, '#ffffff', 0.3);
  switch (l.style) {
    case 'bald': return;
    case 'spacebuns': bunsFront(ctx, l); return;
    case 'balding':
      part(ctx, path((p) => { p.moveTo(58, -26); p.quadraticCurveTo(66, 10, 50, 34); p.quadraticCurveTo(45, 18, 47, 0); p.quadraticCurveTo(40, -9, 32, 6); p.quadraticCurveTo(28, -16, 40, -30); p.quadraticCurveTo(50, -36, 58, -26); }), c, { line: 3.5 });
      strokes(ctx, dark, 3, [[34, -46, 0, -76, -34, -50], [38, -44, 4, -70, -30, -44], [30, -50, 10, -80, -20, -60]]);
      return;
    case 'part':
      part(ctx, path((p) => { p.moveTo(-54, -4); p.bezierCurveTo(-72, -50, -46, -88, -6, -80); p.bezierCurveTo(44, -92, 66, -46, 59, 2); p.quadraticCurveTo(59, 20, 50, 30); p.quadraticCurveTo(45, 18, 47, 2); p.quadraticCurveTo(39, -9, 32, 6); p.quadraticCurveTo(32, -22, 14, -42); p.quadraticCurveTo(-4, -12, -54, -4); }), c);
      strokes(ctx, dark, 2.8, [[14, -44, -4, -26, -42, -14], [16, -52, -20, -44, -54, -22], [22, -46, 44, -32, 50, 0]]);
      strokes(ctx, light, 3, [[-46, -52, -24, -74, 4, -68]]);
      return;
    case 'slick':
      part(ctx, path((p) => { p.moveTo(-38, -36); p.bezierCurveTo(-40, -76, 58, -88, 60, 0); p.quadraticCurveTo(64, 22, 58, 38); p.quadraticCurveTo(46, 22, 47, 2); p.quadraticCurveTo(39, -9, 33, 3); p.quadraticCurveTo(28, -24, 6, -36); p.quadraticCurveTo(-18, -44, -38, -36); }), c);
      strokes(ctx, dark, 2.6, [[-28, -44, 20, -62, 50, -8], [-12, -46, 26, -48, 44, -10], [-26, -54, 26, -76, 54, -20]]);
      strokes(ctx, light, 3, [[-16, -62, 16, -72, 38, -50]]);
      return;
    case 'quiff':
      part(ctx, path((p) => { p.moveTo(-46, -24); p.bezierCurveTo(-84, -52, -62, -104, -12, -92); p.bezierCurveTo(44, -98, 66, -46, 59, 2); p.quadraticCurveTo(57, 20, 50, 28); p.quadraticCurveTo(45, 18, 47, 2); p.quadraticCurveTo(39, -9, 32, 5); p.quadraticCurveTo(28, -28, 0, -34); p.quadraticCurveTo(-30, -36, -46, -24); }), c);
      strokes(ctx, dark, 2.8, [[-50, -44, -40, -80, 20, -66], [-36, -40, -14, -60, 30, -44]]);
      return;
    case 'spiky':
      part(ctx, path((p) => {
        p.moveTo(-52, -8);
        for (const [x, y] of [[-70, -34], [-48, -40], [-54, -74], [-26, -60], [-14, -96], [6, -66], [34, -92], [36, -58], [64, -62], [54, -32], [74, -16], [58, -4], [60, 20], [50, 26]]) p.lineTo(x, y);
        p.quadraticCurveTo(45, 18, 47, 2); p.quadraticCurveTo(39, -9, 32, 4); p.lineTo(24, -22); p.lineTo(12, -12); p.lineTo(0, -30); p.lineTo(-14, -14); p.lineTo(-26, -30); p.lineTo(-38, -12); p.lineTo(-44, -24); p.closePath();
      }), c);
      strokes(ctx, dark, 2.8, [[-40, -42, -34, -54, -44, -64], [-10, -48, -6, -66, -13, -82], [24, -46, 26, -62, 32, -78], [44, -26, 52, -26, 62, -20]]);
      return;
    case 'messy':
      part(ctx, path((p) => {
        p.moveTo(-50, 2); p.quadraticCurveTo(-66, -14, -58, -30); p.quadraticCurveTo(-72, -40, -54, -56); p.quadraticCurveTo(-52, -78, -30, -72); p.quadraticCurveTo(-14, -94, 4, -78);
        p.quadraticCurveTo(30, -94, 38, -70); p.quadraticCurveTo(64, -70, 58, -44); p.quadraticCurveTo(76, -26, 62, -10); p.quadraticCurveTo(72, 12, 60, 38); p.quadraticCurveTo(50, 28, 47, 2);
        p.quadraticCurveTo(38, -6, 32, 14); p.quadraticCurveTo(22, -8, 24, -18); p.quadraticCurveTo(12, -8, 6, -8); p.quadraticCurveTo(6, -20, 2, -24); p.quadraticCurveTo(-8, -8, -22, -6); p.quadraticCurveTo(-18, -18, -20, -22); p.quadraticCurveTo(-34, -8, -50, 2);
      }), c);
      strokes(ctx, dark, 2.8, [[-20, -24, -26, -50, -4, -62], [4, -26, 6, -48, 24, -58], [28, -16, 40, -36, 34, -56], [-46, -20, -44, -42, -30, -52]]);
      return;
    case 'afro':
      part(ctx, path((p) => {
        p.moveTo(-50, -8);
        for (const [cx, cy, x, y] of [[-74, -22, -64, -38], [-80, -62, -54, -70], [-54, -98, -24, -92], [-6, -116, 16, -96], [46, -106, 54, -76], [82, -66, 70, -36], [88, -8, 66, 4], [72, 26, 52, 26]]) p.quadraticCurveTo(cx, cy, x, y);
        p.quadraticCurveTo(45, 18, 47, 2); p.quadraticCurveTo(39, -9, 32, 4); p.quadraticCurveTo(28, -26, 0, -30); p.quadraticCurveTo(-34, -32, -50, -8);
      }), c);
      strokes(ctx, mix(c, '#ffffff', 0.16), 2.6, [[-46, -46, -40, -58, -30, -52], [-18, -70, -10, -82, 0, -72], [20, -62, 30, -74, 38, -62], [46, -34, 56, -44, 60, -30], [-10, -46, 0, -56, 10, -46], [48, -8, 58, -14, 60, -2]]);
      return;
    case 'perm':
      for (const [x, y, r] of [[56, 22, 14], [62, 0, 16], [62, -26, 17], [-52, -14, 14], [-54, -36, 16], [50, -50, 18], [-40, -58, 17], [30, -68, 18], [-18, -72, 18], [6, -76, 18], [30, -32, 16], [-32, -36, 14], [-10, -44, 17], [12, -44, 17], [38, -10, 11]]) curl(ctx, x, y, r, c);
      return;
    // Clipped short round the sides, with small curls on top that fall over the forehead.
    case 'shortcurls':
      part(ctx, path((p) => { CROWN(p, 76); p.quadraticCurveTo(24, -30, -8, -34); p.quadraticCurveTo(-36, -32, -50, -14); }), mix(c, '#1c0f2b', 0.24), { shade: 0.5 });
      for (const [x, y, r] of [[56, -34, 11], [50, -50, 13], [36, -64, 14], [18, -74, 14], [-2, -77, 14], [-22, -72, 14], [-40, -60, 13], [-51, -44, 12], [40, -40, 12], [24, -52, 13], [4, -58, 13], [-17, -55, 13], [-35, -43, 12], [24, -33, 11], [7, -37, 12], [-11, -35, 12], [-28, -29, 10], [-47, -27, 10]]) curl(ctx, x, y, r, c);
      return;
    case 'bob':
      part(ctx, path((p) => { p.moveTo(-53, 14); p.bezierCurveTo(-68, -80, 68, -98, 66, 6); p.quadraticCurveTo(70, 40, 54, 58); p.quadraticCurveTo(38, 60, 30, 48); p.quadraticCurveTo(40, 22, 31, -10); p.quadraticCurveTo(-4, -22, -41, -12); p.quadraticCurveTo(-46, 0, -53, 14); }), c);
      strokes(ctx, dark, 2.6, [[-26, -16, -26, -40, -10, -56], [-6, -18, -4, -40, 6, -56], [14, -16, 16, -38, 18, -54], [40, 44, 54, 14, 44, -26], [52, 48, 64, 12, 54, -26]]);
      strokes(ctx, light, 4, [[-38, -44, -14, -62, 14, -62]]);
      return;
    case 'long':
      part(ctx, path((p) => { p.moveTo(-55, 34); p.bezierCurveTo(-70, -76, -34, -84, 0, -80); p.bezierCurveTo(56, -84, 68, -40, 66, 10); p.bezierCurveTo(66, 48, 82, 76, 70, 108); p.quadraticCurveTo(48, 116, 36, 100); p.bezierCurveTo(46, 60, 40, 20, 31, -4); p.quadraticCurveTo(22, -34, -8, -50); p.quadraticCurveTo(-40, -36, -42, -4); p.quadraticCurveTo(-46, 16, -55, 34); }), c);
      strokes(ctx, dark, 2.6, [[-6, -52, 40, -40, 46, 20], [46, 30, 50, 66, 48, 98], [56, 10, 60, 60, 60, 98], [-10, -56, -44, -48, -50, 4]]);
      strokes(ctx, light, 4, [[14, -66, 44, -56, 52, -26]]);
      return;
    case 'curls':
      for (const [x, y, r] of [[58, 14, 17], [60, -14, 18], [52, -42, 19], [-50, -12, 13], [-48, -36, 17], [-28, -60, 19], [30, -62, 20], [2, -70, 20], [38, -18, 14], [-18, -40, 15], [22, -40, 17], [2, -44, 15]]) curl(ctx, x, y, r, c);
      return;
    case 'locs':
      part(ctx, path((p) => { CROWN(p, 84); p.quadraticCurveTo(24, -30, -8, -34); p.quadraticCurveTo(-36, -32, -50, -14); }), c);
      strokes(ctx, mix(c, '#b98a5c', 0.3), 2.4, [[-34, -34, -20, -58, 6, -66], [-12, -36, 6, -54, 26, -60], [10, -34, 30, -44, 44, -44], [26, -20, 40, -26, 54, -20]]);
      rope(ctx, 38, -2, 42, 66, c); rope(ctx, 54, -4, 62, 60, c);
      return;
    case 'mohawk':
      ctx.save(); ctx.globalAlpha = 0.4;
      part(ctx, path((p) => { CROWN(p, 76); p.quadraticCurveTo(24, -30, -8, -36); p.quadraticCurveTo(-36, -34, -50, -14); }), mix(c, '#2a1430', 0.6), { line: 0 });
      ctx.restore();
      part(ctx, path((p) => {
        p.moveTo(-34, -28); p.quadraticCurveTo(-62, -56, -58, -92);
        for (const [cx, cy, x, y] of [[-40, -78, -32, -110], [-16, -88, -2, -116], [10, -92, 28, -104], [36, -80, 54, -82], [50, -62, 70, -52], [58, -36, 72, -18]]) p.quadraticCurveTo(cx, cy, x, y);
        p.quadraticCurveTo(48, -20, 44, -40); p.quadraticCurveTo(12, -58, -6, -40); p.quadraticCurveTo(-20, -36, -34, -28);
      }), c);
      strokes(ctx, dark, 2.8, [[-30, -40, -44, -62, -50, -78], [-14, -46, -24, -74, -26, -92], [6, -52, 4, -78, 4, -96], [26, -54, 32, -74, 34, -86], [44, -42, 54, -50, 60, -50]]);
      strokes(ctx, light, 3, [[-20, -56, -30, -72, -34, -90]]);
      return;
    case 'bun':
    case 'ponytail':
    case 'pigtails': {
      const fringe = l.style !== 'bun';
      part(ctx, path((p) => {
        p.moveTo(-52, fringe ? 6 : -16); p.bezierCurveTo(-62, -80, 62, -86, 59, 2); p.quadraticCurveTo(57, 18, 51, 26); p.quadraticCurveTo(45, 16, 47, 2); p.quadraticCurveTo(40, -9, 33, 16);
        p.quadraticCurveTo(30, -20, 12, -38);
        if (fringe) { p.quadraticCurveTo(-2, -14, -26, -12); p.quadraticCurveTo(-42, -10, -52, 6); } else { p.quadraticCurveTo(-20, -52, -52, -16); }
      }), c);
      strokes(ctx, dark, 2.6, [[12, -42, 38, -40, 50, -8], [10, -48, -14, -34, -40, -20], [18, -54, 44, -50, 54, -22]]);
      strokes(ctx, light, 3.6, [[-32, -54, -12, -68, 12, -66]]);
      return;
    }
    default:
      part(ctx, path((p) => { CROWN(p); p.lineTo(28, -16); p.quadraticCurveTo(18, -34, -10, -32); p.quadraticCurveTo(-36, -32, -50, -14); }), c);
      strokes(ctx, dark, 2.6, [[-30, -36, -26, -52, -12, -60], [-8, -36, -2, -52, 10, -60], [14, -34, 24, -48, 34, -52], [48, -20, 52, -8, 52, 8]]);
      strokes(ctx, light, 3.4, [[-34, -50, -18, -66, 4, -66]]);
  }
}

/** Whether there is anything to clip round the ears. */
export const hasSides = (style: Look['style']): boolean => !['bald', 'balding', 'pigtails', 'locs', 'spacebuns'].includes(style);

/** Takes off the hair round the near ear, which is all there is on `ctx`, and gives what is left an edge. */
export function clipSides(ctx: Ctx, l: Look): void {
  const line = 'M27-21Q36-32 47-30Q58-31 70-66L130-120';
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out'; ctx.fill(new Path2D(`${line}V240H27z`));
  ctx.globalCompositeOperation = 'source-atop'; ctx.strokeStyle = edge(l.hair); ctx.lineWidth = 8; ctx.stroke(new Path2D(`${line}M27-21V240`));
  ctx.restore();
}
/** What is left of it there, on the skin. A fade also goes over the edge of the hair above it. */
export function drawSides(ctx: Ctx, l: Look): void {
  const fade = l.sides === 'fade', c = mix(l.hair, l.skin, l.sides === 'shaved' ? 0.2 : 0.12);
  ctx.save(); ctx.clip(headPath(l, -1.6)); ctx.scale(shapeOf(l).w / 51, 1);
  // In front of the ear, over it, and down behind it.
  ctx.clip(new Path2D(`M27${fade ? '-33Q36-44 47-42' : '-21Q36-32 47-30'}L110-60V34H50Q45 18 47 2Q39-9 32 4L28 3z`));
  const g = ctx.createLinearGradient(0, -36, 0, 12), hex = (a: number) => c + Math.round(a * 255).toString(16).padStart(2, '0');
  if (fade) { g.addColorStop(0, hex(0)); g.addColorStop(0.12, hex(1)); g.addColorStop(0.34, hex(0.9)); g.addColorStop(0.68, hex(0.4)); g.addColorStop(1, hex(0.04)); }
  else for (const k of [0, 1]) g.addColorStop(k, hex(l.sides === 'shaved' ? 0.3 : 0.86));
  ctx.fillStyle = g; ctx.fillRect(20, -60, 80, 110);
  // Every hair of it.
  const dot = l.sides === 'shaved' ? mix(l.hair, l.skin, 0.3) : mix(l.hair, '#1c0f2b', 0.45);
  ctx.globalAlpha = l.sides === 'buzzed' ? 0.6 : 0.42;
  for (let i = 0; i < 11; i++) for (let k = 0; k < 14; k++) { const y = -32 + k * 4; if (fade && y > -4) continue; ellipse(ctx, 26 + i * 3.4 + (k % 2) * 1.7 + noise(i * 7 + k), y + noise(i + k * 5), 0.8, 1.1, dot); }
  ctx.restore();
}

/** Hats that sit down over the crown, so hair only shows below them. */
export const covers = (hat: Hat): boolean => !['none', 'headband', 'headphones', 'bow', 'visor'].includes(hat);

const HAIR_TOP: Partial<Record<Look['style'], number>> = { afro: 100, perm: 94, shortcurls: 92, mohawk: 112, bun: 102, spiky: 92, quiff: 96, curls: 90, bald: 60, balding: 68, spacebuns: 104 };
const HAT_TOP: Partial<Record<Hat, number>> = { cap: 86, beanie: 104, bucket: 88, helmet: 92, hardhat: 94, flatcap: 78, beret: 92, fedora: 112, toque: 136, tricorn: 104 };
/** How far the hair or hat reaches above the middle of the head. */
export const crownOf = (l: Look): number => (covers(l.hat) ? HAT_TOP[l.hat] : HAIR_TOP[l.style]) ?? 84;
