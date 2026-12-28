import type { StoryId } from '../data/stories';
import { at, form, oval, rod, rr, shine, stamp } from './art';
import { AMBER, CREAM, DISPLAY, INK, text } from './draw';
import type { Ctx } from './draw';
import { drawHat } from './room';

const PAINT: Record<StoryId, (ctx: Ctx) => void> = {
  // A box with holes in it, tied up, and an ear on the label where a name should be.
  parcel(ctx) {
    form(ctx, 'M-21-8L-15-18H15L21-8z', '#e0b077', { warm: true });
    form(ctx, rr(-21, -9, 42, 29, 2.5), '#c98d4f', { warm: true });
    form(ctx, 'M-4-18H4L5-8V20H-5V-8z', '#2fc9bd', { line: 1.3 });
    form(ctx, rr(-18, -3, 24, 17, 2), CREAM, { line: 1.4, shade: 0.5 });
    rod(ctx, 'M-9 10C-6 11-6 8-4 6C-1 3-1-1-6-1C-11-1-12 3-11 5M-8 5C-8 2-4 2-5 5', '#c22a6b', 1.7);
    for (const x of [11, 16]) form(ctx, oval(x, 13, 1.6), '#5a3417', { line: 0, shade: 0 });
  },
  // Folded once, with a coffee ring and somebody's drawing.
  napkin(ctx) {
    at(ctx, 0, 0, 1, -0.08, () => {
      form(ctx, 'M-22-15L-14-17L-6-15L2-17L10-15L22-17L21-6L23 4L21 17L12 15L4 17L-5 15L-13 17L-22 15L-21 5L-23-5z', '#fbf6ea', { shade: 0.6 });
      rod(ctx, 'M0-15V15', '#d9cfbd', 1.2);
      rod(ctx, 'M8 8a7 7 0 1 0 6-9', 'rgba(150,98,48,.45)', 2);
      at(ctx, -3, 0, 1, -0.3, () => { rod(ctx, 'M9 0H18', '#8a5a2b', 2.4); form(ctx, rr(-13, -5.5, 23, 11, 5.5), '#e2a24d', { line: 1.6, warm: true }); rod(ctx, 'M-9-2L-6 3L-3-3L0 3L3-3L6 3', '#e0b020', 2); });
    });
  },
  // The envelope that started it all, sealed with a green hat.
  shop(ctx) {
    form(ctx, rr(-24, -15, 48, 32, 2.5), '#e9d9b4', { warm: true });
    form(ctx, 'M-24-14L0 6L24-14z', '#f6ead0', { line: 1.6 });
    form(ctx, oval(0, 4, 8.5), '#b8385a', { line: 1.4 }); drawHat(ctx, 0, 5.4, 0.2);
  },
  bribe(ctx) {
    form(ctx, rr(-23, -15, 46, 32, 3), '#b3173f');
    form(ctx, 'M-23-14L0 5L23-14z', '#d62a55', { line: 1.6 });
    form(ctx, oval(0, 4, 8.5), AMBER, { line: 1.5 }); text(ctx, 'R', 0, 5, 11, '#7c1130', { font: DISPLAY, weight: 400 });
    for (const [x, r] of [[-7, -0.14], [6, 0.1]]) at(ctx, x, -17, 1, r, () => { form(ctx, rr(-8, -7, 16, 9, 1), '#5fbf7a', { line: 1.3 }); text(ctx, '$', 0, -2, 7, '#1d5a35', { weight: 700 }); });
    shine(ctx, 'M-19 12H-9', 1.8, 0.4);
  },
};

/** Something that was left on the counter, about 90 across at full size. */
export const drawKeepsake = (ctx: Ctx, id: StoryId, x: number, y: number, scale = 1): void => stamp(ctx, `keepsake:${id}`, x, y, scale * 1.9, PAINT[id]);

/** A quaver, floating up off the parcel. */
export function drawNote(ctx: Ctx, x: number, y: number, alpha: number, color: string): void {
  ctx.save();
  ctx.globalAlpha *= alpha;
  at(ctx, x, y, 1, 0, () => { rod(ctx, 'M4 6V-9Q9-8 10-2', color, 3, INK); form(ctx, oval(0, 7, 5, 3.8, -0.3), color, { line: 1.5 }); });
  ctx.restore();
}
