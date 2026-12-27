import { isEmpty } from './dog';
import { orderOf, toMake } from './shift';
import type { Order, Shift } from './shift';

/** Whether a dog is worked on at the Build station: raw ones waiting for their fillings, batter and coating, and fried ones for the rest. */
export const onBuild = (o: Order | null | undefined): o is Order => o?.stage === 'prep' || o?.stage === 'finish';

/** Something has already been put on it since it got here. */
export const begun = (o: Order): boolean => (o.stage === 'finish' ? o.dog.log.some((id) => o.dog.layers[id]?.some((v) => v > 0)) : !isEmpty(o.dog));
export const FINISH_THIS = 'Finish this dog first';

/**
 * The one board at the Build station, and the dog on it. The big ticket is always the one for that dog. A fried dog only
 * comes onto it when the player picks it, and then stays until it is sent out or, before anything has gone on it, until
 * another is picked in its place.
 */
export class Bench {
  private on: Order | null = null;

  constructor(private shift: Shift) {}

  /** The dog on the board, if it is still being built. */
  get held(): Order | null {
    // One that has left has to be picked again if it comes back.
    if (!onBuild(this.on)) this.on = null;
    return this.on;
  }
  /** Nothing else can come on until it leaves. */
  get locked(): boolean { const o = this.held; return o?.stage === 'finish' && begun(o); }
  /** Fried dogs waiting their turn. The one on the board has left the rack. */
  get rack(): Order[] { return this.shift.at('finish').filter((o) => o !== this.held); }
  /** The same at Fry, where one that hasn't been started can still go back in the oil. */
  get cooked(): Order[] { return this.shift.at('finish').filter((o) => o !== this.held || !this.locked); }

  /** Why a dog can't come onto the board just now, or null when it can. */
  why(o: Order): string | null {
    return o !== this.held && this.locked ? FINISH_THIS : null;
  }

  /** Brings a dog onto the board in place of the one there. Says why not if it can't. */
  put(o: Order): string | null {
    const no = this.why(o);
    if (!no && onBuild(o)) this.on = o;
    return no;
  }

  /**
   * Settles what is on the board when the player gets here, and returns the ticket to bring up. Fried dogs are never
   * picked for them: those wait on the shelf, with no ticket up, until one is tapped.
   */
  arrive(active: Order | null): Order | null {
    const { held } = this;
    if (held && (held.stage === 'finish' || begun(held))) return held;
    this.on = null;
    const waiting = this.rack.length > 0;
    const own = active && active.stage !== 'finish' ? [active, ...orderOf(active)].find((o) => o.stage === 'prep') : null;
    const raw = own ?? (waiting ? null : this.shift.at('prep')[0]);
    if (raw) { this.on = raw; return raw; }
    return waiting ? null : active;
  }

  /** What to go back to once something has been served: the dog left half done. */
  get unfinished(): Order | null { const o = this.held; return o && begun(o) ? o : null; }

  /** The earliest order with something left to do: what to get on with once one has been sent out. */
  get next(): Order | null {
    const o = this.shift.tickets.filter((x) => x.stage !== 'ready' || toMake(x)).sort((a, b) => a.id - b.id)[0] ?? null;
    // Its turn on the board comes after the dog that was picked to be finished there.
    return onBuild(o) && this.held?.stage === 'finish' ? this.held : o;
  }

  /** Walking off leaves the dog on the board, unless it is still an empty skewer. */
  leave(): void { if (this.held?.stage !== 'finish' && !this.unfinished) this.on = null; }
}
