import type { FryLevel } from '../data/balance';
import { FRY_LEVELS } from '../data/ingredients';
import { picture } from '../render/icons';
import type { PictureId } from '../render/icons';

type Child = Node | string | null | undefined | false;
type Props = Record<string, string | number | boolean | ((e: Event) => void) | undefined>;

/** Tiny element builder. Strings always become text, never markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  el.append(...children.filter((c): c is Node | string => !!c || c === ''));
  return el;
}

export const money = (n: number): string => `$${n.toFixed(2)}`;

/** The three ways to fry a dog in a row, with the one that was ordered standing out. */
export const levels = (ordered: FryLevel): HTMLElement => h('i', { class: 'levels', 'aria-hidden': 'true' },
  ...FRY_LEVELS.map(({ id, color }) => h('b', { class: id === ordered ? 'on' : '', style: `background:${color}` })));

/** What a score out of 100 is called: the letter, and how well it stands out. */
export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';
export const gradeOf = (score: number): Grade => (score >= 95 ? 'S' : score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D');
export const gradeMark = (score: number): HTMLElement => { const g = gradeOf(score); return h('span', { class: `grade ${g.toLowerCase()}`, 'aria-label': `Grade ${g}` }, g); };

/** A percentage as a picture, a name and a bar. Amber and pink mark the parts that need work. */
export function statBar(icon: PictureId, name: string, value: number): HTMLElement {
  const v = Math.round(value);
  return h('div', { class: `bar ${v >= 80 ? 'good' : v >= 50 ? 'fair' : 'poor'}` },
    picture(icon, 28), h('span', {}, name), h('i', {}, h('b', { style: `width:${v}%` })), h('em', {}, `${v}%`));
}
