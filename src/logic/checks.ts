import { item } from '../data/ingredients';
import { rowsFor } from './dog';
import type { Dog, Slot } from './dog';
import { mean, spreadPercent } from './grid';
import { fryScore } from './scoring';
import type { Order } from './shift';

const EVEN = 80;
const PLENTY = 0.95;
/** Low enough to forgive both sides being a little off, and too high for one side being burnt. */
const FRIED = 65;

/** Enough of a layer is on: it is even, or there is plenty of it. From 0 to 1, where 1 is done. */
export function layerDone(dog: Dog, id: string): number {
  const grid = dog.layers[id];
  if (!grid) return 0;
  const rows = rowsFor(item(id).category);
  const m = mean(grid, rows);
  return spreadPercent(grid, rows) >= EVEN || m >= PLENTY ? 1 : Math.min(0.95, m / PLENTY);
}

/** How far along one line of the ticket is: 0 to 1, where 1 earns its check, or 'wrong' for something else in its place. */
export type Mark = number | 'wrong';
export interface Marks { fills: Mark[]; batter: Mark; coating: Mark; fry: Mark; finish: Mark[] }

/** What has been done of everything on a ticket. */
export function marksFor(o: Order, green: number): Marks {
  const { dog, ticket: t, stage } = o;
  const slots: Slot[] = t.middle ? ['top', 'middle', 'bottom'] : ['top', 'bottom'];
  const layer = (want: string, got: string | null): Mark => (!got ? 0 : got !== want ? 'wrong' : layerDone(dog, want));
  const batter = layer(t.batter, dog.batter);
  const fried = !['queue', 'prep', 'rack', 'frying'].includes(stage);
  const side = (s: number) => Math.min(1, s / green) / 2;
  return {
    fills: slots.map((s) => (!dog[s] ? 0 : dog[s] === t[s] ? 1 : 'wrong')),
    batter,
    // Nothing to put on, so it is done along with the batter.
    coating: t.coating === 'plain' ? (dog.coating ? 'wrong' : batter === 1 ? 1 : 0) : layer(t.coating, dog.coating),
    fry: fried ? (fryScore(dog, t.fry, o.exact, o.perks.green) >= FRIED ? 1 : 'wrong') : Math.min(0.95, side(dog.cook[0]) + side(dog.cook[1])),
    finish: t.finish.map((id) => layerDone(dog, id)),
  };
}

/** Everything the ticket asks for at the Build station is on, so the dog can move on. */
export function builtSo(o: Order): boolean {
  const m = marksFor(o, 1);
  return (o.stage === 'prep' ? [...m.fills, m.batter, m.coating] : m.finish).every((x) => x === 1);
}
