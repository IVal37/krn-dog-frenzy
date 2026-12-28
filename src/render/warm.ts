import { DRINK_PARTS } from '../data/drinks';
import { INGREDIENTS } from '../data/ingredients';
import { unlockedIn } from '../data/unlocks';
import { FILL_HL, HL, paintFilling } from './dog';
import type { Ctx } from './draw';
import { drawPlate, drawTray } from './drops';
import { drawPile, iconUrl } from './food';
import { drawBoard, drawPan } from './pan';
import { drawOnTable } from './table';

let turn = 0;

/** Paints the stall's pictures, and any `more`, in spare moments, so that no station has to stop and paint them the first time it is opened. */
export function warm(rank: number, scale: number, more: (ctx: Ctx) => (() => void)[] = () => []): void {
  const ctx: Ctx = document.createElement('canvas').getContext('2d')!;
  ctx.canvas.width = ctx.canvas.height = 8;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const jobs: (() => void)[] = [];
  for (const { category } of INGREDIENTS.filter((x, i, all) => all.findIndex((y) => y.category === x.category) === i)) for (const id of unlockedIn(rank, category)) {
    if (category === 'filling') jobs.push(() => paintFilling(ctx, id, -FILL_HL, FILL_HL), () => paintFilling(ctx, id, -92, 92), () => drawPile(ctx, id, 0, 0, false), () => drawPile(ctx, id, 0, 0, true));
    else if (id !== 'plain') jobs.push(() => drawOnTable(ctx, id, { x: 0, y: 0, w: 95, h: 122 }, false, false));
    jobs.push(() => iconUrl(id));
  }
  jobs.push(() => drawBoard(ctx, { x: 0, y: 0, w: HL * 2 + 92, h: 184 }));
  for (const id of [...DRINK_PARTS.map((p) => p.id), 'ice', 'no_ice']) jobs.push(() => iconUrl(id));
  jobs.push(() => drawPlate(ctx, 0, 0), () => drawTray(ctx, { x: 0, y: 0, w: 198, h: 68 }), ...more(ctx));
  // Trays last, as they take longest and are needed latest.
  for (const c of ['batter', 'coating', 'dusting'] as const) for (const id of unlockedIn(rank, c)) if (id !== 'plain') jobs.push(() => drawPan(ctx, { x: 0, y: 0, w: HL * 2 + 104, h: 192 }, id));
  idly(jobs);
}

/** Works through a list whenever nothing else is going on. A new list takes the place of the last one. */
export function idly(jobs: (() => void)[]): void {
  const mine = ++turn;
  const next = () => {
    if (mine !== turn) return;
    // One or two at a time, so nothing on screen stutters.
    const until = performance.now() + 6;
    do jobs.shift()?.(); while (jobs.length && performance.now() < until);
    if (jobs.length) soon();
  };
  const soon = () => { if ('requestIdleCallback' in window) requestIdleCallback(next, { timeout: 250 }); else setTimeout(next, 30); };
  soon();
}
