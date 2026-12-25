import { BALANCE } from '../data/balance';
import { CHATTER } from '../data/chatter';
import type { Chat, Role } from '../data/chatter';
import type { Order, Shift } from './shift';
import type { Rng } from './tickets';

/** Everyone at the counter in the order they stand, with null for anyone busy with something else, such as eating. */
export type Line = (Order | null)[];
type Night = Pick<Shift, 'save' | 'festival' | 'twist' | 'heard'>;

const visited = (o: Order, { save }: Night): boolean => o.who.id in save.stars;

function plays(role: Role, o: Order, night: Night): boolean {
  if (role === o.who.id) return visited(o, night);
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

/** The rarer the chance to say something, the likelier it is to be picked. What was heard lately is unlikely. */
function weigh({ cast, night, id }: Chat, { save }: Night): number {
  const { weights, forget } = BALANCE.chatter;
  const special = cast.filter((r) => r !== 'any').length + (night ? 1 : 0);
  return weights[Math.min(special, weights.length - 1)] * (id in save.heard ? Math.min(1, Math.max(0.05, (save.day - save.heard[id]) / forget)) : 1);
}

export function pickChat(line: Line, night: Night, rng: Rng, chats = CHATTER): Casting | null {
  const all = castings(line, night, chats);
  const weights = all.map((x) => weigh(x.chat, night));
  let at = rng() * weights.reduce((a, b) => a + b, 0);
  return all.find((_, i) => (at -= weights[i]) < 0) ?? all[all.length - 1] ?? null;
}

/** What is being said, by whom, and for how many seconds so far out of how many. */
export interface Saying { by: Order; text: string; t: number; lasts: number }

/** Runs the chatter in the line, one conversation at a time, while the player is there to hear it. */
export class Chatter {
  private talk: (Casting & { n: number; t: number }) | null = null;
  private wait: number = BALANCE.chatter.first;

  constructor(private shift: Shift, private rng: Rng = Math.random) {}

  /** Seconds a line stays up, by how long it takes to read. */
  static readonly lasts = (text: string): number => BALANCE.chatter.read.base + text.length * BALANCE.chatter.read.letter;

  get saying(): Saying | null {
    const { talk } = this;
    if (!talk) return null;
    const text = talk.chat.lines[talk.n];
    return { by: talk.cast[talk.n % 2], text, t: talk.t, lasts: Chatter.lasts(text) };
  }

  /** The player looked away, so whoever was speaking starts their line again. */
  again(): void {
    if (this.talk) this.talk.t = 0;
    this.wait = Math.min(this.wait, BALANCE.chatter.first);
  }

  update(dt: number, line: Line): void {
    const { talk, shift } = this;
    if (talk) {
      // Cut short when one of them gets their food. It can come up again another time.
      if (!talk.cast.every((o) => line.includes(o))) { this.talk = null; return; }
      talk.t += dt;
      if (talk.t < Chatter.lasts(talk.chat.lines[talk.n])) return;
      talk.t = 0;
      if (++talk.n < talk.chat.lines.length) return;
      shift.heard.push(talk.chat.id);
      this.talk = null;
      const { gap } = BALANCE.chatter;
      this.wait = gap[0] + this.rng() * (gap[1] - gap[0]);
      return;
    }
    if (!line.some((o, i) => o && line[i + 1])) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const next = pickChat(line, shift, this.rng);
    if (next) this.talk = { ...next, n: 0, t: 0 };
    else this.wait = BALANCE.chatter.first;
  }
}
