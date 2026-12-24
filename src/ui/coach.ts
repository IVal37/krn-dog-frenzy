import type { StationId } from '../app';
import { h } from './h';

export interface Bubble {
  /** Changes when the bubble should be rebuilt. */
  key: string;
  title: string;
  text: string;
  /** Label for a button that moves on, on steps with nothing to do. */
  next?: string;
  progress?: string;
}

/** The tutorial's speech bubble, plus the progress line and skip button in the bottom bar. */
export class Coach {
  readonly el = h('div', { class: 'coach' });
  private key = '';

  constructor(private act: { next(): void; skip(): void }) {}

  update(b: Bubble | null, station: StationId): void {
    const key = b ? `${station}|${b.key}` : '';
    if (key === this.key) return;
    this.key = key;
    if (!b) { this.el.replaceChildren(); return; }
    this.el.replaceChildren(
      h('div', { class: `bubble at-${station}${b.key.startsWith('go-') ? ' go' : b.key === 'choose' ? ' choose' : ''}`, role: 'status' },
        h('h3', {}, b.title), h('p', {}, b.text),
        b.next && h('button', { class: 'main', onclick: () => this.act.next() }, b.next)),
      ...(b.progress ? [h('div', { class: 'coach-bar' }, h('span', {}, b.progress), h('button', { class: 'small', onclick: () => this.act.skip() }, 'Skip tutorial'))] : []));
  }
}
