import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CLOSERS, CRITIC, CUSTOMERS, customer } from '../src/data/customers';
import { GUESTS } from '../src/data/guests';
import { INGREDIENTS, item } from '../src/data/ingredients';
import { lookOn } from '../src/data/looks';
import { START_ITEMS, unlockedIn, UNLOCKS, unlockedItems } from '../src/data/unlocks';
import { newDog, startLayer } from '../src/logic/dog';
import type { Dog } from '../src/logic/dog';
import { addFront, addRolled, COLS, emptyGrid, FRONT_ROWS, spreadPercent } from '../src/logic/grid';
import { addPoints, buy, pointsForNext, unlockedCustomers, updateStars } from '../src/logic/progress';
import { loadSave, newSave, parseSave, writeSave } from '../src/logic/save';
import { fryScore, scoreOrder, speedScore, tipFor } from '../src/logic/scoring';
import { arrivalGap, closeDay, customersPerDay, hasCloser, planDay, Shift } from '../src/logic/shift';
import { GUIDED, STEP_IDS } from '../src/data/lessons';
import { festivalOn } from '../src/data/festivals';
import { twistOn } from '../src/data/nights';
import { Tutorial } from '../src/logic/tutorial';
import { makeTicket } from '../src/logic/tickets';
import type { Ticket } from '../src/logic/tickets';

const ticket: Ticket = {
  top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'golden',
  finish: ['sugar', 'ketchup', 'mustard', 'parmesan'],
};

const fill = (dog: Dog, id: string) => startLayer(dog, id)!.fill(1);

function perfect(t: Ticket): Dog {
  const dog = newDog();
  dog.top = t.top;
  dog.bottom = t.bottom;
  fill(dog, t.batter);
  if (t.coating !== 'plain') fill(dog, t.coating);
  t.finish.forEach((id) => fill(dog, id));
  const target = BALANCE.fry.target[t.fry];
  dog.cook = [target, target];
  return dog;
}
const total = (dog: Dog, t = ticket) => scoreOrder(t, dog, 0, 0).total;

describe('scoring', () => {
  it('gives a perfect order 100', () => {
    expect(total(perfect(ticket))).toBe(100);
    expect(total(perfect({ ...ticket, coating: 'plain' }), { ...ticket, coating: 'plain' })).toBe(100);
  });

  it('takes the right points for each mistake', () => {
    const wrongFilling = perfect(ticket);
    wrongFilling.top = 'cheddar';
    expect(total(wrongFilling)).toBe(85);

    const flipped = perfect(ticket);
    [flipped.top, flipped.bottom] = [flipped.bottom, flipped.top];
    expect(total(flipped)).toBe(85);

    expect(total(perfect({ ...ticket, batter: 'squid_ink' }))).toBe(85);
    expect(total(perfect({ ...ticket, finish: ['sugar', 'ketchup', 'mustard'] }))).toBe(85);
    expect(total(perfect({ ...ticket, finish: ['sugar', 'gochujang', 'mustard', 'parmesan'] }))).toBe(85);
    expect(total(perfect({ ...ticket, finish: [...ticket.finish, 'sesame'] }))).toBe(90);
    expect(total(perfect({ ...ticket, finish: ['sugar', 'mustard', 'ketchup', 'parmesan'] }))).toBe(95);
    expect(total(perfect(ticket), { ...ticket, coating: 'plain' })).toBe(90);
  });

  it('never goes below zero', () => {
    expect(scoreOrder(ticket, newDog(), 999, 999).total).toBe(0);
  });

  it('ignores an accidental dab of sauce', () => {
    const dog = perfect(ticket);
    startLayer(dog, 'gochujang')![0] = 1;
    expect(total(dog)).toBe(100);
  });

  it('scores bald and blobby layers below even ones', () => {
    const bald = perfect(ticket);
    bald.layers.classic.fill(0.2, 0, 48);
    const blobby = perfect(ticket);
    blobby.layers.classic.fill(2.5, 0, 48);
    expect(total(bald)).toBeLessThan(100);
    expect(total(blobby)).toBeLessThan(100);
  });

  it('handles the edges of the frying window', () => {
    const dog = perfect(ticket);
    const at = (s: number, closer = false, wide = false) => {
      dog.cook = [s, s];
      return fryScore(dog, 'golden', closer, 1, wide);
    };
    // Golden aims for 20 seconds.
    expect([at(20), at(22.25), at(17.75)]).toEqual([100, 100, 100]);
    expect(at(22.4)).toBeLessThan(100);
    expect(at(24)).toBeCloseTo(86, 1);
    // The thermostat gives everybody but the closers more room.
    expect([at(23.25, false, true), at(16.75, false, true)]).toEqual([100, 100]);
    expect(at(23.4, false, true)).toBeLessThan(100);
    expect([at(26, false, true), at(28.5, false, true)]).toEqual([at(26), at(28.5)]);
    expect(at(22, true, true)).toBe(at(22, true));
    expect([at(26), at(14)]).toEqual([70, 70]);
    expect(at(28.5)).toBeCloseTo(35);
    expect([at(31), at(9), at(0)]).toEqual([0, 0, 0]);
    expect([at(21.09, true), at(24.5, true), at(29, true)]).toEqual([100, 70, 0]);
    expect(at(22.5, true)).toBeLessThan(100);
    dog.cook = [20, 0];
    expect(fryScore(dog, 'golden')).toBe(50);
  });

  it('never scores a longer miss higher', () => {
    const dog = perfect(ticket);
    for (const closer of [false, true]) {
      let last = 100;
      for (let off = 0; off < 24; off += 0.05) {
        dog.cook = [20 + off, 20 + off];
        const now = fryScore(dog, 'golden', closer);
        expect(now).toBeLessThanOrEqual(last + 1e-9);
        expect(last - now).toBeLessThan(2);
        last = now;
      }
    }
  });

  it('gives each level its own part of the bar, with a green window that is wide for everyone but the closers', () => {
    const { target, part, end, zones, widePerfect } = BALANCE.fry;
    expect([target.golden - target.light, target.extra - target.golden]).toEqual([part, part]);
    expect(widePerfect * 2).toBeLessThan(part * 1.5);
    expect(target.extra + widePerfect).toBeLessThan(end);
    expect(zones.perfect).toBeLessThan(widePerfect * 0.75);
    expect(BALANCE.fry.closerZones.perfect * 2).toBeLessThan(zones.perfect);
    const dog = perfect({ ...ticket, fry: 'light' });
    expect(fryScore(dog, 'light')).toBe(100);
    expect(fryScore(dog, 'golden')).toBeLessThan(82);
    expect(fryScore(dog, 'extra')).toBeLessThan(fryScore(dog, 'golden'));
  });

  it('starts everyone on golden, then adds light, then crispy', () => {
    const asked = (rank: number) => [...new Set([...CUSTOMERS, ...CLOSERS].map((who) => makeTicket(who, rank).fry))].sort();
    for (const rank of [1, 2, 3, 4]) expect(asked(rank)).toEqual(['golden']);
    for (const rank of [5, 6]) expect(asked(rank)).toEqual(['golden', 'light']);
    for (const rank of [7, 23]) expect(asked(rank)).toEqual(['extra', 'golden', 'light']);
  });

  it('handles the edges of the speed limits', () => {
    const { take, fulfil } = BALANCE.speed;
    expect(speedScore(take.full, fulfil.full)).toBe(100);
    expect(speedScore(take.full + 1, fulfil.full)).toBeLessThan(100);
    expect(speedScore(take.zero, fulfil.zero)).toBe(0);
    expect(speedScore(take.zero, fulfil.full)).toBe(50);
    expect(speedScore((take.full + take.zero) / 2, (fulfil.full + fulfil.zero) / 2)).toBe(50);
    expect(speedScore(take.full * 1.25, fulfil.full * 1.25, 1.25)).toBe(100);
  });

  it('tips by score', () => {
    expect(tipFor(100)).toBe(5);
    expect(tipFor(49)).toBe(0);
    expect(tipFor(100, { closer: true })).toBe(10);
    expect(tipFor(100, { regular: true })).toBe(6);
  });
});

describe('spreading', () => {
  it('rewards an even roll and punishes staying in one place', () => {
    const even = emptyGrid();
    const lazy = emptyGrid();
    const cfg = BALANCE.apply.batter;
    const step = 5;
    for (let d = 0; d < cfg.travel; d += step) {
      const roll = (d / BALANCE.apply.pixelsPerTurn) * Math.PI * 2;
      addRolled(even, Math.abs(((d / cfg.travel) * 4) % 2 - 1), roll, step, cfg);
      addRolled(lazy, 0.5, roll, step, cfg);
    }
    expect(spreadPercent(even)).toBeGreaterThan(95);
    expect(spreadPercent(lazy)).toBeLessThan(60);
  });

  it('coats a sauce fully in one steady pass', () => {
    const g = emptyGrid();
    for (let i = 0; i < 144; i++) addFront(g, (i + 0.5) / 144, 1 / 144, BALANCE.apply.sauce.sigma);
    expect(spreadPercent(g, FRONT_ROWS)).toBe(100);
    expect(g[FRONT_ROWS * COLS]).toBe(0);
  });

  it('covers with evenly spaced shakes', () => {
    const g = emptyGrid();
    const { shakes, sigma } = BALANCE.apply.topping;
    for (let i = 0; i < shakes; i++) addFront(g, (i + 0.5) / shakes, 1 / shakes, sigma, () => Math.random());
    expect(spreadPercent(g, FRONT_ROWS)).toBeGreaterThan(90);
  });
});

describe('unlocks and tickets', () => {
  it('forgives far more when rolling than when pouring', () => {
    const g = emptyGrid().fill(1.8);
    expect([spreadPercent(g), spreadPercent(g, FRONT_ROWS)]).toEqual([100, 0]);
    // What counts as enough is the same for both.
    expect([spreadPercent(g.fill(0.59)), spreadPercent(g, FRONT_ROWS)]).toEqual([0, 0]);
    expect([spreadPercent(g.fill(0.6)), spreadPercent(g, FRONT_ROWS)]).toEqual([100, 100]);
    expect(spreadPercent(g.fill(2))).toBe(0);
  });

  it('opens with a single filling', () => {
    expect(unlockedIn(1, 'filling')).toEqual(['sausage']);
    expect(unlockedIn(2, 'filling')).toEqual(['sausage', 'mozzarella']);
    expect([GUIDED.ticket.top, GUIDED.ticket.bottom]).toEqual(['sausage', 'sausage']);
  });

  it('gives something new to cook with and one new customer at every rank', () => {
    const items = new Set(START_ITEMS);
    const people = new Set(['minji', 'dae', 'lucia']);
    for (let r = 2; r <= BALANCE.rank.max; r++) {
      expect(items.has(UNLOCKS[r].item)).toBe(false);
      expect(people.has(UNLOCKS[r].customer)).toBe(false);
      items.add(item(UNLOCKS[r].item).id);
      if (UNLOCKS[r].also) items.add(item(UNLOCKS[r].also!).id);
      people.add(customer(UNLOCKS[r].customer).id);
    }
    expect(items.size).toBe(INGREDIENTS.length);
    expect(people.size).toBe(CUSTOMERS.length);
  });

  it('has each new customer order the new item straight away', () => {
    for (let r = 2; r <= BALANCE.rank.max; r++) {
      const t = makeTicket(customer(UNLOCKS[r].customer), r);
      expect([t.top, t.bottom, t.batter, t.coating, ...t.finish]).toContain(UNLOCKS[r].item);
    }
  });

  it('spreads finishing steps along a bell curve', () => {
    const steps = (from: typeof CUSTOMERS, rank: number) => {
      const out = [0, 0, 0, 0, 0, 0, 0];
      for (const who of from) out[makeTicket(who, rank).finish.length]++;
      return out;
    };
    const top = steps(CUSTOMERS, BALANCE.rank.max);
    // Up to the peak and down again, with most at 3 or 4 and somebody at every number from none to 5.
    const peak = top.indexOf(Math.max(...top));
    expect(top.slice(0, 6).every((n) => n > 0)).toBe(true);
    for (let i = 1; i <= 5; i++) if (i <= peak) expect(top[i]).toBeGreaterThanOrEqual(top[i - 1]); else expect(top[i]).toBeLessThanOrEqual(top[i - 1]);
    expect(top[3] + top[4]).toBeGreaterThanOrEqual(CUSTOMERS.length / 2);
    expect(steps(CLOSERS, BALANCE.rank.max)[6]).toBe(1);
    // Nobody starts out with a pile of steps.
    expect(steps(CUSTOMERS, 1).slice(2).every((n) => !n)).toBe(true);
  });

  it('has five coatings, with spicy chips fourth and cornflakes last', () => {
    expect(unlockedIn(23, 'coating')).toEqual(['plain', 'panko', 'potato', 'ramen', 'spicy_chips', 'cornflakes']);
    expect([13, 14, 21, 22].map((r) => unlockedIn(r, 'coating').length)).toEqual([4, 5, 5, 6]);
  });

  it('only asks for unlocked items, without repeats', () => {
    for (let r = 1; r <= BALANCE.rank.max; r++) {
      const have = unlockedItems(r);
      for (const who of [...CUSTOMERS, ...CLOSERS]) {
        for (let i = 0; i < 10; i++) {
          const t = makeTicket(who, r);
          for (const id of [t.top, t.bottom, t.batter, t.coating, ...t.finish]) expect(have.has(id)).toBe(true);
          expect(new Set(t.finish).size).toBe(t.finish.length);
        }
      }
    }
  });
});

/** The guests have all been, so nobody new is due. */
const met = Object.fromEntries(GUESTS.map((g) => [g.id, 1]));

describe('days', () => {
  it('starts with 2, 4, 5 and 6 customers, then follows rank', () => {
    const count = (day: number, rank: number) => planDay({ ...newSave(), day, rank, stars: met }).length;
    expect([count(1, 1), count(2, 2), count(3, 2), count(4, 3)]).toEqual([2, 4, 5, 6]);
    expect([[6, 3], [6, 4], [8, 7], [28, 16], [43, 23]].map(([d, r]) => count(d, r))).toEqual([6, 6, 7, 9, 10]);
    // Still at rank 1: only three people know about the stall.
    expect([count(3, 1), count(8, 1)]).toEqual([3, 3]);
    for (let day = 1; day < 30; day++) if (!festivalOn(day) && !twistOn(day)) for (let rank = 1; rank <= 23; rank++) expect(count(day, rank)).toBe(customersPerDay(day, rank));
    expect([1, 2, 3, 4, 5, 6, 7].map((d) => arrivalGap(d, 2))).toEqual([36, 53, 53, 51, 48, 46, 44]);
    expect(arrivalGap(20, 18)).toBe(BALANCE.day.fastGap);
  });

  it('gets going quickly, and then leaves more room between customers', () => {
    for (const [day, rank] of [[2, 2], [4, 4], [7, 9], [14, 18], [30, 23]]) {
      const gaps = planDay({ ...newSave(), day, rank, stars: met }).map((v) => v.gap);
      if (!festivalOn(day)) {
        expect(gaps[1]).toBeLessThan(gaps[2]);
        expect(gaps[2]).toBeLessThan(gaps[3]);
        expect(new Set(gaps.slice(3, 5)).size).toBeLessThanOrEqual(1);
        // A little more room again from the sixth on.
        gaps.slice(5).forEach((g, i) => expect(g - gaps[4]).toBeCloseTo([2, 3.5, 5][Math.min(i, 2)]));
      }
    }
  });

  it('adds closers from day 3 and rank 2, a second at rank 10, and brings new customers in', () => {
    const at = (rank: number, day: number, closers: string[] = []) => planDay({ ...newSave(), rank, day, closers, stars: met });
    expect([hasCloser(2, 5), hasCloser(3, 1), hasCloser(3, 2)]).toEqual([false, false, true]);
    expect(at(2, 2).some((v) => v.closer)).toBe(false);
    expect(at(2, 3).filter((v) => v.closer)).toHaveLength(1);
    expect(at(2, 3).at(-1)!.closer).toBe(true);
    for (const day of [10, 11, 12]) for (const who of CLOSERS) expect(at(10, day, [who.id]).at(-1)!.who.id).not.toBe(who.id);
    const save = { ...newSave(), day: 2, rank: 2, stars: { minji: 1, dae: 1, lucia: 1 } };
    expect(planDay(save)[0].who.id).toBe('jun');
  });

  it('plays a whole day and banks it', () => {
    const save = newSave();
    const shift = new Shift(save);
    let served = 0;
    for (let i = 0; i < 10000 && !shift.done; i++) {
      shift.update(0.1);
      for (const o of shift.open) {
        shift.take(o);
        o.dog = perfect(o.ticket);
        o.dog.cook = [0, 0];
        expect(shift.sendToFry(o)).toBe(true);
        expect(shift.drop(o, 0)).toBe(true);
        const target = BALANCE.fry.target[o.ticket.fry] * BALANCE.fry.slow;
        for (let t = 0; t < target; t += 0.1) shift.update(0.1);
        shift.flip(o);
        for (let t = 0; t < target; t += 0.1) shift.update(0.1);
        shift.pull(o);
        shift.plate(o);
        expect(shift.serve(o)!.total).toBeGreaterThanOrEqual(95);
        served++;
      }
    }
    expect(served).toBe(2);
    const report = closeDay(shift);
    expect(report.ranks).toEqual([2]);
    expect(report).toMatchObject({ fry: 100, speed: 100, spread: 100, clean: 100 });
    expect(report.tips).toBe(save.money);
    expect(save.day).toBe(2);
    expect(save.money).toBeGreaterThan(9);
    expect(save.stars.minji).toBe(1);
  });

  it('sounds the alarm once, as a side enters the green, until it is flipped or taken out', () => {
    const shift = new Shift(newSave());
    let rung = 0;
    shift.onGreen = () => { rung++; };
    while (!shift.orders.length) shift.update(0.1);
    const [o] = shift.orders;
    shift.take(o); o.dog = perfect(o.ticket); o.dog.cook = [0, 0];
    shift.sendToFry(o); shift.drop(o, 0);
    const cook = (by: number) => { o.dog.cook[o.dog.side] = BALANCE.fry.target[o.ticket.fry] + by; };
    o.guided = false;
    const half = BALANCE.fry.zones.perfect;
    cook(-half - 0.1); expect(shift.due).toBe(false);
    shift.update(0.05); expect([rung, shift.due]).toEqual([0, false]);
    shift.update(0.1); expect([rung, shift.due]).toEqual([1, true]);
    shift.update(2 * half); expect(rung).toBe(1);
    // Closers have a narrower window, so theirs starts later.
    o.exact = true;
    expect(shift.greenFrom(o)).toBe(BALANCE.fry.target[o.ticket.fry] - BALANCE.fry.closerZones.perfect);
    o.exact = false;
    // The thermostat brings it sooner.
    o.perks = { ...o.perks, wide: true };
    expect(shift.greenFrom(o)).toBe(BALANCE.fry.target[o.ticket.fry] - BALANCE.fry.widePerfect);
    shift.flip(o); expect(shift.due).toBe(false);
    cook(6); expect(shift.due).toBe(true);
    shift.pull(o); expect(shift.due).toBe(false);
  });

  it('averages the day in percent', () => {
    const shift = new Shift({ ...newSave(), day: 2, rank: 2 }); shift.started = true;
    for (let i = 0; i < 3000 && shift.orders.length < 2; i++) shift.update(0.1);
    shift.orders.forEach((o, i) => {
      o.dog = perfect(o.ticket);
      if (i) { o.dog.top = 'cheddar'; o.dog.cook = [0, 0]; }
      o.takenAt = o.arrivedAt;
      shift.time = o.takenAt;
      o.stage = 'ready';
      shift.serve(o);
    });
    expect(closeDay(shift)).toMatchObject({ spread: 100, fry: 50, speed: 100, clean: 50 });
  });

  it('gives time to see to somebody else, and cooks thickly coated dogs a little slower still', () => {
    const cooked = (coating: string) => {
      const shift = new Shift({ ...newSave(), day: 2 });
      shift.update(2);
      const [o] = shift.orders;
      shift.take(o);
      o.dog = { ...perfect({ ...ticket, coating }), cook: [0, 0], side: 1 };
      shift.sendToFry(o);
      shift.drop(o, 0);
      shift.update(36 * BALANCE.fry.slow);
      return o.dog.cook[1];
    };
    expect(cooked('panko')).toBeCloseTo(36);
    expect(cooked('potato')).toBeCloseTo(30);
    expect(cooked('ramen')).toBeCloseTo(30);
  });

  it('waits for the first order to be taken before the night goes on', () => {
    const shift = new Shift({ ...newSave(), day: 9, rank: 9 });
    while (!shift.orders.length) shift.update(0.1);
    const { time, toCome } = shift, [o] = shift.orders;
    for (let i = 0; i < 6000; i++) shift.update(0.1);
    expect([shift.time, shift.toCome, shift.orders.length, shift.patience(o)]).toEqual([time, toCome, 1, 100]);
    shift.take(o);
    for (let i = 0; i < 300; i++) shift.update(0.1);
    expect(shift.orders.length).toBeGreaterThan(1);
    // Only the first one waits like that.
    const at = shift.time; shift.update(1);
    expect(shift.time).toBeCloseTo(at + 1);
  });

  it('lets each customer eat before the verdict and before closing', () => {
    const shift = new Shift(newSave());
    const done: number[] = [];
    shift.onEaten = (o) => done.push(o.id);
    shift.update(2);
    const [o] = shift.orders;
    shift.take(o);
    o.dog = perfect(o.ticket);
    o.stage = 'ready';
    shift.hold = true;
    expect(shift.serve(o)!.total).toBe(100);
    shift.update(BALANCE.eatSeconds - 0.1);
    expect([o.eaten, shift.eating.length, done]).toEqual([false, 1, []]);
    shift.update(0.2);
    shift.update(5);
    expect([o.eaten, shift.eating.length, done]).toEqual([true, 0, [1]]);
    expect(shift.done).toBe(false);
  });

  it('bins a dog without resetting the clock and frees its fryer', () => {
    const shift = new Shift(newSave());
    shift.update(2);
    const [o] = shift.orders;
    shift.take(o);
    const takenAt = o.takenAt;
    o.dog = perfect(o.ticket);
    shift.sendToFry(o);
    shift.drop(o, 1);
    shift.update(1);
    shift.bin(o);
    expect(shift.fryers[1]).toBeNull();
    expect([o.stage, o.dog.top, o.takenAt]).toEqual(['prep', null, takenAt]);
  });
});

describe('tutorial', () => {
  const begin = () => {
    const shift = new Shift(newSave());
    shift.hold = false;
    shift.update(2);
    const o = shift.orders[0];
    return { shift, o, tut: new Tutorial(o, shift.greenFrom(o)) };
  };

  it('walks through every step in order', () => {
    const { shift, o, tut } = begin();
    const seen: string[] = [];
    const see = (station: 'order' | 'prep' | 'fry' | 'finish', tool: string | null = null, boarded = true) => {
      const { step, go } = tut.lesson(station, tool, boarded);
      expect(go).toBeNull();
      seen.push(step);
    };
    expect([o.who.id, o.guided, o.ticket]).toEqual([GUIDED.who, true, GUIDED.ticket]);
    see('order'); tut.next('start');
    see('order'); shift.take(o);
    see('order'); tut.next('ticket');
    expect(tut.lesson('order', null).go).toBe('prep');
    see('prep'); o.dog.top = 'sausage';
    see('prep'); o.dog.bottom = 'sausage';
    see('prep'); see('prep', 'classic'); fill(o.dog, 'classic');
    see('prep', 'classic'); see('prep', 'panko'); fill(o.dog, 'panko');
    see('prep', 'panko'); shift.sendToFry(o);
    see('fry'); shift.drop(o, 0);
    see('fry'); shift.update(60);
    see('fry'); shift.flip(o);
    see('fry'); shift.update(60);
    see('fry');
    expect(o.dog.cook).toEqual([20, 20]);
    shift.pull(o);
    expect(tut.lesson('fry', null).go).toBe('finish');
    see('finish', null, false); see('finish'); see('finish', 'ketchup'); fill(o.dog, 'ketchup');
    see('finish', 'ketchup'); shift.plate(o);
    shift.update(500);
    expect(shift.serve(o)!.total).toBe(100);
    see('order'); tut.next('score');
    expect(tut.done).toBe(true);
    expect(seen).toEqual(STEP_IDS);
  });

  it('goes back to the right step after binning, and stays put after extra swirls', () => {
    const { shift, o, tut } = begin();
    shift.take(o);
    tut.next('ticket');
    o.dog.top = 'sausage';
    o.dog.bottom = 'mozzarella';
    fill(o.dog, 'classic');
    expect(tut.lesson('prep', 'classic').step).toBe('coating');
    o.dog.layers.classic.fill(3);
    expect(tut.lesson('prep', 'classic').step).toBe('coating');
    fill(o.dog, 'panko');
    shift.sendToFry(o);
    shift.drop(o, 0);
    shift.bin(o);
    expect(tut.lesson('fry', null)).toMatchObject({ step: 'top', go: 'prep' });
    expect(tut.lesson('prep', null)).toMatchObject({ step: 'top', go: null });
  });

  it('moves on from a messy layer once plenty is on', () => {
    const { shift, o, tut } = begin();
    shift.take(o);
    tut.next('ticket');
    o.dog.top = o.dog.bottom = 'sausage';
    startLayer(o.dog, 'classic')!.fill(1.8, 0, 48);
    expect(tut.lesson('prep', 'classic').step).toBe('swirl');
    o.dog.layers.classic.fill(2, 0, 48);
    expect(tut.lesson('prep', 'classic').step).toBe('coating');
    expect(tut.evenness('classic')).toBe(0);
  });

  it('refuses the wrong thing and allows the right one', () => {
    const { shift, o, tut } = begin();
    shift.take(o);
    const no = (act: Parameters<typeof tut.refuse>[0], station: 'prep' | 'fry' = 'prep', tool: string | null = null) => tut.refuse(act, station, tool);
    expect(no({ do: 'pick', id: 'mozzarella' })).toContain('sausage');
    expect(no({ do: 'pick', id: 'sausage' })).toBeNull();
    expect(no({ do: 'slot', slot: 'bottom' })).toBeTruthy();
    expect(no({ do: 'send' })).toBeTruthy();
    o.dog.top = 'sausage';
    o.dog.bottom = 'mozzarella';
    fill(o.dog, 'classic');
    fill(o.dog, 'panko');
    expect(no({ do: 'send' })).toBeNull();
    shift.sendToFry(o);
    shift.drop(o, 0);
    expect(no({ do: 'flip' }, 'fry')).toBeTruthy();
    // Flipping is fine from the very start of the green, and scores in full.
    shift.update((BALANCE.fry.target.golden - BALANCE.fry.zones.perfect - 0.1) * BALANCE.fry.slow);
    expect([tut.lesson('fry', null).step, no({ do: 'flip' }, 'fry')]).toEqual(['cook1', expect.any(String)]);
    shift.update(0.2);
    expect(tut.lesson('fry', null).step).toBe('flip');
    expect(no({ do: 'pull' }, 'fry')).toBeTruthy();
    expect(no({ do: 'flip' }, 'fry')).toBeNull();
    shift.flip(o);
    expect(tut.lesson('fry', null).step).toBe('cook2');
    shift.update((BALANCE.fry.target.golden - BALANCE.fry.zones.perfect + 0.1) * BALANCE.fry.slow);
    expect(tut.lesson('fry', null).step).toBe('pull');
    expect(fryScore(o.dog, 'golden')).toBe(100);
  });

  it('keeps the second customer away until the stall is empty', () => {
    const { shift, o } = begin();
    shift.update(500);
    expect(shift.orders).toHaveLength(1);
    shift.take(o);
    o.stage = 'ready';
    shift.serve(o);
    shift.hold = true;
    shift.update(60);
    expect(shift.orders).toHaveLength(1);
    shift.hold = false;
    for (let i = 0; i < 40; i++) shift.update(0.1);
    expect(shift.orders).toHaveLength(2);
    expect(shift.orders[1].guided).toBe(false);
  });

  it('becomes a normal order when skipped', () => {
    const { shift, o } = begin();
    shift.update(300);
    shift.take(o);
    o.dog = perfect(o.ticket);
    o.dog.cook = [0, 0];
    shift.sendToFry(o);
    shift.drop(o, 0);
    shift.unguide(o);
    shift.update(20 * BALANCE.fry.slow);
    expect(o.dog.cook[1]).toBeCloseTo(20);
    shift.pull(o);
    shift.plate(o);
    expect(shift.serve(o)!.speed).toBe(100);
    expect(shift.at('served')).toHaveLength(1);
  });
});

describe('progress and saves', () => {
  it('ranks up, and can gain several ranks at once', () => {
    const save = newSave();
    expect(pointsForNext(1)).toBe(150);
    expect(addPoints(save, 360)).toEqual([2, 3]);
    expect(save.points).toBe(10);
    expect(unlockedCustomers(3)).toHaveLength(5);
  });

  it('moves stars within 0 to 5', () => {
    const save = newSave();
    expect(updateStars(save, 'dae', 30)).toBe(0);
    for (let i = 0; i < 8; i++) updateStars(save, 'dae', 90);
    expect(save.stars.dae).toBe(5);
    expect(updateStars(save, 'dae', 70)).toBe(0);
    expect(updateStars(save, 'dae', 59)).toBe(-1);
  });

  it('sells upgrades only when affordable and available', () => {
    const save = { ...newSave(), money: 140 };
    expect(buy(save, 'fryer4')).toBe(false);
    expect(buy(save, 'fryer3')).toBe(true);
    expect(buy(save, 'fryer3')).toBe(false);
    expect(buy(save, 'fryer4')).toBe(true);
    expect(save.money).toBe(10);
    expect(buy(save, 'stools')).toBe(false);
  });

  it('saves and reloads, and rejects damaged saves', () => {
    const box = new Map<string, string>();
    const store = {
      getItem: (k: string) => box.get(k) ?? null,
      setItem: (k: string, v: string) => void box.set(k, v),
      removeItem: (k: string) => void box.delete(k),
    };
    const save = { ...newSave(), day: 4, money: 12.5, stars: { dae: 3 }, upgrades: ['chime'] };
    expect(writeSave(store, save)).toBe(true);
    expect(loadSave(store)).toEqual(save);
    expect(parseSave('{oops')).toBeNull();
    expect(parseSave('{"v":9}')).toBeNull();
    expect(parseSave(null)).toBeNull();
  });
});

describe('looks', () => {
  const everyone = [...CUSTOMERS, ...CLOSERS, CRITIC];
  it('gives everyone a different mix of parts', () => {
    const mixes = everyone.map(({ look: l }) => [l.face, l.nose, l.eyes, l.style, l.hat, l.beard, l.specs, l.fit].join());
    expect(new Set(mixes).size).toBe(everyone.length);
  });
  it('changes clothes on some days and nothing else', () => {
    for (const { id, look: own } of everyone) {
      if (own.means === 'costume') { for (let d = 1; d < 40; d++) expect(lookOn(own, id, d)).toBe(own); continue; }
      const days = Array.from({ length: 40 }, (_, d) => lookOn(own, id, d + 1));
      const changed = days.filter((l) => l !== own);
      expect(changed.length, id).toBeGreaterThan(3);
      expect(changed.length, id).toBeLessThan(30);
      for (const l of changed) expect({ ...l, fit: own.fit, top: own.top, trim: own.trim, pattern: own.pattern }).toEqual(own);
      expect(lookOn(own, id, 7)).toEqual(lookOn(own, id, 7));
    }
  });
});
