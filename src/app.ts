import type { Sound } from './audio';
import type { StepId } from './data/lessons';
import type { Bench } from './logic/bench';
import type { Order, Shift } from './logic/shift';
import type { Act } from './logic/tutorial';
import type { Carrier, Landing } from './render/drops';
import type { TrashBin } from './render/trash';
import type { Effects } from './render/effects';
import type { Ctx, Point, Rect } from './render/draw';
import type { Cue } from './render/pointers';

export type StationId = 'order' | 'prep' | 'fry' | 'finish' | 'extras';

/** Where a dog can be dropped: on to its next station, or in the trash. */
export type DropArea = 'on' | 'trash';

/** What the stations can see and do. */
export interface App {
  readonly shift: Shift;
  readonly active: Order | null;
  /** Which dogs are on the boards, and which wait on the rack. */
  readonly bench: Bench;
  readonly sound: Sound;
  readonly fx: Effects;
  readonly clock: number;
  readonly trash: TrashBin;
  /** The order whose dog is in the air, on its way to its next place. */
  readonly flying: Order | null;
  /** Sends a dog from where it was dropped to where it goes next. */
  fly(o: Order, on: Carrier, from: Landing): void;
  has(upgrade: string): boolean;
  select(o: Order | null): void;
  go(station: StationId): void;
  serve(o: Order): void;
  /** Finished orders whose verdict hasn't been seen yet, left on the counter. */
  readonly receipts: Order[];
  read(o: Order, from: Point, tilt: number): void;
  /** Moves a dog on from Prep or Finish, or bins it. Refuses, with a message, if it isn't ready. */
  drop(o: Order, area: DropArea): void;
  /** Starts the customer saying their order. */
  tell(o: Order): void;
  /** The order being written down, and how many of its lines have been said. */
  readonly writing: { o: Order; lines: number } | null;
  /** The part of the stall hidden by a score card, if one is showing. */
  readonly covered: Rect | null;
  /** True while the tutorial isn't ready for the dog to move on. */
  readonly locked: boolean;
  /** The tutorial step to do at this station, if there is one. */
  readonly teaching: StepId | null;
  toast(message: string): void;
  /** False, with a message to the player, when the tutorial wants something else first. */
  guard(act: Act): boolean;
}

export interface Station {
  enter?(): void;
  /** Where a dog that has just arrived is put down. */
  landing?(o: Order): Landing | null;
  /** How far along the counter a customer stands. */
  standing?(o: Order): number | undefined;
  down(p: Point): void;
  move(p: Point): void;
  up(p: Point): void;
  update(dt: number): void;
  draw(ctx: Ctx, scale: number): void;
  /** A dog in the player's hand, drawn over everything else. */
  drawHeld?(ctx: Ctx): void;
  /** One line telling the player what the thing in their hand does. */
  hint(): string | null;
  /** The bottle, shaker or tray in use. */
  readonly tool?: string | null;
  /** A reminder of the next move, shown until the player makes it. */
  prompt?(): Cue | null;
  /** Where the tutorial should point for a step that happens at this station. */
  cue(step: StepId, o: Order): Cue | null;
}
