import { at, form, oval, rod, rr } from '../render/art';
import { clamp } from '../render/draw';
import type { Ctx } from '../render/draw';
import { drawHat } from '../render/room';
import { drawKeys } from './keys';

const out = (k: number): number => 1 - (1 - clamp(k, 0, 1)) ** 3;

/** The envelope that started it all. The note slides out, and the keys come after it. `k` goes from 0 to 1. */
export function openEnvelope(ctx: Ctx, k: number, t: number): void {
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
}
