import type { FestivalId } from '../data/festivals';
import { COUNTER_TOP, FRONT } from './decor';
import { AMBER, ellipse, INK, mix, noise, PINK, TEAL } from './draw';
import type { Ctx } from './draw';

/** Behind the customers. `t` stands still when the player prefers less movement. */
export function festivalBehind(ctx: Ctx, id: FestivalId | null, t: number): void {
  if (id === 'lantern') {
    for (let i = 0; i < 16; i++) {
      const s = 0.5 + noise(i * 5) * 0.8;
      const y = COUNTER_TOP - ((noise(i * 5 + 1) * 420 + t * (9 + s * 12)) % 420);
      const x = noise(i * 5 + 2) * FRONT + Math.sin(t * 0.5 + i) * 10;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 40 * s);
      g.addColorStop(0, 'rgba(255,180,80,.6)'); g.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 40 * s, y - 40 * s, 80 * s, 80 * s);
      ctx.fillStyle = i % 3 ? '#ffb347' : '#ff7d5c';
      ctx.beginPath(); ctx.moveTo(x - 11 * s, y - 14 * s); ctx.lineTo(x + 11 * s, y - 14 * s); ctx.lineTo(x + 8 * s, y + 14 * s); ctx.lineTo(x - 8 * s, y + 14 * s); ctx.fill();
      ellipse(ctx, x, y + 9 * s, 5 * s, 3 * s, '#fff1b8');
    }
  } else if (id === 'rain') {
    ctx.fillStyle = 'rgba(20,30,70,.35)'; ctx.fillRect(0, 97, FRONT, COUNTER_TOP - 97);
    ctx.strokeStyle = 'rgba(170,205,255,.5)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const y = 97 + ((noise(i * 3) * 400 + t * (520 + noise(i) * 200)) % 380);
      const x = noise(i * 3 + 1) * (FRONT + 60) - (y - 97) * 0.12;
      ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 20);
    }
    ctx.stroke();
  } else if (id === 'critic') {
    for (const [x, d, c] of [[180, 1, AMBER], [505, 0, '#ffffff'], [830, -1, PINK]] as const) {
      const sway = Math.sin(t * 0.8 + x) * 60;
      const g = ctx.createLinearGradient(0, COUNTER_TOP, 0, 110);
      g.addColorStop(0, `${c}66`); g.addColorStop(1, `${c}00`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x - 10, COUNTER_TOP); ctx.lineTo(x + d * 90 + sway - 70, 110); ctx.lineTo(x + d * 90 + sway + 70, 110); ctx.lineTo(x + 10, COUNTER_TOP); ctx.fill();
    }
  }
}

/** On the counter, in front of the customers but under plates and names. */
export function festivalCounter(ctx: Ctx, id: FestivalId | null): void {
  if (id !== 'critic') return;
  ctx.fillStyle = '#a3123f'; ctx.fillRect(0, COUNTER_TOP + 5, FRONT, 64);
  ctx.fillStyle = '#ffcf5c'; ctx.fillRect(0, COUNTER_TOP + 9, FRONT, 3); ctx.fillRect(0, COUNTER_TOP + 62, FRONT, 3);
}

/** Over a whole station. The kitchen stays bright enough to judge a dog's colour. */
export function festivalOver(ctx: Ctx, id: FestivalId | null, t: number, counter: boolean): void {
  if (id !== 'blackout') return;
  ctx.fillStyle = `rgba(6,5,24,${counter ? 0.4 : 0.1})`; ctx.fillRect(0, 97, FRONT, 555);
  if (!counter) return;
  for (const [x, i] of [[22, 0], [884, 1]] as const) {
    const y = 530;
    const f = 1 + Math.sin(t * 9 + i * 2) * 0.05 + Math.sin(t * 23 + i) * 0.03;
    const g = ctx.createRadialGradient(x, y - 40, 4, x, y - 40, 300 * f);
    g.addColorStop(0, 'rgba(255,190,90,.42)'); g.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = g; ctx.fillRect(Math.max(0, x - 300), 190, Math.min(600, FRONT - x + 300), 462);
    ctx.fillStyle = '#fff3dc'; ctx.fillRect(x - 8, y - 26, 16, 34);
    ellipse(ctx, x, y - 37, 5, 11 * f, '#ffb52e'); ellipse(ctx, x, y - 34, 2.5, 6, '#fff6cf');
  }
}

/** Over a customer's head on a rainy night. */
export function drawUmbrella(ctx: Ctx, x: number, top: number, scale: number, seed: number): void {
  const color = [PINK, TEAL, AMBER, '#8f7bff'][seed % 4];
  ctx.save();
  ctx.translate(x, top);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#c3c9e4'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(78, 190); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-86, 14);
  ctx.bezierCurveTo(-70, -62, 78, -72, 106, 6);
  for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(82 - i * 48, -8 + i * 2, 58 - i * 48, 8 + i * 2);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = mix(color, INK, 0.3); ctx.lineWidth = 2;
  for (const e of [-38, 10, 58]) { ctx.beginPath(); ctx.moveTo(10, -53); ctx.quadraticCurveTo(e * 0.8, -40, e, 6); ctx.stroke(); }
  ctx.restore();
}
