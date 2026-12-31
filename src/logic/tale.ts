import { BALANCE } from '../data/balance';
import { NIGHTS } from '../data/calendar';
import { festivalOn } from '../data/festivals';
import { twistOn } from '../data/nights';
import { MOON } from '../data/customers';
import { AFTERWARDS, ANYBODY, CAT_TASK, CLEARLY, CLEARLY_OWN, CRITIC_SAYS, endingOf, endsWith, hintFrom, HINTS, GOH_WAITS, JOINING, OWNER, PAIR, PARTS, PHOTO_TASKS, PHOTOS, REMARKS, SHY, signTask, STORIES, story, STRANGER, taskOf, THANKS, VIKTOR, VOICE_HINTS, VOICE_WANTED, WITNESS, WRONGLY, WRONGLY_OWN } from '../data/stories';
import type { Ending, KeepsakeId, Part, Story, StoryId } from '../data/stories';
import type { CutsceneId } from '../data/cutscenes';
import type { KeepArt } from '../render/keepsake';
import type { Save } from './save';
import { decor } from '../data/decor';
import { closerOn } from './shift';
import type { Order } from './shift';

/** Where a story has got to: `held` while something is on the counter, and otherwise how it ended. `day` is when that last changed.
 * `n` counts what has happened so far: nights that the thief has been, or 1 once the band has asked for a voice, once the stranger has been
 * given the wrong dog (2 if he has also said who he is), or once both halves of the photo are together. `has` is who has joined the band, or signed the petition. */
export interface Progress { at: string; day: number; n?: number; has?: string[] }
export type Tales = Partial<Record<StoryId, Progress>>;

export const holding = (save: Save, id: StoryId): boolean => save.tales[id]?.at === 'held';

// What the endings change for good. It all follows from how they ended, so there is nothing else to save.

const ended = (save: Save, id: StoryId): Progress | null => { const t = save.tales[id]; return t && t.at !== 'held' ? t : null; };
/** Dae makes a song for whoever gave him his box back. */
export const hasSong = (save: Save): boolean => ended(save, 'parcel')?.at === OWNER;
/** Who went home with somebody else's humming box. */
export const hummer = (save: Save): string | null => { const at = ended(save, 'parcel')?.at; return at && at !== OWNER ? at : null; };
/** The two who opened the shop are friends again, and their photo is in the frame. She pours tea at the counter some nights. */
export const reunited = (save: Save): boolean => !!ended(save, 'half');
export const teaTonight = (save: Save): boolean => reunited(save) && save.day > save.tales.half!.day && (save.day - save.tales.half!.day) % BALANCE.stories.helps === BALANCE.stories.helps - 1;
/** Nobody is buying the street. */
export const streetSaved = (save: Save): boolean => !!ended(save, 'street');
/** Mr. Goh comes tonight about buying it, or to count the names. */
export const gohDue = (save: Save): boolean => holding(save, 'street') || (!save.tales.street && save.day >= story('street').day && 'goh' in save.stars && !festivalOn(save.day));
/** The critic's review, up on the wall. */
export const hasReview = (save: Save): boolean => !!ended(save, 'letter');
/** Who sings for Burnt Batter, once they have everybody they need. They play at festivals. */
export const singer = (save: Save): string | null => ended(save, 'band')?.at ?? null;
export const playsTonight = (save: Save): string | null => (festivalOn(save.day) ? singer(save) : null);
/** The thief has been caught, and needs a home. */
export const hasBandit = (save: Save): boolean => !!ended(save, 'thief');
/** Who was wrongly accused of it. */
const blamed = (save: Save): string | null => { const at = ended(save, 'thief')?.at; return at && endsWith('thief', at) ? at : null; };

/** What the band is still looking for. */
export const missingParts = (has: string[]): Part[] => PARTS.filter((p) => !p.who.some((id) => has.includes(id))).map((p) => p.id);
/** The pop star comes by while they are, so that there is somebody to choose between. */
export const singerWanted = (save: Save): boolean => holding(save, 'band') && missingParts(save.tales.band!.has ?? []).includes('voice');

/** How much more somebody tips for what was done for them, or less for what was done to them. */
export function favour(save: Save, who: string): number {
  const at = ended(save, 'bribe')?.at;
  const { friend, ally, foe } = BALANCE.stories;
  if (blamed(save) === who) return foe * (who === 'goh' && streetSaved(save) ? friend : 1);
  if ((who === 'goh' && streetSaved(save)) || (who === 'critic' && hasReview(save))) return friend;
  if (!at || (who !== 'ruby' && who !== 'viktor')) return 1;
  if (at === 'burnt') return who === 'ruby' ? friend : 1;
  return who === 'ruby' ? foe : at === 'told' ? ally : friend;
}
/** Who is keeping away tonight. */
export function awayFrom(save: Save): string[] {
  const bribe = ended(save, 'bribe');
  // Nobody who could sing comes on the first night that the band is looking, as that is what the second is for.
  return [...(bribe?.at === 'burnt' && save.day <= bribe.day + BALANCE.stories.away ? ['viktor'] : []), ...(talesOn(save).opens?.id === 'band' ? [SHY.who] : []),
    // She is behind the teapot instead.
    ...(teaTonight(save) ? [WITNESS] : [])];
}
/** Hands over whatever a story leaves behind that can be owned, unless it has been already. */
export function settle(save: Save): void {
  if (reunited(save) && !save.recipes.includes('founders')) save.recipes.push('founders');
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

/** The same, for something that is over as soon as the stall opens: it doesn't matter if people are in a hurry. */
const quietEnough = (save: Save): boolean => !festivalOn(save.day) && !closerOn(save)?.news;
/** What else has to have happened first. */
const READY: Partial<Record<KeepsakeId, (save: Save) => boolean>> = {
  // Somebody has to be able to move in with the others.
  thief: (save) => save.cats.home.length > 0,
  // One of them at a time, as both take several nights.
  band: (save) => !holding(save, 'thief'),
};
/** Critic Oh comes on his own night, or by himself if that is a long way off and there is a letter to talk about. */
function criticDue(save: Save, calm: boolean): boolean {
  const { letter } = save.tales;
  if (!calm || letter?.at !== 'held' || save.day < letter.day + BALANCE.stories.critic) return false;
  return ![1, 2, 3, 4, 5].some((n) => festivalOn(save.day + n) === 'critic');
}

/** The napkin's `n` once the stranger has said what he is called, but hasn't had his usual yet. */
const MET = 2;
export const knowsMoon = ({ tales: { napkin } }: Save): boolean => napkin?.at === 'right' || (napkin?.n ?? 0) >= MET;

/** What happens tonight. One thing at a time: a story begins, the stranger comes for his usual, or the critic comes back. The end of the main story goes before any of them. */
export interface Tonight { opens: Story | null; /** Somebody with the next photo of the thief, whatever else goes on. */ photo: Story | null; /** Somebody who has been before, with more to ask. */ again: Story | null; stranger: boolean; critic: boolean; /** She can be asked about the photo, or they both come. */ asking: boolean; pair: boolean; /** There is time to go round asking people about things. */ calm: boolean; needs: string[] }
export function talesOn(save: Save): Tonight {
  const calm = calmNight(save);
  const { napkin, half, band: looking } = save.tales;
  const last = closerOn(save);
  // The counter only has so much room.
  const room = STORIES.filter((s) => !s.last && holding(save, s.id)).length < BALANCE.stories.most;
  const able = STORIES.filter((s) => !save.tales[s.id] && (s.light ? quietEnough(save) : calm) && save.day >= s.day && s.met.every((id) => id in save.stars) && (READY[s.id]?.(save) ?? true) && (s.last || (room && last?.who.id !== s.who)));
  const missed = calm && half?.at === 'held' && !half.n && save.day > half.day;
  // Whoever isn't ready for the usual yet has that to see to first.
  const pair = half?.at === 'held' && !!half.n && save.day > half.day && napkin?.at === 'right' && !last?.news && festivalOn(save.day) !== 'critic';
  const ending = able.find((s) => s.last) ?? null, over = !!ending || missed || pair;
  // The band gets its second night to itself.
  const gig = !over && calm && looking?.at === 'held' && save.day <= looking.day + BALANCE.stories.gig;
  // Once either of them has been disappointed, he leaves room for other stories.
  const stranger = !over && calm && !gig && napkin?.at === 'held' && save.day >= napkin.day + (napkin.n ? BALANCE.stories.retry : BALANCE.stories.back) && !(napkin.n && able.some((s) => !s.light));
  const critic = !over && !stranger && !gig && !able.length && criticDue(save, calm);
  // What takes longer goes first, as it has fewer nights to choose from.
  const opens = ending ?? (over || stranger || critic || gig ? null : able.find((s) => !s.light) ?? able[0] ?? null);
  // She comes on the night that it turns up, and every calm one after that until she has been shown it.
  const asking = missed || opens?.id === 'half';
  const band = opens?.id === 'band' || holding(save, 'band') ? missingParts(save.tales.band?.has ?? []) : [];
  const bex = story('band');
  const again = !over && !opens && !stranger && !critic && calm && !!band.length && band.every((p) => p === 'voice') && !looking!.n && last?.who.id !== bex.who ? { ...bex, lines: VOICE_WANTED } : null;
  const next = holding(save, 'thief') ? PHOTOS[(save.tales.thief!.n ?? 1) - 1] : undefined;
  // Not that she can be blamed for it while she is pouring the tea.
  const photo = next ? { ...story('thief'), ...next, needs: next.needs.filter((id) => id in save.stars && !(id === WITNESS && teaTonight(save))) } : null;
  return { opens, photo, again, stranger, critic, asking, pair, calm, needs: [...new Set([
    ...(opens?.needs ?? []),
    ...(photo?.needs ?? []),
    // Whoever there is to ask keeps coming until they have been, on nights with time for it. The band looks for a voice from its second night.
    ...(asking || pair ? [WITNESS] : []),
    ...(calm ? band.filter((part) => part !== 'voice' || opens?.id !== 'band').map((part) => ({ beats: 'dae', records: 'kofi', voice: SHY.who })[part]) : []),
    ...(calm && holding(save, 'parcel') ? [OWNER] : []),
  ])] };
}

/** Burnt on either side, by the same marks as the doneness bar. */
export const isBurnt = (o: Order): boolean => o.dog.cook.some((s) => s >= BALANCE.fry.target.extra + BALANCE.fry.part / 2);

/** Something to see to tonight. `ask` needs one of the customers, and the rest only needs looking at. */
export interface Quest { id: KeepsakeId; art: KeepArt; ask: boolean; task: string; done: boolean; /** How many out of how many, if that is what it takes. */ count?: string }

/** The photo that settles it. */
const THIRD = 3;
/** What came of holding something out. `joined` is for somebody new in the band, and `blamed` for somebody who didn't do it. */
export interface Given { took: boolean; lines: string[]; scene?: CutsceneId; joined?: boolean; blamed?: boolean }

/** The stories of one night: who is waiting as it opens, what is on the counter, and how things turn out. */
export class Tale {
  /** The visitor who is there before anybody else, until they have had their say. */
  opening: Story | null;
  /** Whoever comes after them. */
  private queue: Story[];
  /** What is on the counter, oldest first. */
  items: KeepsakeId[];
  /** How anything ended tonight. */
  readonly ends = new Map<KeepsakeId, string>();
  private began: KeepsakeId | null = null;
  /** There is a story to follow tonight, or a guest with something new. Anything that can wait for another night does. */
  readonly eventful: boolean;
  /** Who has said that the parcel isn't theirs. */
  private refused = new Set<string>();
  /** Who is in the band so far. */
  readonly band: string[];
  /** What the band is looking for tonight. */
  readonly sought: Part[];
  /** Bex has been back to ask for a voice. */
  private asked = false;
  /** Somebody who has more to say once they have eaten, and won't leave until they have. */
  readonly telling = new Map<Order, CutsceneId>();

  /** What there is to see to tonight, and whether it takes a customer. */
  private wanted = new Map<KeepsakeId, boolean>();
  private looked = new Set<KeepsakeId>();
  /** Who is coming for something of theirs. */
  private comes: { stranger: boolean; critic: boolean; calm: boolean; asking: boolean; pair: boolean };
  /** The stranger has said who he is. */
  private met: boolean;
  /** Both halves of the photo are on the counter. */
  joined: boolean;
  /** How the two partners liked their dogs, once they have eaten. */
  private both = new Map<string, boolean>();
  /** Everybody who has signed to save the street, in order. */
  readonly signed: string[];

  constructor(private save: Save) {
    const { opens, photo, again, stranger, critic, asking, pair, calm } = talesOn(save);
    const story = opens ?? again;
    this.queue = [photo, story].filter((x) => x !== null);
    this.opening = this.queue.shift() ?? null;
    this.eventful = !!story || asking || pair || holding(save, 'street') || stranger || critic || !!closerOn(save)?.news;
    this.joined = !!save.tales.half?.n;
    this.signed = [...(save.tales.street?.has ?? [])];
    this.comes = { stranger, calm, asking, pair, critic: critic || festivalOn(save.day) === 'critic' };
    this.met = knowsMoon(save);
    // He has the napkin back by then.
    this.items = STORIES.filter((s) => holding(save, s.id) && !(s.id === 'napkin' && this.met)).map((s) => s.id);
    this.band = [...(save.tales.band?.has ?? [])];
    this.sought = missingParts(this.band).filter((p) => p !== 'voice' || opens?.id !== 'band');
    for (const id of this.items) this.want(id, false);
  }

  /** Something that can't get any further tonight, or that there is no time for, isn't worth a mention unless it is `fresh`. */
  private want(id: KeepsakeId, fresh: boolean): void {
    const ask = id === 'napkin' ? this.comes.stranger : id === 'letter' ? this.comes.critic : id === 'half' ? this.comes.asking || this.comes.pair : id !== 'thief' && id !== 'street' && this.comes.calm;
    if (ask || fresh || id === 'thief' || id === 'street') this.wanted.set(id, ask);
  }
  get quests(): Quest[] {
    return [...this.wanted].map(([id, ask]) => ({ id, art: this.art(id), ask, task: this.task(id), ...(id === 'street' ? { count: `${this.signed.length}/${BALANCE.stories.names}` } : {}), done: !this.items.includes(id) || (id === 'band' && !this.sought.some((p) => missingParts(this.band).includes(p))) || (id === 'thief' && this.looked.has(id)) || (id === 'half' && this.joined && !this.comes.pair) || (id === 'street' && this.signed.length >= BALANCE.stories.names) }));
  }
  /** What to do about something that is on the counter. */
  task(id: KeepsakeId): string {
    if (id === 'street') return signTask(this.signed.length);
    if (id === 'thief' && this.photos === THIRD) return CAT_TASK;
    if (id === 'half' && (this.joined || this.comes.asking)) return PHOTO_TASKS[this.joined ? 'both' : 'ask'];
    return id === 'band' && !this.sought.some((p) => missingParts(this.band).includes(p)) ? 'Found them! Next, a voice' : taskOf(id, this.sought);
  }
  /** What it looks like by now. */
  art(id: KeepsakeId): KeepArt { return id === 'letter' ? 'letterOpen' : id === 'half' && this.joined ? 'bothHalves' : id === 'street' && this.signed.length ? 'signed' : id; }
  /** The player has picked something up. */
  look(id: KeepsakeId): void { this.looked.add(id); }

  /** Photos of the thief so far. There is another every night. */
  get photos(): number { return Math.min(THIRD, (this.save.tales.thief?.n ?? 0) + 1); }
  /** Dollars that were gone from the jar this morning. */
  get stolen(): number { return this.save.tales.thief?.n && this.items.includes('thief') ? BALANCE.stories.stolen : 0; }

  /** The visitor has left, and what they brought stays. */
  begin(): void {
    if (!this.opening) return;
    const { id } = this.opening;
    if (id === 'band' && this.items.includes(id)) this.asked = true; else if (!this.items.includes(id)) { this.began = id; this.items.push(id); this.want(id, true); }
    this.opening = this.queue.shift() ?? null;
  }

  private end(id: KeepsakeId, at: string): void {
    this.ends.set(id, at);
    this.items = this.items.filter((x) => x !== id);
  }

  /** Holds something from the counter out to a customer. Returns whether they took it, and what they say or the cutscene that it starts. */
  give(id: KeepsakeId, o: Order): Given {
    const no = { took: false, lines: this.quietly(o) ? STRANGER.silent : [hintFrom(HINTS[id], o.who.id, o.id)] };
    if (!this.items.includes(id)) return no;
    if (id === 'napkin') {
      if (!o.secret) return no;
      o.secret = 'read';
      this.met = true;
      this.items = this.items.filter((x) => x !== id);
      return { took: true, lines: [], scene: 'napkin' };
    }
    if (id === 'bribe') {
      if (o.who.id !== 'viktor') return no;
      this.end(id, 'told');
      return { took: true, lines: [], scene: 'bribe' };
    }
    if (id === 'half') {
      if (this.joined) return { took: false, lines: [(this.comes.pair && PAIR.own[o.who.id]) || PAIR.joined[o.id % 2]] };
      if (o.who.id !== WITNESS) return no;
      if (!this.comes.asking) return no;
      // She puts it back down with the rest of it.
      this.joined = true;
      return { took: true, lines: [], scene: 'half' };
    }
    if (id === 'letter' || id === 'street') return no;
    // Nobody can be blamed for it once the cat is in the picture.
    if (id === 'thief' && this.photos === THIRD && !o.secret) return { took: false, lines: [CLEARLY_OWN[o.who.id] ?? CLEARLY[o.id % CLEARLY.length]] };
    if (id === 'band') return this.audition(o);
    if (id === 'parcel' && o.who.id === OWNER) { this.end(id, OWNER); return { took: true, lines: [], scene: 'parcel' }; }
    // Anybody else says whose it might be, but gives in if they are asked twice, unless they are too grand for it.
    if (o.exact || o.secret) return no;
    if (!this.refused.has(o.who.id)) { this.refused.add(o.who.id); return no; }
    this.end(id, o.who.id);
    if (id === 'thief') return { took: true, lines: [WRONGLY_OWN[o.who.id] ?? WRONGLY], blamed: true };
    return { took: true, lines: THANKS[o.who.id] ?? ANYBODY };
  }

  /** Whether it is him, on a night before he has told anybody his name. */
  quietly(o: Order): boolean { return !!o.secret && !this.comes.pair && !this.met; }
  /** He has said what he is called. */
  introduce(o: Order): void { this.met = true; o.who = { ...o.who, name: MOON }; }

  /** Plays somebody the tape. */
  private audition(o: Order): Given {
    const { id } = o.who;
    const no = { took: false, lines: [hintFrom(this.sought.every((p) => p === 'voice') ? VOICE_HINTS : HINTS.band, id, o.id)] };
    if (id === 'bex') return { took: false, lines: ['I’m already in it! It’s MY band!'] };
    if (this.band.includes(id)) return { took: false, lines: ['I’m already in! Who else have we got?'] };
    const part = PARTS.find((p) => p.who.includes(id));
    if (!part) return no;
    if (!missingParts(this.band).includes(part.id)) return { took: false, lines: ['You’ve found somebody? They’ll be great.'] };
    if (id === SHY.who && !this.refused.has(id)) { this.refused.add(id); return { took: false, lines: [SHY.line] }; }
    this.band.push(id);
    if (missingParts(this.band).length) return { took: false, lines: [JOINING[id]], joined: true };
    const voice = PARTS.find((p) => p.id === 'voice')!.who.find((x) => this.band.includes(x))!;
    this.end('band', voice);
    return { took: true, lines: [], scene: voice === 'luna' ? 'bandLuna' : 'bandSooah' };
  }

  /** What somebody says about it all, once they have ordered. */
  ordered(o: Order): string[] | null {
    if (o.secret) return o.secret === 'unread' ? STRANGER.hint : null;
    const remark = o.exact ? undefined : this.items.filter((id) => id !== 'half' || !this.joined).map((id) => REMARKS[id]?.[o.who.id]).filter(Boolean).pop();
    if (remark) return [remark];
    const later = this.afterwards(o.who.id);
    return later ? [later[this.save.day % later.length]] : null;
  }

  /** What somebody has to say about a story that is over. */
  private afterwards(who: string): string[] | null {
    const { save } = this;
    const lost = hummer(save);
    if (lost && who === OWNER) return AFTERWARDS.lost;
    if (lost === who) return AFTERWARDS.hum;
    // Not every time, or it wears thin.
    if (save.day % 2) {
      if (who === blamed(save)) return AFTERWARDS.blamed;
      if (who === WITNESS && reunited(save)) return AFTERWARDS.half;
      if (who === 'goh' && streetSaved(save)) return AFTERWARDS.goh;
      if (who === 'critic' && hasReview(save)) return AFTERWARDS.letter;
      if (who === 'bex' && singer(save)) return AFTERWARDS.band;
    }
    const bribe = ended(save, 'bribe')?.at;
    if (!bribe || (who !== 'ruby' && who !== 'viktor')) return null;
    return AFTERWARDS[`${who}${bribe === 'burnt' ? (who === 'ruby' ? 'Glad' : 'Hurt') : who === 'viktor' ? 'Glad' : 'Cold'}`];
  }

  /** One of the two who opened the shop, on the night that they are both here. */
  private partner(o: Order): boolean { return this.comes.pair && (!!o.secret || o.who.id === WITNESS); }
  /** Neither of them leaves before the other has eaten. */
  lingers(o: Order): boolean { return this.partner(o) && (this.both.size < 2 || this.telling.size > 0); }

  /** Somebody has finished eating, which may settle something. */
  eaten(o: Order): void {
    const { fine, sign, names } = BALANCE.stories, { total } = o.result!;
    if (this.items.includes('street') && !o.secret) {
      if (o.who.id !== 'goh') { if (total >= sign && !this.signed.includes(o.who.id)) this.signed.push(o.who.id); }
      else if (this.signed.length >= names) { this.end('street', 'saved'); this.telling.set(o, 'street'); }
    }
    if (this.partner(o)) {
      this.both.set(o.who.id, total >= fine);
      if (this.both.size < 2 || [...this.both.values()].includes(false)) return;
      this.end('half', 'mended');
      this.telling.set(o, hasReview(this.save) ? 'together' : 'reunited');
    } else if (o.secret) {
      const right = !o.result!.mistakes.length;
      this.ends.set('napkin', right ? 'right' : 'wrong');
      if (right) this.telling.set(o, this.met ? 'owner' : 'guessed');
      if (right || this.met) this.introduce(o);
    } else if (o.critic && this.items.includes('letter')) {
      // It has to be about as good as it was.
      if (o.result!.total < BALANCE.stories.loved) return;
      this.telling.set(o, 'critic');
      this.end('letter', 'read');
    }
    else if (o.who.id === 'viktor' && this.items.includes('bribe')) this.end('bribe', isBurnt(o) ? 'burnt' : 'fair');
  }
  /** What they say then. */
  after(o: Order): string[] | null {
    if (this.partner(o)) return this.telling.has(o) ? null : (this.both.size < 2 ? PAIR.first : PAIR.wrong)[o.who.id];
    if (o.who.id === 'goh' && this.items.includes('street')) return GOH_WAITS;
    if (o.secret) return this.ends.get('napkin') === 'wrong' ? (this.met ? STRANGER.wrong : STRANGER.silent) : this.telling.get(o) === 'guessed' ? STRANGER.silent : STRANGER.right;
    if (o.critic && this.items.includes('letter')) return CRITIC_SAYS.bad;
    const end = this.ends.get('bribe');
    return o.who.id === 'viktor' && (end === 'burnt' || end === 'fair') ? VIKTOR[end] : null;
  }

  /** Writes the night down. Returns what is in the paper. `nameOf` is what a customer is called. */
  bank(nameOf: (id: string) => string): Ending[] {
    const { save } = this;
    const { day } = save;
    if (this.began) save.tales[this.began] = { at: 'held', day };
    const { band, thief, half, street } = save.tales;
    if (half?.at === 'held' && this.joined && !half.n) { half.n = 1; half.day = day; }
    if (street?.at === 'held') street.has = [...this.signed];
    if (band?.at === 'held') { band.has = [...this.band]; if (this.asked) band.n = 1; }
    if (thief?.at === 'held' && !this.ends.has('thief')) {
      // Nobody was blamed for it, so the third photo gives it away.
      thief.n = this.photos;
      save.money = Math.round(Math.max(0, save.money - BALANCE.stories.stolen) * 100) / 100;
      if (thief.n >= THIRD) this.end('thief', 'cat');
    }
    const paper = [...this.ends].map(([id, at]) => {
      // A stranger who didn't get his usual comes back for it, and leaves the napkin.
      save.tales[id] = at === 'wrong' ? { at: 'held', day, n: this.met ? MET : 1 } : { at, day };
      const ending = endingOf(id, at, endsWith(id, at) ? nameOf(at) : '');
      if (ending.star) save.stars[ending.star] = Math.min(BALANCE.stars.max, (save.stars[ending.star] ?? 0) + 1);
      save.money = Math.round((save.money + (ending.pay ?? 0)) * 100) / 100;
      return ending;
    });
    // He told somebody who he is, but never got to eat.
    if (save.tales.napkin?.at === 'held' && this.met && save.tales.napkin.n !== MET) save.tales.napkin = { at: 'held', day, n: MET };
    settle(save);
    return paper;
  }
}

/** How many are in the last photograph. Before the story had an end, there were only two. */
export const ALL_THREE = 3;
/** The old partners have seen what became of their shop, and hang a photograph in it. Returns what the paper says about it. */
export function finishShop(save: Save): Ending {
  save.tales.shop = { at: 'whole', day: save.day, n: ALL_THREE };
  const ending = endingOf('shop', 'whole', '');
  save.money = Math.round((save.money + (ending.pay ?? 0)) * 100) / 100;
  return ending;
}

/** Stories as they would stand on a day, for starting there in development. `how` picks other endings, as in `parcel:minji,bribe:burnt`. */
export function talesBefore(day: number, how: string | null = null): Tales {
  const ended: Record<KeepsakeId, string> = { parcel: OWNER, napkin: 'right', bribe: 'fair', letter: 'read', band: 'sooah', thief: 'cat', half: 'mended', street: 'saved' };
  for (const pair of how?.split(',') ?? []) { const [id, at] = pair.split(':'); if (id in ended && at) ended[id as KeepsakeId] = at; }
  const usually: Record<KeepsakeId, [begins: number, ends: number]> = { parcel: [4, 4], napkin: [6, 7], letter: [13, 14], band: [10, 11], half: [16, 17], thief: [21, 23], bribe: [26, 26], street: [29, 29] };
  const out: Tales = {};
  for (const { id } of STORIES) {
    const [begins, ends] = usually[id];
    if (day > ends) out[id] = { at: ended[id], day: ends };
    else if (day > begins) out[id] = { at: 'held', day: begins, ...(id === 'thief' ? { n: day - begins } : id === 'band' ? { has: ['dae', 'kofi'] } : id === 'half' ? { n: 1 } : {}) };
  }
  if (day > NIGHTS) out.shop = { at: 'whole', day: NIGHTS, n: ALL_THREE };
  return out;
}
