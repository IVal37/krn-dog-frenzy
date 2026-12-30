import { track } from '../data/tracks';
import type { TrackId } from '../data/tracks';
import { at, form, oval, rod, rr, shine } from './art';
import { AMBER, CREAM, DISPLAY, ellipse, INK, noise, PINK, text } from './draw';
import type { Ctx } from './draw';

/** Tapes that customers give, each made to look like whoever it is from. They are about 46 by 31, round 0, 0. */

interface Design {
  shell: string;
  /** The label, and its writing. */
  label: string;
  strip?: string;
  ink?: string;
  /** On the label, clipped to it. */
  inside?(ctx: Ctx): void;
  /** Peeking out from behind the tape, and stuck on the front of it. */
  behind?(ctx: Ctx, t: number): void;
  front?(ctx: Ctx, t: number): void;
  reel?(ctx: Ctx): void;
}

export function flower(ctx: Ctx, x: number, y: number, r: number, color: string, turn = 0): void {
  at(ctx, x, y, r / 5, turn, () => {
    for (let i = 0; i < 5; i++) at(ctx, 0, 0, 1, i * 1.257, () => form(ctx, 'M0 0C-3.4-1.6-3-6.2 0-6C3-6.2 3.4-1.6 0 0z', color, { line: 0.7, shade: 0.4 }));
    rod(ctx, 'M0 0L2.4-3', AMBER, 0.9); ellipse(ctx, 2.6, -3.3, 0.8, 0.8, '#ffe27a'); ellipse(ctx, 0, 0, 1, 1, '#8a1f45');
  });
}
/** A cup with a round belly, about 20 wide, standing on 0, 0. */
export function teacup(ctx: Ctx, x: number, y: number, scale: number, t = 0): void {
  at(ctx, x, y, scale, 0, () => {
    for (const [dx, k] of [[-3, 0], [3, 1.6]]) rod(ctx, `M${dx}-15q${2.4 * Math.sin(t * 2 + k)}-3 0-6t0-5`, 'rgba(255,255,255,.6)', 1.4);
    rod(ctx, 'M8-9Q14-10 12.5-6Q11-2.6 6.6-3', '#e9f3dc', 1.8, INK);
    form(ctx, 'M-9-12H9C9-4 5 0 0 0C-5 0-9-4-9-12z', '#f7fbea', { line: 1.2 });
    form(ctx, oval(0, -12, 9, 2.4), '#c9803a', { line: 1.1, shade: 0 });
    for (const dx of [-4, 0, 4]) ellipse(ctx, dx, -6 - Math.abs(dx) * 0.2, 1.1, 1.1, '#9a4fb0');
  });
}
export function record(ctx: Ctx, x: number, y: number, r: number, turn = 0, color = '#ff7a2f'): void {
  at(ctx, x, y, r / 10, turn, () => {
    form(ctx, oval(0, 0, 10), '#17141f', { line: 0.8, shade: 0 });
    ctx.lineWidth = 0.35; ctx.strokeStyle = 'rgba(255,255,255,.28)';
    for (const q of [8.4, 7, 5.6]) { ctx.beginPath(); ctx.arc(0, 0, q, 0, 7); ctx.stroke(); }
    ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 9.4, -0.9, -0.5); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 9.4, 2.24, 2.64); ctx.fill();
    ellipse(ctx, 0, 0, 3.8, 3.8, color); ellipse(ctx, 2, 0, 0.7, 0.7, CREAM); ellipse(ctx, 0, 0, 0.8, 0.8, INK);
  });
}
/** Piano keys from x along to x + w. */
export function keys(ctx: Ctx, x: number, y: number, w: number, tall: number, n: number): void {
  const one = w / n;
  for (let i = 0; i < n; i++) { ctx.fillStyle = '#fffaf0'; ctx.fillRect(x + i * one, y, one, tall); ctx.strokeStyle = '#4b4258'; ctx.lineWidth = one * 0.08; ctx.strokeRect(x + i * one, y, one, tall); }
  ctx.fillStyle = INK; for (let i = 1; i < n; i++) if (![0, 3].includes(i % 7)) ctx.fillRect(x + i * one - one * 0.3, y, one * 0.6, tall * 0.6);
}
export const moon = (ctx: Ctx, x: number, y: number, r: number): void => at(ctx, x, y, r / 10, -0.35, () => form(ctx, 'M3-9.6A10 10 0 1 0 3 9.6A8 8 0 0 1 3-9.6z', '#ffe9a0', { line: 0.9, shade: 0.4 }));
export const sparkle = (ctx: Ctx, x: number, y: number, r: number, color: string): void => { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r); ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill(); };
/** A row of buildings with their lights on, standing on y. */
export function skyline(ctx: Ctx, x: number, y: number, w: number, tall: number, n: number, color: string): void {
  const one = w / n;
  for (let i = 0; i < n; i++) {
    const h = tall * (0.45 + noise(i * 7 + 3) * 0.55), bx = x + i * one;
    ctx.fillStyle = color; ctx.fillRect(bx, y - h, one * 1.02, h);
    for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(h / (one * 0.3)); b++) if (noise(i * 31 + a * 7 + b * 13) > 0.45) { ctx.fillStyle = noise(i + a + b) > 0.8 ? PINK : '#ffd873'; ctx.fillRect(bx + one * (0.14 + a * 0.27), y - h + one * (0.16 + b * 0.3), one * 0.15, one * 0.16); }
  }
}

const DESIGNS: Partial<Record<TrackId, Design>> = {
  // Lucía: a party, with a flower like the one she'd wear to it.
  bossa: {
    shell: '#ff6a3c', label: '#ffd23f', strip: '#fff3c8', ink: '#c22a5b',
    inside(ctx) { for (let i = 0; i < 26; i++) ellipse(ctx, -18 + (i % 9) * 4.6, -4 + Math.floor(i / 9) * 4.4 + (i % 2) * 1.4, 0.9, 0.9, i % 3 ? '#ff5f8a' : '#1fb7a6'); },
    behind(ctx, t) { for (const [x, c, k] of [[-20, '#1fb7a6', 0], [-16.5, '#ff5f8a', 1], [-13, '#fff3c8', 2]] as const) rod(ctx, `M${x} 10Q${x - 5 + Math.sin(t * 5 + k) * 2} 18 ${x - 2} 23T${x - 4 + Math.sin(t * 5 + k) * 3} 29`, c, 2.4, INK); },
    front(ctx) { flower(ctx, 23, -16, 8.4, '#ff3f7d', 0.3); flower(ctx, 25.4, -5.6, 5, '#ff9ac0', 1); },
  },
  // Halmoni Park: a tea bag, in the flowers off her vest.
  tea: {
    shell: '#6fb45a', label: '#8b4a9c', strip: '#fff6e2', ink: '#5d2c6d',
    inside(ctx) { for (const [x, y] of [[-16, 0], [-14, 5], [14, 5], [16, -1], [0, 5.4], [-6, -10.8], [9, -11]]) { for (let i = 0; i < 5; i++) ellipse(ctx, x + Math.cos(i * 1.257) * 1.5, y + Math.sin(i * 1.257) * 1.5, 1, 1, '#f8c4e4'); ellipse(ctx, x, y, 0.8, 0.8, AMBER); } },
    behind(ctx, t) { const s = Math.sin(t * 2.4) * 2; rod(ctx, `M-15-14C-20-26-34-24-32-12`, '#fff6e2', 1.2, INK); at(ctx, -32, -11, 1, s * 0.05, () => { form(ctx, 'M0-2L5 2V13H-5V2z', '#fff6e2', { line: 1.2 }); form(ctx, 'M0 10C-5 6-3.4 2.6 0 5C3.4 2.6 5 6 0 10z', '#e23d6d', { line: 0.7, shade: 0.4 }); }); },
    front(ctx, t) { teacup(ctx, 20, 17, 0.95, t); },
  },
  // Kofi: the street at night, and two of his records.
  city: {
    shell: '#ff7a2f', label: '#123a7a', strip: '#fff0dc', ink: '#123a7a',
    inside(ctx) { const g = ctx.createLinearGradient(0, -4, 0, 7); g.addColorStop(0, '#24c8f0'); g.addColorStop(1, '#7a4be0'); ctx.fillStyle = g; ctx.fillRect(-19, -4, 38, 11); skyline(ctx, -19, 7, 38, 9.4, 9, '#0c1238'); },
    behind(ctx, t) { record(ctx, 20, -7, 13, t * 2.4); },
    front(ctx) { ctx.fillStyle = '#fff0dc'; for (const x of [-22, 20.6]) ctx.fillRect(x, -9, 1.6, 18); at(ctx, -19, -13, 1, -0.2, () => { form(ctx, 'M-5-4H5V3L0 6.4L-5 3z', '#123a7a', { line: 1.1 }); text(ctx, 'K', 0, 0.6, 7, CREAM, { font: DISPLAY, weight: 400 }); }); },
    reel(ctx) { record(ctx, 0, 0, 3.4, 0, '#24c8f0'); },
  },
  // Viktor: a grand piano in a bow tie.
  piano: {
    shell: '#1c1a26', label: '#7a1834', strip: '#f6ecd2', ink: '#1c1a26',
    inside(ctx) { ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 0.5; for (let x = -18; x < 20; x += 2.4) { ctx.beginPath(); ctx.moveTo(x, -12); ctx.lineTo(x, 8); ctx.stroke(); } },
    front(ctx) {
      ctx.strokeStyle = '#d9a63c'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.roundRect(-21.4, -13.4, 42.8, 27.8, 2.4); ctx.stroke();
      keys(ctx, -19, 8.4, 38, 6.4, 14);
      at(ctx, 0, -15, 1.25, 0, () => { form(ctx, 'M0 0L-7-4.4V4.4z', '#b3173f', { line: 1 }); form(ctx, 'M0 0L7-4.4V4.4z', '#b3173f', { line: 1 }); form(ctx, oval(0, 0, 2, 2.4), '#d62a55', { line: 0.9 }); });
    },
  },
  // Nari: the small hours, with her glasses on and her place kept.
  twoam: {
    shell: '#5a46b8', label: '#151238', strip: '#d6fffa', ink: '#2b2170',
    inside(ctx) { for (let i = 0; i < 16; i++) sparkle(ctx, -18 + noise(i) * 36, -11 + noise(i + 40) * 18, 0.7 + noise(i + 9) * 1.1, i % 3 ? '#fff3cf' : '#8ff5ea'); },
    behind(ctx, t) { form(ctx, `M11 8H18V${26 + Math.sin(t * 2)}L14.5 22.6L11 ${26 + Math.sin(t * 2)}z`, '#19a596', { line: 1.2 }); moon(ctx, -20, -14, 10); },
    front(ctx) { ctx.strokeStyle = '#ffcf5a'; ctx.lineWidth = 1.3; for (const x of [-7.4, 7.4]) { ctx.beginPath(); ctx.arc(x, 1.9, 5, 0, 7); ctx.stroke(); } rod(ctx, 'M-2.4 1.2Q0-0.6 2.4 1.2', '#ffcf5a', 1.3); },
  },
};

/** Draws one. The reels turn with `t`, in seconds. */
export function drawTape(ctx: Ctx, id: TrackId, t = 0): void {
  const { name } = track(id), d: Design = DESIGNS[id] ?? { shell: '#3a3350', label: PINK };
  d.behind?.(ctx, t);
  form(ctx, rr(-23, -15, 46, 31, 3.5), d.shell);
  form(ctx, rr(-19, -11.6, 38, 18, 2), d.label, { line: 1.2, shade: 0.3 });
  if (d.inside) { ctx.save(); ctx.clip(new Path2D(rr(-18.4, -11, 36.8, 16.8, 1.6))); d.inside(ctx); ctx.restore(); }
  form(ctx, rr(-16.5, -9.9, 33, 6.8, 1), d.strip ?? CREAM, { line: 0.6, shade: 0 });
  text(ctx, name.toUpperCase(), 0, -6.3, 4.6, d.ink ?? INK, { font: DISPLAY, weight: 400 });
  form(ctx, rr(-11.5, -1.6, 23, 7, 3.5), INK, { line: 0, shade: 0 });
  for (const x of [-7.4, 7.4]) at(ctx, x, 1.9, 1, t * 2.4, () => { if (d.reel) { d.reel(ctx); return; } ellipse(ctx, 0, 0, 2.7, 2.7, CREAM); for (let i = 0; i < 3; i++) at(ctx, 0, 0, 1, i * 1.05, () => { ctx.fillStyle = INK; ctx.fillRect(-2.4, -0.4, 4.8, 0.8); }); });
  if (id !== 'piano') form(ctx, 'M-12 16L-9.6 9.4H9.6L12 16z', 'rgba(20,12,44,.35)', { line: 1, shade: 0 });
  d.front?.(ctx, t);
  shine(ctx, 'M-20.4-10V4', 1.2, 0.4);
}
