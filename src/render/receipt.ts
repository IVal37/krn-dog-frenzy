import { AMBER, box, INK, text } from './draw';
import type { Ctx } from './draw';

/** Good, fair or poor, the way every score is coloured. */
export type Verdict = 'good' | 'fair' | 'poor';
export const verdict = (score: number): Verdict => (score >= 80 ? 'good' : score >= 50 ? 'fair' : 'poor');
const COLORS: Record<Verdict, string> = { good: '#17a35b', fair: '#e8890c', poor: '#d3326f' };

/** A slip of paper with the order number and a face for how it went. */
export function drawReceipt(ctx: Ctx, x: number, y: number, id: number, score: number, { scale = 1, tilt = 0, glow = 0 } = {}): void {
  const how = verdict(score);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(scale, scale);
  const paper = () => {
    ctx.beginPath();
    ctx.moveTo(-26, -39); ctx.lineTo(26, -39); ctx.lineTo(26, 33);
    for (let i = 0; i < 6; i++) ctx.lineTo(26 - (i + 0.5) * (52 / 6), i % 2 ? 33 : 40);
    ctx.lineTo(-26, 33); ctx.closePath();
  };
  ctx.save(); ctx.translate(4, 6); paper(); ctx.fillStyle = 'rgba(40,12,20,.35)'; ctx.fill(); ctx.restore();
  paper();
  ctx.lineJoin = 'round';
  if (glow > 0) { ctx.save(); ctx.globalAlpha = glow; ctx.strokeStyle = AMBER; ctx.lineWidth = 11; ctx.stroke(); ctx.restore(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  text(ctx, `#${id}`, 0, -25, 18, INK, { weight: 700 });
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fillStyle = COLORS[how]; ctx.fill();
  ctx.fillStyle = '#ffffff';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 5, -3, 2.1, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath();
  if (how === 'good') ctx.arc(0, 2, 6, 0.15, Math.PI - 0.15);
  else if (how === 'fair') { ctx.moveTo(-5, 6); ctx.lineTo(5, 6); }
  else ctx.arc(0, 10, 6, Math.PI * 1.2, Math.PI * 1.8);
  ctx.stroke();
  box(ctx, { x: -17, y: 20, w: 34 , h: 3.5 }, 1.5, '#c9c2d8');
  box(ctx, { x: -17, y: 27, w: 22, h: 3.5 }, 1.5, '#c9c2d8');
  ctx.restore();
}
