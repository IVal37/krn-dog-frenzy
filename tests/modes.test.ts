import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CUSTOMERS } from '../src/data/customers';
import { isOpen, MODES } from '../src/data/modes';
import type { ModeId } from '../src/data/modes';
import { unlockedItems } from '../src/data/unlocks';
import { loadBests, recordBest } from '../src/logic/best';
import { startLayer } from '../src/logic/dog';
import { Run } from '../src/logic/run';
import type { Order } from '../src/logic/shift';
import { itemsOn } from '../src/logic/tickets';

const { time, arcade, crowd } = BALANCE.modes;
const steady = () => { let seed = 11; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; };
const run = (mode: ModeId) => new Run(mode, 0, steady());
/** A run is against the clock from the start, whether or not anybody has ordered. */
const wait = (r: Run, seconds: number, each: () => void = () => {}) => { for (let t = 0; t < seconds && !r.over; t += 0.1) { r.update(0.1); each(); } };
/** Makes just what was ordered. `burnt` ruins the frying. */
function cook(o: Order, burnt = false): void {
  const { ticket: t, dog } = o;
  dog.top = t.top; dog.bottom = t.bottom;
  for (const id of [t.batter, ...(t.coating === 'plain' ? [] : [t.coating]), ...t.finish]) startLayer(dog, id)!.fill(1);
  dog.cook = burnt ? [99, 99] : [BALANCE.fry.target[t.fry], BALANCE.fry.target[t.fry]];
  o.stage = 'ready';
}
const serveAll = (r: Run, burnt = false) => { for (const o of r.at('queue')) { r.take(o); cook(o, burnt); r.serve(o); } };

describe('time attack', () => {
  it('keeps the counter full, with nobody twice at once and nobody leaving', () => {
    const r = run('time');
    wait(r, 200, () => {
      expect(r.open.length).toBeLessThanOrEqual(crowd);
      expect(new Set(r.open.map((o) => o.who.id)).size).toBe(r.open.length);
    });
    expect(r.over).toBeNull();
    expect(r.open).toHaveLength(crowd);
    expect(r.patience(r.open[0])).toBeNull();
  });

  it('never runs out of customers', () => {
    const r = run('time');
    wait(r, time.seconds - 1, () => serveAll(r));
    expect(r.served).toBeGreaterThan(CUSTOMERS.length * 2);
    expect(new Set(r.orders.map((o) => o.who.id)).size).toBe(CUSTOMERS.length);
  });

  it('counts dogs as they are served, however slowly, but not bad ones', () => {
    const r = run('time');
    wait(r, 150);
    const [a, b] = r.at('queue');
    r.take(a); cook(a);
    expect(r.serve(a)!.total).toBe(100);
    expect(r.score).toBe(1);
    r.take(b); cook(b, true);
    expect(r.serve(b)!.total).toBeLessThan(time.pass);
    expect(r.score).toBe(1);
  });

  it('needs 80 for a dog to count', () => {
    const passes = (total: number) => run('time').passes({ total } as Parameters<Run['passes']>[0]);
    expect([passes(79), passes(80)]).toEqual([false, true]);
  });

  it('ends on time, and nothing can be served after that', () => {
    const r = run('time');
    wait(r, time.seconds + 5);
    expect(r.over).toEqual({ why: 'time' });
    expect(r.time).toBeCloseTo(time.seconds, 0);
    const [o] = r.open;
    r.take(o); cook(o);
    expect(r.serve(o)).toBeNull();
    expect(r.report).toMatchObject({ mode: 'time', score: 0, served: 0, average: 0 });
  });
});

describe('arcade', () => {
  it('begins as gently as the stall, and ends up much faster', () => {
    const last = BALANCE.day.early[BALANCE.day.early.length - 1].gap;
    expect(arcade.gap[0]).toBeGreaterThanOrEqual(last * 0.9);
    expect(arcade.gap[1]).toBeLessThan(last / 2);
  });

  it('adds up review scores once the dogs are eaten', () => {
    const r = run('arcade');
    wait(r, 2);
    serveAll(r);
    expect(r.score).toBe(0);
    wait(r, BALANCE.eatSeconds + 0.2);
    expect(r.score).toBe(100);
    expect(r.served).toBe(1);
  });

  it('ends when somebody runs out of patience before ordering', () => {
    const r = run('arcade');
    wait(r, 200);
    expect(r.over).toMatchObject({ why: 'left', o: { id: 1 } });
    expect(r.time).toBeCloseTo(BALANCE.day.firstArrival + BALANCE.speed.take.zero, 0);
  });

  it('ends when somebody runs out of patience for their food', () => {
    const r = run('arcade');
    wait(r, 400, () => r.at('queue').forEach((o) => r.take(o)));
    expect(r.over).toMatchObject({ why: 'left', o: { id: 1, stage: 'prep' } });
  });

  it('warns before anyone leaves', () => {
    const r = run('arcade');
    let warned = false;
    wait(r, 200, () => { if (!r.over && r.late.length) warned = true; });
    expect(warned).toBe(true);
  });

  it('ends when a dog isn’t good enough, and keeps what was earned', () => {
    const r = run('arcade');
    wait(r, 2);
    serveAll(r);
    wait(r, 6);
    serveAll(r, true);
    wait(r, 10);
    expect(r.over).toMatchObject({ why: 'poor', o: { id: 2 } });
    expect(r.report).toMatchObject({ score: 100, served: 1, average: 100 });
  });

  it('counts a good dog that was still being eaten when somebody else left', () => {
    const r = run('arcade');
    wait(r, 200, () => { if (r.orders.length > 1 && r.time > 60 && r.orders[1].stage === 'queue') { const o = r.orders[1]; r.take(o); cook(o); r.serve(o); } });
    expect(r.over).toMatchObject({ why: 'left', o: { id: 1 } });
    expect(r.served).toBe(1);
  });

  it('draws the line at the pass mark', () => {
    const r = run('arcade');
    const at = (total: number) => r.passes({ total } as Parameters<Run['passes']>[0]);
    expect(at(arcade.pass)).toBe(true);
    expect(at(arcade.pass - 1)).toBe(false);
  });

  it('gets faster, less patient and longer on the menu', () => {
    const r = run('arcade');
    const menu: string[] = [];
    let k = 0;
    wait(r, 2000, () => {
      serveAll(r);
      if (r.fresh && r.fresh !== menu[menu.length - 1]) menu.push(r.fresh);
      for (const o of r.orders.slice(k)) for (const id of itemsOn(o.ticket)) expect(unlockedItems(r.save.rank).has(id)).toBe(true);
      k = r.orders.length;
    });
    expect(r.over).toBeNull();
    expect(r.pace).toBe(1);
    expect(r.save.rank).toBe(BALANCE.rank.max);
    expect(menu).toHaveLength(BALANCE.rank.max - arcade.rank);
    expect(r.orders[0].perks.wait).toBe(1);
    expect(r.orders[r.orders.length - 1].perks.wait).toBeCloseTo(arcade.wait);
  });
});

describe('locks', () => {
  it('keep both modes shut at first, and open them for good as the rank goes up', () => {
    const open = (rank: number) => MODES.filter((m) => isOpen(m.id, rank)).map((m) => m.id);
    expect(open(1)).toEqual([]);
    expect(open(time.unlock - 1)).toEqual([]);
    expect(open(time.unlock)).toEqual(['time']);
    expect(open(arcade.unlock)).toEqual(['time', 'arcade']);
    expect(open(BALANCE.rank.max)).toEqual(['time', 'arcade']);
  });
});

describe('best scores', () => {
  const store = (text: string | null = null) => ({ text, getItem() { return this.text; }, setItem(_: string, v: string) { this.text = v; } });

  it('are kept only when beaten, one for each mode', () => {
    const s = store();
    const b = loadBests(s);
    expect(b).toEqual({ time: 0, arcade: 0 });
    expect(recordBest(b, 'time', 0, s)).toBe(false);
    expect(recordBest(b, 'time', 7, s)).toBe(true);
    expect(recordBest(b, 'time', 7, s)).toBe(false);
    expect(recordBest(b, 'arcade', 950, s)).toBe(true);
    expect(loadBests(s)).toEqual({ time: 7, arcade: 950 });
  });

  it('survive damaged storage', () => {
    for (const bad of ['', '{', 'null', '[]', '{"time":"9","arcade":-4}']) expect(loadBests(store(bad))).toEqual({ time: 0, arcade: 0 });
  });
});
