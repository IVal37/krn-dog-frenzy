import type { Build, Fit, Look } from '../../data/looks';
import { ellipse, mix, noise } from '../draw';
import type { Ctx } from '../draw';
import { edge, fluffy, part, path, star, strokes } from './brush';
import { captainCoat, champion, chefJacket, drawCape, drawLadle, drawParrot, stageFrills, stageJacket } from './costumes';

/** Half width of the shoulders and of the body at the counter. */
const BUILDS: Record<Build, { s: number; b: number }> = {
  small: { s: 40, b: 44 }, slim: { s: 43, b: 43 }, average: { s: 52, b: 52 }, broad: { s: 72, b: 62 }, round: { s: 63, b: 82 }, giant: { s: 86, b: 76 },
};
export const buildOf = (l: Look) => BUILDS[l.build];

const SHORT: Fit[] = ['tee', 'dress', 'wrestler'];
const TWO_TONE: Fit[] = ['overalls', 'hivis', 'vest', 'varsity'];
/** What covers their arms. Bare arms have none. */
export const sleeveOf = (l: Look): string | null =>
  SHORT.includes(l.fit) ? null : l.fit === 'overalls' ? l.top : TWO_TONE.includes(l.fit) ? l.trim : l.top;

function pattern(ctx: Ctx, l: Look, base: string): void {
  const ink = l.pattern === 'pinstripe' ? mix(base, '#ffffff', 0.28) : l.pattern === 'floral' || l.pattern === 'dots' ? l.trim : mix(base, l.trim, 0.55);
  ctx.strokeStyle = ink; ctx.fillStyle = ink;
  ctx.beginPath();
  switch (l.pattern) {
    case 'stripes': ctx.lineWidth = 8; for (let y = -96; y < 20; y += 19) { ctx.moveTo(-120, y); ctx.quadraticCurveTo(0, y + 12, 120, y); } ctx.stroke(); break;
    case 'pinstripe': ctx.lineWidth = 1.8; for (let x = -110; x < 115; x += 11) { ctx.moveTo(x * 0.8, -120); ctx.lineTo(x, 20); } ctx.stroke(); break;
    case 'plaid':
      ctx.globalAlpha = 0.55; ctx.lineWidth = 9; for (let i = -5; i < 6; i++) { ctx.moveTo(i * 27, -120); ctx.lineTo(i * 27, 20); ctx.moveTo(-120, i * 27 - 40); ctx.lineTo(120, i * 27 - 40); } ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.strokeStyle = '#ffe9b8'; ctx.beginPath(); for (let i = -5; i < 6; i++) { ctx.moveTo(i * 27 + 13, -120); ctx.lineTo(i * 27 + 13, 20); ctx.moveTo(-120, i * 27 - 27); ctx.lineTo(120, i * 27 - 27); } ctx.stroke();
      break;
    case 'dots': for (let y = -100, r = 0; y < 20; y += 15, r++) for (let x = -110 + (r % 2) * 11; x < 115; x += 22) { ctx.moveTo(x + 3.6, y); ctx.arc(x, y, 3.6, 0, 7); } ctx.fill(); break;
    case 'floral':
      for (let i = 0; i < 22; i++) {
        const x = -96 + (i % 6) * 38 + (Math.floor(i / 6) % 2) * 18 + noise(i) * 8;
        const y = -88 + Math.floor(i / 6) * 28 + noise(i + 40) * 8;
        for (let k = 0; k < 5; k++) ellipse(ctx, x + Math.cos(k * 1.257) * 5.4, y + Math.sin(k * 1.257) * 5.4, 4.2, 4.2, i % 3 ? ink : mix(base, '#ffd36b', 0.75));
        ellipse(ctx, x, y, 3, 3, i % 3 ? '#ffd36b' : '#fff7e6');
      }
  }
}

const torso = (s: number, b: number): Path2D => path((p) => {
  p.moveTo(-15, -112); p.bezierCurveTo(-22, -100, -s + 6, -102, -s, -80); p.bezierCurveTo(-s - 6, -52, -b - 3, -20, -b, 16);
  p.lineTo(b, 16); p.bezierCurveTo(b + 3, -20, s + 6, -52, s, -80); p.bezierCurveTo(s - 6, -102, 24, -100, 17, -112); p.quadraticCurveTo(0, -102, -15, -112); p.closePath();
});
/** `end` is how far down the sleeve reaches. */
const arm = (s: number, b: number, side: 1 | -1, end = 16): Path2D => path((p) => {
  const k = (end + 88) / 104;
  const x = (v: number) => side * v;
  p.moveTo(x(s - 17), -90); p.bezierCurveTo(x(s + 9), -92, x(s + 13), -60, x(s + 13 + (b + 21 - s - 13) * k), end);
  p.lineTo(x(s - 12 + (b - 6 - s + 12) * k), end); p.bezierCurveTo(x(s - 12), -40 * k - 20, x(s - 16), -60, x(s - 17), -90); p.closePath();
});

const V = (depth: number, w = 17): Path2D => path((p) => { p.moveTo(-w, -114); p.quadraticCurveTo(-w + 2, -96, -7, -112 + depth); p.quadraticCurveTo(w - 2, -96, w + 2, -114); p.closePath(); });
const collar = (ctx: Ctx, color: string): void => {
  part(ctx, path((p) => { p.moveTo(-17, -118); p.lineTo(-31, -101); p.lineTo(-19, -86); p.lineTo(-7, -99); p.closePath(); }), color, { line: 3, shade: 0.5 });
  part(ctx, path((p) => { p.moveTo(18, -118); p.lineTo(28, -100); p.lineTo(9, -84); p.lineTo(-7, -99); p.closePath(); }), color, { line: 3, shade: 0.5 });
};
const tie = (ctx: Ctx, color: string, loose = 0): void => {
  part(ctx, path((p) => { p.moveTo(-13, -98 + loose); p.lineTo(-1, -98 + loose); p.lineTo(-3, -86 + loose); p.lineTo(4, -30); p.lineTo(-7, -16); p.lineTo(-17, -30); p.lineTo(-11, -86 + loose); p.closePath(); }), color, { line: 3, shade: 0.6 });
  strokes(ctx, mix(color, '#ffffff', 0.35), 3, [[-13, -66, -7, -62, 1, -58], [-14, -48, -7, -44, 3, -40]]);
};
const buttons = (ctx: Ctx, x: number, color: string, from = -70, gap = 24): void => { for (let y = from; y < 10; y += gap) { ellipse(ctx, x, y, 4, 4, edge(color)); ellipse(ctx, x, y - 0.5, 2.6, 2.6, color); } };

/** Arms, body and whatever is on it. */
export function drawBody(ctx: Ctx, l: Look): void {
  const { s, b } = buildOf(l);
  const sleeve = sleeveOf(l);
  const bare = l.fit === 'wrestler';
  const main = bare ? l.skin : l.top;
  if (bare) drawCape(ctx, l, s, b);
  const seam = mix(main, '#1c0f2b', 0.4);
  const spots = l.pattern === 'plain' ? undefined : () => pattern(ctx, l, main);
  for (const side of [-1, 1] as const) {
    part(ctx, arm(s, b, side), sleeve ?? l.skin, { inside: sleeve === l.top ? spots : undefined });
    if (!sleeve && !bare) part(ctx, arm(s, b, side, -48), main, { inside: spots });
    if (l.fit === 'track') { ctx.save(); ctx.clip(arm(s, b, side)); strokes(ctx, l.trim, 5, [[side * (s - 2), -92, side * (s + 7), -50, side * (b + 13), 20]]); ctx.restore(); }
  }
  part(ctx, torso(s, b), main, { inside: spots });
  ctx.save();
  ctx.clip(torso(s, b));
  // Everything here faces a little to the left, like they do.
  const m = -7;
  switch (l.fit) {
    case 'tee':
      strokes(ctx, l.trim, 7, [[-20, -110, 0, -90, 22, -110]]);
      if (l.pattern === 'plain') { ellipse(ctx, m, -50, 21, 21, l.trim); star(ctx, m, -50, 19, main); }
      break;
    case 'dress':
      part(ctx, V(34, 26), l.skin, { line: 3, shade: 0.4 });
      strokes(ctx, l.trim, 5, [[-27, -108, -22, -90, m, -78], [28, -108, 14, -90, m, -78]]);
      strokes(ctx, l.trim, 7, [[-b - 4, -14, 0, 0, b + 4, -14]]);
      break;
    case 'shirt':
      part(ctx, V(20), l.skin, { line: 0, shade: 0 });
      strokes(ctx, seam, 2.6, [[m, -94, m - 2, -40, m, 20]]);
      buttons(ctx, m + 6, '#ffffff');
      if (l.means === 'worn') part(ctx, V(34), mix(l.trim, '#ffffff', 0.4), { line: 3 });
      collar(ctx, mix(main, '#ffffff', 0.25));
      if (l.means === 'smart') tie(ctx, l.trim, 6);
      break;
    case 'suit':
    case 'uniform':
      part(ctx, path((p) => { p.moveTo(-22, -116); p.lineTo(24, -116); p.lineTo(m, l.fit === 'suit' ? -22 : -34); p.closePath(); }), '#fbf6ec', { line: 0, shade: 0.4 });
      collar(ctx, '#ffffff');
      if (l.fit === 'suit') tie(ctx, l.trim);
      else {
        part(ctx, path((p) => { p.moveTo(m, -84); p.quadraticCurveTo(-34, -100, -31, -72); p.quadraticCurveTo(-24, -66, m, -84); p.quadraticCurveTo(18, -100, 17, -72); p.quadraticCurveTo(8, -66, m, -84); }), l.trim, { line: 3 });
        strokes(ctx, l.trim, 6, [[m - 2, -82, -12, -66, -17, -56], [m + 2, -82, 0, -66, 4, -56]]);
      }
      part(ctx, path((p) => { p.moveTo(-19, -116); p.lineTo(-42, -86); p.lineTo(-30, -74); p.lineTo(-36, -66); p.lineTo(m, -24); p.closePath(); }), mix(main, '#ffffff', 0.1), { line: 3.4 });
      part(ctx, path((p) => { p.moveTo(21, -116); p.lineTo(40, -84); p.lineTo(25, -74); p.lineTo(31, -64); p.lineTo(m, -24); p.closePath(); }), mix(main, '#ffffff', 0.1), { line: 3.4 });
      strokes(ctx, seam, 3, [[m, -24, m + 2, 0, m, 20]]);
      if (l.fit === 'suit') part(ctx, path((p) => { p.moveTo(26, -50); p.lineTo(34, -62); p.lineTo(39, -53); p.lineTo(45, -60); p.lineTo(47, -48); p.closePath(); }), l.trim, { line: 2.4, shade: 0 });
      else { part(ctx, path((p) => { p.moveTo(23, -62); p.lineTo(39, -62); p.lineTo(39, -50); p.lineTo(31, -43); p.lineTo(23, -50); p.closePath(); }), '#ffd257', { line: 2.4, shade: 0 }); buttons(ctx, m + 10, '#ffd257', -14, 18); }
      break;
    case 'hoodie':
      part(ctx, path((p) => { p.moveTo(-34, -104); p.quadraticCurveTo(-32, -128, 0, -128); p.quadraticCurveTo(34, -128, 38, -102); p.quadraticCurveTo(26, -82, m, -76); p.quadraticCurveTo(-30, -84, -34, -104); }), mix(main, '#ffffff', 0.12));
      part(ctx, path((p) => { p.moveTo(-21, -110); p.quadraticCurveTo(0, -124, 24, -110); p.quadraticCurveTo(12, -92, m, -88); p.quadraticCurveTo(-18, -94, -21, -110); }), seam, { line: 0 });
      strokes(ctx, l.trim, 4, [[-19, -86, -20, -70, -17, -54], [6, -84, 8, -68, 5, -50]]);
      part(ctx, path((p) => { p.moveTo(-30, -26); p.lineTo(20, -26); p.lineTo(32, 20); p.lineTo(-42, 20); p.closePath(); }), mix(main, '#1c0f2b', 0.1), { line: 3, shade: 0.4 });
      break;
    case 'puffer':
      for (let y = -76; y < 16; y += 25) strokes(ctx, seam, 3.4, [[-b - 20, y - 4, 0, y + 13, b + 20, y - 4]]);
      for (let y = -88; y < 8; y += 25) strokes(ctx, mix(main, '#ffffff', 0.4), 4, [[-s + 12, y, -s + 24, y + 5, -s + 34, y + 6]]);
      strokes(ctx, l.trim, 6, [[m, -100, m + 1, -40, m, 20]]);
      part(ctx, path((p) => { p.moveTo(-31, -96); p.quadraticCurveTo(-36, -118, -24, -124); p.quadraticCurveTo(2, -108, 30, -124); p.quadraticCurveTo(40, -112, 34, -94); p.quadraticCurveTo(0, -76, -31, -96); }), mix(main, '#ffffff', 0.12));
      break;
    case 'denim':
    case 'leather':
    case 'track':
      part(ctx, V(30, 19), l.fit === 'leather' ? '#f1ecf7' : l.fit === 'track' ? '#fbf6ec' : l.trim, { line: 0, shade: 0.4 });
      strokes(ctx, l.fit === 'denim' ? l.trim : l.fit === 'track' ? l.trim : '#cfd6ea', 3.4, [[m, -84, m, -40, m, 20]]);
      if (l.fit === 'track') { part(ctx, path((p) => { p.moveTo(-27, -96); p.lineTo(-23, -118); p.lineTo(m, -84); p.lineTo(28, -118); p.lineTo(31, -94); p.quadraticCurveTo(12, -82, m, -74); p.quadraticCurveTo(-18, -84, -27, -96); p.closePath(); }), l.trim, { line: 3 }); break; }
      collar(ctx, mix(main, '#ffffff', 0.14));
      for (const x of [-38, 14]) {
        part(ctx, path((p) => { p.moveTo(x, -58); p.lineTo(x + 24, -58); p.lineTo(x + 24, -48); p.lineTo(x + 12, -41); p.lineTo(x, -48); p.closePath(); }), mix(main, '#1c0f2b', 0.08), { line: 2.6, shade: 0.3 });
        if (l.fit === 'denim') { strokes(ctx, l.trim, 1.6, [[x + 3, -30, x + 12, -28, x + 21, -30]]); ellipse(ctx, x + 12, -50, 2.4, 2.4, l.trim); }
      }
      if (l.fit === 'leather') for (const [x, y] of [[-28, -96], [-22, -91], [22, -96], [15, -91], [30, -84], [-34, -84]]) ellipse(ctx, x, y, 2.6, 2.6, '#dfe6f7');
      break;
    case 'overalls': {
      strokes(ctx, edge(l.trim), 16, [[-34, -108, -34, -80, -30, -58], [32, -108, 28, -80, 20, -58]]);
      strokes(ctx, l.trim, 9, [[-34, -108, -34, -80, -30, -58], [32, -108, 28, -80, 20, -58]]);
      part(ctx, path((p) => { p.moveTo(-40, -62); p.lineTo(30, -62); p.quadraticCurveTo(36, -36, b + 10, -20); p.lineTo(b + 10, 24); p.lineTo(-b - 10, 24); p.lineTo(-b - 10, -20); p.quadraticCurveTo(-46, -36, -40, -62); }), l.trim);
      part(ctx, path((p) => p.roundRect(-24, -44, 38, 26, 5)), mix(l.trim, '#ffffff', 0.1), { line: 2.6, shade: 0.4 });
      for (const x of [-31, 21]) { ellipse(ctx, x, -55, 5.5, 5.5, '#7a5a1a'); ellipse(ctx, x, -55, 3.8, 3.8, '#ffd257'); }
      collar(ctx, mix(l.top, '#ffffff', 0.15));
      break;
    }
    // A corn dog on the front, for whoever makes them.
    case 'apron': {
      part(ctx, V(20), l.skin, { line: 0, shade: 0 });
      collar(ctx, mix(l.top, '#ffffff', 0.18));
      for (const [c, w] of [[edge(l.trim), 13], [l.trim, 7]] as const) strokes(ctx, c, w, [[-30, -112, -34, -86, -32, -72], [30, -112, 28, -86, 20, -72]]);
      part(ctx, path((p) => { p.moveTo(-38, -78); p.quadraticCurveTo(-6, -70, 27, -78); p.quadraticCurveTo(30, -46, b - 4, -30); p.lineTo(b + 2, 24); p.lineTo(-b - 2, 24); p.lineTo(-b + 2, -30); p.quadraticCurveTo(-42, -46, -38, -78); }), l.trim);
      const seams = mix(l.trim, '#1c0f2b', 0.32);
      part(ctx, path((p) => p.roundRect(-34, -20, 54, 40, 6)), mix(l.trim, '#ffffff', 0.12), { line: 2.8, shade: 0.4 });
      strokes(ctx, seams, 2.4, [[m, -19, m, 0, m, 20]]);
      ctx.save(); ctx.translate(m, -47); ctx.rotate(0.5);
      strokes(ctx, edge('#e8c890'), 7, [[0, 12, 0, 18, 0, 23]]); strokes(ctx, '#e8c890', 3.6, [[0, 12, 0, 18, 0, 23]]);
      part(ctx, path((p) => p.roundRect(-8, -21, 16, 34, 8)), '#e79a35', { line: 3, shade: 0.4 });
      strokes(ctx, '#fff3cf', 2.8, [[-4, -14, 4, -13, 4, -10], [4, -10, -5, -7, -4, -4], [-4, -4, 5, -2, 4, 2]]);
      ctx.restore();
      break;
    }
    case 'hivis':
      part(ctx, V(40, 20), l.trim, { line: 3 });
      for (const [c, w] of [['#5b5f45', 15], ['#eef6c8', 11]] as const) strokes(ctx, c, w, [[-b - 10, -30, 0, -20, b + 10, -30], [-32, -112, -34, -70, -32, -28], [32, -112, 34, -70, 34, -28]]);
      strokes(ctx, seam, 3, [[m, -72, m, -30, m, 20]]);
      break;
    case 'vest':
      part(ctx, V(44, 22), l.trim, { line: 3 });
      strokes(ctx, l.pattern === 'floral' ? '#ffd36b' : seam, 5, [[-25, -110, -20, -84, m, -66], [27, -110, 16, -84, m, -66], [m, -66, m, -30, m, 20]]);
      buttons(ctx, m + 10, '#ffd257', -54, 24);
      break;
    case 'turtleneck':
      strokes(ctx, mix(main, '#ffffff', 0.12), 2, Array.from({ length: 9 }, (_, i) => [-44 + i * 11, -84, -46 + i * 11.4, -40, -48 + i * 12, 20]));
      break;
    case 'varsity':
      strokes(ctx, edge(l.trim), 14, [[-24, -112, 0, -88, 26, -112]]); strokes(ctx, l.trim, 9, [[-24, -112, 0, -88, 26, -112]]); strokes(ctx, main, 2.6, [[-24, -112, 0, -88, 26, -112]]);
      strokes(ctx, seam, 3, [[m, -94, m, -40, m, 20]]);
      buttons(ctx, m + 6, '#ffffff', -74);
      ctx.font = '400 32px "Black Han Sans", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = edge(l.trim); ctx.strokeText('K', 26, -52); ctx.fillStyle = l.trim; ctx.fillText('K', 26, -52);
      break;
    case 'sweater': {
      const zig = (y: number, h: number, w: number, c: string) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'miter'; ctx.beginPath(); for (let i = -9; i <= 9; i++) ctx.lineTo(i * 13, y + (i % 2 ? h : 0) + Math.cos(i / 6) * 6); ctx.stroke(); };
      zig(-68, 11, 5, l.trim); zig(-50, 11, 3, mix(main, '#ffffff', 0.4)); zig(-34, 11, 5, l.trim);
      strokes(ctx, edge(l.trim), 13, [[-21, -110, 0, -90, 23, -110]]); strokes(ctx, l.trim, 8, [[-21, -110, 0, -90, 23, -110]]);
      break;
    }
    case 'hanbok':
      part(ctx, path((p) => { p.moveTo(-b - 14, -34); p.quadraticCurveTo(0, -16, b + 14, -34); p.lineTo(b + 14, 24); p.lineTo(-b - 14, 24); p.closePath(); }), l.trim);
      strokes(ctx, mix(l.trim, '#1c0f2b', 0.3), 2.4, [[-30, -18, -34, 0, -38, 20], [-10, -14, -12, 0, -14, 20], [14, -14, 16, 0, 18, 20], [34, -20, 40, 0, 44, 20]]);
      for (const [c, w] of [[seam, 17], ['#ffffff', 11]] as const) strokes(ctx, c, w, [[22, -116, 10, -92, -20, -62], [-22, -116, -16, -100, -2, -84]]);
      strokes(ctx, edge(l.trim), 13, [[-18, -62, -34, -40, -30, 6], [-14, -62, -4, -40, -12, -12]]);
      strokes(ctx, l.trim, 8, [[-18, -62, -34, -40, -30, 6], [-14, -62, -4, -40, -12, -12]]);
      part(ctx, path((p) => p.ellipse(-17, -64, 9, 7, -0.4, 0, 7)), l.trim, { line: 3 });
      break;
    case 'stage': part(ctx, V(34, 22), l.skin, { line: 3, shade: 0.4 }); stageJacket(ctx, l, s, b); break;
    case 'chef': chefJacket(ctx, l); break;
    case 'captain': captainCoat(ctx, l, s, b); break;
    case 'wrestler': champion(ctx, l, s, b); break;
    case 'fur':
      strokes(ctx, seam, 3, [[m, -70, m + 2, -30, m, 20]]);
      for (let i = 0; i < 22; i++) { const x = -b + (i % 7) * (b / 3) + noise(i) * 9; const y = -58 + Math.floor(i / 7) * 24 + noise(i + 9) * 8; strokes(ctx, i % 2 ? mix(main, '#ffffff', 0.4) : mix(main, '#1c0f2b', 0.18), 3, [[x, y, x + 1, y + 6, x - 4, y + 10]]); }
      break;
  }
  if (l.grime) {
    ctx.fillStyle = 'rgba(62,40,30,.36)';
    for (const [x, y, rx, ry] of [[24, -30, 15, 9], [33, -22, 9, 7], [-33, -58, 8, 6]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.5, 0, 7); ctx.fill(); }
  }
  if (l.grime === 2) {
    ctx.save(); ctx.translate(-30, -20); ctx.rotate(-0.16);
    part(ctx, path((p) => p.roundRect(-14, -13, 28, 26, 3)), mix(l.trim, '#8a6a4a', 0.5), { line: 2.6, shade: 0.4 });
    strokes(ctx, '#2a1a24', 2.4, [[-18, -7, -14, -8, -9, -7], [-18, 5, -14, 4, -9, 5], [9, -7, 14, -8, 18, -7], [9, 5, 14, 4, 18, 5], [-5, -17, -5, -13, -5, -8], [5, 8, 5, 12, 5, 17]]);
    ctx.restore();
  }
  ctx.restore();
}

/** The neck, and anything that goes round it. */
export function drawNeck(ctx: Ctx, l: Look): void {
  const thick = { small: 13, slim: 12, average: 14, broad: 20, round: 19, giant: 27 }[l.build];
  part(ctx, path((p) => { p.moveTo(-thick + 2, -138); p.lineTo(thick + 4, -138); p.quadraticCurveTo(thick + 1, -118, thick + 6, -109); p.quadraticCurveTo(0, -98, -thick - 3, -109); p.quadraticCurveTo(-thick + 1, -118, -thick + 2, -138); }), mix(l.skin, '#5a2030', 0.16), { line: 4 });
}

export function drawNeckwear(ctx: Ctx, l: Look): void {
  const has = (e: Look['extras'][number]) => l.extras.includes(e);
  const { s, b } = buildOf(l);
  if (has('straps')) for (const x of [-s + 15, s - 13]) { strokes(ctx, '#2a2140', 15, [[x, -96, x - 1, -50, x + (x < 0 ? -6 : 6), 14]]); strokes(ctx, mix(l.trim, '#6a5aa0', 0.5), 9, [[x, -96, x - 1, -50, x + (x < 0 ? -6 : 6), 14]]); }
  if (l.fit === 'turtleneck') part(ctx, path((p) => { p.moveTo(-22, -128); p.quadraticCurveTo(0, -118, 25, -128); p.lineTo(28, -100); p.quadraticCurveTo(0, -88, -25, -100); p.closePath(); }), mix(l.top, '#ffffff', 0.1));
  if (l.fit === 'fur') part(ctx, path((p) => { p.addPath(fluffy(1, -90, 57, 23, 15, 16)); }), mix(l.top, '#ffffff', 0.3));
  if (l.fit === 'stage') stageFrills(ctx, l, s);
  if (has('ladle')) drawLadle(ctx, b);
  if (has('parrot')) drawParrot(ctx, s);
  if (has('towel')) {
    part(ctx, path((p) => { p.moveTo(-31, -116); p.quadraticCurveTo(0, -92, 35, -116); p.quadraticCurveTo(44, -100, 38, -50); p.lineTo(17, -48); p.quadraticCurveTo(22, -80, 10, -86); p.quadraticCurveTo(-8, -82, -16, -86); p.quadraticCurveTo(-24, -76, -20, -40); p.lineTo(-40, -42); p.quadraticCurveTo(-42, -100, -31, -116); }), '#f4f1e6');
    strokes(ctx, '#5d8fd1', 3.4, [[-39, -52, -30, -50, -21, -51], [18, -59, 28, -58, 38, -61]]);
  }
  if (has('scarf')) {
    const c = l.fit === 'suit' ? l.trim : mix(l.trim, '#d9324f', 0.45);
    part(ctx, path((p) => { p.moveTo(10, -98); p.lineTo(32, -100); p.quadraticCurveTo(40, -66, 36, -34); p.lineTo(13, -32); p.closePath(); }), c);
    part(ctx, path((p) => { p.moveTo(-31, -120); p.quadraticCurveTo(0, -106, 34, -120); p.quadraticCurveTo(44, -102, 32, -90); p.quadraticCurveTo(0, -76, -32, -90); p.quadraticCurveTo(-42, -104, -31, -120); }), c);
    strokes(ctx, mix(c, '#1c0f2b', 0.35), 2.6, [[-28, -108, 0, -92, 32, -108], [18, -48, 25, -46, 34, -48], [16, -32, 16, -28, 15, -24], [25, -32, 25, -28, 25, -24], [34, -33, 34, -28, 35, -24]]);
  }
  if (has('pearls')) for (let i = 0; i < 11; i++) { const a = 0.35 + (i / 10) * 2.45; const x = 1 + Math.cos(a) * 29; const y = -106 + Math.sin(a) * 28; ellipse(ctx, x, y, 6.2, 6.2, '#6a5570'); ellipse(ctx, x, y, 4.7, 4.7, '#fff6ea'); ellipse(ctx, x - 1.4, y - 1.6, 1.6, 1.6, '#ffffff'); }
  if (has('chain')) {
    for (const [c, w] of [['#7a4a12', 6.5], ['#ffd257', 3.6]] as const) strokes(ctx, c, w, [[-22, -106, -6, -56, 25, -106]]);
    ellipse(ctx, -1, -78, 8, 8, '#7a4a12'); ellipse(ctx, -1, -78, 5.8, 5.8, '#ffd257');
  }
  // A heavy chain, each link lying over the one before.
  for (const [id, metal, edge, glint] of [['silverchain', '#c3cbe0', '#3c3c5e', '#ffffff'], ['goldchain', '#f7b62c', '#6e3f0e', '#fff3b0']] as const) if (has(id)) {
    const links = 13;
    for (let i = 0; i <= links; i++) {
      const k = (i / links) * 2 - 1, lie = Math.sign(k) * Math.abs(k) ** 1.15;
      ctx.save(); ctx.translate(2.5 + Math.sin(lie * 1.5) * 24, -111 + Math.cos(lie * 1.5) * 31); ctx.rotate(-lie * 1.42 + 0.5);
      for (const [c, a, b] of [[edge, 6.6, 5.1], [metal, 5, 3.5], [edge, 2.5, 0.9]] as const) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, a, b, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = glint; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 2.3, 0, 3.5, 5.2); ctx.stroke(); ctx.restore();
    }
  }
  if (has('necklace')) {
    const round = new Path2D('M-18-111Q-10-91 2-87Q15-91 23-111');
    for (const [c, w] of [['#7a4a12', 4], ['#ffd257', 2]] as const) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(round); }
    const heart = (k: number) => new Path2D(`M2 ${-83 + 11 * k}C${2 - 15 * k} ${-83 + k} ${2 - 10 * k} ${-83 - 10 * k} 2 ${-83 - 3.5 * k}C${2 + 10 * k} ${-83 - 10 * k} ${2 + 15 * k} ${-83 + k} 2 ${-83 + 11 * k}z`);
    ctx.fillStyle = '#6a1f4a'; ctx.fill(heart(1.16)); ctx.fillStyle = '#ff5fa2'; ctx.fill(heart(0.84)); ellipse(ctx, -1.8, -85.4, 1.7, 1.7, '#ffe0ee');
  }
  if (has('camera')) {
    strokes(ctx, '#2a2140', 6, [[-24, -108, -30, -70, -24, -44], [26, -108, 26, -70, 12, -44]]);
    part(ctx, path((p) => { p.roundRect(-34, -48, 54, 36, 7); p.roundRect(-20, -56, 22, 10, 3); }), '#3b3654');
    ellipse(ctx, -7, -30, 14, 14, '#15101f'); ellipse(ctx, -7, -30, 10, 10, '#4a6fae'); ellipse(ctx, -10, -34, 3.6, 3.6, '#e4f2ff');
  }
  if (has('sparkle')) for (const [x, y, r] of [[-b * 0.5, -72, 9], [s * 0.62, -88, 7]]) star(ctx, x, y, r, '#fffbe0');
}
