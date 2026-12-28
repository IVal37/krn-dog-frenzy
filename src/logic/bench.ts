import { isEmpty } from './dog';
import { orderOf, toMake } from './shift';
import type { Order, Shift } from './shift';

/** The stations with a board: raw dogs get their fillings, batter and coating at Build, and fried ones the rest at Finish. Both are named after the stage of the dogs that they are for. */
export type BoardId = 'prep' | 'finish';
export const isBoard = (at: string): at is BoardId => at === 'prep' || at === 'finish';

/** Something has already been put on it since it got here. */
export const begun = (o: Order): boolean => (o.stage === 'finish' ? o.dog.log.some((id) => o.dog.layers[id]?.some((v) => v > 0)) : !isEmpty(o.dog));
export const FINISH_THIS = 'Finish this dog first';

/**
 * The two boards, and the dog on each. The big ticket is always the one for the dog on the board. A fried dog only comes
 * onto the one at Finish when the player picks it, and then stays until it is sent out or, before anything has gone on it,
 * until another is picked in its place.
 */
export class Bench {
  private on: Record<BoardId, Order | null> = { prep: null, finish: null };

  constructor(private shift: Shift) {}

  /** The dog on the board at a station, if it is still being worked on there. */
  held(at: BoardId): Order | null {
    // One that has left has to be picked again if it comes back.
    if (this.on[at]?.stage !== at) this.on[at] = null;
    return this.on[at];
  }
  /** Whether a dog is on the board of the station that it belongs at. */
  has(o: Order): boolean { return isBoard(o.stage) && this.held(o.stage) === o; }
  /** Nothing else can come onto the board at Finish until the dog there leaves. */
  get locked(): boolean { const o = this.held('finish'); return !!o && begun(o); }
  /** Fried dogs waiting their turn. The one on the board has left the rack. */
  get rack(): Order[] { const on = this.held('finish'); return this.shift.at('finish').filter((o) => o !== on); }
  /** The same at Fry, where one that hasn't been started can still go back in the oil. */
  get cooked(): Order[] { return this.locked ? this.rack : this.shift.at('finish'); }

  /** Why a dog can't come onto the board just now, or null when it can. */
  why(o: Order): string | null {
    return o.stage === 'finish' && !this.has(o) && this.locked ? FINISH_THIS : null;
  }

  /** Brings a dog onto its board in place of the one there. Says why not if it can't. */
  put(o: Order): string | null {
    const no = this.why(o);
    if (!no && isBoard(o.stage)) this.on[o.stage] = o;
    return no;
  }

  /**
   * Settles what is on the board when the player gets to a station, and returns the ticket to bring up. Fried dogs are
   * never picked for them: those wait on the shelf, with no ticket up, until one is tapped.
   */
  arrive(at: BoardId, active: Order | null): Order | null {
    const held = this.held(at);
    if (at === 'finish') return held ?? (this.rack.length ? null : active);
    if (held && begun(held)) return held;
    const own = active && [active, ...orderOf(active)].find((o) => o.stage === 'prep');
    this.on.prep = own ?? this.shift.at('prep')[0] ?? null;
    return this.on.prep ?? active;
  }

  /** The earliest order with something left to do: what to get on with once one has been sent out. */
  get next(): Order | null {
    const o = this.shift.tickets.filter((x) => x.stage !== 'ready' || toMake(x)).sort((a, b) => a.id - b.id)[0] ?? null;
    // Its turn on the board comes after the dog that was picked to be finished there.
    return o?.stage === 'finish' ? this.held('finish') ?? o : o;
  }

  /** Walking off from Build leaves the dog on the board, unless it is still an empty skewer. */
  leave(): void { const o = this.held('prep'); if (o && !begun(o)) this.on.prep = null; }
}
