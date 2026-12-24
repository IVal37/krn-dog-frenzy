import type { Look } from '../../data/looks';
import { ellipse, mix } from '../draw';
import type { Ctx } from '../draw';
import { edge, part, path, star, strokes } from './brush';
import { drawMic, drawPatch, drawStarSpecs, drawToque, drawTricorn } from './costumes';
import { MOUTH_X, mouthY, shapeOf } from './face';

/** Hats are drawn for a skull 51 wide and stretched to fit. */
export function drawHat(ctx: Ctx, l: Look): void {
  const c = l.hatColor;
  const dark = mix(c, '#1c0f2b', 0.32);
  const light = mix(c, '#ffffff', 0.4);
  switch (l.hat) {
    case 'toque': drawToque(ctx, l); break;
    case 'tricorn': drawTricorn(ctx, l); break;
    case 'cap':
      part(ctx, path((p) => { p.moveTo(-54, -24); p.bezierCurveTo(-56, -92, 62, -96, 61, -14); p.quadraticCurveTo(4, -38, -54, -24); }), c);
      strokes(ctx, dark, 2.6, [[4, -78, 0, -56, 2, -34], [4, -78, 40, -64, 48, -26], [4, -78, -34, -66, -38, -32]]);
      ellipse(ctx, 4, -80, 6, 4, dark);
      ellipse(ctx, -20, -52, 12, 12, '#fff7e6'); star(ctx, -20, -52, 10, c);
      part(ctx, path((p) => { p.moveTo(-10, -32); p.bezierCurveTo(-50, -44, -92, -36, -100, -16); p.quadraticCurveTo(-60, -26, -14, -22); p.quadraticCurveTo(2, -26, -10, -32); }), dark);
      break;
    case 'visor':
      part(ctx, path((p) => { p.moveTo(-54, -26); p.quadraticCurveTo(4, -46, 60, -18); p.lineTo(58, -4); p.quadraticCurveTo(4, -32, -54, -12); p.closePath(); }), c);
      ctx.save(); ctx.globalAlpha = 0.78;
      part(ctx, path((p) => { p.moveTo(4, -34); p.bezierCurveTo(-50, -52, -96, -34, -104, 0); p.quadraticCurveTo(-60, -20, -6, -18); p.closePath(); }), mix(c, '#4a2c6a', 0.35));
      ctx.restore();
      break;
    case 'beanie':
      ellipse(ctx, 6, -92, 14, 13, edge(light)); ellipse(ctx, 5, -93, 10.5, 9.5, light);
      part(ctx, path((p) => { p.moveTo(-55, -26); p.bezierCurveTo(-56, -104, 64, -108, 62, -16); p.closePath(); }), c);
      strokes(ctx, dark, 2.6, [[-28, -40, -28, -70, -6, -84], [-4, -42, -4, -66, 4, -86], [20, -40, 24, -66, 14, -84], [42, -34, 46, -58, 30, -76]]);
      part(ctx, path((p) => { p.moveTo(-60, -34); p.quadraticCurveTo(4, -56, 66, -26); p.lineTo(64, -4); p.quadraticCurveTo(4, -34, -58, -13); p.closePath(); }), mix(c, '#ffffff', 0.16));
      strokes(ctx, dark, 2.4, Array.from({ length: 9 }, (_, i) => { const x = -48 + i * 13; const y = -37 - Math.cos((x - 4) / 40) * 7; return [x, y, x, y + 8, x, y + 14]; }));
      break;
    case 'bucket':
      part(ctx, path((p) => { p.moveTo(-46, -34); p.quadraticCurveTo(-44, -84, -30, -86); p.quadraticCurveTo(6, -94, 40, -84); p.quadraticCurveTo(52, -80, 56, -28); p.closePath(); }), c);
      strokes(ctx, light, 2, [[-42, -46, 6, -58, 52, -42]]);
      part(ctx, path((p) => { p.moveTo(-46, -40); p.quadraticCurveTo(6, -58, 56, -36); p.quadraticCurveTo(76, -16, 80, 0); p.quadraticCurveTo(4, -32, -80, -6); p.quadraticCurveTo(-66, -28, -46, -40); }), mix(c, '#ffffff', 0.1));
      strokes(ctx, dark, 2, [[-58, -22, 4, -42, 66, -14]]);
      break;
    case 'helmet':
      part(ctx, path((p) => { p.moveTo(-58, -20); p.bezierCurveTo(-62, -102, 74, -106, 72, 2); p.quadraticCurveTo(72, 26, 60, 40); p.quadraticCurveTo(50, 30, 48, 4); p.quadraticCurveTo(44, -24, 4, -30); p.quadraticCurveTo(-30, -32, -58, -20); }), c);
      part(ctx, path((p) => { p.moveTo(-60, -36); p.quadraticCurveTo(-20, -60, 34, -50); p.quadraticCurveTo(40, -72, 26, -80); p.quadraticCurveTo(-30, -92, -66, -58); p.closePath(); }), '#33385c');
      strokes(ctx, 'rgba(255,255,255,.55)', 5, [[-50, -56, -26, -74, 6, -76]]);
      strokes(ctx, '#ffffff', 5, [[46, -74, 66, -50, 66, -18]]);
      strokes(ctx, '#2a2140', 4, [[56, 34, 40, 52, 6, shapeOf(l).c - 2]]);
      break;
    case 'hardhat':
      part(ctx, path((p) => { p.moveTo(-54, -28); p.bezierCurveTo(-54, -100, 62, -104, 62, -20); p.closePath(); }), c);
      part(ctx, path((p) => { p.moveTo(-12, -36); p.quadraticCurveTo(-20, -98, 2, -98); p.quadraticCurveTo(22, -98, 18, -34); p.closePath(); }), light, { line: 3 });
      part(ctx, path((p) => { p.moveTo(-86, -20); p.quadraticCurveTo(-60, -40, 4, -42); p.quadraticCurveTo(60, -40, 72, -14); p.quadraticCurveTo(4, -32, -86, -20); }), c);
      break;
    case 'flatcap':
      part(ctx, path((p) => { p.moveTo(-62, -26); p.bezierCurveTo(-56, -66, -8, -80, 30, -74); p.bezierCurveTo(64, -70, 74, -38, 64, -10); p.quadraticCurveTo(10, -38, -62, -26); }), c, {
        inside: () => { ctx.strokeStyle = dark; ctx.lineWidth = 1.8; ctx.beginPath(); for (let i = -9; i < 10; i++) { ctx.moveTo(i * 13, -90); ctx.lineTo(i * 13 + 20, 0); ctx.moveTo(-90, i * 13 - 30); ctx.lineTo(90, i * 13 - 46); } ctx.stroke(); },
      });
      part(ctx, path((p) => { p.moveTo(-20, -34); p.quadraticCurveTo(-60, -44, -84, -18); p.quadraticCurveTo(-50, -26, -18, -24); p.closePath(); }), dark);
      break;
    case 'beret':
      strokes(ctx, dark, 6, [[20, -80, 22, -90, 28, -94]]);
      part(ctx, path((p) => { p.moveTo(-54, -26); p.bezierCurveTo(-82, -56, -30, -86, 22, -84); p.bezierCurveTo(84, -84, 98, -40, 64, -18); p.quadraticCurveTo(6, -40, -54, -26); }), c);
      strokes(ctx, light, 3, [[-44, -52, -20, -72, 18, -72]]);
      strokes(ctx, dark, 7, [[-52, -26, 4, -40, 60, -17]]);
      break;
    case 'fedora':
      part(ctx, path((p) => { p.moveTo(-44, -34); p.bezierCurveTo(-46, -92, -34, -114, -14, -102); p.quadraticCurveTo(8, -92, 24, -106); p.bezierCurveTo(48, -112, 56, -70, 58, -28); p.closePath(); }), c);
      part(ctx, path((p) => { p.moveTo(-46, -52); p.quadraticCurveTo(6, -68, 57, -48); p.lineTo(60, -28); p.quadraticCurveTo(6, -50, -46, -34); p.closePath(); }), l.trim, { line: 3 });
      part(ctx, path((p) => { p.moveTo(-90, -14); p.quadraticCurveTo(-60, -42, 6, -44); p.quadraticCurveTo(66, -42, 92, -20); p.quadraticCurveTo(60, -16, 30, -24); p.quadraticCurveTo(-30, -34, -90, -14); }), c);
      break;
    case 'headband':
      part(ctx, path((p) => { p.moveTo(-54, -30); p.quadraticCurveTo(4, -50, 60, -20); p.lineTo(59, -6); p.quadraticCurveTo(4, -36, -54, -16); p.closePath(); }), c);
      break;
    case 'headphones':
      ctx.lineCap = 'round';
      for (const [w, color] of [[13, edge(c)], [6, c]] as const) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(48, 0); ctx.bezierCurveTo(74, -76, 14, -92, -28, -62); ctx.stroke(); }
      part(ctx, path((p) => p.ellipse(45, 9, 16, 21, 0.1, 0, 7)), c);
      part(ctx, path((p) => p.ellipse(43, 9, 8.5, 12, 0.1, 0, 7)), '#2a2140', { line: 0 });
      break;
    case 'bow':
      part(ctx, path((p) => { p.moveTo(34, -62); p.bezierCurveTo(14, -92, -4, -84, 2, -58); p.quadraticCurveTo(8, -46, 34, -62); p.moveTo(34, -62); p.bezierCurveTo(50, -94, 76, -84, 70, -58); p.quadraticCurveTo(62, -42, 34, -62); }), c);
      part(ctx, path((p) => p.ellipse(35, -62, 8, 9, 0, 0, 7)), light, { line: 3 });
      break;
  }
}

export function drawSpecs(ctx: Ctx, l: Look): void {
  if (l.specs === 'none') return;
  if (l.specs === 'stars') { drawStarSpecs(ctx, l, shapeOf(l).w); return; }
  if (l.specs === 'patch') { drawPatch(ctx, shapeOf(l).w); return; }
  const dark = l.specs === 'shades' || l.specs === 'cateye';
  const color = l.specs === 'cateye' ? mix(l.trim, '#3a0a2a', 0.45) : dark || l.specs === 'square' ? '#231a33' : mix(l.hair, '#8a5a2a', 0.5);
  const lens = (x: number, k: number, s: number) => path((p) => {
    if (l.specs === 'round') p.ellipse(x, 1, 17 * k, 17, 0, 0, 7);
    else if (l.specs === 'half') { p.moveTo(x - 15 * k, 9); p.lineTo(x + 15 * k, 9); p.quadraticCurveTo(x + 14 * k, 25, x, 25); p.quadraticCurveTo(x - 14 * k, 25, x - 15 * k, 9); p.closePath(); }
    else if (l.specs === 'cateye') { p.moveTo(x - s * 14 * k, -9); p.quadraticCurveTo(x, -16, x + s * 24 * k, -21); p.quadraticCurveTo(x + s * 21 * k, 17, x + s * 2, 17); p.quadraticCurveTo(x - s * 16 * k, 15, x - s * 14 * k, -9); p.closePath(); }
    else p.roundRect(x - 17 * k, l.specs === 'shades' ? -13 : -14, 34 * k, l.specs === 'shades' ? 27 : 28, l.specs === 'shades' ? 10 : 6);
  });
  const y = l.specs === 'half' ? 11 : -2;
  strokes(ctx, color, 4, [[-24, y, -17, y - 5, -11, y], [22, y - 2, 32, y - 3, shapeOf(l).w - 9, y + 2]]);
  for (const [x, k, s] of [[-34, 0.76, -1], [6, 1, 1]] as const) {
    const p = lens(x, k, s);
    if (dark) {
      const g = ctx.createLinearGradient(0, -18, 0, 18);
      g.addColorStop(0, '#1a1228'); g.addColorStop(1, l.specs === 'cateye' ? '#7a2a5c' : '#3f3a6b');
      ctx.fillStyle = g;
    } else ctx.fillStyle = 'rgba(214,240,255,.2)';
    ctx.fill(p);
    ctx.save(); ctx.clip(p); strokes(ctx, `rgba(255,255,255,${dark ? 0.35 : 0.5})`, 4, [[x - 10 * k, 6, x - 4, -4, x + 2, -14]]); ctx.restore();
    ctx.strokeStyle = color; ctx.lineWidth = l.specs === 'round' || l.specs === 'half' ? 3.4 : 4.6; ctx.lineJoin = 'round'; ctx.stroke(p);
  }
}

/** Things worn on the face and ears. */
export function drawFaceExtras(ctx: Ctx, l: Look): void {
  const ear = shapeOf(l).w - 9;
  const has = (e: Look['extras'][number]) => l.extras.includes(e);
  if (has('hoops')) for (const [w, c] of [[6.5, '#7a4a12'], [3.5, '#ffd257']] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(ear, 35, 11, 0, 7); ctx.stroke(); }
  if (has('studs')) { ellipse(ctx, ear, 24, 5.5, 5.5, '#5a4a7a'); ellipse(ctx, ear, 24, 4, 4, '#f4f8ff'); }
  if (has('piercing')) {
    ctx.strokeStyle = '#dfe6f7'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(-21, 24, 4.5, -0.2, Math.PI + 0.2); ctx.stroke();
    for (const [x, y] of [[24, -25], [29, -22], [MOUTH_X + 9, mouthY(l) + 9]]) ellipse(ctx, x, y, 2.8, 2.8, '#dfe6f7');
  }
  if (has('mic')) drawMic(ctx, l, ear, MOUTH_X, mouthY(l));
  if (has('mask')) {
    // Pulled down under the chin.
    const { c, j } = shapeOf(l);
    strokes(ctx, '#eef2fb', 2.6, [[ear + 2, 18, j + 4, c - 24, 18, c + 2]]);
    part(ctx, path((p) => { p.moveTo(-j - 1, c - 12); p.quadraticCurveTo(-10, c + 2, j * 0.7, c - 9); p.quadraticCurveTo(24, c + 17, -10, c + 18); p.quadraticCurveTo(-34, c + 14, -j - 1, c - 12); }), '#eef2fb', { line: 3 });
    strokes(ctx, '#b3bdd4', 2, [[-j + 5, c - 1, -8, c + 8, 20, c]]);
  }
}
