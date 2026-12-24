import { isExtra } from '../data/extras';
import { INGREDIENTS, item } from '../data/ingredients';
import { paintExtra } from './extras';
import { at, form, oval, rod, rr, shine, stamp } from './art';
import { drawBit, FILL_HL, paintFilling } from './dog';
import { mix, noise } from './draw';
import type { Ctx } from './draw';
import { crust, edge } from './people/brush';

const STEEL = '#c3c9e4';
const LEAF = '#4fa84a';
/** For pale food, and for small pieces of it. */
const WARM = { warm: true };
const BIT = { warm: true, unit: 0.13, line: 1.4 };
const dark = (c: string, k = 0.35) => mix(c, '#5b2a10', k);

/** Lays pieces in a heap, the ones at the back first. */
const HEAP = [[-4, -7], [6, -8], [-11, 1], [1, 0], [12, 1], [-17, 10], [-6, 9], [6, 9], [17, 10], [-11, 16], [0, 17], [11, 16]] as const;
const heap = (ctx: Ctx, draw: (i: number) => void, scale = 1): void => HEAP.forEach(([x, y], i) => at(ctx, x, y, scale, (noise(i * 5 + 2) - 0.5) * 2, () => draw(i)));

/** A mound of powder or crumbs. */
function mound(ctx: Ctx, id: string, color: string, count: number, size: number, y = 0): void {
  ctx.save(); ctx.translate(0, y);
  form(ctx, 'M-22 14C-21 7-14 5-10-1C-6-9 5-10 10-2C14 5 21 7 22 14C15 20-15 20-22 14z', mix(color, '#8a4a20', 0.1), { warm: id !== 'sugar', inside: () => {
    for (let i = 0; i < count; i++) {
      const down = noise(i * 3 + 1);
      at(ctx, (noise(i * 3 + 2) - 0.5) * (16 + down * 30), -8 + down * 26, size, noise(i + 40) * 3, () => drawBit(ctx, id, i * 17));
    }
  } });
  ctx.restore();
}

const chilli = (ctx: Ctx, color = '#e0322b'): void => {
  form(ctx, 'M-7-3C-4-8 3-6 5-1C6 3 9 6 13 7C6 11-6 9-8 2C-9 0-8-2-7-3z', color);
  rod(ctx, 'M-6-4Q-8-8-5-10', LEAF, 2.4, edge(LEAF));
};

/** What is on the label of each bottle. */
const LABELS: Record<string, [cap: string, draw: (ctx: Ctx) => void]> = {
  ketchup: ['#fff3dc', (ctx) => { form(ctx, oval(0, 1, 7, 6), '#e0322b'); form(ctx, 'M0-3L-5-6L-2-6L0-9L2-6L5-6z', LEAF, { line: 1 }); }],
  mustard: ['#c8372d', (ctx) => { for (let i = 0; i < 5; i++) at(ctx, 0, 0, 1, i * 1.257, () => form(ctx, oval(0, -4.6, 2.8, 3.6), '#ffd23f', { line: 1.2, unit: 0.1 })); form(ctx, oval(0, 0, 2.6), '#a8641c', { line: 1 }); }],
  spicy_mayo: ['#d92b2b', (ctx) => at(ctx, -1, 0, 0.72, -0.5, () => chilli(ctx))],
  gochujang: ['#ffc24b', (ctx) => { for (const [x, t] of [[-3, 0.9], [3, 0.5]]) at(ctx, x, 0, 0.6, t, () => chilli(ctx, '#b8201c')); }],
  honey_butter: ['#a8641c', (ctx) => { form(ctx, 'M0-8C4-2 6 1 6 3.5A6 5 0 0 1-6 3.5C-6 1-4-2 0-8z', '#f5a41f'); shine(ctx, 'M-2.5 1V4', 1.6); }],
  sweet_chili: ['#3f9a4b', (ctx) => { for (const [x, y] of [[-3.5, -2], [3.5, 0], [-1, 5]]) { form(ctx, oval(x, y, 3.6), '#e0322b', { line: 1.2, unit: 0.12 }); form(ctx, oval(x, y, 1.5), '#ffd9a0', { line: 0 }); } }],
  garlic_mayo: ['#7fa85a', (ctx) => { form(ctx, 'M0-9C1-5 7-3 7 2C7 7-7 7-7 2C-7-3-1-5 0-9z', '#fffaf0', { shade: 0.4 }); rod(ctx, 'M0-4V5M-3-1Q-4 2-3 5M3-1Q4 2 3 5', '#b9a5c0', 0.9); }],
};

/** A squeeze bottle: see-through plastic with the sauce showing, a ribbed cap and a paper label. Its nozzle ends at 0, -26. */
function bottle(ctx: Ctx, id: string): void {
  const { color } = item(id);
  const [cap, label] = LABELS[id];
  const deep = edge(cap);
  form(ctx, 'M-1.7-25Q0-27 1.7-25L4.8-12H-4.8z', cap, { line: 1.5, unit: 0.16 });
  shine(ctx, 'M-1.2-22L-2.5-15', 1.1, 0.7);
  form(ctx, 'M-6.5-8C-11-7-12-4-12 0V19.5Q-12 25-7 25H7Q12 25 12 19.5V0C12-4 11-7 6.5-8z', mix(color, '#ffffff', 0.5), { unit: 0.32, inside: () => {
    ctx.fillStyle = color; ctx.fill(new Path2D('M-14-3.4Q-6-5.4 0-3.8T14-4.2V28H-14z'));
    rod(ctx, 'M-12-3.4Q-6-5.4 0-3.8T12-4.2', mix(color, '#ffffff', 0.35), 1.1);
    rod(ctx, 'M-12 21.6Q0 24 12 21.6', dark(color, 0.3), 1);
    // The label wraps round, so its edges curve with the bottle.
    ctx.fillStyle = '#fff8ea'; ctx.fill(new Path2D('M-13 1.5Q0 4.5 13 1.5V17.5Q0 20.5-13 17.5z'));
    rod(ctx, 'M-13 2.6Q0 5.6 13 2.6M-13 16.4Q0 19.4 13 16.4', mix(cap, '#5b2a10', 0.12), 1.6);
    at(ctx, 0, 11, 0.62, 0, () => label(ctx));
  } });
  form(ctx, rr(-8, -13.5, 16, 6.5, 1.8), cap, { line: 1.5, unit: 0.16 });
  rod(ctx, 'M-4.8-12V-8.6M-1.6-12V-8.6M1.6-12V-8.6M4.8-12V-8.6', mix(cap, deep, 0.4), 0.9);
  shine(ctx, 'M-8.6-2.5Q-9.2 4-8.8 18', 2, 0.7);
  shine(ctx, 'M9.4 1V13', 0.9, 0.45);
}

/** How bottles and shakers stand on the shelf: their size there, and how far down their base is. */
export const SHELF = { sauce: { scale: 1.36, base: 25 }, topping: { scale: 1.2, base: 23 } };

const BOWL = '#6fcfc4';
/** A mixing bowl of batter with a whisk in it. */
function bowl(ctx: Ctx, color: string): void {
  const warm = color === item('classic').color;
  const deep = dark(color, 0.3);
  form(ctx, oval(0, 0, 23, 9), mix(BOWL, '#ffffff', 0.4));
  form(ctx, oval(0, 1, 19.5, 6.8), color, { line: 1.2, warm });
  rod(ctx, 'M-14 1Q-11 5-3 5.5M11 4Q15 3 15.5 1', deep, 1.5);
  at(ctx, 3, 1, 1, 0.5, () => {
    for (const d of ['M0-13C-9-9-8-2-4 1M0-13C9-9 8-2 4 1', 'M0-13C-4-8-4-3-2 1M0-13C4-8 4-3 2 1']) rod(ctx, d, '#dfe4f6', 1.3, edge(STEEL));
    form(ctx, rr(-2.7, -27, 5.4, 15, 2.6), '#e8705f', { line: 1.5 });
  });
  // Batter clings to the wires where they go in.
  form(ctx, 'M-4 0C-3-5 1-4 3-6C6-8 10-5 10-2C11 2-3 4-4 0z', color, { line: 0, warm });
  rod(ctx, 'M-4 0C-3-5 1-4 3-6C6-8 10-5 10-2', deep, 1.3);
  form(ctx, 'M-23 0C-22 12-14 21-8 21H8C14 21 22 12 23 0C18 11-18 11-23 0z', BOWL);
  form(ctx, 'M-17 4.5C-13 7.5-9 8.3-5 8.6C-6 11-7 11.5-7 14C-7 17-11 17-11 14C-11 11-15 9-17 4.5z', color, { line: 1.4, warm });
  shine(ctx, 'M12 14Q16 11 17.5 7.5', 2, 0.7);
}

/** A wedge of cheese. */
function wedge(ctx: Ctx, c: string): void {
  form(ctx, 'M-22 5L10-16Q21-14 22 1z', mix(c, '#ffffff', 0.35));
  form(ctx, 'M-22 5L22 1V14L-22 18z', c, { inside: () => { for (const [x, y, r] of [[-10, 12, 3.4], [4, 8, 2.6], [14, 11, 3.8]]) { form(ctx, oval(x, y, r, r * 0.9), dark(c, 0.25), { line: 1.1 }); } } });
  form(ctx, oval(8, -6, 4, 2.4, -0.3), c, { line: 1.1 });
}

const seedShape = 'M0-5C4-3 4 3 0 5C-4 3-4-3 0-5z';

const FOOD: Record<string, (ctx: Ctx, color: string) => void> = {
  classic: bowl,
  squid_ink: bowl,
  sweet_potato: bowl,
  plain(ctx, c) {
    ctx.rotate(-0.35);
    form(ctx, rr(10, -2.5, 15, 5, 2.5), '#e9c98c', WARM);
    form(ctx, rr(-23, -9.5, 38, 19, 9.5), c, WARM);
    shine(ctx, 'M-14-4H3', 2.6);
  },
  panko(ctx, c) {
    mound(ctx, 'panko', c, 60, 0.75);
    [[-15, 5], [-6, -4], [4, -7], [12, 3], [-9, 12], [3, 6], [15, 13]].forEach(([x, y], i) => at(ctx, x, y, 0.95, i, () => form(ctx, 'M-4-2L0-5L5-3L4 3L-2 4L-5 1z', mix(c, i % 2 ? '#d99a45' : '#ffffff', 0.25), BIT)));
  },
  potato(ctx, c) {
    [[-2, -9], [-12, 3], [9, 2], [-3, 13]].forEach(([x, y], i) => at(ctx, x, y, 1.05, (i % 2 ? 0.22 : -0.18), () => {
      form(ctx, 'M-9-3L0-8L9-3L0 2z', mix(c, '#ffffff', 0.4), BIT);
      form(ctx, 'M-9-3L0 2V11L-9 6z', c, BIT);
      form(ctx, 'M9-3L0 2V11L9 6z', dark(c, 0.22), BIT);
    }));
  },
  ramen(ctx, c) {
    ctx.rotate(-0.12);
    form(ctx, rr(-21, -15, 42, 31, 8), dark(c, 0.28), { inside: () => {
      for (let y = -13; y < 17; y += 5.2) { const d = `M-24 ${y}q4-5 8 0t8 0t8 0t8 0t8 0t8 0`; rod(ctx, d, dark(c, 0.62), 4.6); rod(ctx, d, mix(c, '#ffffff', 0.18), 3); }
    } });
    rod(ctx, 'M17 12q4-4 6 0t5-1', mix(c, '#ffffff', 0.18), 2.6, dark(c, 0.62));
  },
  cornflakes: (ctx, c) => heap(ctx, (i) => {
    form(ctx, 'M-8-1C-8-7-2-7 1-5C5-8 9-4 8 0C9 4 4 7 0 5C-4 8-8 4-8-1z', mix(c, i % 3 ? '#ffd98a' : '#c46a1c', 0.35), { ...BIT, unit: 0.2 });
    rod(ctx, 'M-4 1Q0-3 4 0', dark(c, 0.4), 1.1);
  }),
  crispy_rice: (ctx, c) => heap(ctx, (i) => {
    form(ctx, 'M-8 0C-7-5 6-6 8-1C8 4-7 5-8 0z', mix(c, '#eebd72', i % 3 ? 0.05 : 0.4), BIT);
    rod(ctx, 'M-4 0H4', '#cfa566', 1);
  }, 0.92),
  sugar(ctx, c) {
    mound(ctx, 'sugar', '#eef0fb', 70, 1.1, 1);
    for (const [x, y, t] of [[-8, -6, -0.25], [8, -3, 0.3]]) at(ctx, x, y, 1, t, () => {
      form(ctx, 'M-7-4L0-8L7-4L0 0z', c, { line: 1.4, unit: 0.1 }); form(ctx, 'M-7-4L0 0V8L-7 4z', '#e6e9f8', { line: 1.4, unit: 0.1 }); form(ctx, 'M7-4L0 0V8L7 4z', '#c9cfe8', { line: 1.4, unit: 0.1 });
    });
  },
  cinnamon(ctx, c) {
    for (const [x, t] of [[-2, -0.5], [5, 0.35]]) at(ctx, x, -6, 1, t, () => {
      form(ctx, rr(-4.5, -16, 9, 30, 3), '#9a5528', { inside: () => rod(ctx, 'M1-15V15', '#6b3416', 1.6) });
      rod(ctx, 'M-2.5-14.5Q0-12 2.5-14.5', '#5b2a10', 1.4);
    });
    mound(ctx, 'cinnamon', c, 80, 0.95, 2);
  },
  cheese_powder(ctx, c) {
    at(ctx, 1, -7, 0.72, -0.1, () => wedge(ctx, '#ffc93f'));
    mound(ctx, 'cheese_powder', c, 80, 0.95, 3);
  },
  injeolmi(ctx, c) {
    for (const [x, y, t] of [[-8, -5, -0.15], [8, -4, 0.18]]) at(ctx, x, y, 1, t, () => {
      form(ctx, rr(-9, -8, 18, 16, 5), mix(c, '#fff3dc', 0.5), { warm: true, unit: 0.2 }); for (let i = 0; i < 9; i++) form(ctx, oval(-6 + noise(i) * 12, -5 + noise(i + 20) * 9, 0.9), dark(c), { line: 0 });
    });
    mound(ctx, 'injeolmi', c, 80, 0.95, 3);
  },
  parmesan(ctx, c) {
    at(ctx, 0, -6, 0.8, 0, () => { form(ctx, 'M-20 6L12-14Q21-10 21 2V9L-20 15z', '#ffe08a', WARM); form(ctx, 'M12-14Q21-10 21 2V9L15 9.5V0Q14-9 12-14z', '#c98a35', WARM); });
    HEAP.slice(5).forEach(([x, y], i) => at(ctx, x, y + 1, 1, noise(i * 7) * 3, () => rod(ctx, 'M-6 0Q0-3 6 0', mix(c, '#ffffff', 0.3), 3, crust(c))));
  },
  seaweed(ctx, c) {
    at(ctx, -1, -4, 1, -0.2, () => form(ctx, rr(-15, -15, 30, 26, 2), c, { inside: () => rod(ctx, 'M-10-16V12M-4-16V12M2-16V12M8-16V12', '#2f7a50', 1.4) }));
    [[-14, 12], [-3, 15], [9, 12], [17, 6], [3, 8]].forEach(([x, y], i) => at(ctx, x, y, 1, i * 0.9, () => form(ctx, rr(-6, -3, 12, 6, 1), i % 2 ? '#2f7a50' : c, { line: 1.3 })));
  },
  green_onion(ctx, c) {
    at(ctx, 3, -6, 1, 0.75, () => { form(ctx, 'M-4 16V-6L-9-16L-2-9L1-18L3-8L9-14L4-4V16z', c); form(ctx, rr(-4, 8, 8, 10, 3), '#f4fbe6', { line: 1.4 }); });
    [[-13, 3], [-8, 13], [4, 14], [14, 12]].forEach(([x, y], i) => { form(ctx, oval(x, y, 6, 5, i), c, { line: 1.5, unit: 0.15 }); form(ctx, oval(x, y, 2.8, 2.2, i), '#eaf8d0', { line: 1.1, unit: 0.05 }); });
  },
  hot_chips: (ctx, c) => {
    [[-10, -4, -0.7], [2, -8, 0.2], [11, -2, 0.9], [-12, 9, 0.3], [3, 5, -0.5], [12, 12, 0.1], [-2, 16, 0.4]].forEach(([x, y, t], i) => at(ctx, x, y, 1, t, () => {
      form(ctx, 'M-12 0C-9-6-3-1 1-4C6-7 12-3 12 1C10 5 5 2 1 4C-4 6-11 5-12 0z', mix(c, i % 2 ? '#ff8a2f' : '#a8101a', 0.25), { line: 1.4, unit: 0.18 });
      for (let k = 0; k < 4; k++) form(ctx, oval(-7 + k * 5, -1 + noise(i * 4 + k) * 3, 0.9), '#7d0c14', { line: 0 });
    }));
  },
  sesame: (ctx, c) => heap(ctx, (i) => form(ctx, seedShape, i % 4 === 1 ? '#4a4154' : mix(c, '#e3b866', noise(i) * 0.4), { ...BIT, warm: i % 4 !== 1 }), 1.25),
};
for (const id of Object.keys(LABELS)) FOOD[id] = (ctx) => bottle(ctx, id);
// A filling is a shorter cut of the very piece that goes on the skewer.
for (const { id, category } of INGREDIENTS) if (category === 'filling') FOOD[id] = (ctx) => { ctx.scale(0.36, 0.36); paintFilling(ctx, id, -62, 62); };

/** Size of the pieces in a pile, next to one on the skewer. */
export const IN_PILE = 0.44;
/** From the bottom up. The last is the one that gets picked. */
const PILE = [[0, -13, 0.03], [-27, 10, -0.05], [28, 11, 0.06], [-13, -3, 0.07], [16, -10, -0.09], [2, 2, -0.03]] as const;
/** A pile of one filling, with the top piece gone when `taken`. */
export const drawPile = (ctx: Ctx, id: string, x: number, y: number, taken: boolean): void => stamp(ctx, `pile:${id}:${taken}`, x, y, 1, (c) => {
  form(c, oval(0, 23, 62, 6), 'rgba(80,50,60,.22)', { line: 0 });
  for (const [px, py, turn] of taken ? PILE.slice(0, -1) : PILE) at(c, px, py, IN_PILE, turn, () => paintFilling(c, id, -FILL_HL, FILL_HL));
}, 72);

/** The bare painting, for use inside another picture. */
export const paintFood = (ctx: Ctx, id: string): void => {
  if (isExtra(id)) { paintExtra(ctx, id); return; }
  ctx.save(); FOOD[id](ctx, item(id).color); ctx.restore();
};

/** Picture of an ingredient, drink or side, used in bins and on tickets. Fits a 48px square at scale 1. */
export const drawIcon = (ctx: Ctx, id: string, x: number, y: number, scale = 1): void => stamp(ctx, id, x, y, scale, (c) => paintFood(c, id));

/** A glass shaker with a steel lid, full of one topping. The lid is up. */
export function paintShaker(ctx: Ctx, id: string): void {
  const { color } = item(id);
  form(ctx, 'M-13-10H13L15 17Q15 23 9 23H-9Q-15 23-15 17z', mix(color, '#dfe8ff', 0.25), { inside: () => {
    for (let i = 0; i < 46; i++) at(ctx, -14 + noise(i * 3) * 28, -6 + noise(i * 3 + 1) * 28, 0.62, noise(i) * 3, () => drawBit(ctx, id, i * 17));
  } });
  shine(ctx, 'M-10-4L-11 14', 2.6, 0.6);
  form(ctx, 'M-14-10V-15Q-13-22 0-22Q13-22 14-15V-10z', STEEL);
  for (const x of [-6, 0, 6]) form(ctx, oval(x, -17, 1.5, 1.1), '#3a3f63', { line: 0 });
  shine(ctx, 'M-10-13H-3', 1.6, 0.9);
}
/** A topping's shaker, upright on the shelf or tipped over in the hand. */
export const drawShaker = (ctx: Ctx, id: string, x: number, y: number, scale = 1): void => stamp(ctx, `shaker:${id}`, x, y, scale, (c) => paintShaker(c, id));

const iconCache = new Map<string, string>();
/** The same picture as an image URL, for the HTML tickets. */
export function iconUrl(id: string): string {
  let url = iconCache.get(id);
  if (!url) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 104;
    const ctx = canvas.getContext('2d')!;
    ctx.scale(2, 2);
    drawIcon(ctx, id, 26, 26);
    url = canvas.toDataURL();
    iconCache.set(id, url);
  }
  return url;
}
