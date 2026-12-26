import { pausedNote } from './coach';
import type { Picture } from '../data/lessons';
import { picture } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h } from './h';
import { moving } from './motion';

export interface TourStop {
  /** Which style places the bubble. */
  place: string;
  title: string;
  text?: string;
  /** Moving pictures that show how. */
  pictures?: Picture[];
  icon?: PictureId;
  /** Replaces the text on a phone. */
  touch?: string;
  next: string;
  /** What to light up, as places on the screen. */
  parts: () => (DOMRect | { left: number; top: number; right: number; bottom: number })[];
}

/** Room left round what is lit up. */
const PAD = 10;

/**
 * Lights up one part of the screen at a time and says what it is for. With `block` nothing underneath can be
 * pressed. Otherwise it all keeps working, so the player can try things out as they go.
 */
export function lightTour(screen: HTMLElement, stops: TourStop[], done: () => void, block = false): HTMLElement {
  const light = h('div', { class: 'light' });
  const bubble = h('div', { class: 'bubble', role: 'dialog', 'aria-labelledby': 'tour-title', 'aria-describedby': 'tour-text' });
  const layer = h('div', { class: `tour${block ? ' block' : ''}` }, light, bubble);
  const touch = matchMedia('(hover: none)').matches;

  const end = () => { layer.remove(); done(); };
  const go = (i: number) => {
    const stop = stops[i];
    if (!stop) { end(); return; }
    const last = i === stops.length - 1;
    const on = h('button', { class: 'main', onclick: () => go(i + 1) }, stop.next);
    bubble.className = `bubble tour-${stop.place}`;
    bubble.replaceChildren(...(stop.pictures?.length ? [h('div', { class: 'shows' }, ...stop.pictures.map(moving))] : []), h('h3', { id: 'tour-title' }, stop.icon && picture(stop.icon, 64), stop.title), h('p', { id: 'tour-text' }, (touch && stop.touch) || stop.text || ''),
      h('div', { class: 'row' }, on, !last && h('button', { class: 'skip', onclick: end }, 'Skip'), stops.length > 1 && h('span', {}, `${i + 1} of ${stops.length}`)), ...(block ? [pausedNote()] : []));
    // The stage is scaled to fit the window, so sizes on screen are scaled back.
    const s = screen.getBoundingClientRect();
    const k = s.width / screen.offsetWidth;
    const all = stop.parts();
    const left = Math.min(...all.map((r) => r.left)), top = Math.min(...all.map((r) => r.top));
    const right = Math.max(...all.map((r) => r.right)), bottom = Math.max(...all.map((r) => r.bottom));
    light.style.cssText = `left:${(left - s.left) / k - PAD}px;top:${(top - s.top) / k - PAD}px;width:${(right - left) / k + PAD * 2}px;height:${(bottom - top) / k + PAD * 2}px`;
    on.focus({ preventScroll: true });
  };
  screen.append(layer);
  go(0);
  return layer;
}
