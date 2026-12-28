import { at, form, oval } from '../render/art';
import { INK } from '../render/draw';
import type { Ctx } from '../render/draw';

/** A bunch of keys on a ring, about 30 across, hanging from 0, 0. */
export function drawKeys(ctx: Ctx, swing: number): void {
  for (const [a, c, l] of [[0.42, '#b9c0d8', 20], [-0.36, '#c98a3c', 17], [0.04, '#f0c050', 23]] as const) at(ctx, 0, 6, 1, a + swing, () => {
    form(ctx, `M-1.7 3H1.7V${l}H-1.7z`, c, { line: 1.1 }); form(ctx, `M1.7 ${l - 7}h4.4v2.6h-4.4zM1.7 ${l - 2.8}h5.4v2.8h-5.4z`, c, { line: 0.9 });
    const eye = oval(0, 1, 5); eye.addPath(oval(0, 0, 1.9)); form(ctx, eye, c, { line: 1.1 });
  });
  ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, 0, 6.6, 0, 7); ctx.stroke(); ctx.strokeStyle = '#dfe4f6'; ctx.lineWidth = 1.8; ctx.stroke();
}
