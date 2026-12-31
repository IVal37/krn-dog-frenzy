import { customer } from '../data/customers';
import { secondsOf, shotsOf } from '../data/cutscenes';
import type { Cutscene, RoomId, Shot } from '../data/cutscenes';
import { H, W } from '../render/draw';
import { h } from '../ui/h';
import { drawShot } from './draw';
import { drawPlace, forget } from './home';

/** A tap this soon after a cut was meant for the shot before. */
const TOO_SOON = 0.25;

/**
 * Plays a cutscene over the whole stage, which has to be paused. A tap goes on to the next shot, and they go on by themselves
 * too, unless the player prefers less movement. `cut` is called as each shot begins, and `end` when it is over.
 */
export function cutsceneScreen(scene: Cutscene, { scale, calm, room, cut, end }: { scale: number; calm: boolean; room(id: RoomId): HTMLCanvasElement; cut(shot: Shot): void; end(): void }): HTMLElement {
  const shots = shotsOf(scene), name = scene.who ? customer(scene.who).name : '';
  // Everything that takes a while is painted before it starts.
  const rooms = new Map([...new Set(shots.flatMap((s) => [s.room ?? [], s.from ?? []].flat()))].map((id) => [id, room(id)]));
  const canvas = h('canvas', { width: Math.round(W * scale), height: Math.round(H * scale), 'aria-hidden': 'true' });
  const ctx = canvas.getContext('2d')!;
  const line = h('div', { class: 'cut-line', 'aria-live': 'polite' });
  let n = -1;
  let t = 0;
  let over = false;
  const next = () => {
    if (over || (n >= 0 && t < TOO_SOON)) return;
    if (n === shots.length - 1) { over = true; forget(); end(); return; }
    t = 0;
    const shot = shots[++n];
    line.replaceChildren(...(shot.say ? [h('b', {}, shot.by ?? name), h('p', { 'aria-label': shot.say }, ...shot.say.split(' ').flatMap((w, i) => [h('span', { 'aria-hidden': 'true', style: `animation-delay:${0.12 + i * 0.07}s` }, w), ' ']))] : shot.alt ? [h('p', { class: 'unseen', 'aria-label': shot.alt })] : []));
    cut(shot);
  };
  const el = h('section', { class: 'cutscene', role: 'dialog', 'aria-modal': 'true', 'aria-label': name || 'The old shop' }, canvas, line,
    h('button', { class: 'main', onclick: next, 'aria-label': 'Next', title: 'Next' }));
  let last = performance.now();
  const started = last;
  const frame = (now: number) => {
    if (over || (!el.isConnected && now - started > 400)) return;
    t += Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (!calm && t >= secondsOf(shots[n])) next();
    if (!over) {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      const shot = shots[n];
      if (['both', 'prop', 'face', 'stage', 'read', 'gift', 'tape', 'two', 'suspect', 'sneak'].includes(shot.view)) drawShot(ctx, scene, shot, t, calm);
      else drawPlace(ctx, shot, t, calm, scale, shot.room ? { from: shot.from && rooms.get(shot.from), to: rooms.get(shot.room)! } : null);
      requestAnimationFrame(frame);
    }
  };
  next();
  requestAnimationFrame(frame);
  return el;
}
