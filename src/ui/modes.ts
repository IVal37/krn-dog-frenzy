import { BALANCE } from '../data/balance';
import { isOpen, modeOf, MODES } from '../data/modes';
import type { Mode, ModeId } from '../data/modes';
import type { Bests } from '../logic/best';
import type { RunReport } from '../logic/run';
import { picture, symbol } from '../render/icons';
import { h, statBar } from './h';
import { portrait } from './screens';

const plain = (n: number): string => n.toLocaleString('en-US');
const scored = (mode: Mode, n: number): string => `${plain(n)} ${mode.unit[n === 1 ? 0 : 1]}`;

/** The way into each mode, on the title screen. They stay locked until the player's stall has the `rank` for them. */
export const modeButtons = (rank: number, bests: Bests, open: (id: ModeId) => void): HTMLElement => h('div', { class: 'row modes', role: 'group', 'aria-label': 'Other ways to play' },
  ...MODES.map((m) => {
    const ready = isOpen(m.id, rank);
    return h('button', { disabled: !ready, onclick: () => open(m.id) }, picture(ready ? m.picture : 'lock', 42),
      h('span', {}, h('b', {}, m.name), h('small', {}, !ready ? `Unlocks at rank ${BALANCE.modes[m.id].unlock}` : bests[m.id] ? `Best: ${scored(m, bests[m.id])}` : m.goal)));
  }));

/** News of any modes that these new ranks opened. */
export const modeNotes = (ranks: number[]): HTMLElement[] => MODES.filter((m) => ranks.includes(BALANCE.modes[m.id].unlock)).map((m) =>
  h('p', { class: 'note' }, picture(m.picture, 34), `${m.name} is unlocked! Play it from the main menu.`));

/** The rules, before a run starts. */
export function modeScreen(id: ModeId, best: number, on: { start(): void; back(): void }): HTMLElement {
  const mode = modeOf(id);
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet mode-sheet' },
    h('h2', {}, picture(mode.picture, 64), mode.name),
    h('ul', {}, ...mode.rules.map((r) => h('li', {}, r))),
    best > 0 && h('p', { class: 'reward' }, picture('crown', 36), `Your best: ${scored(mode, best)}`),
    h('p', { class: 'fine' }, 'You get four fryers with alarms. Your own stall, money and stars stay as they are.'),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: on.start }, symbol('play', 30), 'Start'),
      h('button', { class: 'ghost', onclick: on.back }, 'Back'))));
}

/** What ended a run, in a few words. */
export function endLine({ end }: RunReport): string {
  if (end.why === 'time') return 'Time’s up!';
  return end.why === 'left' ? `${end.o.who.name} got tired of waiting` : `${end.o.who.name}’s dog scored ${end.o.result!.total}. It needed ${BALANCE.modes.arcade.pass}`;
}

export function overScreen(r: RunReport, best: { score: number; fresh: boolean }, on: { again(): void; quit(): void }): HTMLElement {
  const mode = modeOf(r.mode);
  const { end } = r;
  const poor = end.why === 'poor' ? end.o.result! : null;
  return h('section', { class: 'screen dim' }, h('div', { class: 'sheet mode-sheet over' },
    h('h2', {}, picture(mode.picture, 64), end.why === 'time' ? 'Time’s up!' : 'Game over'),
    end.why !== 'time' && h('div', { class: 'blame' },
      portrait(end.o.who.look, 'sad'),
      h('div', {}, h('p', {}, `${endLine(r)}.`),
        poor && h('div', { class: 'stats' }, statBar('even', 'Spread', poor.spread), statBar('flame', 'Frying', poor.fry), statBar('clock', 'Speed', poor.speed)),
        ...(poor?.mistakes ?? []).map((m) => h('p', { class: 'slip-up' }, h('span', {}, m.label), h('span', {}, `−${m.points}`))))),
    h('p', { class: 'final' }, h('strong', { class: 'earned' }, plain(r.score)), h('span', {}, mode.unit[r.score === 1 ? 0 : 1])),
    best.score > 0 && h('p', { class: `reward${best.fresh ? ' fresh' : ''}` }, picture('crown', 36), best.fresh ? 'New best!' : `Your best: ${scored(mode, best.score)}`),
    r.served > 0 && h('p', { class: 'fine' }, r.mode === 'time' ? `Average score ${r.average}` : `${r.served} ${r.served === 1 ? 'dog' : 'dogs'} served, average score ${r.average}`),
    h('div', { class: 'row' },
      h('button', { class: 'main', onclick: on.again }, symbol('play', 30), 'Play again'),
      h('button', { class: 'ghost', onclick: on.quit }, 'Main menu'))));
}
