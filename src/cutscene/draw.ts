import type { Cutscene, Shot } from '../data/cutscenes';
import { customer } from '../data/customers';
import type { StoryId } from '../data/stories';
import { USUAL } from '../data/stories';
import { at, form, halo, oval, rod, rr } from '../render/art';
import { drawCustomer, mouthAt } from '../render/customer';
import { AMBER, box, clamp, CREAM, DISPLAY, ellipse, H, INK, noise, PINK, TEAL, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawPicture } from '../render/icons';
import { drawKeepsake, drawNote } from '../render/keepsake';
import { drawHat } from '../render/room';
import { drawKeys } from './keys';
import { drawNapkin } from '../stations/napkin';

/** Where the counter's edge is. */
const EDGE = 492;
const pleased = (mood: Shot['mood']): boolean => mood === 'happy' || mood === 'glad';
const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;
/** Past the end, and back. */
const spring = (k: number): number => { const c = clamp(k, 0, 1) - 1; return 1 + 2.7 * c ** 3 + 1.7 * c ** 2; };

/** Beams of light turning behind everything, in colours to go with how they feel. */
function behind(ctx: Ctx, { mood }: Shot, t: number): void {
  const [dark, light, beam] = mood === 'wow' ? ['#2a0f52', '#8a2f8f', '#ff4f9a'] : pleased(mood) ? ['#3a1550', '#b8486f', '#ffc24b'] : ['#0f0d38', '#33307e', '#2ee6d6'];
  const g = ctx.createRadialGradient(W / 2, 330, 40, W / 2, 330, 760);
  g.addColorStop(0, light); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, 330); ctx.rotate(t * 0.12); ctx.globalAlpha = 0.16; ctx.fillStyle = beam;
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-120, -900); ctx.lineTo(120, -900); ctx.fill(); }
  ctx.restore();
  // The lights of the market, out of focus.
  for (let i = 0; i < 16; i++) {
    const r = 16 + noise(i) * 34;
    ctx.globalAlpha = 0.1 + noise(i + 60) * 0.14;
    ellipse(ctx, noise(i + 20) * W, 60 + noise(i + 40) * 420 + Math.sin(t * 0.8 + i) * 8, r, r, [PINK, TEAL, AMBER][i % 3]);
  }
  ctx.globalAlpha = 1;
}

/** Lines rushing in from the edges, as in a comic. */
function rush(ctx: Ctx, t: number, calm: boolean): void {
  const beat = calm ? 0 : Math.floor(t * 12) % 3;
  ctx.fillStyle = 'rgba(255,243,220,.5)';
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2 + noise(i + beat * 50) * 0.1;
    const from = 390 + noise(i * 3 + beat * 31) * 150;
    const wide = 0.008 + noise(i + 7) * 0.014;
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * from * 1.25, 330 + Math.sin(a) * from * 0.86);
    ctx.lineTo(W / 2 + Math.cos(a - wide) * 900, 330 + Math.sin(a - wide) * 900);
    ctx.lineTo(W / 2 + Math.cos(a + wide) * 900, 330 + Math.sin(a + wide) * 900);
    ctx.fill();
  }
}

/** Dae's beat box, about 34 across, standing on 0, 0. */
function beatBox(ctx: Ctx, beat: number): void {
  rod(ctx, 'M-9-19V-24H9V-19', '#8a93ad', 2.2, INK);
  form(ctx, rr(-17, -20, 34, 20, 3.5), PINK, { line: 1.4 });
  form(ctx, rr(-5.5, -17.5, 11, 6, 1.4), INK, { line: 0, shade: 0 });
  for (let i = 0; i < 4; i++) { const h = 1.4 + 3 * Math.abs(Math.sin(beat * 7 + i * 1.4)); ctx.fillStyle = TEAL; ctx.fillRect(-4.2 + i * 2.3, -12.4 - h, 1.5, h); }
  for (const x of [-10.5, 10.5]) { form(ctx, oval(x, -9, 5.4 + 0.5 * Math.abs(Math.sin(beat * 7))), '#2b2440', { line: 1 }); form(ctx, oval(x, -9, 2.4), AMBER, { line: 0.6 }); }
  for (const [x, c] of [[-2.8, AMBER], [0, CREAM], [2.8, TEAL]] as const) ellipse(ctx, x, -5.5, 1.1, 1.1, c);
}

const OPEN: Record<StoryId, (ctx: Ctx, k: number, t: number) => void> = {
  // The note slides out, and the keys come after it.
  shop(ctx, k, t) {
    const flap = clamp((k - 0.12) / 0.26, 0, 1), up = out((k - 0.3) / 0.5), keys = out((k - 0.5) / 0.5);
    form(ctx, rr(-24, -15, 48, 32, 2.5), '#c9b48a');
    if (flap >= 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, -(flap - 0.5) * 2 || -0.01); form(ctx, 'M-24 0L0 18L24 0z', '#d9c69c', { line: 1.6 }); });
    ctx.save(); ctx.beginPath(); ctx.rect(-60, -80, 120, 92); ctx.clip();
    at(ctx, -5, 6 - up * 25, 1, -0.05, () => {
      form(ctx, rr(-15, -13, 30, 32, 1), '#fffaf0', { line: 1.3, shade: 0.4 });
      for (const [y, w] of [[-7, 20], [-3, 17], [1, 21]]) rod(ctx, `M-10 ${y}q3-1.6 6 0t6 0t${w - 14} 0`, '#4a4468', 1.1);
      drawHat(ctx, 6, 9, 0.22);
    });
    ctx.restore();
    form(ctx, 'M-24-13L0 5L24-13V14Q24 17 21 17H-21Q-24 17-24 14z', '#ecdcb8', { line: 1.6, warm: true });
    if (flap < 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, 1 - flap * 2 || 0.01); form(ctx, 'M-24 0L0 20L24 0z', '#f6ead0', { line: 1.6 }); form(ctx, oval(0, 18, 7.5), '#b8385a', { line: 1.4 }); });
    // They swing out over the edge.
    if (keys > 0) at(ctx, 9 + keys * 9, 2 - Math.sin(keys * Math.PI) * 12 - keys * 14, 0.6 + 0.6 * keys, 0, () => drawKeys(ctx, Math.sin(t * 5) * 0.16 * (2 - keys)));
  },
  // The lid flies off, and up it comes. Drawn like the parcel on the counter, 48 across.
  parcel(ctx, k, t) {
    const up = out((k - 0.3) / 0.7);
    const lid = out((k - 0.18) / 0.55);
    form(ctx, 'M-21-8L-15-18H15L21-8z', '#5a3417', { line: 1.2 });
    if (up > 0) { ctx.save(); ctx.globalAlpha = up; halo(ctx, 0, -16, 34, '255,214,120'); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(-40, -80, 80, 73); ctx.clip(); at(ctx, 0, 12 - up * 21, 0.92, Math.sin(t * 6) * 0.04, () => beatBox(ctx, t)); ctx.restore(); }
    form(ctx, rr(-21, -9, 42, 29, 2.5), '#c98d4f', { warm: true });
    form(ctx, 'M-5-8H5V20H-5z', '#2fc9bd', { line: 1.3 });
    form(ctx, rr(-18, -3, 24, 17, 2), CREAM, { line: 1.4, shade: 0.5 });
    rod(ctx, 'M-9 10C-6 11-6 8-4 6C-1 3-1-1-6-1C-11-1-12 3-11 5M-8 5C-8 2-4 2-5 5', '#c22a6b', 1.7);
    for (const x of [11, 16]) form(ctx, oval(x, 13, 1.6), '#5a3417', { line: 0, shade: 0 });
    at(ctx, lid * 25, -lid * 15 + (lid > 0.5 ? (lid - 0.5) * 6 : 0), 1, lid * 0.7, () => { form(ctx, 'M-21-8L-15-18H15L21-8z', '#e0b077', { warm: true }); form(ctx, 'M-4-18H4L5-8H-5z', '#2fc9bd', { line: 1.3 }); });
  },
  // Unfolds to one side.
  napkin(ctx, k) {
    const wide = 0.5 + 0.5 * out((k - 0.2) / 0.5);
    at(ctx, 0, 0, 0.1, -0.05, () => {
      ctx.shadowColor = 'rgba(8,4,30,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
      ctx.scale(wide, 1); box(ctx, { x: -270, y: -130, w: 540, h: 260 }, 10, '#fbf6ea'); ctx.shadowColor = 'transparent';
      ctx.save(); ctx.beginPath(); ctx.roundRect(-270, -130, 540, 260, 10); ctx.clip(); ctx.translate(-270, -130); drawNapkin(ctx, USUAL, 540, 260, true); ctx.restore();
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.roundRect(-270, -130, 540, 260, 10); ctx.stroke();
    });
  },
  // The flap goes up, and out come the money and what it was for.
  bribe(ctx, k) {
    const flap = clamp((k - 0.15) / 0.3, 0, 1);
    const up = out((k - 0.35) / 0.65);
    form(ctx, rr(-23, -15, 46, 32, 3), '#7c1130');
    if (flap >= 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, -(flap - 0.5) * 2 || -0.01); form(ctx, 'M-23 0L0 17L23 0z', '#a81b45', { line: 1.6 }); });
    for (const [x, r] of [[-12, -0.24], [12, 0.24]] as const) at(ctx, x, 2 - up * 19, 1, r * up, () => { form(ctx, rr(-9, -9, 18, 26, 1), '#5fbf7a', { line: 1.2 }); text(ctx, '$', 0, -1, 11, '#1d5a35', { weight: 700 }); });
    at(ctx, 0, 6 - up * 25, 1, -0.05, () => { form(ctx, rr(-11, -12, 22, 30, 1.5), CREAM, { line: 1.3, shade: 0.4 }); drawPicture(ctx, 'crispy', 0, -1, 0.42); rod(ctx, 'M-6 9H6', '#c22a6b', 1.6); });
    form(ctx, 'M-23-13L0 4L23-13V14Q23 17 20 17H-20Q-23 17-23 14z', '#b3173f', { line: 1.6 });
    if (flap < 0.5) at(ctx, 0, -14, 1, 0, () => { ctx.scale(1, 1 - flap * 2 || 0.01); form(ctx, 'M-23 0L0 19L23 0z', '#d62a55', { line: 1.6 }); });
    form(ctx, oval(0, 6, 6.5), AMBER, { line: 1.3 }); text(ctx, 'R', 0, 6.8, 8.5, '#7c1130', { font: DISPLAY, weight: 400 });
  },
};

/** What is on the counter in front of them. */
function onCounter(ctx: Ctx, id: StoryId, open: boolean, t: number, calm: boolean): void {
  const x = W / 2;
  if (!open) {
    const shiver = id === 'parcel' && !calm && t % 1 < 0.45 ? Math.sin(t * 60) * 3 : 0;
    ellipse(ctx, x, EDGE + 58, 80, 12, 'rgba(20,6,16,.45)');
    drawKeepsake(ctx, id, x + shiver, EDGE + 2, 1.7);
  } else if (id === 'parcel') {
    const hop = calm ? 0 : Math.abs(Math.sin(t * 7)) * 6;
    ellipse(ctx, x, EDGE + 58, 90, 14, 'rgba(20,6,16,.45)');
    at(ctx, x, EDGE + 58 - hop, 4.8, 0, () => beatBox(ctx, calm ? 0.3 : t));
  } else at(ctx, x, EDGE - 2, id === 'napkin' ? 4 : 3.3, 0, () => OPEN[id](ctx, 1, 0));
}

/** Things floating up beside somebody who is pleased. */
function cheer(ctx: Ctx, id: StoryId, t: number, calm: boolean): void {
  for (let i = 0; i < 6; i++) {
    const k = calm ? 0.2 + i * 0.12 : (t * 0.42 + i / 6) % 1;
    const x = W / 2 + (i % 2 ? 1 : -1) * (270 + noise(i) * 130) + Math.sin(k * 6 + i) * 16;
    const y = 520 - k * 400;
    const a = Math.sin(k * Math.PI);
    ctx.save();
    if (id === 'parcel') { ctx.translate(x, y); ctx.scale(3, 3); drawNote(ctx, 0, 0, a, i % 2 ? TEAL : PINK); } else { ctx.globalAlpha = a; drawPicture(ctx, id === 'bribe' ? 'coin' : id === 'shop' ? 'star' : 'heart', x, y, 1.3); }
    ctx.restore();
  }
}

/** Draws one shot of a cutscene, `t` seconds in. */
export function drawShot(ctx: Ctx, { who, prop }: Cutscene, shot: Shot, t: number, calm: boolean): void {
  const look = who ? customer(who).look : null;
  const { view, mood, say = '' } = shot;
  behind(ctx, shot, calm ? 0 : t);
  ctx.save();
  // Every shot creeps in a little, and starts with a jolt when it is a surprise.
  const creep = calm ? 1 : 1 + Math.min(t, 4) * 0.014;
  const jolt = calm || mood !== 'wow' ? 0 : Math.max(0, 0.4 - t) * 34 * Math.sin(t * 70);
  ctx.translate(W / 2 + jolt, 340); ctx.scale(creep, creep); ctx.translate(-W / 2, -340);
  const speaks = !calm && say && t > 0.3 && t < 0.3 + say.length * (pleased(mood) ? 0.022 : 0.04);
  const chew = speaks ? 0.1 + 0.4 * Math.abs(Math.sin(t * 10)) : null;
  const blink = !calm && mood !== 'wow' && t % 2.6 > 1.2 && t % 2.6 < 1.32;
  if (view === 'prop') {
    const k = calm ? 1 : t / 1.05;
    const pop = calm ? 1 : spring(t / 0.3);
    halo(ctx, W / 2, 350, 420, '255,214,150');
    at(ctx, W / 2, prop === 'napkin' ? 340 : 410, 9.4 * pop, 0, () => OPEN[prop](ctx, k, t));
  } else if (!look) { /* Nobody to show. */ } else if (view === 'face') {
    const s = 3 / look.size * (calm ? 1 : 0.86 + 0.14 * spring(t / 0.28));
    rush(ctx, t, calm);
    drawCustomer(ctx, look, W / 2 + 16 * s, 420 - mouthAt(look).y * s, s, mood, blink, chew);
  } else {
    const hop = calm || !pleased(mood) ? 0 : Math.abs(Math.sin(t * 5.5)) * 9 * Math.max(0, 1 - t / 1.6);
    if (pleased(mood)) cheer(ctx, prop, t, calm);
    drawCustomer(ctx, look, W / 2, EDGE + 4 - hop, 1.4, mood, blink, chew);
    const g = ctx.createLinearGradient(0, EDGE, 0, H); g.addColorStop(0, '#8a4a2c'); g.addColorStop(1, '#3c1a20');
    ctx.fillStyle = g; ctx.fillRect(-60, EDGE, W + 120, H); ctx.fillStyle = '#c9794a'; ctx.fillRect(-60, EDGE, W + 120, 7);
    onCounter(ctx, prop, !!shot.open, t, calm);
  }
  ctx.restore();
}
