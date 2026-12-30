import { USUAL } from '../data/stories';
import { drawNapkin, drawScrap } from '../stations/napkin';
import { h } from './h';

const SIZE = { w: 223, h: 400 };
let url = '';
const scraps = new Map<string, string>();
/** The paper that it is on, for behind a ticket about `w` by `h`. */
export function scrap(w: number, h: number): string {
  const key = `${w}x${h}`;
  if (!scraps.has(key)) {
    const canvas = document.createElement('canvas'); canvas.width = w * 3; canvas.height = h * 3;
    const ctx = canvas.getContext('2d')!; ctx.scale(3, 3); drawScrap(ctx, w, h);
    scraps.set(key, `background-image:url(${canvas.toDataURL()})`);
  }
  return scraps.get(key)!;
}
/** The napkin, in place of a ticket. An image rather than a canvas, so that it is still there on a copy of the ticket. */
export function napkinPicture(): HTMLImageElement {
  if (!url) {
    const canvas = h('canvas', { width: SIZE.w * 3, height: SIZE.h * 3 });
    const ctx = canvas.getContext('2d')!;
    ctx.scale(3, 3);
    drawNapkin(ctx, USUAL, SIZE.w, SIZE.h, false, 'scrap');
    url = canvas.toDataURL();
  }
  return h('img', { src: url, width: SIZE.w, height: SIZE.h, alt: 'A drawing of a dog and what goes on it', draggable: 'false' });
}
