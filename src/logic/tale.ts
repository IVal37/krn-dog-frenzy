import { BALANCE } from '../data/balance';
import { festivalOn } from '../data/festivals';
import { twistOn } from '../data/nights';
import { AFTERWARDS, ANYBODY, endingOf, hintFrom, HUMS, OWNER, STORIES, STRANGER, THANKS, VIKTOR } from '../data/stories';
import type { Ending, KeepsakeId, Story, StoryId } from '../data/stories';
import type { CutsceneId } from '../data/cutscenes';
import type { Save } from './save';
import { decor } from '../data/decor';
import { closerOn } from './shift';
import type { Order } from './shift';

/** Where a story has got to: `held` while something is on the counter, and otherwise how it ended. `day` is when that last changed. */
export interface Progress { at: string; day: number }
export type Tales = Partial<Record<StoryId, Progress>>;

export const holding = (save: Save, id: StoryId): boolean => save.tales[id]?.at === 'held';

// What the endings change for good. It all follows from how they ended, so there is nothing else to save.

const ended = (save: Save, id: StoryId): Progress | null => { const t = save.tales[id]; return t && t.at !== 'held' ? t : null; };
/** Dae makes a song for whoever gave him his box back. */
export const hasSong = (save: Save): boolean => ended(save, 'parcel')?.at === OWNER;
/** Who went home with somebody else's humming box. */
export const hummer = (save: Save): string | null => { const at = ended(save, 'parcel')?.at; return at && at !== OWNER ? at : null; };
/** How much more somebody tips for what was done about the bribe, or less. */
export function favour(save: Save, who: string): number {
  const at = ended(save, 'bribe')?.at;
  const { friend, ally, foe } = BALANCE.stories;
  if (!at || (who !== 'ruby' && who !== 'viktor')) return 1;
  if (at === 'burnt') return who === 'ruby' ? friend : 1;
  return who === 'ruby' ? foe : at === 'told' ? ally : friend;
}
/** Who is keeping away tonight. */
export function awayFrom(save: Save): string[] {
  const bribe = ended(save, 'bribe');
  return bribe?.at === 'burnt' && save.day <= bribe.day + BALANCE.stories.away ? ['viktor'] : [];
}
/** Hands over whatever a story leaves behind that can be owned, unless it has been already. */
export function settle(save: Save): void {
  if (ended(save, 'napkin')?.at !== 'right') return;
  if (!save.recipes.includes('stranger')) save.recipes.push('stranger');
  if (save.decor.includes('sign_old')) return;
  save.decor.push('sign_old');
  save.wearing[decor('sign_old')!.spot] ??= 'sign_old';
}

/** Nothing else is new or hurried tonight, so there is room for a story. */
function calmNight(save: Save): boolean {
  const twist = twistOn(save.day)?.id;
  return !festivalOn(save.day) && twist !== 'quick' && twist !== 'crispy' && !closerOn(save)?.news;
}

/** What happens tonight. One thing at a time: a story begins, or the stranger comes for his usual. */
export interface Tonight { opens: Story | null; stranger: boolean; needs: string[] }
export function talesOn(save: Save): Tonight {
  const calm = calmNight(save);
  const napkin = save.tales.napkin;
  const stranger = calm && napkin?.at === 'held' && save.day >= napkin.day + BALANCE.stories.back;
  const opens = calm && !stranger ? STORIES.find((s) => !save.tales[s.id] && save.day >= s.day && s.met.every((id) => id in save.stars) && closerOn(save)?.who.id !== s.who) ?? null : null;
  // Whoever lost the parcel keeps coming until somebody has it.
  return { opens, stranger, needs: [...(opens?.needs ?? []), ...(holding(save, 'parcel') ? [OWNER] : [])] };
}

/** Burnt on either side, by the same marks as the doneness bar. */
export const isBurnt = (o: Order): boolean => o.dog.cook.some((s) => s >= BALANCE.fry.target.extra + BALANCE.fry.part / 2);

/** The stories of one night: who is waiting as it opens, what is on the counter, and how things turn out. */
export class Tale {
  /** The visitor who is there before anybody else, until they have had their say. */
  opening: Story | null;
  /** What is on the counter, oldest first. */
  items: KeepsakeId[];
  /** How anything ended tonight. */
  readonly ends = new Map<KeepsakeId, string>();
  private began: KeepsakeId | null = null;
  /** Who has said that the parcel isn't theirs. */
  private refused = new Set<string>();

  constructor(private save: Save) {
    this.opening = talesOn(save).opens;
    this.items = STORIES.filter((s) => holding(save, s.id)).map((s) => s.id);
  }

  /** The visitor has left, and what they brought stays. */
  opened(): void {
    if (!this.opening) return;
    this.began = this.opening.id;
    this.items.push(this.opening.id);
    this.opening = null;
  }

  private end(id: KeepsakeId, at: string): void {
    this.ends.set(id, at);
    this.items = this.items.filter((x) => x !== id);
  }

  /** Holds something from the counter out to a customer. Returns whether they took it, and what they say or the cutscene that it starts. */
  give(id: KeepsakeId, o: Order): { took: boolean; lines: string[]; scene?: CutsceneId } {
    const no = { took: false, lines: [hintFrom(id, o.who.id, o.id)] };
    if (!this.items.includes(id)) return no;
    if (id === 'napkin') {
      if (!o.secret) return no;
      o.secret = 'read';
      this.items = this.items.filter((x) => x !== id);
      return { took: true, lines: [], scene: 'napkin' };
    }
    if (id === 'bribe') {
      if (o.who.id !== 'viktor') return no;
      this.end(id, 'told');
      return { took: true, lines: [], scene: 'bribe' };
    }
    if (o.who.id === OWNER) { this.end(id, OWNER); return { took: true, lines: [], scene: 'parcel' }; }
    // Anybody else says whose it might be, but gives in if they are asked twice, unless they are too grand for it.
    if (o.exact || o.secret) return no;
    if (!this.refused.has(o.who.id)) { this.refused.add(o.who.id); return no; }
    this.end(id, o.who.id);
    return { took: true, lines: THANKS[o.who.id] ?? ANYBODY };
  }

  /** What somebody says about it all, once they have ordered. */
  ordered(o: Order): string[] | null {
    if (o.secret) return o.secret === 'unread' ? STRANGER.hint : null;
    const hum = this.items.includes('parcel') && !o.exact ? HUMS[o.who.id] : undefined;
    if (hum) return [hum];
    const later = this.afterwards(o.who.id);
    return later ? [later[this.save.day % later.length]] : null;
  }

  /** What somebody has to say about a story that is over. */
  private afterwards(who: string): string[] | null {
    const { save } = this;
    const lost = hummer(save);
    if (lost && who === OWNER) return AFTERWARDS.lost;
    if (lost === who) return AFTERWARDS.hum;
    const bribe = ended(save, 'bribe')?.at;
    if (!bribe || (who !== 'ruby' && who !== 'viktor')) return null;
    return AFTERWARDS[`${who}${bribe === 'burnt' ? (who === 'ruby' ? 'Glad' : 'Hurt') : who === 'viktor' ? 'Glad' : 'Cold'}`];
  }

  /** Somebody has finished eating, which may settle something. */
  eaten(o: Order): void {
    if (o.secret) this.ends.set('napkin', o.result!.mistakes.length ? 'wrong' : 'right');
    else if (o.who.id === 'viktor' && this.items.includes('bribe')) this.end('bribe', isBurnt(o) ? 'burnt' : 'fair');
  }
  /** What they say then. */
  after(o: Order): string[] | null {
    if (o.secret) return this.ends.get('napkin') === 'right' ? STRANGER.right : STRANGER.wrong;
    const end = this.ends.get('bribe');
    return o.who.id === 'viktor' && (end === 'burnt' || end === 'fair') ? VIKTOR[end] : null;
  }

  /** Writes the night down. Returns what is in the paper. `nameOf` is what a customer is called. */
  bank(nameOf: (id: string) => string): Ending[] {
    const { save } = this;
    const { day } = save;
    if (this.began) save.tales[this.began] = { at: 'held', day };
    const paper = [...this.ends].map(([id, at]) => {
      // A stranger who didn't get his usual comes back for it, and leaves the napkin.
      save.tales[id] = { at: at === 'wrong' ? 'held' : at, day };
      const ending = endingOf(id, at, id === 'parcel' ? nameOf(at) : '');
      if (ending.star) save.stars[ending.star] = Math.min(BALANCE.stars.max, (save.stars[ending.star] ?? 0) + 1);
      save.money = Math.round((save.money + (ending.pay ?? 0)) * 100) / 100;
      return ending;
    });
    settle(save);
    return paper;
  }
}

/** The old owner has seen what became of his shop, and hangs his photograph in it. Returns what the paper says about it. */
export function finishShop(save: Save): Ending {
  save.tales.shop = { at: 'whole', day: save.day };
  const ending = endingOf('shop', 'whole', '');
  save.money = Math.round((save.money + (ending.pay ?? 0)) * 100) / 100;
  return ending;
}

/** Stories as they would stand on a day, for starting there in development. `how` picks other endings, as in `parcel:minji,bribe:burnt`. */
export function talesBefore(day: number, how: string | null = null): Tales {
  const ended: Record<KeepsakeId, string> = { parcel: OWNER, napkin: 'right', bribe: 'fair' };
  for (const pair of how?.split(',') ?? []) { const [id, at] = pair.split(':'); if (id in ended && at) ended[id as KeepsakeId] = at; }
  const usually: Record<KeepsakeId, [begins: number, ends: number]> = { parcel: [4, 4], napkin: [6, 11], bribe: [13, 13] };
  const out: Tales = {};
  for (const { id } of STORIES) {
    const [begins, ends] = usually[id];
    if (day > ends) out[id] = { at: ended[id], day: ends }; else if (day > begins) out[id] = { at: 'held', day: begins };
  }
  return out;
}
