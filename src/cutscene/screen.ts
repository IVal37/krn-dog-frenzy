import { customer } from '../data/customers';
import { CUTSCENES, secondsOf } from '../data/cutscenes';
import type { Cutscene, CutsceneId, Shot } from '../data/cutscenes';
import { H, W } from '../render/draw';
import { h } from '../ui/h';
import { drawShot } from './draw';

/** A tap this soon after a cut was meant for the shot before. */
const TOO_SOON = 0.25;

/**
 * Plays a cutscene over the whole stage, which has to be paused. A tap goes on to the next shot, and they go on by themselves
 * too, unless the player prefers less movement. `cut` is called as each shot begins, and `end` when it is over.
 */
export function cutsceneScreen(id: CutsceneId, { scale, calm, cut, end }: { scale: number; calm: boolean; cut(shot: Shot): void; end(): void }): HTMLElement {
  const scene: Cutscene = CUTSCENES[id];
  const canvas = h('canvas', { width: Math.round(W * scale), height: Math.round(H * scale), 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  const line = h('div', { class: 'cut-line', 'aria-live': 'polite' });
  let n = -1;
  let t = 0;
  let over = false;
  const next = () => {
    if (over || (n >= 0 && t < TOO_SOON)) return;
    if (n === scene.shots.length - 1) { over = true; end(); return; }
    t = 0;
    const shot = scene.shots[++n];
    line.replaceChildren(...(shot.say ? [h('b', {}, customer(scene.who).name), h('p', { 'aria-label': shot.say }, ...shot.say.split(' ').flatMap((w, i) => [h('span', { 'aria-hidden': 'true', style: `animation-delay:${0.12 + i * 0.07}s` }, w), ' ']))] : []));
    cut(shot);
  };
  const el = h('section', { class: 'cutscene', role: 'dialog', 'aria-modal': 'true', 'aria-label': `${customer(scene.who).name}` }, canvas, line,
    h('button', { class: 'main', onclick: next, 'aria-label': 'Next', title: 'Next' }));
  let last = performance.now();
  const started = last;
  const frame = (now: number) => {
    if (over || (!el.isConnected && now - started > 400)) return;
    t += Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!calm && t >= secondsOf(scene.shots[n])) next();
    if (!over) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      drawShot(ctx, scene, scene.shots[n], t, calm);
      requestAnimationFrame(frame);
    }
  };
  next();
  requestAnimationFrame(frame);
  return el;
}
