import { isEmpty } from './dog';
import { orderOf } from './shift';
import type { Order, Shift } from './shift';

/** Where a dog lies on the board while it is worked on, and its ticket stays up with it. */
export type BenchId = 'prep' | 'finish';
export const isBench = (id: string): id is BenchId => id === 'prep' || id === 'finish';

/** Something has already been put on it at the station it is at. */
export const begun = (o: Order): boolean => (o.stage === 'finish' ? o.dog.log.some((id) => o.dog.layers[id]?.some((v) => v > 0)) : !isEmpty(o.dog));
export const FINISH_THIS = 'Finish this dog before choosing another one';

/**
 * Remembers which dog is on each board, so that looking after another one elsewhere doesn't swap it out.
 * At Finish the player pulls one off the rack. Until something is put on it, it can go back for another one.
 * After that it holds the board until it leaves for the counter, and the rack opens again once it is served.
 */
export class Bench {
  private on: Record<BenchId, Order | null> = { prep: null, finish: null };

  constructor(private shift: Shift) {}

  /** The dog a board is holding on to. At Prep that is only one that has been started. */
  held(at: BenchId): Order | null {
    const o = this.on[at];
    return o && o.stage === at && (at === 'finish' || begun(o)) ? o : null;
  }

  /** A finished dog waiting on the counter with nothing left to make for its customer. */
  get toServe(): Order | null { return this.shift.at('ready').find((o) => !this.shift.missing(o)) ?? null; }

  /** Fried dogs waiting on the rack, which stands at both Fry and Finish. The one on the board has left it. */
  get rack(): Order[] { const on = this.held('finish'); return this.shift.at('finish').filter((o) => o !== on); }

  /** Whether the next dog can be pulled off the rack at Finish. */
  get open(): boolean { return !this.held('finish') && !this.toServe; }

  /** Pulls a dog off the rack onto the board. */
  pull(o: Order): boolean {
    if (!this.open || o.stage !== 'finish') return false;
    this.on.finish = o;
    return true;
  }

  /** Lifts the dog off the Finish board and back onto the rack, so another can be chosen. Not once anything is on it. */
  putBack(): Order | null {
    const o = this.held('finish');
    if (!o || begun(o) || this.toServe) return null;
    this.on.finish = null;
    return o;
  }

  /** The ticket to bring up on arriving at a board. */
  arrive(at: BenchId, active: Order | null): Order | null {
    const held = this.held(at);
    if (held) return held;
    if (at === 'finish' && this.toServe) return this.toServe;
    const here = active?.stage === at ? active : null;
    // Someone's second dog follows their first.
    const o = here ?? (active && orderOf(active).find((x) => x.stage === at)) ?? this.shift.at(at)[0] ?? null;
    if (at === 'prep') this.on.prep = o;
    return o ?? active;
  }

  /** Why another ticket can't be brought up at a board just now, or null once it has been. */
  pick(at: BenchId, o: Order): string | null {
    const held = this.held(at);
    if (at === 'finish') {
      if (held && held !== o) {
        if (begun(held)) return FINISH_THIS;
        if (o.stage !== at) return `#${o.id} isn’t ready for Finish yet`;
      }
      if (!held && this.toServe && o.stage === at) return `Serve #${this.toServe.id} first`;
    }
    // While the rack is open this only shows whose dog is whose. It still has to be pulled.
    if (o.stage === at && (at === 'prep' || held)) this.on[at] = o;
    return null;
  }

  /** What to go back to: the dog left half done, nearest to being served first. */
  get unfinished(): Order | null { return this.held('finish') ?? this.held('prep'); }

  /** Forgets dogs that have moved on, been thrown away or gone back in the oil. */
  tidy(): void {
    for (const at of ['prep', 'finish'] as const) if (this.on[at]?.stage !== at) this.on[at] = null;
  }
}
