import { item } from '../data/ingredients';
import { box, INK, mix, noise } from './draw';
import type { Ctx, Rect } from './draw';
import { drawBit } from './dog';

/** A flat steel tray spread with batter, coating or dusting, for rolling the dog in. */
export function drawPan(ctx: Ctx, r: Rect, id: string): void {
  const { color, category } = item(id);
  const wet = category === 'batter';
  ctx.save();
  box(ctx, { x: r.x + 5, y: r.y + 11, w: r.w, h: r.h }, 26, 'rgba(16,14,40,.4)');
  const rim = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
  rim.addColorStop(0, '#f4f6ff'); rim.addColorStop(0.5, '#c3cae4'); rim.addColorStop(1, '#e6eafa');
  box(ctx, r, 26, rim, INK, 3.5);
  const inner = { x: r.x + 11, y: r.y + 11, w: r.w - 22, h: r.h - 22 };
  const bed = wet ? color : mix(color, '#7a4a2a', 0.3);
  box(ctx, inner, 17, bed, INK, 3);
  ctx.beginPath(); ctx.roundRect(inner.x + 1.5, inner.y + 1.5, inner.w - 3, inner.h - 3, 16); ctx.clip();
  const spot = (i: number) => ({ x: inner.x + noise(i) * inner.w, y: inner.y + noise(i + 2) * inner.h });
  if (wet) {
    ctx.fillStyle = mix(color, '#ffffff', 0.22);
    for (let i = 0; i < 9; i++) {
      const p = spot(i * 5);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 46, 7, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    const count = category === 'dusting' ? 460 : 210;
    for (let i = 0; i < count; i++) {
      const p = spot(i * 7);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(noise(i * 7 + 4) * 6);
      drawBit(ctx, id, i * 19);
      ctx.restore();
    }
  }
  // The near wall of the tray shades the top edge.
  ctx.fillStyle = 'rgba(20,15,46,.2)';
  ctx.fillRect(inner.x, inner.y, inner.w, 7);
  ctx.restore();
}
