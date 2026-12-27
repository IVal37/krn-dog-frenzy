import { isEmpty } from './dog';
import { orderOf, toMake } from './shift';
import type { Order, Shift } from './shift';

/** Whether a dog is worked on at the Build station: raw ones waiting for their fillings, batter and coating, and fried ones for the rest. */
export const onBuild = (o: Order | null | undefined): o is Order => o?.stage === 'prep' || o?.stage === 'finish';

/** Something has already been put on it since it got here. */
export const begun = (o: Order): boolean => (o.stage === 'finish' ? o.dog.log.some((id) => o.dog.layers[id]?.some((v) => v > 0)) : !isEmpty(o.dog));
export const FINISH_THIS = 'Finish this dog first';

/**
 * The one board at the Build station, and the dog on it. The big ticket is always the one for that dog. A fried dog that
 * has been started holds the board until it is sent out. Until then, and with raw dogs, any other can be picked in
 * its place.
 */
export class Bench {
  private on: Order | null = null;

  constructor(private shift: Shift) {}

  /** The dog on the board, if it is still being built. */
  get held(): Order | null { return onBuild(this.on) ? this.on : null; }
  /** Nothing else can come on until it leaves. */
  get locked(): boolean { const o = this.held; return o?.stage === 'finish' && begun(o); }
  /** Fried dogs waiting their turn. The one on the board has left the rack. */
  get rack(): Order[] { return this.shift.at('finish').filter((o) => o !== this.held); }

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

  /** Chooses the dog to work on when the player gets here, and returns the ticket to bring up. */
  arrive(active: Order | null): Order | null {
    const { held } = this;
    const half = held && begun(held) ? held : null;
    if (this.locked) return held;
    const own = active && [active, ...orderOf(active)].filter(onBuild);
    const next = [
      // A fried dog goes ahead of one that is half built, as it is nearly done.
      own?.find((o) => o.stage === 'finish'), half, own?.[0],
      ...this.shift.at('finish'), ...this.shift.at('prep'),
    ].find((o) => o && !this.why(o));
    if (next) { this.on = next; return next; }
    this.on = null;
    return active;
  }

  /** What to go back to once something has been served: the dog left half done. */
  get unfinished(): Order | null { const o = this.held; return o && begun(o) ? o : null; }

  /** The earliest order with something left to do: what to get on with once one has been sent out. */
  get next(): Order | null {
    const o = this.shift.tickets.filter((x) => x.stage !== 'ready' || toMake(x)).sort((a, b) => a.id - b.id)[0] ?? null;
    // Its turn on the board comes after the dog that is being finished there.
    return o && onBuild(o) && this.why(o) ? this.held : o;
  }

  /** Walking off leaves a dog that has been started on the board. Any other goes back to wait with the rest. */
  leave(): void { if (!this.unfinished) this.on = null; }
}
