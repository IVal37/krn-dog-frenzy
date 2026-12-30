import type { Sound } from './audio';
import type { CutsceneId } from './data/cutscenes';
import type { StepId } from './data/lessons';
import type { Bench } from './logic/bench';
import type { Order, Shift } from './logic/shift';
import type { Act } from './logic/tutorial';
import type { Carrier, Landing } from './render/drops';
import type { TrashBin } from './render/trash';
import type { Effects } from './render/effects';
import type { Ctx, Point, Rect } from './render/draw';
import type { PictureId } from './render/icons';
import type { Cue } from './render/pointers';

/** In the order that a dog goes through them. `prep` is the Build station, where raw dogs are put together, and `finish` is where fried ones get everything that goes on top. */
export type StationId = 'order' | 'prep' | 'fry' | 'finish' | 'drinks';

/** Where a dog can be dropped: on to its next station, or in the trash. */
export type DropArea = 'on' | 'trash';

/** What the stations can see and do. */
export interface App {
  readonly shift: Shift;
  readonly active: Order | null;
  /** Which dog is on each board, and which fried ones wait on the rack. */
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
  /** Finished orders whose verdict hasn't been seen yet, left on the counter. */
  readonly receipts: Order[];
  read(o: Order, from: Point, tilt: number): void;
  /** Moves a dog on from its board, or bins it. Refuses, with a message, if it isn't ready. */
  drop(o: Order, area: DropArea): void;
  /** Starts the customer saying their order. */
  tell(o: Order): void;
  /** The order being written down, and how many of its lines have been said. */
  readonly writing: { o: Order; lines: number } | null;
  /** Somebody with a story to tell is at the counter before the stall opens. Nothing else goes on until they have left. */
  readonly calling: boolean;
  /** The part of the stall hidden by a score card, if one is showing. */
  readonly covered: Rect | null;
  /** The tutorial step to do at this station, if there is one. */
  readonly teaching: StepId | null;
  /** Says what a customer whose dog is done is still waiting for. */
  waitsFor(o: Order): void;
  /** Stops everything for a few seconds of story, and then carries on from exactly where it was. */
  cutscene(id: CutsceneId, then: () => void): void;
  toast(message: string): void;
  /** Puts away the flag that says what there is to do, as it is being done. */
  unflag(): void;
  /** Says no without a word: a soft sound, and what is being worked on shakes its head. */
  refuse(): void;
  /** How far it is to the side while it does. */
  readonly sway: number;
  /** Shows a picture or two of what is needed. The words are for screen readers. */
  sign(words: string, ...signs: Sign[]): void;
  /** False, with a message to the player, when the tutorial wants something else first. */
  guard(act: Act): boolean;
}

/** Something in a little pop-up: an ingredient or part of a drink, one of the pictures, a customer's face, or a number. */
export type Sign = { item: string } | { picture: PictureId } | { face: string } | { text: string };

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
  /** The bottle, shaker or tray in use. */
  readonly tool?: string | null;
  /** A reminder of the next move, shown until the player makes it. */
  prompt?(): Cue | null;
  /** Where the tutorial should point for a step that happens at this station. */
  cue(step: StepId, o: Order): Cue | null;
}
