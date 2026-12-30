import { customer } from '../data/customers';
import { rewardsOf } from '../data/stories';
import type { Ending, Reward, StoryId } from '../data/stories';
import { recipeTicket } from '../logic/tickets';
import { drawCustomer } from '../render/customer';
import { PINK, TEAL } from '../render/draw';
import { picture, symbol } from '../render/icons';
import { drawNote } from '../render/keepsake';
import { photograph } from '../render/room';
import type { Song } from '../music';
import { drawCat, drawCatFace } from '../render/cats';
import { demoTape, framedReview, streetFlags, wholePhoto } from '../render/tales';
import { drawTape } from '../render/tapes';
import type { TrackId } from '../data/tracks';
import { h } from './h';
import { decorPicture, dogPicture, sketch } from './pictures';

/** Puts a song on, or takes it off. */
export interface Tape { on(song: Song): boolean; toggle(song: Song): void }

/** The photograph that goes with a story's ending. */
export const photo = ({ id, who, title }: Ending, w: number, height: number): HTMLElement => sketch(w, height, (ctx) => {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#6d6480'); sky.addColorStop(1, '#cdbfae');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, height);
  if (id === 'shop') { const s = height / 84; ctx.scale(s, s); photograph(ctx, w / s / 2 - 48, 9, 96, 66, true, true); return; }
  if (id === 'thief' && !who.length) { drawCat(ctx, 'bandit', w / 2, height * 0.97, 'sit', 0, { scale: height / 132, face: 'wide' }); return; }
  const k = (height / 210) * 0.68;
  who.forEach((one, i) => drawCustomer(ctx, customer(one).look, w / 2 + (who.length > 1 ? (i - 0.5) * 265 * k : 0), height * 1.076, k, i || title.startsWith('Stranger') || title.startsWith('Who') || (id === 'thief' && i === 0) ? 'calm' : 'happy'));
});

const person = (id: string, sad = false, notes = false) => sketch(58, 64, (ctx) => {
  drawCustomer(ctx, customer(id).look, 27, 68, 0.27, sad ? 'waiting' : 'happy');
  if (notes) { drawNote(ctx, 50, 16, 1, PINK); drawNote(ctx, 10, 12, 1, TEAL); }
});
function face(r: Reward): HTMLElement {
  switch (r.kind) {
    case 'song': return r.song === 'band' ? sketch(76, 58, (ctx) => { ctx.translate(38, 28); ctx.scale(1.5, 1.5); demoTape(ctx); }) : picture('song', 62);
    case 'mended': return sketch(92, 58, (ctx) => { ctx.translate(46, 29); ctx.scale(1.85, 1.85); wholePhoto(ctx); });
    case 'flags': return sketch(104, 56, (ctx) => { streetFlags(ctx, 2, 102, 8, 0.62); });
    case 'review': return sketch(62, 74, (ctx) => framedReview(ctx, 31, 37, 1.3));
    case 'cat': return sketch(76, 70, (ctx) => drawCatFace(ctx, 'bandit', 38, 42, 0.74, 'wide'));
    case 'photo': return sketch(92, 70, (ctx) => photograph(ctx, 9, 9, 74, 52, true, true));
    case 'recipe': return dogPicture(recipeTicket(r.of), 104, 44);
    case 'sign': return decorPicture('sign', 'sign_old', 116, 44);
    default: return person(r.who, r.kind === 'foe' || r.kind === 'away', r.kind === 'hum' || r.kind === 'live');
  }
}

/** A button that puts a song on, and takes it off again. */
export function playButton(song: Song, tape: Tape): HTMLElement {
  const play = h('button', { class: 'play', onclick: () => { tape.toggle(song); paint(); } });
  const paint = () => { const on = tape.on(song); play.replaceChildren(symbol(on ? 'pause' : 'play', 26)); play.setAttribute('aria-label', on ? 'Go back to the market music' : 'Play it'); };
  paint();
  return play;
}
export const tapePicture = (id: TrackId, w = 104): HTMLElement => sketch(w, w * 0.72, (ctx) => { const k = w / 72; ctx.translate(w / 2, w * 0.36); ctx.scale(k, k); drawTape(ctx, id); });

/** What a story leaves the player with, for the paper and for the stamp book. */
export const rewardCards = (id: StoryId, at: string, name: string, tape?: Tape): HTMLElement[] => rewardsOf(id, at, name).map((r) => {
  const song = r.kind === 'song' ? r.song : null;
  return h('div', { class: `gain ${r.kind}` }, face(r), h('p', {}, h('b', {}, r.name), r.text), song && tape ? playButton(song, tape) : null);
});
