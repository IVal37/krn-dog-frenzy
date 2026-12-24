import type { StationId } from '../app';
import { item } from '../data/ingredients';
import { STEP_IDS } from '../data/lessons';
import type { StepId } from '../data/lessons';
import { rowsFor } from './dog';
import type { Dog, Slot } from './dog';
import { mean, spreadPercent } from './grid';
import type { Order, Stage } from './shift';

/** Where an order is worked on at each stage. */
export const HOME: Record<Stage, StationId> = {
  queue: 'order', prep: 'prep', rack: 'fry', frying: 'fry', finish: 'finish', ready: 'order', served: 'order',
};

/** Something the player is about to do that the tutorial may want done differently. */
export type Act =
  | { do: 'pick'; id: string }
  | { do: 'slot'; slot: Slot }
  | { do: 'flip' | 'pull' | 'send' | 'plate' };

export interface Lesson {
  step: StepId;
  /** Position in the lesson, from 1. */
  n: number;
  /** Set when the player has to change station before they can do the step. */
  go: StationId | null;
}

const EVEN = 80;
const PLENTY = 0.95;

/**
 * Works out what the player should do next by looking at the order itself, so binning
 * a dog or wandering off always leads back to the right step.
 */
export class Tutorial {
  private readTicket = false;
  private over = false;
  private dog: Dog;
  /** Layers finished on this dog. Kept, so an extra swirl never sends the player back. */
  private settled = new Map<string, number>();

  /** `green` is how long a side cooks before it reaches the green window. It may be flipped or taken out from then on.
   *  `onBoard` says whether the dog has been pulled off the rack at Finish. */
  constructor(readonly order: Order, private green: number, private onBoard: () => boolean = () => true) { this.dog = order.dog; }

  get done(): boolean { return this.over; }
  /** How even a finished layer was at the moment it counted as finished. */
  evenness(id: string): number { return this.settled.get(id) ?? 0; }

  /** The Next button on the ticket and score steps. */
  next(step: StepId): void {
    if (step === 'ticket') this.readTicket = true;
    if (step === 'score') this.over = true;
  }

  private covered(id: string): boolean {
    if (this.settled.has(id)) return true;
    const grid = this.order.dog.layers[id];
    if (!grid) return false;
    const rows = rowsFor(item(id).category);
    const even = spreadPercent(grid, rows);
    if (even < EVEN && mean(grid, rows) < PLENTY) return false;
    this.settled.set(id, even);
    return true;
  }

  private step(tool: string | null): StepId {
    const { order: o } = this;
    const { dog, ticket: t } = o;
    switch (o.stage) {
      case 'queue': return 'take';
      case 'prep':
        if (!dog.top) return 'top';
        if (!dog.bottom) return 'bottom';
        if (!this.covered(t.batter)) return tool === t.batter ? 'swirl' : 'batter';
        if (!this.covered(t.coating)) return tool === t.coating ? 'roll' : 'coating';
        return 'send';
      case 'rack': return 'drop';
      case 'frying': {
        const here = dog.cook[dog.side] >= this.green;
        const other = dog.cook[dog.side ? 0 : 1] >= this.green;
        return here ? (other ? 'pull' : 'flip') : other ? 'cook2' : 'cook1';
      }
      case 'finish':
        if (!this.onBoard()) return 'choose';
        if (!this.covered(t.finish[0])) return tool === t.finish[0] ? 'drizzle' : 'sauce';
        return 'plate';
      case 'ready': return 'serve';
      case 'served': return 'score';
    }
  }

  lesson(station: StationId, tool: string | null): Lesson {
    const { order: o } = this;
    if (o.dog !== this.dog) {
      this.dog = o.dog;
      this.settled.clear();
    }
    // Walking off to another station counts as having read the ticket.
    if (o.stage !== 'queue' && station !== 'order') this.readTicket = true;
    const step = o.stage === 'prep' && !this.readTicket ? 'ticket' : this.step(tool);
    const go = step !== 'ticket' && HOME[o.stage] !== station ? HOME[o.stage] : null;
    return { step, n: STEP_IDS.indexOf(step) + 1, go };
  }

  /** A message when `act` is not what this step needs, or null to let it happen. */
  refuse(act: Act, station: StationId, tool: string | null): string | null {
    const { ticket: t } = this.order;
    const { step } = this.lesson(station, tool);
    const wants: Partial<Record<StepId, string>> = {
      top: t.top, bottom: t.bottom, batter: t.batter, swirl: t.batter, coating: t.coating, roll: t.coating,
      send: t.coating, sauce: t.finish[0], drizzle: t.finish[0], plate: t.finish[0],
    };
    switch (act.do) {
      case 'pick': {
        const want = wants[step];
        return !want || act.id === want ? null : step === 'send' ? 'All done here. Drag the dog by its stick to the tray'
          : step === 'plate' ? 'All done here. Drag the dog by its stick to the plate' : `Not that one yet. Use the ${item(want).name.toLowerCase()}`;
      }
      case 'slot':
        if (step === 'top') return act.slot === 'top' ? null : 'That one goes on the left half';
        if (step === 'bottom') return act.slot === 'bottom' ? null : 'That one goes on the right half';
        return null;
      case 'flip':
        return step === 'flip' ? null : step === 'pull' ? 'Both sides are done. Drag it to Finish' : 'Not yet. Wait for the needle to reach the green';
      case 'pull':
        return step === 'pull' ? null : step === 'flip' ? 'Tap it to flip it first. The other side is still raw' : 'Not yet. Wait for the needle to reach the green';
      case 'send':
        return step === 'send' ? null : 'Finish coating the dog first';
      case 'plate':
        return step === 'plate' ? null : 'The ketchup goes on first';
    }
  }
}
