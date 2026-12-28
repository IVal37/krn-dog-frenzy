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
    (ctx) => {
      // A wooden boat, set out with sushi.
      form(ctx, 'M-74-34Q-58-24-40-24H42Q60-26 76-42Q72-6 40 0H-38Q-66-6-74-34z', '#b06a35', { line: 3, unit: 0.6, inside: () => { rod(ctx, 'M-70-14H72', 'rgba(255,205,140,.45)', 3); rod(ctx, 'M-60-5H60', 'rgba(70,30,20,.35)', 3); } });
      form(ctx, 'M-46-26H46L38-18H-40z', '#5fae6b', { line: 2.4 });
      for (const [x, c] of [[-34, '#ff8a5c'], [32, '#ff5d6c']] as const) { form(ctx, rr(x - 10, -31, 20, 10, 4), '#fff8ec', { line: 2.4 }); form(ctx, `M${x - 12}-31Q${x}-42 ${x + 12}-31Q${x}-27 ${x - 12}-31z`, c, { line: 2.4 }); rod(ctx, `M${x - 5}-35L${x - 2}-31M${x + 2}-36L${x + 5}-32`, '#ffe3d0', 1.8); }
      rod(ctx, 'M66-38V-74', '#f0d5a0', 3, INK); form(ctx, 'M66-74Q82-70 92-62Q80-60 66-52z', PINK, { line: 2.4 });
    },
    (ctx) => {
      // A low lacquered table with every side dish there is, and the golden bowl in the middle.
      for (const x of [-60, 50]) form(ctx, `M${x}-16H${x + 12}L${x + (x < 0 ? 4 : 10)} 0H${x + (x < 0 ? -2 : 4)}z`, '#6b1a30', { line: 3 });
      form(ctx, 'M-80-28H80L70-14H-70z', '#a3203f', { line: 3, unit: 0.6 }); form(ctx, oval(0, -28, 80, 12), '#c22f4e', { line: 3 }); rod(ctx, 'M-64-20H64', AMBER, 2.4);
      for (const [x, y, c] of [[-60, -28, '#ff8a5c'], [-38, -23, '#7fd46a'], [40, -23, '#ff6f91'], [61, -28, '#ffe07a']] as const) { form(ctx, `M${x - 12} ${y - 7}H${x + 12}Q${x + 9} ${y + 3} ${x} ${y + 3}Q${x - 9} ${y + 3} ${x - 12} ${y - 7}z`, '#f3f8ff', { line: 2.4 }); form(ctx, oval(x, y - 7, 11, 4.5), c, { line: 2 }); }
      form(ctx, 'M-32-58H32Q28-30 14-30H-14Q-28-30-32-58z', '#ffc93d', { line: 3, unit: 0.6 }); form(ctx, oval(0, -58, 32, 8), '#c98614', { line: 3 }); shine(ctx, 'M-24-50Q-21-40-15-36', 3.4);
    },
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
    (ctx) => {
      // A velvet sofa with buttons, room for one to stretch out along it.
      for (const x of [-68, 56]) form(ctx, rr(x, -10, 12, 10, 2), '#ffc93d', { line: 3 });
      form(ctx, 'M-72-22V-76Q-72-94-50-92Q-28-104 0-100Q28-104 50-92Q72-94 72-76V-22z', '#7a35c9', { line: 3, unit: 0.8, inside: () => { for (const [x, y] of [[-44, -74], [-15, -80], [15, -80], [44, -74], [-30, -56], [0, -60], [30, -56]]) { rod(ctx, `M${x} ${y}L${x - 14} ${y + 17}M${x} ${y}L${x + 14} ${y + 17}`, 'rgba(40,8,80,.3)', 2.2); ellipse(ctx, x, y, 3.6, 3.6, '#ffd36b'); } } });
      rod(ctx, 'M-70-78Q-68-90-50-88Q-28-99 0-96Q28-99 50-88Q68-90 70-78', '#ffd36b', 3);
      form(ctx, rr(-66, -44, 132, 32, 8), '#9a50ea', { line: 3, unit: 0.7 }); form(ctx, rr(-72, -24, 144, 16, 5), '#5f23a6', { line: 3 });
      for (const x of [-90, 62]) { form(ctx, rr(x, -56, 28, 50, 12), '#8a42dc', { line: 3, unit: 0.6 }); form(ctx, oval(x + 14, -44, 9), '#b47bff', { line: 2.2 }); ellipse(ctx, x + 14, -44, 3, 3, '#ffd36b'); }
    },
    (ctx) => {
      // A crescent moon on a stand, padded inside, with stars hung from the tip.
      form(ctx, rr(-44, -10, 88, 10, 5), '#5f72ac', { line: 3 }); form(ctx, 'M-12-10L-7-30H7L12-10z', '#46568a', { line: 3 });
      form(ctx, 'M-78-104C-104-40-52-8 0-14C52-8 100-34 84-98C72-62 44-46 4-46C-40-46-70-66-78-104z', '#ffd65c', { line: 3, unit: 0.9, inside: () => { ellipse(ctx, -58, -44, 7, 6, 'rgba(200,120,20,.35)'); ellipse(ctx, 30, -26, 9, 6, 'rgba(200,120,20,.35)'); ellipse(ctx, 62, -46, 5, 5, 'rgba(200,120,20,.35)'); } });
      form(ctx, 'M-60-72C-46-46-20-38 4-38C32-38 56-48 68-68C60-46 48-26 4-28C-38-26-54-48-60-72z', '#ff8fc4', { line: 2.6 });
      rod(ctx, 'M-78-104V-84M84-98V-72', '#cfd6ff', 1.8);
      for (const [x, y, c] of [[-78, -76, TEAL], [84, -64, PINK]] as const) form(ctx, starPath(x, y, 10), c, { line: 2.2 });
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
    (ctx) => {
      // An arcade machine with a fish to catch.
      form(ctx, 'M-38 0V-118Q-38-128-28-128H28Q38-128 38-118V0z', '#3b2a9c', { line: 3, unit: 0.8 });
      form(ctx, rr(-34, -126, 68, 22, 6), PINK, { line: 2.6 }); form(ctx, rr(-31, -98, 62, 46, 5), '#0c0a2c', { line: 3 });
      form(ctx, 'M-40-46H40L46-32H-46z', '#5a45d0', { line: 3 }); rod(ctx, 'M-22-42V-56', '#cfd6ff', 4, INK); form(ctx, oval(-22, -59, 6.5), '#ff4b55', { line: 2.4 });
      for (const [x, c] of [[4, AMBER], [18, TEAL], [31, PINK]] as const) form(ctx, oval(x, -39, 5, 3.6), c, { line: 2 });
      form(ctx, rr(-20, -22, 40, 16, 3), '#251a6b', { line: 2.6 }); rod(ctx, 'M-8-14H8', AMBER, 2.6);
      // A bean bag to play it from.
      form(ctx, 'M-52 0C-44-10-48-26-66-26C-86-26-92-10-84 0z', '#ff7fb0', { line: 3, unit: 0.6 });
    },
    (ctx) => {
      // A cup of bubble tea to climb, with a flat lid to sit on.
      ctx.scale(0.84, 0.84);
      form(ctx, rr(-54, -10, 108, 10, 5), '#8d2647', { line: 3 });
      form(ctx, 'M-38-92H38L29-10H-29z', '#f1c79c', { line: 3, unit: 0.8, inside: () => { ctx.fillStyle = '#ffe9d2'; ctx.fillRect(-50, -96, 100, 18); for (const [x, y] of [[-20, -17], [-7, -20], [7, -16], [19, -20], [-14, -31], [1, -32], [15, -32]]) form(ctx, oval(x, y, 6.6), '#3d2018', { line: 0 }); rod(ctx, 'M-29-84L-22-22', 'rgba(255,255,255,.6)', 5); } });
      form(ctx, rr(-44, -102, 88, 12, 6), TEAL, { line: 3 });
      form(ctx, rr(34, -62, 48, 12, 6), '#ff7fb0', { line: 3 }); rod(ctx, 'M42-50L31-38', wood, 6, INK); form(ctx, rr(-86, -42, 52, 12, 6), AMBER, { line: 3 }); rod(ctx, 'M-44-30L-32-20', wood, 6, INK);
      rod(ctx, 'M74-49V-30', CREAM, 2.2, INK); form(ctx, oval(74, -24, 7), PINK, { line: 2.6 });
      rod(ctx, 'M29-102L38-146', PINK, 9, INK); 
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
    (ctx) => {
      wire(ctx);
      for (const [x, y] of [[-96, 12], [92, 8], [-48, 44], [58, 44]]) tube(ctx, starPath(x, y, 12), TEAL, '#d6fffb', 4);
      halo(ctx, 0, 14, 130, '255,205,90'); tube(ctx, new Path2D('M22-34C-34-40-54 10-22 40C0 60 34 54 46 32C12 40-12 8 22-34z'), AMBER, '#fff3cf', 7);
      tube(ctx, new Path2D('M20 26Q30 10 40 26Q30 34 20 26z'), PINK, '#ffd3e6', 3.5); for (const [x, y] of [[17, 12], [26, 4], [36, 4], [44, 13]]) tube(ctx, oval(x, y, 1.8), PINK, '#ffd3e6', 3);
    },
    (ctx) => {
      // Lit from inside, all the way along.
      halo(ctx, 0, -14, 170, '255,120,70');
      const spine = Array.from({ length: 13 }, (_, i) => ({ x: -146 + i * 20, y: -16 + Math.sin(i * 0.82) * 22, r: 11 + Math.sin((i / 12) * Math.PI) * 6 + i * 0.45 }));
      for (const { x } of [spine[2], spine[6], spine[10]]) rod(ctx, `M${x}-82V-20`, '#1b1442', 2.6);
      form(ctx, 'M-150-16L-176-34L-166-14L-178 2L-150-6z', AMBER, { line: 2.4 });
      spine.forEach(({ x, y, r }, i) => { form(ctx, `M${x - 7} ${y - r + 2}L${x} ${y - r - 11}L${x + 7} ${y - r + 2}z`, AMBER, { line: 2 }); form(ctx, oval(x, y, r), i % 2 ? '#ff4a3d' : '#ff7a3a', { line: 2.4, inside: () => halo(ctx, x, y + 2, r * 1.1, '255,232,150') }); });
      const { x, y } = spine[12];
      at(ctx, x + 26, y, 1, 0, () => {
        rod(ctx, 'M-8-20Q-14-40-30-44M4-22Q4-42-8-52', AMBER, 5, INK); form(ctx, 'M-24-18Q-6-30 14-22L42-10Q48-2 40 4L18 6L34 14Q26 24 6 22Q-20 22-26 6z', '#ff4a3d', { line: 2.6, unit: 0.7, inside: () => halo(ctx, 0, 0, 30, '255,220,130') });
        form(ctx, 'M18 6L34 14L22 12z', CREAM, { line: 0 }); ellipse(ctx, 6, -10, 7, 7.5, '#fffaf0'); ellipse(ctx, 8.5, -9.5, 3.4, 4, INK); rod(ctx, 'M-2-20L14-15', INK, 3.4); ellipse(ctx, 38, -6, 2, 2, INK);
        rod(ctx, 'M40 0Q54 0 56 14M36 5Q46 12 44 24', TEAL, 3);
        for (const [a, b] of [[-24, 6], [-18, 16]]) form(ctx, `M${a} ${b - 14}L${a - 16} ${b - 6}L${a} ${b}z`, TEAL, { line: 2 });
      });
    },
  ],
};
/** What shines by itself, painted once everything else has been darkened for the night. */
const GLOW: Partial<Record<ThingId, Record<number, (ctx: Ctx) => void>>> = {
  toy: { 4: (ctx) => {
    halo(ctx, 0, -76, 56, '60,220,255');
    ctx.fillStyle = '#123a7a'; ctx.beginPath(); ctx.roundRect(-28, -95, 56, 40, 4); ctx.fill();
    ctx.fillStyle = '#1f6fc4'; ctx.fillRect(-28, -66, 56, 11);
    at(ctx, 4, -80, 0.62, 0, () => drawFish(ctx)); for (const [x, y] of [[-20, -88], [-16, -80], [-21, -73]]) ellipse(ctx, x, y, 2.2, 2.2, '#a5fff6');
    ctx.shadowColor = AMBER; ctx.shadowBlur = 10; for (let i = 0; i < 5; i++) ellipse(ctx, -24 + i * 12, -115, 3.6, 3.6, i % 2 ? '#fff3cf' : AMBER); ctx.shadowBlur = 0;
  } },
  bed: { 5: (ctx) => { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5; halo(ctx, -66, -66, 60, '255,205,90'); halo(ctx, 74, -62, 56, '255,205,90'); ctx.restore(); } },
};
const starPath = (x: number, y: number, r: number): Path2D => {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r * 0.46 : r; p.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); }
  p.closePath(); return p;
};
/** The string that a neon sign hangs on, with a lantern at each end. */
function wire(ctx: Ctx): void {
  rod(ctx, 'M-160-38Q0 26 160-38', '#1b1442', 4); [[-134, -30], [134, -30]].forEach(([x, y], i) => lantern(ctx, x, y + 18, 0.78, i ? '#2fb9ad' : '#ef4a34'));
}
/** A bent neon tube. */
function tube(ctx: Ctx, p: Path2D, color: string, core: string, width: number): void {
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.shadowColor = color;
  for (const [c, w, b] of [[color, width, 20], [core, width * 0.45, 5]] as const) { ctx.shadowBlur = b; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(p); }
  ctx.restore();
}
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
  if (id !== 'light') { const w = { bowl: [34, 34, 38, 46, 66, 68], bed: [70, 70, 70, 76, 86, 56], toy: [0, 24, 40, 56, 62, 60] }[id][step]; if (w) { ellipse(ctx, x, y, w * 1.12 * scale, 9 * scale, 'rgba(6,3,20,.34)'); ellipse(ctx, x, y, w * scale, 6 * scale, 'rgba(6,3,20,.5)'); } }
  stamp(ctx, `alley:${id}:${step}`, x, y, scale, (c) => { PAINT[id][step](c); if (id !== 'light') night(c); GLOW[id]?.[step]?.(c); }, 180, { tall: 176, glow: false, most: 4 });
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
const LIE = [[-24, -34], [-28, -37], [-30, -24], [0, 0], [-42, -30], [-40, -42]];
/** Where somebody playing with each toy goes, beside its foot, and how high they sit on it if they climb. */
export const PERCH: { dx: number; up: number }[] = [{ dx: 0, up: 0 }, { dx: -62, up: 0 }, { dx: -52, up: 0 }, { dx: 60, up: 93 }, { dx: -98, up: 26 }, { dx: -8, up: 109 }];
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
  const rim = [-26, -22, -25, -38, -32, -58][step];
  at(ctx, x, y + rim * scale, scale * (0.55 + full * 0.45), 0, () => { for (const [dx, dy, r] of [[-10, 0, -0.3], [9, 0, 0.35], [0, -6, 0]]) at(ctx, dx, dy, 0.62, r, () => drawFish(ctx)); });
}
/** Round 0, 0, and about 44 across. */
export function drawFish(ctx: Ctx): void {
  form(ctx, 'M12 0L23-9V9z', '#4f8fc4', { line: 2 });
  form(ctx, 'M-22 0C-14-12 6-12 15 0C6 12-14 12-22 0z', '#8fc9ee', { line: 2, inside: () => ellipse(ctx, -2, 8, 18, 6, '#e8f6ff') });
  rod(ctx, 'M-8-7Q-3 0-8 7', '#4f8fc4', 1.8); ellipse(ctx, -14, -2, 2, 2.2, INK);
}
