import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { BOOSTS } from '../src/data/boosts';
import { CLOSERS, CUSTOMERS } from '../src/data/customers';
import { DECOR, PLUSHIES, SPOTS } from '../src/data/decor';
import { festivalOn, nextFestival } from '../src/data/festivals';
import { GIFTS } from '../src/data/gifts';
import { TAPES, TRACKS } from '../src/data/tracks';
import { newDog } from '../src/logic/dog';
import { emptyGrid, addRolled, smooth, spreadPercent } from '../src/logic/grid';
import { perksFor } from '../src/logic/perks';
import { addDecor, boostState, buyBoost, buyDecor, collectGifts, collectSong, toggleCharm, wear } from '../src/logic/progress';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { fryScore, speedScore, tipFor } from '../src/logic/scoring';
import { NIGHTS } from '../src/data/calendar';
import { talesBefore } from '../src/logic/tale';
import { isFresh } from '../src/logic/book';
import { closeDay, closerOn, crowdFor, planDay, Shift } from '../src/logic/shift';

const save = (over: Partial<Save> = {}): Save => ({ ...newSave(), day: 6, rank: 6, money: 1000, ...over });
const PLAIN = { wait: 1, queue: 1, tip: 1, closerTip: 1, points: 1, green: 1, wide: false, smooth: false };

/** Serves everyone at once with a dog that scores whatever it scores. */
function finishDay(s: Save, set: (o: Shift['orders'][number]) => void = () => {}) {
  const shift = new Shift(s);
  shift.started = true;
  for (let i = 0; i < 20000 && !shift.done; i++) {
    shift.update(0.1);
    const { open } = shift;
    for (const o of open) { o.stage = 'ready'; o.takenAt = o.arrivedAt; if (o.drink) o.drink.score = 100; }
    for (const o of open) { shift.serve(o); set(o); }
  }
  return { shift, report: closeDay(shift) };
}

describe('perks', () => {
  it('are nothing with nothing owned', () => expect(perksFor(save())).toEqual(PLAIN));

  it('each come from one place', () => {
    const only = (over: Partial<Save>) => perksFor(save(over));
    expect(only({ upgrades: ['stools'] })).toEqual({ ...PLAIN, wait: 1.25 });
    expect(only({ upgrades: ['sign'] })).toEqual({ ...PLAIN, tip: 1.1 });
    expect(only({ upgrades: ['reader'] })).toEqual({ ...PLAIN, tip: 1.15 });
    expect(only({ upgrades: ['sign', 'reader'] }).tip).toBeCloseTo(1.25);
    expect(only({ upgrades: ['thermo'] })).toEqual({ ...PLAIN, wide: true });
    expect(only({ decor: ['awning_pink'] })).toEqual({ ...PLAIN, wait: 1.03 });
    expect(only({ decor: ['lights_star'] })).toEqual({ ...PLAIN, tip: 1.02 });
    expect(only({ decor: ['counter_marble'] })).toEqual({ ...PLAIN, points: 1.02 });
    expect(only({ decor: ['sign_mint'] })).toEqual({ ...PLAIN, closerTip: 1.05 });
    expect(only({ decor: ['plush_duck'] })).toEqual({ ...PLAIN, green: 1.04 });
    expect(only({ gifts: ['dae'] })).toEqual({ ...PLAIN, tip: 1.01 });
    expect(only({ boosts: ['samples'] })).toEqual({ ...PLAIN, queue: 2 });
    expect(only({ boosts: ['jar'] })).toEqual({ ...PLAIN, tip: 1.2 });
    expect(only({ prize: 'oil' })).toEqual({ ...PLAIN, green: 1.5 });
    expect(only({ boosts: ['smooth'] })).toEqual({ ...PLAIN, smooth: true });
    expect(only({ day: 5 }).tip).toBeCloseTo(1.15);
    expect(only({ day: 20 }).tip).toBeCloseTo(1.15);
  });

  it('count whatever is owned, not what is showing', () => {
    const s = save({ decor: ['awning_pink', 'awning_teal'], wearing: { awning: 'awning_teal' } });
    expect(perksFor(s).wait).toBeCloseTo(1.06);
    wear(s, 'awning', null);
    expect(perksFor(s).wait).toBeCloseTo(1.06);
  });

  it('stay reasonable all together', () => {
    const p = perksFor(save({ day: 20, decor: DECOR.map((d) => d.id), gifts: Object.keys(GIFTS), upgrades: ['stools', 'sign', 'reader', 'thermo'], boosts: ['jar', 'oil'] }));
    expect(p.wait).toBeCloseTo(1.37);
    expect(p.tip).toBeCloseTo(1.99);
    expect(p.green).toBeCloseTo(1.92);
    const dog = newDog();
    dog.cook = [20 + 2.5 * 1.86, 20];
    expect(fryScore(dog, 'golden', false, p.green, p.wide)).toBeCloseTo(100);
    expect(fryScore(dog, 'golden')).toBeLessThan(100);
  });

  it('reach the score and the tip', () => {
    expect(speedScore(30, 0, 1, 2)).toBe(100);
    expect(speedScore(30, 0)).toBeLessThan(100);
    expect(tipFor(100, { closer: true, perks: { tip: 1.1, closerTip: 1.05 } })).toBeCloseTo(11.55);
    expect(tipFor(100, { perks: { tip: 1, closerTip: 2 } })).toBe(5);
  });
});

describe('decorations', () => {
  it('are bought once, go up straight away and can be swapped', () => {
    const s = save({ money: 110 });
    expect(buyDecor(s, 'awning_teal')).toBe(true);
    expect([s.money, s.wearing.awning]).toEqual([40, 'awning_teal']);
    expect([buyDecor(s, 'awning_teal'), buyDecor(s, 'awning_hanok'), buyDecor(s, 'plush_bear'), buyDecor(s, 'nope')]).toEqual([false, false, false, false]);
    expect(buyDecor(s, 'awning_pink')).toBe(true);
    wear(s, 'awning', 'awning_teal');
    wear(s, 'awning', 'awning_hanok');
    wear(s, 'sign', 'awning_pink');
    expect(s.wearing).toEqual({ awning: 'awning_teal' });
    addDecor(s, 'plush_bear');
    expect(s.wearing.buddy).toBe('plush_bear');
  });

  it('cover every spot', () => {
    for (const { id } of SPOTS) expect(DECOR.filter((d) => d.spot === id).length).toBeGreaterThanOrEqual(3);
    expect(PLUSHIES).toHaveLength(5);
    expect(new Set(DECOR.map((d) => d.id)).size).toBe(DECOR.length);
  });
});

describe('boosts', () => {
  it('allow two bought and one brought by the cats, and last one day', () => {
    const s = save({ prize: 'samples', money: 20 });
    expect(boostState(s, 'samples')).toBe('active');
    expect([buyBoost(s, 'jar'), buyBoost(s, 'jar'), buyBoost(s, 'oil'), buyBoost(s, 'smooth')]).toEqual([true, false, true, false]);
    expect(s.money).toBe(9);
    expect(boostState(s, 'smooth')).toBe('full');
    finishDay(s);
    expect([s.boosts, s.prize]).toEqual([[], null]);
  });

  it('flyers bring one more, and are not sold when nobody else could come', () => {
    const s = save();
    const before = crowdFor(s).people;
    s.boosts = ['flyers'];
    expect(planDay(s)).toHaveLength(before + 1);
    expect(boostState(save({ rank: 1, day: 4 }), 'flyers')).toBe('useless');
  });

  it('smooth batter evens out a lazy swirl', () => {
    const [rough, even] = [emptyGrid(), emptyGrid()];
    const cfg = BALANCE.apply.batter;
    for (let d = 0; d < cfg.travel; d += 10) {
      for (const g of [rough, even]) addRolled(g, 0.5 + Math.sin(d / 200) * 0.12, d / 41, 10, cfg);
      smooth(even, 10 * BALANCE.boosts.smooth);
    }
    expect(spreadPercent(even)).toBeGreaterThan(spreadPercent(rough) + 10);
    expect(BOOSTS).toHaveLength(5);
  });
});

describe('tapes', () => {
  it('come from five different customers, and one song is there from the start', () => {
    expect(new Set(TAPES.map((t) => t.giver)).size).toBe(5);
    for (const t of TAPES) expect(CUSTOMERS.some((c) => c.id === t.giver)).toBe(true);
    expect(TRACKS.length - TAPES.length).toBe(1);
  });

  it('are given once at four stars, one a night', () => {
    const s = save({ stars: { lucia: 3, kofi: 4, nari: 5 } });
    expect([collectSong(s), collectSong(s), collectSong(s)]).toEqual(['city', 'twoam', null]);
    s.stars.lucia = 4;
    expect(collectSong(s)).toBe('bossa');
    expect(s.songs).toEqual(['city', 'twoam', 'bossa']);
    expect(parseSave(JSON.stringify(s))!.songs).toEqual(s.songs);
  });

  it('survive old and damaged saves', () => {
    const { songs: _, ...old } = save();
    expect(parseSave(JSON.stringify(old))!.songs).toEqual([]);
    expect(parseSave(JSON.stringify({ ...old, songs: ['city', 'city', 'cat', 'street', 4] }))!.songs).toEqual(['city']);
  });

  it('bring whoever still has one to give a little more often', () => {
    const share = (songs: Save['songs']) => { const s = save({ day: 21, rank: 21, stars: Object.fromEntries(CUSTOMERS.map((c) => [c.id, 3])), tales: talesBefore(21), songs }); let n = 0; for (let i = 0; i < 400; i++) n += planDay(s).filter((v) => TAPES.some((t) => t.giver === v.who.id)).length; return n / 400; };
    const [owing, given] = [share([]), share(TAPES.map((t) => t.id))];
    expect(owing).toBeGreaterThan(given * 1.2);
    // The rest of the market still turns up.
    expect(owing).toBeLessThan(5);
  });

  it('wait for a night when nothing else is going on', () => {
    // Every story is over, but the second night has a new guest.
    const s = save({ day: 7, stars: { minji: 1, kofi: 4, nari: 4 }, tales: talesBefore(NIGHTS + 1) });
    const { report } = finishDay(s);
    expect([report.recipe, report.song, s.songs]).toEqual([null, 'city', ['city']]);
    expect(isFresh(s, 'customers', 'kofi')).toBe(true);
    expect([s.day, finishDay(s).report.song]).toEqual([8, null]);
    expect(finishDay(s).report.song).toBe('twoam');
  });
});

describe('gifts', () => {
  it('exist for every customer and closer', () => {
    expect(Object.keys(GIFTS).sort()).toEqual([...CUSTOMERS, ...CLOSERS].map((c) => c.id).sort());
  });

  it('come once each, and are kept if stars drop', () => {
    const s = save({ stars: { dae: 5, minji: 4 } });
    expect(collectGifts(s)).toEqual(['dae']);
    s.stars.dae = 2;
    s.stars.minji = 5;
    expect(collectGifts(s)).toEqual(['minji']);
    s.stars.dae = 5;
    expect(collectGifts(s)).toEqual([]);
    expect([s.gifts, s.charms]).toEqual([['dae', 'minji'], ['dae', 'minji']]);
  });

  it('hang eight at a time', () => {
    const s = save({ stars: Object.fromEntries(Object.keys(GIFTS).map((id) => [id, 5])) });
    collectGifts(s);
    expect([s.gifts.length, s.charms.length]).toEqual([31, 8]);
    expect(toggleCharm(s, 'ruby')).toBe(false);
    expect(toggleCharm(s, s.charms[0])).toBe(true);
    expect(toggleCharm(s, 'ruby')).toBe(true);
    expect(s.charms).toHaveLength(8);
    expect(toggleCharm(save(), 'dae')).toBe(false);
  });
});

describe('festivals', () => {
  it('come on nights of their own, end with lanterns, and go round again', () => {
    expect([1, 4, 5, 11, 16, 20, 25, 30, 26, 36, 41].map(festivalOn)).toEqual([null, null, 'lantern', 'rain', 'critic', 'lantern', null, 'lantern', null, 'rain', 'critic']);
    expect([1, 5, 29, 30].map(nextFestival)).toEqual([5, 11, 30, 36]);
  });

  it('lantern night brings two more, but never the same person twice', () => {
    expect(crowdFor(save({ day: 30, rank: 10 })).people).toBe(crowdFor(save({ day: 28, rank: 10 })).people + 2);
    for (let rank = 2; rank <= 23; rank++) {
      const ids = planDay(save({ day: 5, rank, boosts: ['flyers'] })).map((v) => v.who.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toHaveLength(crowdFor(save({ day: 5, rank, boosts: ['flyers'] })).people);
    }
  });

  it('rain brings pairs without changing the length of the night much', () => {
    const gaps = planDay(save({ day: 11, rank: 10 })).map((v) => v.gap);
    expect(gaps.slice(1, 5).map((g) => g < 5)).toEqual([true, false, true, false]);
  });

  it('the critic comes last in place of the closer, wants exact frying and counts triple, without stars', () => {
    const s = save({ day: 16, rank: 8, points: 0 });
    const visits = planDay(s);
    expect(visits.findIndex((v) => v.critic)).toBe(visits.length - 1);
    expect([closerOn(s), crowdFor(s).people, visits.some((v) => v.closer)]).toEqual([null, visits.length, false]);
    const { shift, report } = finishDay(s, (o) => { o.result!.total = 50; });
    expect(shift.orders.filter((o) => o.exact).map((o) => [o.critic, o.closer])).toEqual([[true, false]]);
    expect(report.points).toBe((shift.orders.length + 2) * 50);
    expect('critic' in s.stars).toBe(false);
  });
});

describe('saves', () => {
  it('opens a save from before any of this', () => {
    const old = parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40,"served":30,"stars":{"dae":5},"upgrades":["sign"]}')!;
    expect(old).toMatchObject({ day: 9, money: 40, decor: [], wearing: {}, boosts: [], prize: null, gifts: [], charms: [], cats: { home: [], fish: 0 } });
    finishDay(old);
    expect(old.gifts).toContain('dae');
  });

  it('drops anything that makes no sense', () => {
    const bad = parseSave(JSON.stringify({
      ...newSave(), decor: ['awning_pink', 'awning_pink', 'junk', 4], wearing: { awning: 'awning_teal', sign: 'awning_pink', lights: {} },
      boosts: ['jar', 'nope', 'oil', 'smooth'], prize: 'x', gifts: ['dae', 'toString'], charms: ['ruby', 'dae'], played: 'soon', catches: 3,
    }))!;
    expect(bad).toMatchObject({ decor: ['awning_pink'], wearing: {}, boosts: ['jar', 'oil'], prize: null, gifts: ['dae'], charms: ['dae'] });
    // What the old minigames kept is let go.
    expect('played' in bad || 'catches' in bad).toBe(false);
  });
});
