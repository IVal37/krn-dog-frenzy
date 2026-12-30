import { BALANCE } from '../data/balance';
import { CHATTER, voicesOf } from '../data/chatter';
import type { Chat, Role } from '../data/chatter';
import { TELLS } from '../data/tells';
import type { Moment, Tell, Verdict } from '../data/tells';
import { overheard } from './book';
import type { Order, Shift } from './shift';
import type { Rng } from './tickets';

/** Everyone at the counter in the order they stand, with null for anyone busy with something else, such as eating. */
export type Line = (Order | null)[];
const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
type Night = Pick<Shift, 'save' | 'festival' | 'twist' | 'heard'>;

const visited = (o: Order, { save }: Night): boolean => o.who.id in save.stars;

function plays(role: Role, o: Order, night: Night): boolean {
  // The stranger only says what his story needs him to.
  if (o.secret) return false;
  if (role === o.who.id) return visited(o, night) || o.critic;
  // A closer who is new to the stall, or a critic, keeps to themselves.
  if (o.exact && !visited(o, night)) return false;
  return role === 'any' || (role === 'new' ? !visited(o, night) : role === o.who.look.temper);
}

function allowed(chat: Chat, { save, festival, twist, heard }: Night): boolean {
  if (heard.includes(chat.id) || (chat.once && chat.id in save.heard) || save.day < (chat.day ?? 1)) return false;
  if (chat.night && chat.night !== festival && chat.night !== twist) return false;
  return (chat.after ?? []).every((id) => id in save.heard);
}

export interface Casting { chat: Chat; cast: [Order, Order] }
/** Every conversation that could happen between neighbours in the line. */
export function castings(line: Line, night: Night, chats = CHATTER): Casting[] {
  const pairs = line.slice(1).flatMap((b, i) => { const a = line[i]; return a && b ? [[a, b], [b, a]] as [Order, Order][] : []; });
  return chats.filter((chat) => allowed(chat, night))
    .flatMap((chat) => pairs.filter((pair) => pair.every((o, i) => plays(chat.cast[i], o, night))).map((cast) => ({ chat, cast })));
}

/** Whether hearing this would earn a stamp for the Gossip page. */
export const earns = ({ chat, cast }: Casting, { save, heard }: Night): boolean =>
  cast.some((o) => chat.cast.includes(o.who.id) && !overheard(save, o.who.id).length && !voicesOf(o.who.id).some((c) => heard.includes(c.id)));

/** The rarer the chance to say something, the likelier it is to be picked. What was heard lately is unlikely. */
const rarity = (role: Role, o: Order): number => (role === 'any' ? 0 : BALANCE.chatter[role === o.who.id ? 'named' : 'mood']);
const staleness = (id: string, { save }: Night): number => (id in save.heard ? clamp((save.day - save.heard[id]) / BALANCE.chatter.forget, 0.05, 1) : 1);

function choose<T>(all: T[], weigh: (x: T) => number, rng: Rng): T | null {
  const weights = all.map(weigh);
  let at = rng() * weights.reduce((a, b) => a + b, 0);
  return all.find((_, i) => (at -= weights[i]) < 0) ?? all[all.length - 1] ?? null;
}

export function pickChat(line: Line, night: Night, rng: Rng, chats = CHATTER): Casting | null {
  const { mood, stamp } = BALANCE.chatter;
  return choose(castings(line, night, chats), (x) =>
    (1 + (x.chat.night ? mood : 0) + x.cast.reduce((sum, o, i) => sum + rarity(x.chat.cast[i], o), 0)) * (earns(x, night) ? stamp : 1) * staleness(x.chat.id, night), rng);
}

/** How a customer would describe what they were served, from its score. The same marks decide how they look. */
export const verdict = (score: number): Verdict => (score >= 80 ? 'good' : score < 50 ? 'bad' : 'fine');

/** Something for a customer to tell the player at this moment. */
export function pickTell(o: Order, when: Moment, night: Night, rng: Rng, score = 100, tells = TELLS): Tell | null {
  const able = tells.filter((x) => x.when === when && (!x.how || x.how === verdict(score)) && !night.heard.includes(x.id) && plays(x.who, o, night));
  return choose(able, (x) => (1 + rarity(x.who, o)) * staleness(x.id, night), rng);
}

/** What is being said, by whom, and for how many seconds so far out of how many. */
export interface Saying { by: Order; text: string; t: number; lasts: number;
  /** Said to the player, rather than to the next person in line. */
  toYou: boolean;
  /** The last line of something that earns a stamp. */
  stamps: boolean }

interface Talk { id: string; lines: string[]; n: number; t: number;
  /** Two people taking turns, or one talking to the player. */
  cast: Order[];
  /** Set for a conversation between two people. */
  casting: Casting | null;
  /** They have eaten, so they are no longer in the line. */
  after: boolean }

/**
 * Runs everything that is said at the counter, one line at a time, while the player is there to hear it. People in the
 * line talk to each other, and now and then a customer has one thing to tell the player.
 */
export class Chatter {
  private talk: Talk | null = null;
  /** Conversations that were interrupted, to be picked up again. */
  private held: Talk[] = [];
  private wait: number = BALANCE.chatter.first;
  /** When each customer means to say something to the player, or null if they don't, or once they have. */
  private plans = new Map<Order, Moment | null>();
  private fresh = false;
  /** Somebody has started a line. */
  onSay: (s: Saying) => void = () => {};

  constructor(private shift: Shift, private rng: Rng = Math.random) {}

  /** Seconds a line stays up, by how long it takes to read. */
  /** A silence needs longer than it takes to read. */
  static readonly lasts = (text: string): number => (text === '…' ? 1.5 : 0) + BALANCE.chatter.read.base + text.length * BALANCE.chatter.read.letter;

  get saying(): Saying | null {
    const { talk } = this;
    if (!talk) return null;
    const text = talk.lines[talk.n];
    const { casting } = talk;
    return {
      by: talk.cast[talk.n % talk.cast.length], text, t: talk.t, lasts: Chatter.lasts(text), toYou: !casting,
      stamps: !!casting && talk.n === talk.lines.length - 1 && earns(casting, this.shift),
    };
  }

  private plan(o: Order): Moment | null {
    if (!this.plans.has(o)) this.plans.set(o, (['order', 'wait', 'after'] as const)[Math.floor((this.rng() / BALANCE.chatter.talkers) * 3)] ?? null);
    return this.plans.get(o)!;
  }

  private start(talk: Omit<Talk, 'n' | 't'>): void {
    if (this.talk) this.held.push({ ...this.talk, t: 0 });
    this.talk = { ...talk, n: 0, t: 0 };
    this.fresh = true;
  }
  /** Goes back to whatever was interrupted, or lets it be quiet for a while. */
  private stop(quiet: number): void {
    this.talk = this.held.pop() ?? null;
    this.fresh = true;
    this.wait = quiet;
  }

  private tell(o: Order, when: Moment, score?: number): number {
    const tell = pickTell(o, when, this.shift, this.rng, score);
    if (!tell) return 0;
    this.plans.set(o, null);
    this.start({ id: tell.id, lines: tell.lines, cast: [o], casting: null, after: when === 'after' });
    return tell.lines.reduce((sum, l) => sum + Chatter.lasts(l), 0);
  }

  /** Somebody says something that matters to a story, whatever else is going on. Returns how many seconds they need. */
  speak(o: Order, lines: string[]): number {
    this.plans.set(o, null);
    this.start({ id: `story-${o.who.id}`, lines, cast: [o], casting: null, after: o.stage === 'served' });
    return lines.reduce((sum, l) => sum + Chatter.lasts(l), 0);
  }

  /** Whatever was being said no longer makes sense. */
  hush(): void { if (this.talk) this.stop(BALANCE.chatter.first); }

  /** A customer has just finished giving their order. */
  ordered(o: Order): void { if (this.plan(o) === 'order') this.tell(o, 'order'); }

  /** A customer has finished eating. Anything they never got to say comes out now. Returns how many seconds they need. */
  ate(o: Order, score: number): number {
    if (this.plan(o) === null || this.talk?.after) return 0;
    return this.tell(o, 'after', score);
  }

  /** The player looked away, so whoever was speaking starts their line again, unless they were on their way out. */
  again(): void {
    if (this.talk?.after) this.stop(BALANCE.chatter.first);
    if (this.talk) { this.talk.t = 0; this.fresh = true; }
    this.wait = Math.min(this.wait, BALANCE.chatter.first);
  }

  /** Nobody chats while something is in front of them, going by `hidden`. */
  update(dt: number, line: Line, hidden: (o: Order) => boolean = () => false): void {
    const { shift } = this;
    const { first, gap, toYou } = BALANCE.chatter;
    // Cut short when one of them gets their food. It can come up again another time.
    while (this.talk && !this.talk.after && !this.talk.cast.every((o) => line.includes(o))) this.stop(first);
    const { talk } = this;
    if (talk && !talk.after && talk.cast.some(hidden)) { talk.t = 0; this.fresh = true; return; }
    if (talk) {
      if (this.fresh) { this.fresh = false; this.onSay(this.saying!); }
      talk.t += dt;
      if (talk.t < Chatter.lasts(talk.lines[talk.n])) return;
      talk.t = 0;
      this.fresh = true;
      if (++talk.n < talk.lines.length) return;
      shift.heard.push(talk.id);
      this.stop(gap[0] + this.rng() * (gap[1] - gap[0]));
      return;
    }
    line = line.map((o) => (o && !hidden(o) ? o : null));
    if (!line.some((o) => o)) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const chat = pickChat(line, shift, this.rng);
    const teller = line.find((o) => o && this.plan(o) === 'wait');
    if (teller && (!chat || this.rng() < toYou) && this.tell(teller, 'wait')) return;
    if (chat) this.start({ id: chat.chat.id, lines: chat.chat.lines, cast: chat.cast, casting: chat, after: false });
    else this.wait = first;
  }
}
