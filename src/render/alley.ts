import type { ThingId } from '../data/cats';
import { at, form as shape, halo, oval, rod, rr, shine, stamp } from './art';
import { AMBER, CREAM, ellipse, H, INK, mix, noise, PINK, TEAL, W } from './draw';
import type { Ctx, Point } from './draw';
import { drawDog } from './dog';
import { madeDog } from './made';
import type { Form } from './art';

/** With only a hair of an outline, and deeper shading, so that they belong in the same light as everything else out here. */
const form = (ctx: Ctx, p: Path2D | string, fill: string, { line = 1.8, shade = 1, ...rest }: Form = {}): void => shape(ctx, p, fill, { line: line * 0.36, shade: shade * 1.7, ...rest });

/** Where the ground starts. */
export const GROUND = 452;
/** Where each thing stands, by its foot, and how big it is drawn. */
export const PLACES: Record<ThingId, Point & { scale: number }> = {
  bowl: { x: 372, y: 640, scale: 1.22 }, bed: { x: 742, y: 560, scale: 1.3 }, toy: { x: 494, y: 528, scale: 1.24 }, light: { x: 505, y: 262, scale: 1.12 },
};

/** Lines of rain, over everything. */
export function drawRain(ctx: Ctx, t: number, strength: number): void {
  if (strength <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = strength;
  ctx.fillStyle = 'rgba(10,8,44,.2)'; ctx.fillRect(0, 0, W, H);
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
      const outline = new Path2D('M-66 18C-46-16 8-22 40 10L72-14C66 6 66 26 72 48L40 24C8 54-46 50-66 18zM-24-4C-14 10-14 24-24 38');
      for (const [c, w, b] of [[PINK, 7, 22], ['#ffd3e6', 3, 6]] as const) { ctx.shadowColor = PINK; ctx.shadowBlur = b; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(outline); }
      ctx.shadowColor = TEAL; ctx.shadowBlur = 14; ctx.strokeStyle = '#a5fff6'; ctx.lineWidth = 4;
      ctx.stroke(new Path2D('M-48 12Q-43 6-38 12M-6 4Q4 17-6 30M12 6Q21 17 12 28M-2-22Q8-38 24-28L20-14'));
      ctx.restore();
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

/** Lit from above by the lamp, and dark towards the ground. */
function night(ctx: Ctx): void {
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, -110, 0, 2); g.addColorStop(0, 'rgba(255,214,150,.1)'); g.addColorStop(0.45, 'rgba(30,16,66,.1)'); g.addColorStop(1, 'rgba(18,8,48,.6)');
  ctx.fillStyle = g; ctx.fillRect(-180, -176, 360, 352); ctx.restore();
}
/** One of the things in the alley, with its foot at x, y. */
export const drawThing = (ctx: Ctx, id: ThingId, step: number, x: number, y: number, scale = 1): void => {
  if (id !== 'light') { const w = { bowl: 34, bed: 70, toy: [0, 24, 40, 56][step] }[id]; if (w) { ellipse(ctx, x, y, w * 1.12 * scale, 9 * scale, 'rgba(6,3,20,.34)'); ellipse(ctx, x, y, w * scale, 6 * scale, 'rgba(6,3,20,.5)'); } }
  stamp(ctx, `alley:${id}:${step}`, x, y, scale, (c) => { PAINT[id][step](c); if (id !== 'light') night(c); }, 180, { tall: 176, glow: false, most: 4 });
};
/** A saucer of milk and a pail of water, put out for whoever is about. */
export function drawCare(ctx: Ctx, what: 'milk' | 'water', x: number, y: number, scale = 1): void {
  const w = what === 'milk' ? 27 : 20;
  ellipse(ctx, x, y, w * 1.15 * scale, 7 * scale, 'rgba(6,3,20,.5)');
  stamp(ctx, `alley:${what}`, x, y, scale, (c) => {
    if (what === 'milk') {
      form(c, 'M-27-11H27Q22 0 12 0H-12Q-22 0-27-11z', '#e88aa8', { line: 3, unit: 0.4 }); form(c, oval(0, -11, 27, 8.5), '#f7b8cb', { line: 2.4, shade: 0.4 });
      night(c); ellipse(c, 0, -10.6, 22.5, 6.6, '#f4efe9'); ellipse(c, -6, -12.4, 9, 1.8, '#ffffff');
    } else {
      rod(c, 'M-21-36C-26-62 26-62 21-36', '#59617c', 2.6); form(c, rr(-5, -58, 10, 5, 2), '#a8683c', { line: 1.6 });
      form(c, 'M-22-36H22L16 0H-16z', '#a9b4cc', { line: 3, unit: 0.6, inside: () => { for (const y of [-27, -9]) rod(c, `M-24 ${y}H24`, 'rgba(60,70,104,.45)', 2.2); rod(c, 'M-12-34L-9-2', 'rgba(255,255,255,.55)', 4); } });
      form(c, oval(0, -36, 22, 6.5), '#cdd6e8', { line: 2.4, shade: 0.4 }); night(c); ellipse(c, 0, -35.4, 18, 4.6, '#5fb4ec'); ellipse(c, -5, -36.6, 7, 1.2, 'rgba(255,255,255,.85)');
    }
  }, 70, { tall: 70, glow: false, most: 4 });
}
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
