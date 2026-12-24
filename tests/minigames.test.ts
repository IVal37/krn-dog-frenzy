import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { item } from '../src/data/ingredients';
import { BOOSTS } from '../src/data/boosts';
import { PLUSHIES } from '../src/data/decor';
import { catchPrize, freeBoost, payOut, tonightsGame } from '../src/logic/minigames';
import { CATCH_FIELD, CatchGame, catchLevel, finishCatch } from '../src/logic/minigames/catch';
import { ClawGame } from '../src/logic/minigames/claw';
import { DalgonaGame, SHAPES } from '../src/logic/minigames/dalgona';
import { BOARD, DartsGame, FLIGHT } from '../src/logic/minigames/darts';
import { pointsForNext } from '../src/logic/progress';
import { newSave, parseSave } from '../src/logic/save';

const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const DT = 1 / 60;
const save = (over = {}) => ({ ...newSave(), day: 6, rank: 5, ...over });

describe('one play a night', () => {
  it('opens after day 2, goes round the four games, and closes once played', () => {
    expect(tonightsGame(save({ day: 2 }))).toBeNull();
    expect([3, 4, 5, 6, 7].map((day) => tonightsGame(save({ day }))!.id)).toEqual(['catch', 'darts', 'dalgona', 'claw', 'catch']);
    expect(tonightsGame(save({ day: 6, played: 6 }))).toBeNull();
    expect(tonightsGame(parseSave(JSON.stringify(save({ day: 6, played: 6 })))!)).toBeNull();
    expect(tonightsGame(save({ day: 7, played: 6 }))).not.toBeNull();
  });
});

describe('topping catch', () => {
  const { levels } = BALANCE.games.catch;
  const play = (seed: number, choose: (g: CatchGame) => number | null, level = levels.length) => {
    const g = new CatchGame(seeded(seed), level);
    let steps = 0;
    while (!g.done && steps++ < 60 * 60) {
      const to = choose(g);
      // A hand that moves at a believable speed.
      if (to !== null) g.slide(g.tray + Math.min(900 * DT, Math.max(-900 * DT, to - g.tray)));
      g.update(DT);
    }
    return { g, seconds: steps * DT };
  };
  it.each(levels.map((_, i) => i + 1))('level %i can always be played perfectly, in 15 to 30 seconds', (level) => {
    for (let seed = 1; seed <= 60; seed++) {
      const { g, seconds } = play(seed, (o) => {
        const next = o.falling.filter((f) => f.y < CATCH_FIELD.tray);
        const [first] = next;
        if (!first) return null;
        if (first.wanted) return o.lands(first);
        // Go under it towards the next good one only if there is time, otherwise wait beside it.
        const good = next.find((f) => f.wanted);
        const here = Math.sign(o.tray - o.lands(first)) || 1;
        const side = good ? Math.sign(o.lands(good) - o.lands(first)) || here : here;
        const lands = (CATCH_FIELD.tray - first.y) / first.speed;
        const over = Math.abs(o.lands(first) + side * 80 - o.tray) / 900;
        const to = side === here || over + 0.05 < lands ? side : here;
        return good && to === side && Math.abs(o.lands(good) - o.lands(first)) > 80 ? o.lands(good) : o.lands(first) + to * 80;
      }, level);
      expect(g.caught, `seed ${seed}`).toBe(g.best);
      expect(g.share).toBeGreaterThanOrEqual(0.93);
      expect(seconds).toBeGreaterThan(15);
      expect(seconds).toBeLessThan(30);
    }
  });
  it('gets faster and busier with each level, starting from a single topping', () => {
    expect(new CatchGame(seeded(1), 1).wanted).toHaveLength(1);
    levels.slice(1).forEach((l, i) => {
      const before = levels[i];
      expect(l.slow).toBeGreaterThan(before.slow);
      expect(l.gap).toBeLessThan(before.gap);
      expect(l.good).toBeGreaterThan(before.good);
      expect(l.prize).toBeGreaterThanOrEqual(before.prize);
    });
    for (const l of levels) expect([l.good % l.tickets, l.bad % l.tickets, l.gold % l.tickets]).toEqual([0, 0, 0]);
  });
  it('never drops a look-alike on the two easy levels', () => {
    for (const level of [1, 2]) for (let seed = 1; seed <= 40; seed++) {
      const g = new CatchGame(seeded(seed), level);
      const sorts = g.wanted.map((id) => item(id).category);
      while (!g.done) { g.update(DT); for (const f of g.falling) if (!f.wanted) expect(sorts).not.toContain(item(f.id).category); }
    }
  });
  it('changes the ticket halfway on the last level, once everything from the first has landed', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = new CatchGame(seeded(seed));
      const first = g.wanted;
      let turns = 0;
      g.onTurn = () => { turns++; expect(g.falling.filter((f) => f.y < CATCH_FIELD.tray), `seed ${seed}`).toEqual([]); };
      while (!g.done) g.update(DT);
      expect(turns).toBe(1);
      expect(g.wanted.some((id) => first.includes(id))).toBe(false);
    }
  });
  it('moves up a level only after a decent go, and stops at the last', () => {
    const s = save();
    expect(catchLevel(s)).toBe(1);
    finishCatch(s, 0.49);
    expect(catchLevel(s)).toBe(1);
    finishCatch(s, 0.5);
    expect(catchLevel(s)).toBe(2);
    for (let i = 0; i < 9; i++) finishCatch(s, 1);
    expect(catchLevel(s)).toBe(levels.length);
    expect(catchLevel(parseSave(JSON.stringify(s))!)).toBe(levels.length);
    expect(catchLevel(parseSave(JSON.stringify({ ...s, catches: 'x' }))!)).toBe(1);
    expect(catchLevel(parseSave(JSON.stringify({ ...s, catches: 99 }))!)).toBe(levels.length);
  });
  it('pays nothing for standing still with bad luck or catching everything bad', () => {
    const { g } = play(3, (o) => o.falling.find((f) => !f.wanted && f.y < CATCH_FIELD.tray)?.x ?? null);
    expect(g.share).toBeLessThan(0.35);
    expect(catchPrize(save(), 0, 1)).toEqual({});
  });
  it('pays from 5% of the next rank, or money at the top rank', () => {
    expect(catchPrize(save(), 1, 1)).toEqual({ points: Math.round(pointsForNext(5) * 0.05) });
    expect(catchPrize(save(), 1, 5)).toEqual({ points: Math.round(pointsForNext(5) * 0.07) });
    expect(catchPrize(save({ rank: BALANCE.rank.max }), 1, 1)).toEqual({ money: 5 });
    const near = save({ points: pointsForNext(5) - 1 });
    expect(payOut(near, { points: 10 })).toEqual([6]);
    expect(near.points).toBe(9);
  });
});

describe('balloon darts', () => {
  const run = (g: DartsGame, seconds: number) => { for (let t = 0; t < seconds; t += DT) g.update(DT); };
  it('pays for each balloon popped, between $1 and $8', () => {
    const worst = new DartsGame(seeded(2));
    for (let i = 0; i < 9; i++) worst.throw(BOARD.x + 1, BOARD.y + 1);
    run(worst, 0.5);
    expect([worst.done, worst.won, worst.money, worst.darts.length]).toEqual([true, 0, 1, 5]);

    const best = new DartsGame(seeded(2));
    while (!best.done) {
      const b = best.balloons.find((o) => o.gold && o.y > BOARD.y + 90 && o.y < BOARD.y + BOARD.h - 40);
      if (b && !best.flying) best.throw(b.x, b.y - b.speed * FLIGHT);
      best.update(DT);
    }
    expect([best.won, best.money]).toEqual([10, 8]);
  });
  it('one dart pops one balloon, and time runs out', () => {
    const g = new DartsGame(seeded(4));
    run(g, 0.5);
    const b = g.balloons.find((o) => !o.gold && o.y > 250)!;
    g.throw(b.x, b.y);
    run(g, 0.4);
    expect(g.won).toBe(1);
    run(g, 31);
    expect([g.done, g.throw(500, 300), g.money]).toEqual([true, false, 1]);
  });
  it('keeps balloons apart', () => {
    const g = new DartsGame(seeded(9));
    for (let i = 0; i < 1800; i++) {
      g.update(DT);
      for (const a of g.balloons) for (const b of g.balloons) if (a.lane < b.lane) expect(b.x - a.x).toBeGreaterThan(a.r + b.r - 4);
    }
  });
});

describe('dalgona', () => {
  const trace = (g: DalgonaGame, { speed = 200, wobble = 0, back = false } = {}) => {
    const path = back ? [...g.path].reverse() : [...g.path];
    g.down(path[0]);
    let along = 0;
    let t = 0;
    while (!g.done && along < path.length - 1) {
      along += (speed * DT) / 5;
      const p = path[Math.min(path.length - 1, Math.floor(along))];
      g.move({ x: p.x + Math.sin(along / 9) * wobble, y: p.y + Math.cos(along / 9) * wobble }, t += DT);
      g.update(DT);
    }
    return g;
  };
  it('every shape can be traced either way without a crack', () => {
    for (const shape of SHAPES) for (const back of [false, true]) {
      const g = trace(new DalgonaGame(shape), { back, wobble: 5 });
      expect([shape, back, g.finished, g.cracks.length]).toEqual([shape, back, true, 0]);
      expect(g.time).toBeLessThan(12);
    }
  });
  it('breaks when rushed', () => {
    const g = trace(new DalgonaGame('circle'), { speed: 420 });
    expect(g.cracks[0].why).toBe('rush');
    expect(g.finished).toBe(false);
  });
  it('forgives late frames: 200 px a second is fine even in 5 frames a second', () => {
    const g = new DalgonaGame('circle');
    g.down(g.path[0]);
    for (let i = 0; !g.done; i++) { g.move(g.path[Math.min(g.path.length - 1, i * 8)], i / 5); if (i % 2) g.update(0.1); }
    expect([g.finished, g.cracks.length]).toEqual([true, 0]);
  });
  it('cracks once for a stray or for letting go, and can go on from there', () => {
    const g = new DalgonaGame('circle');
    g.down(g.path[0]);
    for (let i = 0; i < 30; i++) { g.move(g.path[i], i / 30); g.update(1 / 30); }
    g.move({ x: g.path[30].x, y: g.path[30].y - 60 }, 1.3);
    g.update(1);
    expect(g.cracks.map((c) => c.why)).toContain('stray');
    const before = g.cracks.length;
    g.up();
    expect(g.cracks.length).toBe(before + 1);
    expect(g.down({ x: 0, y: 0 })).toBe(false);
    expect(g.down(g.next)).toBe(true);
    expect(g.broken).toBe(false);
  });
  it('does not crack for a pause, and breaks when time runs out', () => {
    const g = new DalgonaGame('heart');
    g.down(g.path[0]);
    for (let i = 0; i < 20; i++) { g.move(g.path[i], i / 30); g.update(1 / 30); }
    g.cancel();
    expect(g.cracks.length).toBe(0);
    g.update(30);
    expect([g.broken, g.finished]).toEqual([true, false]);
  });
  it('gives a boost that is not already on', () => {
    expect(freeBoost(save({ day: 5 }))).toBe(BOOSTS[0].id);
    expect(freeBoost(save({ day: 5, boosts: ['samples', 'jar'] }))).toBe('oil');
    const s = save({ day: 5 });
    payOut(s, { boost: 'oil' });
    expect([s.prize, s.boosts]).toEqual(['oil', []]);
  });
});

describe('claw machine', () => {
  const grab = (g: ClawGame, aim: number) => {
    expect(g.press()).toBe(true);
    while (g.x < aim) g.update(DT);
    g.release();
    for (let i = 0; i < 60 * 8 && (g.state !== 'ready' || g.loose); i++) g.update(DT);
  };
  it('a centred grab always holds', () => {
    for (const p of new ClawGame([]).prizes) for (const off of [-12, 0, 12]) {
      const g = new ClawGame([]);
      grab(g, p.x + off);
      expect(g.won?.id).toBe(p.id);
      expect([g.done, g.money, g.press()]).toEqual([true, 0, false]);
    }
  });
  it('an off-centre grab slips, a wide one misses, and three tries end it', () => {
    const g = new ClawGame([]);
    const { x } = g.prizes[0];
    grab(g, x + 27);
    expect([g.won, g.tries, g.done]).toEqual([null, 2, false]);
    grab(g, x + 75);
    grab(g, x + 75);
    expect([g.won, g.tries, g.done, g.money, g.press()]).toEqual([null, 0, true, 1, false]);
  });
  it('swaps plushies you own for $3, and a pause costs no try', () => {
    const g = new ClawGame([...PLUSHIES]);
    g.press();
    g.update(0.1);
    g.cancel();
    expect(g.tries).toBe(3);
    grab(g, g.prizes[1].x);
    expect([g.won!.id, g.money]).toEqual([null, 3]);
    const s = save();
    payOut(s, { plush: 'plush_duck' });
    expect([s.decor, s.wearing.buddy]).toEqual([['plush_duck'], 'plush_duck']);
  });
});
