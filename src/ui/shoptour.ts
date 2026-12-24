import { SHOP_TOUR } from '../data/lessons';
import { h } from './h';

type Stop = keyof typeof SHOP_TOUR;

/** Room left round what is lit up. */
const PAD = 10;

/**
 * Lights up one part of the shop at a time and says what it is for. The shop keeps working
 * underneath, so the player can try things out as they go.
 */
export function shopTour(screen: HTMLElement, parts: Record<Stop, HTMLElement[]>, done: () => void): HTMLElement {
  const light = h('div', { class: 'light' });
  const bubble = h('div', { class: 'bubble', role: 'dialog', 'aria-labelledby': 'tour-title', 'aria-describedby': 'tour-text' });
  const layer = h('div', { class: 'tour' }, light, bubble);
  const stops = Object.keys(SHOP_TOUR) as Stop[];
  const touch = matchMedia('(hover: none)').matches;

  const end = () => { layer.remove(); done(); };
  const go = (i: number) => {
    const stop = stops[i];
    if (!stop) { end(); return; }
    const { title, text, touch: tapped, next } = SHOP_TOUR[stop];
    const last = i === stops.length - 1;
    const on = h('button', { class: 'main', onclick: () => go(i + 1) }, next);
    bubble.className = `bubble tour-${stop}`;
    bubble.replaceChildren(h('h3', { id: 'tour-title' }, title), h('p', { id: 'tour-text' }, (touch && tapped) || text),
      h('div', { class: 'row' }, on, !last && h('button', { class: 'skip', onclick: end }, 'Skip'), h('span', {}, `${i + 1} of ${stops.length}`)));
    // The stage is scaled to fit the window, so sizes on screen are scaled back.
    const s = screen.getBoundingClientRect();
    const k = s.width / screen.offsetWidth;
    const all = parts[stop].map((p) => p.getBoundingClientRect());
    const left = Math.min(...all.map((r) => r.left)), top = Math.min(...all.map((r) => r.top));
    const right = Math.max(...all.map((r) => r.right)), bottom = Math.max(...all.map((r) => r.bottom));
    light.style.cssText = `left:${(left - s.left) / k - PAD}px;top:${(top - s.top) / k - PAD}px;width:${(right - left) / k + PAD * 2}px;height:${(bottom - top) / k + PAD * 2}px`;
    on.focus({ preventScroll: true });
  };
  screen.append(layer);
  go(0);
  return layer;
}
