import type { StationId } from '../app';
import type { Picture } from '../data/lessons';
import { picture, symbol } from '../render/icons';
import type { PictureId } from '../render/icons';
import { h } from './h';
import { moving } from './motion';

export interface Bubble {
  /** Changes when the bubble should be rebuilt. */
  key: string;
  title: string;
  text?: string;
  /** What shows it, moving or still. */
  picture?: Picture;
  icon?: PictureId;
  /** Label for a button that moves on, on steps with nothing to do. */
  next?: string;
  /** A second button beside it, and a word about the choice. */
  other?: string;
  note?: string;
  /** The stall stands still while this is up. */
  paused?: boolean;
  progress?: string;
}

/** Says that there is no hurry to read what it is on. */
export const pausedNote = (): HTMLElement => h('span', { class: 'still', title: 'Paused, so take your time' }, symbol('pause', 17), 'Paused');

/** The tutorial's speech bubble, plus the progress line and skip button in the bottom bar. */
export class Coach {
  readonly el = h('div', { class: 'coach' });
  private key = '';

  constructor(private act: { next(): void; other(): void; skip(): void }) {}

  /** Points itself out to somebody who is trying to go on without it. */
  shake(): void { this.el.firstElementChild?.animate([{ translate: '0' }, { translate: '-8px' }, { translate: '8px' }, { translate: '0' }], { duration: 260 }); }

  update(b: Bubble | null, station: StationId): void {
    const key = b ? `${station}|${b.key}` : '';
    if (key === this.key) return;
    this.key = key;
    if (!b) { this.el.replaceChildren(); return; }
    this.el.replaceChildren(
      h('div', { class: `bubble at-${station}${b.key.startsWith('go-') ? ' go' : ''}`, role: 'status' },
        b.picture && moving(b.picture),
        h('h3', {}, b.icon && picture(b.icon, 44), b.title), b.text && h('p', {}, b.text),
        b.next && h('div', { class: 'row' }, h('button', { class: 'main', onclick: () => this.act.next() }, b.next), b.other && h('button', { class: 'skip', onclick: () => this.act.other() }, b.other), b.paused && pausedNote()),
        b.note && h('p', { class: 'note' }, symbol('pause', 20), b.note)),
      ...(b.progress ? [h('div', { class: 'coach-bar' }, h('span', {}, b.progress), h('button', { class: 'small', onclick: () => this.act.skip() }, 'Skip tutorial'))] : []));
  }
}
