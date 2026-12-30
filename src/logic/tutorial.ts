import type { StationId } from '../app';
import { item } from '../data/ingredients';
import { layerDone } from './checks';
import { STEP_IDS } from '../data/lessons';
import type { StepId } from '../data/lessons';
import { rowsFor } from './dog';
import type { Dog, Slot } from './dog';
import { spreadPercent } from './grid';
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

/**
 * Works out what the player should do next by looking at the order itself, so binning
 * a dog or wandering off always leads back to the right step.
 */
export class Tutorial {
  private begun = false;
  private readTicket = false;
  private over = false;
  private dog: Dog;
  /** Layers finished on this dog. Kept, so an extra swirl never sends the player back. */
  private settled = new Map<string, number>();

  /** `green` is how long a side cooks before it reaches the green window. It may be flipped or taken out from then on. */
  constructor(readonly order: Order, private green: number) { this.dog = order.dog; }

  get done(): boolean { return this.over; }
  /** How even a finished layer was at the moment it counted as finished. */
  evenness(id: string): number { return this.settled.get(id) ?? 0; }

  /** The Next button on the steps with nothing to do. */
  next(step: StepId): void {
    if (step === 'start') this.begun = true;
    if (step === 'ticket') this.readTicket = true;
    if (step === 'score') this.over = true;
  }

  private covered(id: string): boolean {
    if (this.settled.has(id)) return true;
    if (layerDone(this.order.dog, id) < 1) return false;
    this.settled.set(id, spreadPercent(this.order.dog.layers[id], rowsFor(item(id).category)));
    return true;
  }

  private step(tool: string | null, boarded: boolean): StepId {
    const { order: o } = this;
    const { dog, ticket: t } = o;
    switch (o.stage) {
      case 'queue': return this.begun ? 'take' : 'start';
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
        if (!boarded) return 'board';
        if (!this.covered(t.finish[0])) return tool === t.finish[0] ? 'drizzle' : 'sauce';
        return 'plate';
      case 'ready':
      case 'served': return 'score';
    }
  }

  /** `boarded` is whether the dog is on its board, which a fried one has to be put on. */
  lesson(station: StationId, tool: string | null, boarded = true): Lesson {
    const { order: o } = this;
    if (o.dog !== this.dog) {
      this.dog = o.dog;
      this.settled.clear();
    }
    // Walking off to another station counts as having read the ticket.
    if (o.stage !== 'queue' && station !== 'order') this.readTicket = true;
    const step = o.stage === 'prep' && !this.readTicket ? 'ticket' : this.step(tool, boarded);
    const go = step !== 'ticket' && HOME[o.stage] !== station ? HOME[o.stage] : null;
    return { step, n: STEP_IDS.indexOf(step) + 1, go };
  }

  /** A message when `act` is not what this step needs, or null to let it happen. */
  refuse(act: Act, station: StationId, tool: string | null, boarded = true): string | null {
    const { ticket: t } = this.order;
    const { step } = this.lesson(station, tool, boarded);
    const wants: Partial<Record<StepId, string>> = {
      top: t.top, bottom: t.bottom, batter: t.batter, swirl: t.batter, coating: t.coating, roll: t.coating,
      send: t.coating, sauce: t.finish[0], drizzle: t.finish[0], plate: t.finish[0],
    };
    switch (act.do) {
      case 'pick': {
        const want = wants[step];
        return !want || act.id === want ? null : step === 'send' ? 'All done. Tap the big button'
          : step === 'plate' ? 'All done. Tap the big button' : `First, the ${item(want).name.toLowerCase()}`;
      }
      case 'slot':
        if (step === 'top') return act.slot === 'top' ? null : 'Left side first';
        if (step === 'bottom') return act.slot === 'bottom' ? null : 'Now the right side';
        return null;
      case 'flip':
        return step === 'flip' ? null : step === 'pull' ? 'Both sides are done. Take it out' : 'Wait for the green';
      case 'pull':
        return step === 'pull' ? null : step === 'flip' ? 'Flip it first' : 'Wait for the green';
      case 'send':
        return step === 'send' ? null : 'Not finished yet';
      case 'plate':
        return step === 'plate' ? null : 'Ketchup first';
    }
  }
}
