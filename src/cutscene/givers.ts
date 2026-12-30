import type { TrackId } from '../data/tracks';
import { drawCustomer, mouthAt } from '../render/customer';
import type { Mood } from '../render/customer';
import type { Look } from '../data/looks';
import { at, rod } from '../render/art';
import { clamp, DISPLAY, ellipse, H, noise, text, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawNote } from '../render/keepsake';
import { flower, moon, record, skyline, sparkle, teacup } from '../render/tapes';

/** How each of the people with a tape to give carries themselves, and what is going on behind them. */
interface Manner {
  /** Dark, light, and the beams. */
  sky: [string, string, string];
  scenery(ctx: Ctx, t: number): void;
  /** Where their head is by now. */
  sway(t: number): { x?: number; y?: number; turn?: number };
  /** Something that they do first. */
  first?: { until: number; mood: Mood; asleep?: boolean };
}

/** Things drifting up, or down, from one side of the picture to the other. */
function drift(t: number, n: number, speed: number, draw: (x: number, y: number, i: number, k: number) => void): void {
  for (let i = 0; i < n; i++) { const k = (noise(i + 11) + t * Math.abs(speed) * (0.7 + noise(i) * 0.6)) % 1; draw(((i + 0.5) / n) * W + Math.sin(t + i * 2) * 26, speed > 0 ? H + 60 - k * (H + 120) : k * (H + 120) - 60, i, k); }
}

export const MANNERS: Partial<Record<TrackId, Manner>> = {
  // She can't keep still.
  bossa: {
    sky: ['#7a1147', '#ff7a3c', '#ffd23f'],
    scenery(ctx, t) {
      for (const [y, k] of [[96, 0], [150, 1]]) {
        rod(ctx, `M-20 ${y - 30}Q${W / 2} ${y + 90} ${W + 20} ${y - 30}`, '#fff3c8', 3);
        for (let i = 0; i < 15; i++) { const x = (i + 0.5) * (W / 15), q = x / W, top = y - 30 + 4 * q * (1 - q) * 60; at(ctx, x, top, 1, Math.sin(t * 3 + i + k) * 0.09, () => { ctx.fillStyle = ['#ff3f7d', '#1fb7a6', '#ffd23f', '#8b5cf0'][(i + k) % 4]; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.lineTo(26, 44); ctx.lineTo(13, 32); ctx.lineTo(0, 44); ctx.lineTo(-13, 32); ctx.lineTo(-26, 44); ctx.fill(); }); }
      }
      drift(t, 13, -0.13, (x, y, i) => flower(ctx, x, y, 20 + noise(i) * 20, i % 2 ? '#ff3f7d' : '#ffb02e', t + i));
    },
    sway: (t) => ({ x: Math.sin(t * 5.4) * 34, y: -Math.abs(Math.sin(t * 5.4)) * 16, turn: Math.sin(t * 5.4) * 0.09 }),
  },
  // A slow nod, over a hot drink.
  tea: {
    sky: ['#2c4a2a', '#8cc46a', '#fff6e2'],
    scenery(ctx, t) {
      for (let i = 0; i < 7; i++) rod(ctx, `M${90 + i * 185} 760q${60 * Math.sin(t * 0.9 + i)}-130 0-260t0-260t0-200`, 'rgba(255,255,255,.16)', 34);
      for (const [x, y, s] of [[170, 330, 7], [1110, 330, 7], [330, 170, 4], [960, 160, 4]]) teacup(ctx, x, y + Math.sin(t * 1.6 + x) * 10, s, t);
      drift(t, 10, -0.06, (x, y, i) => flower(ctx, x, y, 15 + noise(i) * 9, '#e79bd4', t * 0.5 + i));
    },
    sway: (t) => ({ y: Math.max(0, Math.sin(t * 3)) * 12, turn: Math.sin(t * 1.5) * 0.02 }),
  },
  // Head going, the whole street behind him.
  city: {
    sky: ['#0c1238', '#2b57c9', '#24c8f0'],
    scenery(ctx, t) {
      skyline(ctx, -20, 690, W + 40, 450, 13, '#141a4e');
      const beat = Math.abs(Math.sin(t * 4.6));
      for (const x of [165, 1115]) { record(ctx, x, 300, 128 + beat * 8, t * 2.2); }
      drift(t, 10, 0.11, (x, y, i, k) => at(ctx, x, y, 3.4, 0, () => drawNote(ctx, 0, 0, Math.sin(k * Math.PI), i % 2 ? '#ff7a2f' : '#24c8f0')));
    },
    sway: (t) => ({ y: Math.abs(Math.sin(t * 4.6)) * 26, turn: Math.sin(t * 2.3) * 0.05 }),
  },
  // He will not be seen to enjoy himself. One eyebrow, perhaps.
  piano: {
    sky: ['#160a1c', '#6e1a38', '#d9a63c'],
    scenery(ctx, t) {
      for (let i = 0; i < 40; i++) { const x = i * 33 - 10, y = 92 + Math.sin(t * 1.6 + i * 0.3) * 26; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.cos(t * 1.6 + i * 0.3) * 0.1); ctx.fillStyle = '#fffaf0'; ctx.fillRect(0, 0, 32, 120); ctx.strokeStyle = '#2a2236'; ctx.lineWidth = 2; ctx.strokeRect(0, 0, 32, 120); if (![0, 3].includes(i % 7)) { ctx.fillStyle = '#17141f'; ctx.fillRect(-10, 0, 20, 74); } ctx.restore(); }
      for (const x of [150, 1130]) { ellipse(ctx, x, 420, 90, 90, 'rgba(255,214,120,.22)'); rod(ctx, `M${x} 640V470M${x - 50} 520Q${x - 50} 560 ${x} 560Q${x + 50} 560 ${x + 50} 520`, '#d9a63c', 9); for (const [dx, y] of [[0, 470], [-50, 520], [50, 520]]) { ctx.fillStyle = '#fff6e2'; ctx.fillRect(x + dx - 9, y - 54, 18, 54); ellipse(ctx, x + dx, y - 68 + Math.sin(t * 9 + dx) * 2, 8, 15, '#ffb52e'); ellipse(ctx, x + dx, y - 64, 4, 8, '#fff3c8'); } }
    },
    sway: (t) => ({ turn: 0.05 * clamp((t - 0.9) / 0.5, 0, 1), y: -6 * clamp((t - 0.9) / 0.5, 0, 1) }),
  },
  // Fast asleep, until the first bite.
  twoam: {
    sky: ['#0b0a2e', '#4a3aa8', '#b79bff'],
    scenery(ctx, t) {
      for (let i = 0; i < 46; i++) { ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i)); sparkle(ctx, noise(i) * W, 60 + noise(i + 50) * 520, 6 + noise(i + 7) * 13, i % 3 ? '#fff3cf' : '#8ff5ea'); }
      ctx.globalAlpha = 1;
      moon(ctx, 1080, 210, 105);
      // A pile of what she has read tonight.
      for (let i = 0; i < 5; i++) { ctx.fillStyle = ['#19a596', '#d9527c', '#ffb52e', '#6f8bff', '#e8d9b8'][i]; ctx.beginPath(); ctx.roundRect(96 + (i % 2) * 18 - i * 3, 566 - i * 38, 220 - i * 12, 36, 6); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(120 + (i % 2) * 18, 578 - i * 38, 40, 6); }
    },
    sway: (t) => (t < 1.15 ? { y: 44 * clamp(t / 0.9, 0, 1) ** 2, turn: 0.14 * clamp(t / 0.9, 0, 1) } : { y: -20 * Math.exp(-(t - 1.15) * 3) }),
    first: { until: 1.15, mood: 'calm', asleep: true },
  },
};

/** Behind them, instead of the lights of the market. */
export function drawScenery(ctx: Ctx, id: TrackId, t: number): boolean {
  const manner = MANNERS[id];
  if (!manner) return false;
  const [dark, light, beam] = manner.sky, g = ctx.createRadialGradient(W / 2, 330, 40, W / 2, 330, 760);
  g.addColorStop(0, light); g.addColorStop(1, dark); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 330); ctx.rotate(t * 0.12); ctx.globalAlpha = 0.13; ctx.fillStyle = beam;
  for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-120, -900); ctx.lineTo(120, -900); ctx.fill(); }
  ctx.restore();
  manner.scenery(ctx, t);
  return true;
}

/** Them, in their own way. `close` is a close-up, and otherwise `y` is where the counter starts. */
export function drawGiver(ctx: Ctx, id: TrackId, look: Look, mood: Mood, t: number, { calm, close, y, pop = 1, blink, chew }: { calm: boolean; close: boolean; y: number; pop?: number; blink: boolean; chew: number | null }): void {
  const { sway, first } = MANNERS[id]!;
  // Only the first shot has them finding out how good it is.
  const early = !calm && close && first && t < first.until;
  const by = calm || (first && !close) ? {} : sway(t), k = close ? 1 : 0.55;
  const s = close ? (3 / look.size) * pop : 1.4;
  at(ctx, W / 2 + (close ? 16 * s : 0) + (by.x ?? 0) * k, y + 90 + (by.y ?? 0) * k, 1, (by.turn ?? 0) * (close ? 1 : 0.7), () => drawCustomer(ctx, look, 0, (close ? -mouthAt(look).y * s : 0) - 90, s, early ? first!.mood : mood, early ? !!first!.asleep : blink, early ? null : chew));
  if (early && first!.asleep) for (let i = 0; i < 3; i++) { const q = (t * 0.9 + i * 0.33) % 1; ctx.globalAlpha = Math.sin(q * Math.PI); text(ctx, 'Z', W / 2 + 230 + i * 36 + q * 26, 300 - i * 46 - q * 40, 40 + i * 14, '#d6fffa', { font: DISPLAY, weight: 400 }); ctx.globalAlpha = 1; }
}
