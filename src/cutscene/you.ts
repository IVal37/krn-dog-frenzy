import { STRANGER } from '../data/customers';
import type { Shot } from '../data/cutscenes';
import { at, form, halo, oval, rod, rr } from '../render/art';
import { drawCustomer } from '../render/customer';
import { AMBER, clamp, ellipse, H, INK, mix, noise, TEAL, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { myLook } from '../render/me';
import { across, down, mass, shadow, texture } from '../render/paint';
import { sleeveOf } from '../render/people/clothes';
import { openEnvelope } from './envelope';
import { lightUp, once, out } from './home';

/** Whoever has the shop now, in cutscenes: at home with the envelope, and standing in the shop. */

const EDGE = 508, PANE = { x: 150, y: 74, w: 262, h: 300 };
/** The kitchen table at home, on the same night as in the `door` shot, with a hole where the window is. */
const kitchen = (scale: number): HTMLCanvasElement => once('kitchen', scale, (d) => {
  for (let i = 0; i < 26; i++) { d.fillStyle = i % 2 ? '#7a5662' : '#6e4c5a'; d.fillRect(i * 52, 0, 52, H); }
  mass(d, rr(-10, 430, W + 20, 100, 0), '#8f6a62', 1.4);
  for (const y of [196, 330]) {
    mass(d, rr(880, y, 330, 14, 3), '#a5643a', 1.2);
    for (let i = 0; i < 7; i++) { const n = noise(i * 5 + y), x = 896 + i * 42; if (i === 4 && y < 200) continue; const tall = 34 + n * 42; mass(d, rr(x, y - tall, 30, tall, n > 0.5 ? 3 : 8), ['#d8437f', '#2fa79c', '#f0b04a', '#7b5fd0', '#e8d8bc'][Math.floor(n * 5)], 1.2); }
  }
  // A plant that is doing its best.
  for (let i = 0; i < 9; i++) rod(d, `M1072 176q${(i - 4) * 9} -${46 + noise(i) * 20} ${(i - 4) * 17} -${26 + noise(i + 9) * 40}`, i % 2 ? '#4f9a62' : '#7cc07a', 6, INK);
  mass(d, 'M1050 160H1096L1090 196H1056z', '#c9694a', 1.2);
  // The lamp over the table.
  rod(d, 'M640 0V44', '#2a1a3a', 4); mass(d, 'M596 84Q604 40 640 40Q676 40 684 84z', TEAL, 1.6); ellipse(d, 640, 85, 30, 7, '#fff0c0');
  mass(d, rr(PANE.x - 18, PANE.y - 18, PANE.w + 36, PANE.h + 36, 6), '#b87444', 1.6);
  mass(d, rr(PANE.x - 32, PANE.y + PANE.h + 14, PANE.w + 64, 16, 4), '#a5643a', 1.2);
  texture(d, 0, 0, W, H, 0.3, 1);
  lightUp(d, '#4a3e74', [[640, 300, 620, 480, '255,205,140', 1], [280, 220, 260, 260, '130,120,210', 0.3]]);
  d.clearRect(PANE.x, PANE.y, PANE.w, PANE.h);
});

/** The street outside. In his memory of it he is there too, making sure that it has been found. */
function outside(ctx: Ctx, t: number, watched: boolean): void {
  ctx.save(); ctx.beginPath(); ctx.rect(PANE.x, PANE.y, PANE.w, PANE.h); ctx.clip();
  ctx.fillStyle = down(ctx, PANE.y, PANE.y + PANE.h, '#141040', '#3a2a78', '#7a4a90'); ctx.fillRect(PANE.x, PANE.y, PANE.w, PANE.h);
  for (let i = 0; i < 7; i++) { const x = PANE.x + i * 42 - 12, tall = 90 + noise(i + 3) * 120; ctx.fillStyle = i % 2 ? '#1d1648' : '#251c56'; ctx.fillRect(x, PANE.y + PANE.h - tall, 44, tall); for (let k = 0; k < 8; k++) if (noise(i * 9 + k) > 0.45) { ctx.fillStyle = noise(i + k) > 0.5 ? '#ffc870' : '#ff8fb4'; ctx.fillRect(x + 8 + (k % 2) * 17, PANE.y + PANE.h - tall + 14 + Math.floor(k / 2) * 24, 9, 12); } }
  ellipse(ctx, PANE.x + 206, PANE.y + 54, 24, 24, '#fff3cf'); halo(ctx, PANE.x + 206, PANE.y + 54, 80, '255,240,200');
  if (watched) {
    // Up he comes, has a look, and is off again, happy.
    const up = out((t - 0.7) / 0.6), off = clamp((t - 3.5) / 0.9, 0, 1);
    drawCustomer(ctx, STRANGER.look, PANE.x + 118 - off * off * 260, PANE.y + PANE.h + 236 - up * 226 + Math.sin(t * 9) * off * 4, 0.98, t > 2 ? 'glad' : 'calm', t % 2.4 > 1.6 && t % 2.4 < 1.72);
    ctx.fillStyle = 'rgba(40,28,110,.3)'; ctx.fillRect(PANE.x, PANE.y, PANE.w, PANE.h);
  }
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fill(new Path2D(`M${PANE.x + 150} ${PANE.y}h50L${PANE.x + 40} ${PANE.y + PANE.h}h-50z`));
  ctx.restore();
  for (const p of [rr(PANE.x + PANE.w / 2 - 5, PANE.y, 10, PANE.h, 0), rr(PANE.x, PANE.y + 128, PANE.w, 10, 0)]) mass(ctx, p, '#b87444', 1);
}

/** At the table with the envelope, which opens as far as `until`. `watched` is how he remembers it. */
export function drawOpening(ctx: Ctx, t: number, calm: boolean, scale: number, watched = false, until = 1): void {
  if (calm) t = 2.6;
  const me = myLook(), k = Math.min(until, Math.max(0, (t - 0.75) / 1.25)), found = k > 0.55, skin = me.skin, sleeve = sleeveOf(me) ?? skin;
  outside(ctx, t, watched);
  ctx.drawImage(kitchen(scale), 0, 0, W, H);
  halo(ctx, 640, 90, 300, '255,226,160');
  const hop = calm || !found ? 0 : Math.abs(Math.sin((k - 0.55) * 9)) * 7 * (1 - k);
  drawCustomer(ctx, me, 640, EDGE + 6 - hop, 1.42, found ? (t > 2.3 ? 'glad' : 'wow') : 'calm', !calm && t % 2.7 > 2.5 && t % 2.7 < 2.62);
  // A cup of tea on the table, which has been forgotten about.
  ctx.fillStyle = down(ctx, EDGE, H, '#a5623a', '#5a2c26'); ctx.fillRect(-60, EDGE, W + 120, H); ctx.fillStyle = '#d98a50'; ctx.fillRect(-60, EDGE, W + 120, 7);
  shadow(ctx, 942, EDGE + 62, 60, 12, 0.5); mass(ctx, rr(904, EDGE - 2, 66, 60, 14), AMBER, 1.4); rod(ctx, `M970 ${EDGE + 14}q26 2 20 20t-24 10`, AMBER, 9, INK); ellipse(ctx, 937, EDGE + 2, 29, 7, '#7a3a24');
  if (!calm) for (const s of [0, 1]) rod(ctx, `M${926 + s * 20} ${EDGE - 14}q${Math.sin(t * 2 + s) * 9} -16 0 -30t0 -26`, 'rgba(255,255,255,.22)', 6);
  // Both hands on it.
  const lift = out(t / 0.5), y = EDGE + 62 - lift * 26, shake = calm || found || k <= 0 ? 0 : Math.sin(t * 34) * 1.6;
  shadow(ctx, 640, EDGE + 92, 120, 15, 0.6);
  for (const s of [-1, 1]) {
    const arm = (dx: number, dy: number) => `M${640 + s * 86 + dx} ${EDGE - 58 + dy}Q${640 + s * 150 + dx} ${EDGE + 30 + dy} ${640 + s * 98 + shake + dx} ${y + 44 + dy}`;
    // Darker on the far side, like the rest of them.
    rod(ctx, arm(0, 0), mix(sleeve, '#4a2a68', 0.34), 37, mix(sleeve, '#1c0f2b', 0.66)); rod(ctx, arm(-4, -3), mix(sleeve, '#4a2a68', 0.12), 25);
  }
  at(ctx, 640 + shake, y, 3.7, 0, () => openEnvelope(ctx, k, t));
  for (const s of [-1, 1]) at(ctx, 640 + s * 95 + shake, y + 44, 1, s * 0.25, () => { form(ctx, oval(0, 0, 24, 21), skin, { line: 3, unit: 0.6 }); for (const f of [-9, 1, 11]) rod(ctx, `M${-s * 10} ${f}h${-s * 14}`, mix(skin, '#5a2030', 0.12), 9, mix(skin, '#1c0f2b', 0.6)); });
  const g = across(ctx, 0, W, 'rgba(20,10,46,.55)', 'rgba(20,10,46,0)', 'rgba(20,10,46,0)', 'rgba(20,10,46,.55)'); ctx.fillStyle = g; ctx.fillRect(-60, 0, W + 120, H);
}

/** In front of whatever else is in the shot, on the left. */
export function drawMe(ctx: Ctx, { mood, say = '' }: Shot, t: number, calm: boolean): void {
  const speaks = !calm && t > 0.3 && t < 0.3 + say.length * 0.036, k = calm ? 1 : out(t / 0.4);
  const hop = calm || mood !== 'glad' ? 0 : Math.abs(Math.sin(t * 5.5)) * 9 * Math.max(0, 1 - t / 1.6);
  drawCustomer(ctx, myLook(), 262, 688 + (1 - k) * 60 - hop, 1.4, mood, !calm && t % 2.6 > 1.4 && t % 2.6 < 1.52, speaks ? 0.1 + 0.4 * Math.abs(Math.sin(t * 10)) : null);
}
