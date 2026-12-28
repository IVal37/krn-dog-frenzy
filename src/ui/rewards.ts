import { customer } from '../data/customers';
import { rewardsOf } from '../data/stories';
import type { Ending, Reward, StoryId } from '../data/stories';
import { recipeTicket } from '../logic/tickets';
import { drawCustomer } from '../render/customer';
import { PINK, TEAL } from '../render/draw';
import { picture, symbol } from '../render/icons';
import { drawNote } from '../render/keepsake';
import { photograph } from '../render/room';
import { h } from './h';
import { decorPicture, dogPicture, sketch } from './pictures';

/** Puts Dae's song on, or takes it off. */
export interface Tape { on(): boolean; toggle(): void }

/** The photograph that goes with a story's ending. */
export const photo = ({ id, who, title }: Ending, w: number, height: number): HTMLElement => sketch(w, height, (ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#6d6480'); sky.addColorStop(1, '#cdbfae');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, height);
  if (id === 'shop') { const s = height / 84; ctx.scale(s, s); photograph(ctx, w / s / 2 - 48, 9, 96, 66, true); return; }
  const k = (height / 210) * 0.68;
  who.forEach((id, i) => drawCustomer(ctx, customer(id).look, w / 2 + (who.length > 1 ? (i - 0.5) * 265 * k : 0), height * 1.076, k, i || title.startsWith('Stranger') || title.startsWith('Who') ? 'calm' : 'happy'));
});

const person = (id: string, sad = false, notes = false) => sketch(58, 64, (ctx) => {
  drawCustomer(ctx, customer(id).look, 27, 68, 0.27, sad ? 'waiting' : 'happy');
  if (notes) { drawNote(ctx, 50, 16, 1, PINK); drawNote(ctx, 10, 12, 1, TEAL); }
});
function face(r: Reward): HTMLElement {
  switch (r.kind) {
    case 'song': return picture('song', 62);
    case 'photo': return sketch(92, 70, (ctx) => photograph(ctx, 9, 9, 74, 52, true));
    case 'recipe': return dogPicture(recipeTicket('stranger'), 104, 44);
    case 'sign': return decorPicture('sign', 'sign_old', 116, 44);
    default: return person(r.who, r.kind === 'foe' || r.kind === 'away', r.kind === 'hum');
  }
}

/** What a story leaves the player with, for the paper and for the stamp book. */
export const rewardCards = (id: StoryId, at: string, name: string, tape?: Tape): HTMLElement[] => rewardsOf(id, at, name).map((r) => {
  const play = r.kind === 'song' && tape ? h('button', { class: 'play', onclick: () => { tape.toggle(); paint(); } }) : null;
  const paint = () => { const on = tape!.on(); play!.replaceChildren(symbol(on ? 'pause' : 'play', 26)); play!.setAttribute('aria-label', on ? 'Go back to the market music' : 'Play it'); };
  if (play) paint();
  return h('div', { class: `gain ${r.kind}` }, face(r), h('p', {}, h('b', {}, r.name), r.text), play);
});
