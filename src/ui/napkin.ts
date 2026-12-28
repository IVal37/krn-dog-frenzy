import { USUAL } from '../data/stories';
import { drawNapkin } from '../stations/napkin';
import { h } from './h';

const SIZE = { w: 223, h: 400 };
let url = '';
/** The napkin, in place of a ticket. An image rather than a canvas, so that it is still there on a copy of the ticket. */
export function napkinPicture(): HTMLImageElement {
  if (!url) {
    const canvas = h('canvas', { width: SIZE.w * 3, height: SIZE.h * 3 });
    const ctx = canvas.getContext('2d')!;
    ctx.scale(3, 3);
    drawNapkin(ctx, USUAL, SIZE.w, SIZE.h, false);
    url = canvas.toDataURL();
  }
  return h('img', { src: url, width: SIZE.w, height: SIZE.h, alt: 'A drawing of a dog and what goes on it', draggable: 'false' });
}
