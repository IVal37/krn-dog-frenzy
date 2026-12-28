import type { ThingId } from '../data/cats';
import { at, form, halo, oval, rod, rr, shine, stamp } from './art';
import { AMBER, box, CREAM, ellipse, H, INK, mix, neon, noise, PINK, TEAL, W } from './draw';
import type { Ctx, Point } from './draw';
import { drawDog } from './dog';
import { madeDog } from './made';

/** Where the ground starts. */
export const GROUND = 452;
/** Where each thing stands, by its foot, and how big it is drawn. */
export const PLACES: Record<ThingId, Point & { scale: number }> = {
  bowl: { x: 372, y: 640, scale: 1.05 }, bed: { x: 730, y: 545, scale: 1.12 }, toy: { x: 494, y: 520, scale: 1.12 }, light: { x: 505, y: 262, scale: 1.12 },
};

/** The alley beside the stall at night: brick, paving, and warm light from the counter. */
export function drawAlley(ctx: Ctx): void {
  const sky = ctx.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, '#0b0d33'); sky.addColorStop(1, '#3a1f68');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 200);
  ellipse(ctx, 806, 52, 25, 25, '#fff0c4'); ellipse(ctx, 795, 46, 23, 23, '#1d1748');
  for (let x = 150, i = 0; x < W; i++) {
    const w = 70 + noise(i + 3) * 70; const top = 34 + noise(i + 31) * 62;
    ctx.fillStyle = '#17164a'; ctx.fillRect(x, top, w - 5, 160);
    for (let y = top + 12; y < 130; y += 20) for (let wx = x + 10; wx < x + w - 16; wx += 18) if (noise(Math.floor(wx * 5 + y * 3)) > 0.62) { ctx.fillStyle = noise(Math.floor(wx + y)) > 0.5 ? 'rgba(255,205,120,.5)' : 'rgba(46,230,214,.4)'; ctx.fillRect(wx, y, 8, 10); }
    x += w;
  }
  // The back wall.
  const wall = ctx.createLinearGradient(0, 124, 0, GROUND);
  wall.addColorStop(0, '#4d3a78'); wall.addColorStop(1, '#6d4a7c');
  ctx.fillStyle = wall; ctx.fillRect(0, 132, W, GROUND - 132);
  for (let row = 0; row * 25 < GROUND - 146; row++) for (let i = -1; i < 21; i++) {
    const n = noise(row * 31 + i * 7);
    box(ctx, { x: i * 66 + (row % 2) * 33 + 2, y: 148 + row * 25, w: 61, h: 20 }, 3, n > 0.86 ? '#9a6a8c' : n > 0.6 ? '#7b5588' : n < 0.12 ? '#54407c' : '#69497f');
  }
  box(ctx, { x: -8, y: 124, w: W + 16, h: 20 }, 4, '#8d7bb4', INK, 3);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(0, 128, W, 4);
  // A drainpipe, a poster half torn off, and a lit window.
  box(ctx, { x: 862, y: 140, w: 17, h: GROUND - 150 }, 5, '#47457c', INK, 3); for (const y of [196, 330]) box(ctx, { x: 856, y, w: 29, h: 13 }, 4, '#5f5d98', INK, 3);
  box(ctx, { x: 700, y: 186, w: 108, h: 92 }, 6, '#2b2358', INK, 4);
  halo(ctx, 754, 232, 120, '255,196,110');
  box(ctx, { x: 709, y: 195, w: 90, h: 74 }, 3, '#ffd487'); ctx.fillStyle = '#2b2358'; ctx.fillRect(751, 195, 6, 74); ctx.fillRect(709, 229, 90, 5);
  form(ctx, 'M774 269C770 254 780 247 786 248C792 247 799 255 797 269z', '#a4683d'); rod(ctx, 'M786 249Q776 236 782 224M786 249Q797 238 795 226', '#3d8a5b', 4);
  // The ground, with light spilling over it from the stall.
  const floor = ctx.createLinearGradient(0, GROUND, 0, H);
  floor.addColorStop(0, '#4b4585'); floor.addColorStop(0.4, '#5d5698'); floor.addColorStop(1, '#3b3670');
  ctx.fillStyle = floor; ctx.fillRect(0, GROUND, W, H - GROUND);
  ctx.strokeStyle = 'rgba(28,20,70,.42)'; ctx.lineWidth = 3;
  const rows = [GROUND, 484, 524, 576, 642, 722];
  for (const y of rows) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  for (let r = 0; r < rows.length - 1; r++) { const wide = 92 + r * 26; for (let x = (r % 2) * wide * 0.5 - 40; x < W; x += wide) { ctx.beginPath(); ctx.moveTo(640 + (x - 640) * (1 - 0.02 * r), rows[r]); ctx.lineTo(640 + (x - 640) * (1.05 + 0.02 * r), rows[r + 1]); ctx.stroke(); } }
  ctx.fillStyle = 'rgba(20,10,50,.3)'; ctx.fillRect(0, GROUND, W, 9);
  const glow = ctx.createRadialGradient(150, 560, 20, 150, 560, 470);
  glow.addColorStop(0, 'rgba(255,190,110,.5)'); glow.addColorStop(1, 'rgba(255,150,120,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 300, 700, H - 300);
  // The side of the stall.
  box(ctx, { x: -20, y: 168, w: 212, h: 432 }, 6, '#a3622f', INK, 5);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? 'rgba(70,24,24,.2)' : 'rgba(255,220,160,.12)'; ctx.fillRect(-18 + i * 42, 171, 40, 426); rod(ctx, `M${24 + i * 42} 172V596`, 'rgba(60,20,24,.45)', 2.5); }
  box(ctx, { x: 14, y: 236, w: 118, h: 112 }, 7, '#5a2a28', INK, 4); halo(ctx, 73, 292, 130, '255,200,110'); box(ctx, { x: 23, y: 245, w: 100, h: 94 }, 4, '#ffd98e');
  rod(ctx, 'M23 300H123', '#8a4c26', 5);
  for (const [x, c] of [[42, '#e0452f'], [66, '#f3c73a'], [92, '#58a94a']] as const) { form(ctx, rr(x - 7, 268, 14, 29, 4), c, { line: 2 }); form(ctx, `M${x - 4} 268L${x} 257L${x + 4} 268z`, CREAM, { line: 2 }); }
  for (let i = 0; i < 6; i++) form(ctx, `M${-30 + i * 41} 170H${11 + i * 41}V202a20.5 20.5 0 0 1-41 0z`, i % 2 ? CREAM : PINK, { line: 3 });
  form(ctx, rr(-30, 152, 246, 22, 6), '#c22a6b', { line: 3.5 });
  // A crate of cabbages and a stack of flour.
  for (const [x, y] of [[92, 520], [124, 508], [152, 522]]) { form(ctx, oval(x, y, 21, 18), '#a7d36b', { line: 3 }); rod(ctx, `M${x - 9} ${y + 6}Q${x} ${y - 14} ${x + 8} ${y + 7}`, '#ecf7cb', 2.4); }
  form(ctx, rr(62, 524, 122, 74, 5), '#c98a4a', { line: 4 }); for (const y of [546, 570]) rod(ctx, `M64 ${y}H182`, 'rgba(80,35,20,.55)', 3);
  form(ctx, 'M-14 610C-22 560-10 540 24 540C54 540 62 566 56 612z', '#f3e6cc', { line: 4 }); rod(ctx, 'M2 572H40M8 584H34', '#c22a6b', 4);
}

/** Lines of rain, over everything. */
export function drawRain(ctx: Ctx, t: number, strength: number): void {
  if (strength <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.fillStyle = 'rgba(10,8,44,.42)'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(178,205,255,.5)'; ctx.lineCap = 'round';
  for (let i = 0; i < 110; i++) {
    const speed = 620 + noise(i) * 420;
    const y = ((noise(i + 200) * 900 + t * speed) % 860) - 70;
    const x = noise(i + 400) * (W + 200) - y * 0.12;
    ctx.lineWidth = 1.4 + noise(i + 9) * 1.6;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 36); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(178,205,255,.4)'; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const k = (t * 1.6 + noise(i + 70)) % 1;
    ctx.globalAlpha = strength * (1 - k);
    ctx.beginPath(); ctx.ellipse(noise(i + 80) * 1000 + 150, 480 + noise(i + 90) * 220, 4 + k * 15, 1.5 + k * 5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

// Everything that can be bought for them. Each is painted round 0, 0 with its foot there, about 150 across.

const wood = '#b9733a';
const box3 = (ctx: Ctx) => { form(ctx, 'M-58-34L-46-52H46L58-34z', '#8f5b32', { line: 3, unit: 0.6 }); form(ctx, rr(-58, -36, 116, 36, 3), '#c98d4f', { line: 3, unit: 0.6 }); rod(ctx, 'M-14-36V0M14-36V0', 'rgba(120,70,30,.35)', 2); form(ctx, 'M-58-35L-76-20L-64-13L-50-34z', '#d9a062', { line: 3 }); form(ctx, 'M58-35L76-20L64-13L50-34z', '#d9a062', { line: 3 }); };

const PAINT: Record<ThingId, ((ctx: Ctx) => void)[]> = {
  bowl: [
    (ctx) => { form(ctx, 'M-20-26H20L15 0H-15z', '#f7f1e2', { line: 3, unit: 0.5 }); form(ctx, 'M-18.5-18H18.5L17-8H-17z', '#e0452f', { line: 0 }); form(ctx, oval(0, -26, 20, 6), '#5a4a45', { line: 3 }); form(ctx, 'M18-30L44-40L48-30L22-22z', '#f3ead6', { line: 2.4 }); },
    (ctx) => { form(ctx, 'M-32-22H32Q28 0 14 0H-14Q-28 0-32-22z', '#b5603a', { line: 3, unit: 0.6 }); form(ctx, oval(0, -22, 32, 8), '#7e3b26', { line: 3 }); rod(ctx, 'M-25-10H25', '#e0966a', 3); },
    (ctx) => { form(ctx, 'M-38-25H38Q35 0 17 0H-17Q-35 0-38-25z', '#f3f8ff', { line: 3, unit: 0.6 }); form(ctx, oval(0, -25, 38, 9.5), '#6fa7dd', { line: 3 }); form(ctx, 'M-15-10Q0-20 12-10L21-16V-3L12-9Q0 1-15-10z', '#3476c6', { line: 0 }); ellipse(ctx, -8, -11, 1.8, 1.8, '#fff'); },
    (ctx) => { form(ctx, rr(-46, -12, 92, 12, 4), '#8d2647', { line: 3 }); form(ctx, 'M-38-38H38Q34-12 17-12H-17Q-34-12-38-38z', '#ffc93d', { line: 3, unit: 0.6 }); form(ctx, oval(0, -38, 38, 9.5), '#c98614', { line: 3 }); shine(ctx, 'M-29-30Q-26-19-18-16', 4); for (const x of [-20, 0, 20]) form(ctx, oval(x, -23, 4, 4), x ? TEAL : PINK, { line: 2 }); },
  ],
  bed: [
    box3,
    (ctx) => { box3(ctx); form(ctx, 'M-56-38C-40-60 40-60 56-38C60-26 48-16 40-26C30-14 18-14 8-26C-2-14-14-14-22-26C-34-14-62-18-56-38z', '#e0558f', { line: 3, unit: 0.6, inside: () => { for (const x of [-44, -22, 0, 22, 44]) rod(ctx, `M${x}-62V-10`, 'rgba(255,240,220,.65)', 4); rod(ctx, 'M-60-38H60', 'rgba(255,240,220,.65)', 4); } }); },
    (ctx) => { form(ctx, 'M-70-34C-70-52 70-52 70-34C70-6 52 0 0 0C-52 0-70-6-70-34z', '#c99455', { line: 3, unit: 0.7, inside: () => { for (let i = -7; i < 8; i++) rod(ctx, `M${i * 10}-46Q${i * 10 + 5}-22 ${i * 10} 0`, 'rgba(110,60,24,.45)', 2.6); rod(ctx, 'M-70-20H70', 'rgba(110,60,24,.45)', 2.6); } }); form(ctx, oval(0, -36, 62, 16), '#2ba79c', { line: 3, unit: 0.6 }); form(ctx, oval(0, -39, 46, 10), '#4fd6ca', { line: 0 }); for (const x of [-22, 0, 22]) ellipse(ctx, x, -38, 3, 1.8, CREAM); },
    (ctx) => {
      form(ctx, rr(-62, -14, 124, 14, 3), '#8a8fae', { line: 3 });
      form(ctx, rr(-52, -72, 104, 60, 3), '#f6e8cd', { line: 3, unit: 0.7 });
      for (const x of [-52, 44]) form(ctx, rr(x, -74, 9, 62, 1), wood, { line: 3 });
      form(ctx, 'M-24-13V-40a24 24 0 0 1 48 0V-13z', '#3a2550', { line: 3 }); form(ctx, 'M-22-13Q0-26 22-13z', '#e0558f', { line: 2.5 });
      form(ctx, 'M-86-68Q-66-72-54-98H54Q66-72 86-68L80-58H-80z', '#46568a', { line: 3, unit: 0.7, inside: () => { for (let x = -72; x <= 72; x += 16) rod(ctx, `M${x * 0.72}-98L${x}-58`, 'rgba(18,20,58,.5)', 4); } });
      form(ctx, rr(-60, -106, 120, 12, 5), '#5f72ac', { line: 3 }); for (let x = -72; x <= 72; x += 16) form(ctx, oval(x, -60, 6, 6), '#7c8fca', { line: 2.4 });
      ellipse(ctx, 0, -82, 9, 9, AMBER); at(ctx, 0, -81, 0.5, 0, () => { form(ctx, 'M-9 2Q0-6 9 2Q7 9 0 9Q-7 9-9 2z', INK, { line: 0, shade: 0 }); for (const x of [-10, -3.5, 3.5, 10]) ellipse(ctx, x, -4 - (Math.abs(x) < 5 ? 3 : 0), 3, 3.6, INK); });
    },
  ],
  toy: [
    () => {},
    (ctx) => { rod(ctx, 'M14-6C34 4 40-12 56-2C64 4 74-2 80 2', '#ff7fb0', 3.5, '#8a2553'); form(ctx, oval(0, -20, 21, 20), PINK, { line: 3, unit: 0.6, inside: () => { for (const x of [-12, -2, 8]) rod(ctx, `M${x - 12}-42Q${x + 6}-20 ${x - 6} 4`, '#ffa6cb', 3); rod(ctx, 'M-24-12Q0-22 24-14M-22-26Q0-34 22-26', '#c22a6b', 2.6); } }); },
    (ctx) => { form(ctx, rr(-34, -10, 68, 10, 4), '#2ba79c', { line: 3 }); form(ctx, rr(-13, -92, 26, 84, 5), '#dcb67c', { line: 3, unit: 0.6, inside: () => { for (let y = -90; y < -6; y += 8) rod(ctx, `M-16 ${y + 3}L16 ${y}`, 'rgba(130,80,30,.5)', 2.4); } }); form(ctx, rr(-26, -104, 52, 15, 7), '#4fd6ca', { line: 3 }); rod(ctx, 'M20-90Q30-80 26-66', CREAM, 2.4, INK); form(ctx, oval(26, -60, 7, 7), AMBER, { line: 2.6 }); },
    (ctx) => {
      // A corn dog taller than any of them, with a ledge to sit on.
      form(ctx, rr(-52, -13, 104, 13, 5), '#8d2647', { line: 3 }); form(ctx, rr(-6, -40, 12, 30, 3), '#f0d5a0', { line: 3 });
      at(ctx, 0, -104, 0.43, Math.PI / 2, () => drawDog(ctx, madeDog({ top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup', 'mustard'] }), 0, 0, 0.72));
      form(ctx, rr(22, -72, 62, 13, 6), '#ff7fb0', { line: 3 }); rod(ctx, 'M30-60L24-46', wood, 6, INK); form(ctx, rr(-76, -118, 54, 13, 6), TEAL, { line: 3 }); rod(ctx, 'M-32-106L-24-94', wood, 6, INK);
      rod(ctx, 'M70-59V-40', CREAM, 2.2, INK); form(ctx, oval(70, -34, 7, 7), AMBER, { line: 2.6 });
    },
  ],
  light: [
    () => {},
    (ctx) => lantern(ctx, -118, -16, 1),
    (ctx) => { rod(ctx, 'M-160-38Q0 26 160-38', '#1b1442', 4); [[-118, -24], [-60, -10], [0, -3], [60, -10], [118, -24]].forEach(([x, y], i) => lantern(ctx, x, y + 18, 0.78, i % 2 ? '#2fb9ad' : '#ef4a34')); },
    (ctx) => {
      rod(ctx, 'M-160-38Q0 26 160-38', '#1b1442', 4); [[-134, -30], [134, -30]].forEach(([x, y], i) => lantern(ctx, x, y + 18, 0.78, i ? '#2fb9ad' : '#ef4a34'));
      halo(ctx, 0, 24, 120, '255,90,170');
      ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
      const outline = new Path2D('M-36 56C-54 20-40-8-30-14L-34-44L-12-26Q0-30 12-26L34-44L30-14C42-6 52 24 36 56zM36 50C62 50 66 24 54 8');
      for (const [c, w, b] of [[PINK, 7, 22], ['#ffd3e6', 3, 6]] as const) { ctx.shadowColor = PINK; ctx.shadowBlur = b; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(outline); }
      ctx.shadowColor = TEAL; ctx.shadowBlur = 14; ctx.strokeStyle = '#a5fff6'; ctx.lineWidth = 4;
      ctx.stroke(new Path2D('M-18 0Q-12-8-6 0M6 0Q12-8 18 0M-6 12Q-3 16 0 12Q3 16 6 12M-24 8L-44 5M-24 13L-42 16M24 8L42 5M24 13L40 16'));
      ctx.restore();
      neon(ctx, '냥', 86, 42, 38, AMBER);
    },
  ],
};
function lantern(ctx: Ctx, x: number, y: number, s: number, color = '#ef4a34'): void {
  at(ctx, x, y, s, 0, () => {
    halo(ctx, 0, 2, 62, '255,170,90'); rod(ctx, 'M0-24V-40', INK, 3);
    form(ctx, oval(0, 0, 25, 23), color, { line: 3, unit: 0.5, inside: () => { halo(ctx, 0, 2, 22, '255,226,150'); for (const w of [9, 18]) { ctx.strokeStyle = mix(color, INK, 0.4); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(0, 0, w, 23, 0, 0, 7); ctx.stroke(); } } });
    for (const d of [-24, 18]) form(ctx, rr(-11, d, 22, 7, 2.5), '#3a2a52', { line: 2.4 }); rod(ctx, 'M-4 27V35M0 27V38M4 27V35', AMBER, 2.4);
  });
}

/** One of the things in the alley, with its foot at x, y. */
export const drawThing = (ctx: Ctx, id: ThingId, step: number, x: number, y: number, scale = 1): void => {
  if (id !== 'light') { const w = { bowl: 34, bed: 70, toy: [0, 24, 40, 56][step] }[id]; if (w) ellipse(ctx, x, y, w * scale, 8 * scale, 'rgba(14,8,36,.36)'); }
  stamp(ctx, `alley:${id}:${step}`, x, y, scale, PAINT[id][step], 180, { tall: 176, glow: false, most: 4 });
};
/** How high up somebody lies in each bed, and where its front starts to hide them. */
const LIE = [[-24, -34], [-28, -37], [-30, -24]];
/** The bed with `inside` drawn in it. */
export function drawBed(ctx: Ctx, step: number, x: number, y: number, scale: number, inside?: (x: number, y: number, scale: number) => void): void {
  drawThing(ctx, 'bed', step, x, y, scale);
  if (!inside) return;
  ctx.save();
  if (step === 3) {
    // Looking out of the door.
    ctx.translate(x, y); ctx.scale(scale, scale); ctx.clip(new Path2D('M-23-14V-40a23 23 0 0 1 46 0V-14z')); inside(0, -13, 0.72);
  } else {
    const [lie, rim] = LIE[step];
    inside(x, y + lie * scale, scale * 0.86);
    ctx.beginPath(); ctx.rect(x - 100 * scale, y + rim * scale, 200 * scale, 60 * scale); ctx.clip();
    drawThing(ctx, 'bed', step, x, y, scale);
  }
  ctx.restore();
}

/** Fish in the bowl, `full` from 0 to 1. */
export function drawMeal(ctx: Ctx, step: number, full: number): void {
  if (full <= 0) return;
  const { x, y, scale } = PLACES.bowl;
  const rim = [-26, -22, -25, -38][step];
  at(ctx, x, y + rim * scale, scale * (0.55 + full * 0.45), 0, () => { for (const [dx, dy, r] of [[-10, 0, -0.3], [9, 0, 0.35], [0, -6, 0]]) at(ctx, dx, dy, 0.62, r, () => drawFish(ctx)); });
}
/** Round 0, 0, and about 44 across. */
export function drawFish(ctx: Ctx): void {
  form(ctx, 'M12 0L23-9V9z', '#4f8fc4', { line: 2 });
  form(ctx, 'M-22 0C-14-12 6-12 15 0C6 12-14 12-22 0z', '#8fc9ee', { line: 2, inside: () => ellipse(ctx, -2, 8, 18, 6, '#e8f6ff') });
  rod(ctx, 'M-8-7Q-3 0-8 7', '#4f8fc4', 1.8); ellipse(ctx, -14, -2, 2, 2.2, INK);
}
