import type { Look } from '../../data/looks';
import { ellipse, mix, noise } from '../draw';
import type { Ctx } from '../draw';
import { edge, fluffy, part, path, star, strokes } from './brush';

/** The parts that belong to the four guests: a pop star, a chef, a pirate and a wrestler. */

const GOLD = '#ffcf4a';
const M = -7;

/** A five-pointed star with soft corners. */
const badge = (x: number, y: number, r: number, wide = 1): Path2D => path((p) => {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.52 : r;
    p.lineTo(x + Math.cos(a) * d * wide, y + Math.sin(a) * d);
  }
  p.closePath();
});

// The pop star

/** Hair in two colours that meet at the parting. */
const halves = (ctx: Ctx, l: Look, draw: (color: string) => void): void => {
  for (const [x, color] of [[-200, l.hair], [2, l.hatColor]] as const) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, -200, x < 0 ? 202 : 200, 500); ctx.clip(); draw(color); ctx.restore();
  }
};
export function bunsBack(ctx: Ctx, l: Look): void {
  for (const s of [-1, 1] as const) {
    const color = s < 0 ? l.hair : l.hatColor;
    const x = s < 0 ? -44 : 54;
    part(ctx, path((p) => { p.moveTo(x - s * 14, -10); p.bezierCurveTo(x + s * 44, 6, x + s * 6, 60, x + s * 34, 118); p.bezierCurveTo(x + s * 8, 122, x - s * 16, 96, x - s * 12, 60); p.closePath(); }), color);
    strokes(ctx, mix(color, '#1c0f2b', 0.32), 2.6, [[x, 14, x + s * 20, 50, x + s * 12, 100]]);
    const bx = s < 0 ? -34 : 46;
    part(ctx, fluffy(bx, -76, 21, 20, 9, 5), color);
    strokes(ctx, mix(color, '#1c0f2b', 0.32), 2.6, [[bx - 14, -78, bx, -96, bx + 13, -78], [bx - 8, -70, bx, -82, bx + 8, -70]]);
  }
}
export function bunsFront(ctx: Ctx, l: Look): void {
  halves(ctx, l, (color) => {
    part(ctx, path((p) => {
      p.moveTo(-53, 26); p.bezierCurveTo(-66, -80, 66, -88, 60, 4); p.quadraticCurveTo(62, 30, 52, 44); p.quadraticCurveTo(44, 24, 46, 0); p.quadraticCurveTo(38, -10, 32, 4);
      p.quadraticCurveTo(26, -18, 2, -44); p.quadraticCurveTo(-10, -20, -34, -14); p.quadraticCurveTo(-44, -6, -53, 26); p.closePath();
    }), color);
    strokes(ctx, mix(color, '#1c0f2b', 0.32), 2.6, [[2, -46, -14, -36, -38, -22], [-4, -56, -30, -50, -46, -24], [6, -50, 32, -42, 46, -10]]);
    strokes(ctx, mix(color, '#ffffff', 0.45), 4, [[-36, -48, -22, -64, -8, -66], [22, -64, 38, -58, 46, -42]]);
  });
  for (const x of [-30, 40]) { ctx.fillStyle = edge(GOLD); ctx.fill(badge(x, -59, 9)); ctx.fillStyle = GOLD; ctx.fill(badge(x, -59, 6.5)); }
}
export function drawStarSpecs(ctx: Ctx, l: Look, w: number): void {
  strokes(ctx, edge(l.trim), 6, [[-24, -4, -16, -8, -10, -4], [24, -5, 34, -6, w - 9, 0]]);
  strokes(ctx, l.trim, 3, [[-24, -4, -16, -8, -10, -4], [24, -5, 34, -6, w - 9, 0]]);
  for (const [x, k] of [[-34, 0.76], [7, 1]] as const) {
    const p = badge(x, 1, 25, k);
    const g = ctx.createLinearGradient(0, -22, 0, 22);
    g.addColorStop(0, 'rgba(255,79,160,.62)'); g.addColorStop(1, 'rgba(120,90,255,.3)');
    ctx.fillStyle = g; ctx.fill(p);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = edge(l.trim); ctx.lineWidth = 7; ctx.stroke(p);
    ctx.strokeStyle = l.trim; ctx.lineWidth = 3.8; ctx.stroke(p);
    strokes(ctx, 'rgba(255,255,255,.75)', 3, [[x - 8 * k, -4, x - 4 * k, -9, x, -13]]);
  }
}
export function drawMic(ctx: Ctx, l: Look, ear: number, mx: number, my: number): void {
  strokes(ctx, '#1d1630', 6, [[ear, 16, ear - 2, my + 6, mx + 26, my + 9]]);
  strokes(ctx, '#e6ebfa', 2.8, [[ear, 16, ear - 2, my + 6, mx + 26, my + 9]]);
  part(ctx, path((p) => p.ellipse(mx + 25, my + 9, 8, 6.5, -0.2, 0, 7)), '#3a3350', { line: 2.6, shade: 0.5 });
  part(ctx, path((p) => p.ellipse(ear, 13, 9, 11, 0, 0, 7)), l.trim, { line: 3 });
}
export function stageJacket(ctx: Ctx, l: Look, s: number, b: number): void {
  // Sequins that catch the light.
  for (let i = 0; i < 90; i++) {
    const x = -b - 6 + noise(i) * (b * 2 + 12);
    const y = -100 + noise(i + 100) * 118;
    ellipse(ctx, x, y, 2.6, 2.6, ['#ffffff', '#ff8fd0', '#7df3ea', '#b58cff'][i % 4]);
  }
  strokes(ctx, edge(l.trim), 9, [[-24, -112, -18, -86, M, -76], [26, -112, 14, -86, M, -76], [M, -76, M, -30, M, 20]]);
  strokes(ctx, l.trim, 5, [[-24, -112, -18, -86, M, -76], [26, -112, 14, -86, M, -76], [M, -76, M, -30, M, 20]]);
  part(ctx, path((p) => { p.moveTo(24, -62); p.lineTo(10, -34); p.lineTo(20, -34); p.lineTo(12, -10); p.lineTo(34, -42); p.lineTo(23, -42); p.lineTo(34, -62); p.closePath(); }), '#fff4c4', { line: 3, shade: 0 });
  void s;
}
export function stageFrills(ctx: Ctx, l: Look, s: number): void {
  for (const side of [-1, 1] as const) {
    part(ctx, fluffy(side * (s + 4), -78, 23, 17, 9, 7), l.hair, { shade: 0.7 });
    part(ctx, fluffy(side * (s + 1), -88, 18, 13, 8, 6), '#fff4fb', { shade: 0.6 });
  }
}

// The chef

export function drawToque(ctx: Ctx, l: Look): void {
  const c = l.hatColor;
  const fold = mix(c, '#8a7fb0', 0.45);
  part(ctx, path((p) => {
    p.moveTo(-42, -50); p.bezierCurveTo(-92, -54, -88, -108, -48, -103); p.bezierCurveTo(-40, -136, 18, -142, 30, -113);
    p.bezierCurveTo(70, -124, 92, -80, 62, -58); p.lineTo(54, -40); p.closePath();
  }), c);
  strokes(ctx, fold, 3, [[-26, -58, -40, -80, -42, -98], [-4, -62, -10, -90, -2, -110], [20, -60, 26, -86, 34, -106], [42, -54, 54, -72, 66, -84]]);
  part(ctx, path((p) => { p.moveTo(-55, -24); p.quadraticCurveTo(4, -44, 61, -14); p.lineTo(59, -50); p.quadraticCurveTo(4, -76, -52, -58); p.closePath(); }), c);
  part(ctx, path((p) => { p.moveTo(-14, -42); p.bezierCurveTo(-26, -56, -10, -60, -12, -72); p.bezierCurveTo(4, -62, 6, -50, -2, -40); p.quadraticCurveTo(-8, -38, -14, -42); }), l.trim, { line: 2.6, shade: 0 });
}
export function chefJacket(ctx: Ctx, l: Look): void {
  const seam = mix(l.top, '#6a5a8a', 0.45);
  strokes(ctx, seam, 3, [[-24, -92, -34, -50, -32, 20], [24, -96, 22, -60, 20, 20]]);
  strokes(ctx, l.trim, 4, [[27, -98, 26, -60, 25, 20]]);
  for (const x of [-21, 10]) for (const y of [-62, -38, -14]) { ellipse(ctx, x, y, 5.4, 5.4, edge(l.trim)); ellipse(ctx, x, y - 0.6, 3.8, 3.8, l.trim); ellipse(ctx, x - 1.2, y - 2, 1.2, 1.2, '#ffffff'); }
  part(ctx, path((p) => { p.moveTo(-24, -116); p.quadraticCurveTo(0, -88, 27, -116); p.lineTo(30, -96); p.quadraticCurveTo(8, -80, M, -78); p.quadraticCurveTo(-20, -82, -27, -98); p.closePath(); }), l.trim, { line: 3.4 });
  part(ctx, path((p) => { p.moveTo(M - 3, -82); p.lineTo(-24, -58); p.lineTo(M - 4, -64); p.lineTo(4, -54); p.lineTo(M + 6, -82); p.closePath(); }), l.trim, { line: 3, shade: 0.5 });
}
/** Resting on the shoulder, like a sword. */
export function drawLadle(ctx: Ctx, b: number): void {
  const x = b + 12;
  strokes(ctx, '#4d5468', 10, [[x - 22, 14, x - 8, -44, x + 4, -98]]);
  strokes(ctx, '#cfd8ec', 5.5, [[x - 22, 14, x - 8, -44, x + 4, -98]]);
  part(ctx, path((p) => { p.moveTo(x - 20, -116); p.quadraticCurveTo(x + 4, -122, x + 28, -110); p.quadraticCurveTo(x + 22, -82, x, -86); p.quadraticCurveTo(x - 20, -92, x - 20, -116); }), '#cfd8ec', { line: 4 });
  part(ctx, path((p) => p.ellipse(x + 4, -113, 24, 7, 0.12, 0, 7)), '#d8402c', { line: 3, shade: 0.3 });
  strokes(ctx, 'rgba(255,255,255,.7)', 3, [[x - 8, -114, x + 2, -116, x + 12, -114]]);
}

// The pirate

export function drawTricorn(ctx: Ctx, l: Look): void {
  const c = l.hatColor;
  // A big plume at the back.
  part(ctx, path((p) => { p.moveTo(44, -54); p.bezierCurveTo(48, -104, 84, -120, 112, -96); p.quadraticCurveTo(100, -94, 104, -84); p.quadraticCurveTo(90, -84, 88, -72); p.quadraticCurveTo(74, -72, 66, -52); p.closePath(); }), '#ff6a4d', { line: 4 });
  strokes(ctx, '#ffd0a8', 2.6, [[54, -60, 70, -90, 98, -96]]);
  part(ctx, path((p) => { p.moveTo(-48, -36); p.bezierCurveTo(-46, -100, 54, -104, 60, -28); p.closePath(); }), mix(c, '#1c0f2b', 0.2));
  const brim = path((p) => {
    p.moveTo(-104, -34); p.bezierCurveTo(-84, -58, -48, -60, -30, -80); p.quadraticCurveTo(4, -106, 34, -78); p.bezierCurveTo(50, -58, 84, -56, 102, -22);
    p.quadraticCurveTo(50, -34, 4, -38); p.quadraticCurveTo(-52, -40, -104, -34); p.closePath();
  });
  part(ctx, brim, c);
  strokes(ctx, l.trim, 4.5, [[-96, -37, -52, -58, -30, -74], [-30, -74, 4, -99, 33, -72], [33, -72, 60, -52, 94, -27]]);
  // Its badge: a skull over two crossed skewers.
  for (const [w, color] of [[7, '#1d1630'], [3.4, '#f2c27a']] as const) strokes(ctx, color, w, [[-20, -76, 2, -62, 24, -50], [24, -76, 2, -62, -20, -50]]);
  part(ctx, path((p) => { p.ellipse(2, -67, 12.5, 11, 0, 0, 7); p.roundRect(-5, -60, 14, 10, 3); }), '#fff8ea', { line: 0, shade: 0 });
  for (const x of [-3, 7]) ellipse(ctx, x, -66, 3.4, 3.8, '#1d1630');
  strokes(ctx, '#1d1630', 1.6, [[-0.5, -56, -0.5, -54, -0.5, -51], [4.5, -56, 4.5, -54, 4.5, -51]]);
}
export function drawPatch(ctx: Ctx, w: number): void {
  strokes(ctx, '#1d1630', 5, [[-w + 3, -24, -24, -20, -6, -10], [20, -8, 34, -14, w, -20]]);
  part(ctx, path((p) => { p.moveTo(-10, -11); p.quadraticCurveTo(6, -17, 23, -10); p.quadraticCurveTo(25, 12, 7, 18); p.quadraticCurveTo(-11, 12, -10, -11); }), '#2b2440', { line: 3.4, shade: 0.6 });
  strokes(ctx, '#8a7fc0', 2.4, [[-3, -4, 5, -8, 14, -5]]);
}
export function captainCoat(ctx: Ctx, l: Look, s: number, b: number): void {
  // A ruffled shirt between two gold-edged fronts.
  part(ctx, path((p) => { p.moveTo(-26, -116); p.lineTo(28, -116); p.quadraticCurveTo(24, -50, 18, 20); p.lineTo(-30, 20); p.quadraticCurveTo(-30, -50, -26, -116); }), '#fdf6e6', { line: 3, shade: 0.5 });
  for (const y of [-76, -56, -36]) part(ctx, fluffy(M + 1, y, 17, 11, 7, 6), '#ffffff', { line: 2.6, shade: 0.5 });
  for (const [side, x] of [[-1, -29], [1, 23]] as const) {
    strokes(ctx, edge(l.trim), 12, [[side * 24, -116, x, -60, x, 20]]);
    strokes(ctx, l.trim, 7, [[side * 24, -116, x, -60, x, 20]]);
    for (const y of [-68, -42]) { ellipse(ctx, x + side * 17, y, 6, 6, edge(l.trim)); ellipse(ctx, x + side * 17, y - 0.6, 4.2, 4.2, l.trim); }
  }
  strokes(ctx, '#2a1a24', 17, [[-b - 8, -8, 0, 4, b + 8, -8]]);
  part(ctx, path((p) => p.roundRect(-20, -11, 27, 21, 4)), l.trim, { line: 3.4 });
  part(ctx, path((p) => p.roundRect(-13, -5, 13, 9, 2)), '#2a1a24', { line: 0, shade: 0 });
  // One gold shoulder. The parrot has the other.
  part(ctx, path((p) => { p.ellipse(-s + 9, -86, 25, 11, -0.35, 0, 7); }), l.trim, { line: 3.4 });
  strokes(ctx, l.trim, 5, [0, 1, 2, 3, 4].map((i) => [-s - 8 + i * 9, -76 - i * 3, -s - 9 + i * 9, -68 - i * 3, -s - 9 + i * 9, -59 - i * 3]));
}
export function drawParrot(ctx: Ctx, s: number): void {
  ctx.save();
  ctx.translate(s + 16, -92);
  // Tail, body, wing, head, then beak. It looks the same way as the captain.
  part(ctx, path((p) => { p.moveTo(2, -14); p.quadraticCurveTo(30, 14, 25, 58); p.quadraticCurveTo(14, 56, 12, 46); p.quadraticCurveTo(6, 54, 0, 44); p.quadraticCurveTo(4, 12, -8, -8); p.closePath(); }), '#2f7be0', { line: 3.6, unit: 0.5 });
  part(ctx, path((p) => { p.moveTo(-19, -34); p.bezierCurveTo(-24, 2, -8, 14, 8, 8); p.bezierCurveTo(26, -4, 22, -40, 10, -52); p.closePath(); }), '#e8402f', { line: 3.6, unit: 0.5 });
  part(ctx, path((p) => { p.moveTo(4, -38); p.bezierCurveTo(30, -34, 30, 2, 20, 18); p.bezierCurveTo(8, 10, -4, -12, 4, -38); }), '#2bb673', { line: 3.2, unit: 0.45 });
  strokes(ctx, '#ffd23f', 4, [[8, -24, 14, -18, 24, -18]]);
  strokes(ctx, '#167a4a', 2.4, [[9, -8, 16, -4, 23, -5], [14, 4, 18, 6, 22, 5]]);
  part(ctx, path((p) => { p.moveTo(-2, -78); p.quadraticCurveTo(0, -92, 12, -92); p.quadraticCurveTo(8, -84, 14, -82); p.quadraticCurveTo(20, -84, 24, -80); p.quadraticCurveTo(14, -74, 12, -66); p.closePath(); }), '#ffd23f', { line: 3, unit: 0.4 });
  part(ctx, path((p) => p.ellipse(-3, -58, 20, 20, 0, 0, 7)), '#e8402f', { line: 3.6, unit: 0.5 });
  ellipse(ctx, -9, -59, 9.5, 9, '#fff6ea');
  ellipse(ctx, -10, -60, 4.6, 5, '#1d1630'); ellipse(ctx, -8.6, -62, 1.6, 1.8, '#ffffff');
  part(ctx, path((p) => { p.moveTo(-17, -68); p.bezierCurveTo(-36, -70, -39, -52, -31, -42); p.quadraticCurveTo(-29, -50, -18, -50); p.closePath(); }), '#ffc24b', { line: 3, unit: 0.35 });
  strokes(ctx, '#7a4a12', 4, [[-10, 10, -12, 14, -17, 14], [4, 10, 3, 14, -2, 15]]);
  ctx.restore();
}

// The wrestler

export function drawCape(ctx: Ctx, l: Look, s: number, b: number): void {
  part(ctx, path((p) => { p.moveTo(-30, -112); p.bezierCurveTo(-s - 18, -108, -s - 34, -60, -b - 46, 18); p.lineTo(b + 46, 18); p.bezierCurveTo(s + 34, -60, s + 18, -108, 34, -112); p.closePath(); }), '#c9273f');
  strokes(ctx, l.trim, 5, [[-b - 40, 16, -s - 28, -60, -s - 6, -96], [b + 40, 16, s + 28, -60, s + 6, -96]]);
}
export function champion(ctx: Ctx, l: Look, s: number, b: number): void {
  const deep = mix(l.skin, '#5a2030', 0.42);
  strokes(ctx, deep, 3.4, [[-52, -62, -34, -40, M, -50], [M, -50, 24, -40, 44, -64], [M, -86, M - 2, -66, M, -50], [-40, -94, -24, -98, -14, -92], [2, -92, 14, -98, 34, -94]]);
  // The suit: two straps and everything below them.
  const suit = path((p) => {
    p.moveTo(-46, -112); p.quadraticCurveTo(-50, -60, -36, -40); p.quadraticCurveTo(M, -24, 24, -40); p.quadraticCurveTo(40, -60, 36, -112); p.lineTo(56, -108);
    p.quadraticCurveTo(66, -60, b + 14, -30); p.lineTo(b + 14, 24); p.lineTo(-b - 14, 24); p.lineTo(-b - 14, -30); p.quadraticCurveTo(-72, -60, -66, -108); p.closePath();
  });
  part(ctx, suit, l.top, { line: 4 });
  strokes(ctx, l.trim, 3.4, [[-47, -104, -50, -62, -36, -44], [-36, -44, M, -28, 24, -44], [24, -44, 40, -62, 38, -104]]);
  // The championship belt.
  strokes(ctx, '#1d1424', 27, [[-b - 12, -8, 0, 5, b + 12, -8]]);
  strokes(ctx, '#4a3548', 3, [[-b - 12, -17, 0, -4, b + 12, -17]]);
  for (const x of [-52, 38]) { part(ctx, path((p) => p.roundRect(x - 9, -15, 20, 21, 5)), GOLD, { line: 3.2, unit: 0.4 }); ellipse(ctx, x + 1, -4.5, 4, 4, '#e2413f'); }
  part(ctx, path((p) => p.ellipse(M, -4, 29, 20, 0, 0, 7)), GOLD, { line: 4, unit: 0.6 });
  ctx.fillStyle = '#a3203f'; ctx.beginPath(); ctx.ellipse(M, -4, 21, 13.5, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff4c4'; ctx.fill(badge(M, -3.5, 12));
  star(ctx, M + 20, -15, 7, '#ffffff');
  void s;
}
/** A full mask, open round the eyes, nose and mouth. */
export function drawLucha(ctx: Ctx, l: Look, head: Path2D, w: number, mx: number, my: number): void {
  const c = l.top;
  part(ctx, path((p) => p.ellipse(w - 9, 9, 10, 14, 0.12, 0, 7)), c, { line: 3.5, shade: 0.5 });
  part(ctx, head, c, {
    inside: () => {
      // A white flash up each side, and a gold flame on the brow.
      part(ctx, path((p) => { p.moveTo(-70, 34); p.quadraticCurveTo(-46, 24, -44, -14); p.quadraticCurveTo(-58, -20, -70, -44); p.closePath(); }), '#fff8ea', { line: 3, shade: 0 });
      part(ctx, path((p) => { p.moveTo(70, 40); p.quadraticCurveTo(28, 38, 25, -2); p.quadraticCurveTo(36, -30, 70, -50); p.closePath(); }), '#fff8ea', { line: 3, shade: 0 });
      part(ctx, path((p) => { p.moveTo(-13, -14); p.bezierCurveTo(-40, -36, -26, -48, -24, -64); p.quadraticCurveTo(-14, -58, -12, -78); p.quadraticCurveTo(-2, -60, 8, -66); p.bezierCurveTo(8, -48, 16, -36, -13, -14); }), l.trim, { line: 3, shade: 0.3 });
    },
  });
  const holes = [
    path((p) => p.ellipse(-34, 0, 14, 16, 0.1, 0, 7)), path((p) => p.ellipse(7, 0, 17, 17, -0.1, 0, 7)),
    path((p) => p.ellipse(-21, 17, 14, 15, 0, 0, 7)), path((p) => p.ellipse(mx, my, 25, 16, 0, 0, 7)),
  ];
  ctx.lineJoin = 'round';
  for (const [width, color] of [[13, edge(l.trim)], [8, l.trim]] as const) { ctx.strokeStyle = color; ctx.lineWidth = width; for (const p of holes) ctx.stroke(p); }
  ctx.fillStyle = l.skin; for (const p of holes) ctx.fill(p);
  strokes(ctx, '#1d1424', 3, [[34, 34, 40, 32, 44, 26], [32, 26, 38, 26, 44, 20]]);
}
