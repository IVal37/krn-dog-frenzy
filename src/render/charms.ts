import { form, rod, stamp } from './art';
import { INK } from './draw';
import type { Ctx } from './draw';
import { edge } from './people/brush';

type Shape = [path: string, color: string, line?: number];
const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

/** Each customer's gift on a 24 by 24 grid. A third value draws an outline of that width instead of filling. */
const CHARMS: Record<string, Shape[]> = {
  minji: [['M12 12L3 6v12zM12 12l9-6v12z', '#ff4f6e'], [ring(12, 12, 3), '#ffa3b4']],
  dae: [['M4 14v-2a8 8 0 0 1 16 0v2', '#2f6fdb', 3], ['M2 13h5v7H4a2 2 0 0 1-2-2zM17 13h5v5a2 2 0 0 1-2 2h-3z', '#8fc0ff']],
  lucia: [['M10.5 13h3l1 9h-5z', '#f3d9a4'], [ring(12, 8, 6.5), '#f2a03d'], ['M6 7.5h12v2.5H6z', '#d9324f']],
  jun: [[ring(12, 12, 9.5), '#ffffff'], ['M12 8l4 3-1.5 4.5h-5L8 11zM12 2.5l2.5 2-2.5 1.5-2.5-1.5zM21 10l-2.5-.5.5-3zM3 10l2.5-.5L5 6.5zM17 20l-2-2 2.5-1.5zM7 20l2-2-2.5-1.5z', INK]],
  bex: [['M1 9h22', '#e0457b', 2.5], ['M2 9h8.5v2.5a4.2 4.2 0 0 1-8.5 0zM13.5 9H22v2.5a4.2 4.2 0 0 1-8.5 0z', '#2b2b38'], ['M4 10.5h2l-1 2.5zM15.5 10.5h2l-1 2.5z', '#8f93a8']],
  omar: [['M17 9h2a3 3 0 0 1 0 6h-2', '#f1e4d0', 2.5], ['M4 7h14v8a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z', '#f1e4d0'], ['M5.5 7h11v2.5h-11z', '#6b3a1f']],
  winnie: [[ring(12, 12, 9.5), '#fff8ea'], ['M6 4.5c4 4 4 11 0 15M18 4.5c-4 4-4 11 0 15', '#d9324f', 1.8]],
  sooah: [['M12 21C3 14 2 9 5 6c2.5-2.5 6-1 7 2 1-3 4.5-4.5 7-2 3 3 2 8-7 15z', '#e2558f'], ['M6 9l3 3 3-3 3 3 3-3M8 14l2 2 2-2 2 2 2-2', '#ffd0e3', 1.5]],
  kofi: [[ring(12, 12, 10), '#1c1a26'], [ring(12, 12, 7), '#4b4860', 1], [ring(12, 12, 3.8), '#ff7a2f'], [ring(12, 12, 1), '#fff']],
  halmoni: [['M7 4h10v3c3 1.5 4 4 4 7 0 5-3 7.5-9 7.5S3 19 3 14c0-3 1-5.5 4-7z', '#8a4a32'], ['M6 2h12v3.5H6z', '#5c2c1e'], ['M5 12h14v5H5z', '#f0e2c8'], ['M9 16c0-2 1.5-3 3-3s3 1 3 3z', '#d9324f']],
  nari: [['M3 4h8a2 2 0 0 1 1 .5V20a3 3 0 0 0-2-1H3z', '#19b8a6'], ['M21 4h-8a2 2 0 0 0-1 .5V20a3 3 0 0 1 2-1h7z', '#0f8c7e'], ['M5 8h5M5 11h5M14 8h5M14 11h5', '#d6fffa', 1.4]],
  marisol: [['M8 6c3 0 6 2 7 6 .8 3.5 2.5 6 6 8-7 2-13-1-14.5-6C5.5 10.5 6 6 8 6z', '#e0261f'], ['M8 7c0-2 .5-3.5 2-5', '#3f9a4b', 2.5], ['M5 6.5h6V9H5z', '#3f9a4b']],
  viktor: [[ring(12, 7, 4.5), '#e8e4f0'], ['M9 11h6l1.5 7h-9zM6 18.5h12V22H6z', '#e8e4f0'], ['M8 11h8v2H8z', '#a9a5c0']],
  priya: [[[[12, 5], [18, 8.5], [18, 15.5], [12, 19], [6, 15.5], [6, 8.5]].map(([x, y]) => ring(x, y, 4.2)).join(''), '#f7971e'], [ring(12, 12, 5), '#ffc23a'], [ring(12, 12, 2), '#c05a10']],
  haneul: [[`${ring(8, 13, 5.5)}${ring(14.5, 10.5, 6.5)}${ring(19, 14.5, 4)}M7 13v5.5h13V13z`, '#d5e6ff']],
  gus: [['M2 12c3-6 11-7 15-1.5L22 6v12l-5-4.5C13 19 5 18 2 12z', '#5f9fd0'], ['M10 8v8', '#2f6b9c', 1.5], [ring(6.5, 11, 1.3), INK]],
  mei: [['M12 21L1.5 9A15 15 0 0 1 22.5 9z', '#ff8f7a'], ['M12 21L5 6.5M12 21V4M12 21l7-14.5', '#fff3c9', 1.3], ['M10.5 18h3v5h-3z', '#8a4a32']],
  harabeoji: [['M4 6h16l-2 6-5 8h-2l-5-8z', '#c9813f'], ['M4.8 8.5h14.4L18.5 11h-13z', '#d9324f'], ['M11 2h2v5h-2zM11.2 19h1.6v4h-1.6z', '#6b5a45']],
  sanna: [['M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 3 3-3M9 20.5l3-3 3 3', '#bfe6ff', 2.2]],
  tui: [['M12 1c5 5 5 17 0 22C7 18 7 6 12 1z', '#19b8d6'], ['M8.8 9h6.4v3H8.6zM8.7 13.5h6.6v2H8.9z', '#ffe9c2']],
  yeon: [['M12 1.5l8 8-8 9-8-9z', '#7b54c9'], ['M12 1.5l8 8h-8zM12 18.5l-8-9h8z', '#ffcf3f'], ['M12 18.5c3 1-2 3 1 4.5', '#ff4f9a', 1.8]],
  dash: [['M14 1L4 13.5h6.5L8 23l12-13.5h-7z', '#ffd23f']],
  farah: [['M2 7h5l2-3h6l2 3h5v13H2z', '#4a5168'], [ring(12, 13, 5), '#dff8ff'], [ring(12, 13, 3), '#1f8fb3'], [ring(19, 9.5, 1), '#ff4f6e']],
  bomi: [['M12 12v11M12 20c-3 0-5-1.5-6-4 3 0 5 1 6 4z', '#3f9a4b', 2], ['M5.5 3l3.5 3 3-5 3 5 3.5-3C20 9 17 13.5 12 13.5S4 9 5.5 3z', '#ff7fb0']],
  elliot: [['M4 16L16 4l4 4L8 20z', '#ffd36b'], ['M4 16l4 4-6 2z', '#f3d9a4'], ['M2 22l1-3 2 2z', INK], ['M16 4l2-2a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3l-2 2z', '#ff8fbc']],
  goh: [['M10 1h4v4h-4z', '#c99a3a'], [ring(12, 14, 9), '#ffcf5c'], [ring(12, 14, 6.8), '#fff8ea'], ['M12 10v4.3l3 1.7', INK, 1.7]],
  luna: [['M13.5 10.5l3 3L6 22l-3.500-.5L2 18z', '#6a35d8'], [ring(16.5, 7.5, 6), '#ff5fae'], ['M16.500 3.500l1.200 2.700 2.900.3-2.200 1.900.7 2.900-2.600-1.500-2.600 1.500.7-2.900-2.200-1.900 2.900-.3z', '#ffe27a']],
  bok: [['M20 2L10.500 12.500', '#ffcf4a', 2.8], ['M2 12.500h13c0 5.500-2.500 9-6.500 9S2 18 2 12.500z', '#ffcf4a'], ['M3.500 12.500h10v1.800h-10z', '#d8402c']],
  pyo: [['M4 21C3 12 8 3 20 2c1 10-5 17-14 17z', '#e8402f'], ['M12 9c3-3 5-5 8-7 .5 6-2 10.500-6 13.500z', '#2bb673'], ['M3 22.500C6 15 11 9 17 5', '#ffd23f', 1.6]],
  titan: [['M1 8h22v8H1z', '#4a3548'], ['M12 3.500c5 0 7 4 7 8.500s-2 8.500-7 8.500S5 16.500 5 12s2-8.500 7-8.500z', '#ffcf4a'], ['M12 7l1.600 3.300 3.600.4-2.700 2.400.8 3.600-3.300-1.900-3.300 1.900.8-3.600-2.700-2.400 3.600-.4z', '#a3203f']],
  ruby: [['M6 4h12l5 6-11 12L1 10z', '#e01e4b'], ['M6 4l3 6 3-6 3 6 3-6M1 10h22M9 10l3 12 3-12', '#ff9fb4', 1.1]],
};

function paint(ctx: Ctx, shapes: Shape[]): void {
  ctx.scale(2, 2); ctx.translate(-12, -12);
  ctx.lineCap = ctx.lineJoin = 'round';
  // One dark outline round the whole thing, tinted by its main colour.
  ctx.strokeStyle = edge(shapes[0][1]);
  for (const [d, , line] of shapes) { ctx.lineWidth = (line ?? 0) + 2.2; ctx.stroke(new Path2D(d)); }
  for (const [d, color, line] of shapes) {
    if (line) rod(ctx, d, color, line);
    else form(ctx, d, color, { line: 0, unit: 0.13, shade: color === INK || d.lastIndexOf('M') > 60 ? 0 : 1 });
  }
}
export const drawCharm = (ctx: Ctx, id: string, x: number, y: number, size: number): void => stamp(ctx, `charm:${id}`, x, y, size / 48, (c) => paint(c, CHARMS[id]));

/** Where charms hang: four either side of the sign. */
export function drawCharms(ctx: Ctx, ids: string[], y: number): void {
  ids.forEach((id, i) => {
    const x = i % 2 ? 745 + Math.floor(i / 2) * 46 : 268 - Math.floor(i / 2) * 46;
    const drop = 26 + (i % 3) * 9;
    ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + drop); ctx.stroke();
    drawCharm(ctx, id, x, y + drop + 15, 34);
  });
}
