import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CATS, EVERY_CAT, HELPS, NEONS, STEPS_UP, THINGS } from '../src/data/cats';
import { DECOR, PLUSHIES } from '../src/data/decor';
import { adopt, canTreat, catsBefore, catsOvernight, cleanName, comfort, feed, fishFor, heartsOf, helpFrom, improve, isFed, mealFor, mend, neonDue, newcomer, nextCat, nextStep, openPresent, pet, presentOf, strayDue, treat } from '../src/logic/cats';
import { hasBoost, perksFor } from '../src/logic/perks';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { closeDay, Shift } from '../src/logic/shift';

const on = (day: number, over: Partial<Save> = {}): Save => ({ ...newSave(), day, rank: 6, money: 1000, ...over });
const withCat = (day = 5, over: Partial<Save> = {}): Save => { const s = on(day, over); adopt(s, 'ginger', 'Nabi'); return s; };
/** The next evening. */
const night = (s: Save, average = 90): number => { const fish = catsOvernight(s, average); s.day++; return fish; };

describe('the strays', () => {
  it('the first is found on the night of day 3, and waits if it is not tonight', () => {
    expect([1, 2, 3, 4, 9].map((day) => strayDue(on(day)))).toEqual([false, false, false, true, true]);
    const s = on(4);
    s.cats.later = 4;
    expect(strayDue(s)).toBe(false);
    s.day = 5;
    expect(strayDue(s)).toBe(true);
    adopt(s, 'ginger', 'Nabi');
    expect(strayDue(s)).toBe(false);
    expect(s.cats.home).toMatchObject([{ id: 'ginger', name: 'Nabi', love: 1 }]);
    adopt(s, 'ginger', 'Twice');
    expect(s.cats.home).toHaveLength(1);
  });

  it('can be fed the night it is found, and brings a present the evening after', () => {
    const s = withCat(4);
    expect([isFed(s), feed(s), feed(s), isFed(s)]).toEqual([false, true, false, true]);
    expect(s.cats.present).toBe(false);
    night(s);
    expect([s.cats.present, isFed(s)]).toEqual([true, false]);
    expect(openPresent(s)).toMatchObject({ kind: 'coins' });
    expect(openPresent(s)).toBeNull();
    // Nothing the night after they went hungry.
    night(s);
    expect(s.cats.present).toBe(false);
  });

  it('eat a fish each, bought when there are not enough, and only once a night', () => {
    const s = withCat(5, { money: 3 });
    adopt(s, 'smoke', 'Mandu');
    s.day++;
    s.cats.fish = 1;
    expect(mealFor(s)).toEqual({ fish: 1, money: BALANCE.cats.fish.price });
    expect([feed(s), feed(s)]).toEqual([true, false]);
    expect([s.cats.fish, s.money]).toEqual([0, 1]);
    s.day++;
    expect(feed(s)).toBe(false);
    expect([s.cats.fish, s.money, isFed(s)]).toEqual([0, 1, false]);
  });

  it('one of them can always be fed from a night’s work', () => {
    expect([0, 64, 65, 84, 85, 100].map(fishFor)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(catsOvernight(on(5), 100)).toBe(0);
  });

  it('grow fond of whoever is kind to them, and help more for it', () => {
    const s = withCat();
    s.day++;
    expect([pet(s, 'ginger'), pet(s, 'ginger')]).toEqual([true, false]);
    expect([canTreat(s, 'ginger'), treat(s, 'ginger'), treat(s, 'ginger')]).toEqual([true, true, false]);
    expect(s.money).toBe(1000 - BALANCE.cats.treat);
    expect(s.cats.home[0].love).toBe(1 + 1 + 3);
    expect([0, 1, 4, 5, 30, 99].map(heartsOf)).toEqual([0, 1, 1, 2, 5, 5]);
    expect(perksFor(s).tip - perksFor({ ...s, cats: newSave().cats }).tip).toBeCloseTo(0.02);
    s.cats.home[0].love = 99;
    expect(helpFrom(s, 'tip')).toBeCloseTo(0.05);
    expect(treat(on(5, { money: 0 }), 'ginger')).toBe(false);
  });

  it('are joined by more as the alley gets comfier', () => {
    const s = withCat(5, { money: 5000 });
    const seen: number[] = [];
    for (let i = 0; i < STEPS_UP; i++) for (const { id } of THINGS) {
      expect(improve(s, id)).toBe(true);
      const next = newcomer(s);
      if (next) { seen.push(comfort(s)); adopt(s, next, 'X'); }
    }
    expect(seen).toEqual([4, 8, 12]);
    expect([s.cats.home.length, nextCat(s), nextStep(s, 'bed'), improve(s, 'bed')]).toEqual([CATS.length, null, null, false]);
    expect(5000 - s.money).toBe(THINGS.flatMap((t) => t.steps.slice(1)).reduce((sum, x) => sum + (x as { price: number }).price, 0));
    // A set is the same step of all four, and each costs a lot more than the one before.
    const sets = Array.from({ length: STEPS_UP }, (_, i) => THINGS.reduce((sum, t) => sum + (t.steps[i + 1] as { price: number }).price, 0));
    expect(sets).toEqual([85, 275, 475, 1000, 1500]);
    // Four steps of the same thing are no set.
    const lopsided = withCat(5, { money: 5000 });
    for (let i = 0; i < 4; i++) improve(lopsided, 'bowl');
    expect([newcomer(lopsided), nextCat(lopsided)!.wants]).toEqual([null, ['bed', 'toy', 'light']]);
    const poor = withCat(5, { money: 1 });
    expect(improve(poor, 'bowl')).toBe(false);
    expect(comfort(poor)).toBe(0);
  });

  it('take turns bringing money, something useful and something soft', () => {
    const s = withCat(5, { money: 0 });
    const got = Array.from({ length: 21 }, () => { s.cats.present = true; s.prize = null; return openPresent(s)!; });
    expect(got.slice(0, 3).map((p) => p.kind)).toEqual(['coins', 'boost', 'plush']);
    expect(got.filter((p) => p.kind === 'plush').map((p) => 'id' in p && p.id)).toEqual(PLUSHIES);
    expect(PLUSHIES).toHaveLength(5);
    expect(s.money).toBe(got.reduce((sum, p) => sum + (p.kind === 'coins' ? p.money : 0), 0));
    // The first soft one goes on the empty counter, and nothing is swapped after that.
    expect(s.wearing.buddy).toBe(PLUSHIES[0]);
    // Comfier cats find more.
    const plain = presentOf(withCat());
    const comfy = withCat();
    comfy.cats.things.bed = 3;
    expect(presentOf(comfy)).toEqual({ kind: 'coins', money: (plain as { money: number }).money + 3 });
  });

  it('a useful present lasts one night', () => {
    const s = withCat(5);
    s.cats.brought = 1; s.cats.present = true;
    const got = openPresent(s) as { id: Parameters<typeof hasBoost>[1] };
    expect(hasBoost(s, got.id)).toBe(true);
    closeDay(new Shift(s, Math.random, []));
    expect(hasBoost(s, got.id)).toBe(false);
  });

  it('settle up as a day ends', () => {
    const s = withCat(5);
    feed(s);
    const { fish } = closeDay(new Shift(s, Math.random, []));
    expect([fish, s.cats.fish, s.cats.present]).toEqual([1, BALANCE.cats.welcome, true]);
  });

  it('can have the old neon mended a couple of days after the first is found', () => {
    const s = withCat(4, { money: 800 });
    expect([4, 5, 6, 7].map((day) => neonDue({ ...s, day }))).toEqual([false, false, true, true]);
    expect([neonDue(on(9)), mend(s, 'sign')]).toEqual([false, false]);
    s.day = 6;
    expect([mend(s, 'sign'), mend(s, 'sign'), s.cats.neon, s.money, comfort(s)]).toEqual([true, false, ['sign'], 800 - NEONS.find((n) => n.id === 'sign')!.price, 1]);
    expect(mend(s, 'street')).toBe(true);
    s.money = 0; s.cats.neon = [];
    expect([mend(s, 'street'), s.cats.neon]).toEqual([false, []]);
    // A cat from before there was any neon to mend has waited long enough.
    const old = parseSave(JSON.stringify({ ...s, cats: { ...s.cats, neon: undefined, since: undefined } }))!;
    expect([old.cats.neon, neonDue(old)]).toEqual([[], true]);
  });

  it('are saved, and nonsense is dropped', () => {
    const s = withCat(6);
    s.day = 8;
    improve(s, 'toy');
    mend(s, 'street');
    expect(parseSave(JSON.stringify(s))!.cats).toEqual(s.cats);
    const bad = parseSave(JSON.stringify({ ...s, cats: { home: [{ id: 'dog' }, { id: 'soot', name: 4, love: 'x' }, null], things: { bed: 99, bowl: -1, sofa: 2 }, neon: ['disco', 'sign', 'sign'], fish: 'many', present: 1 } }))!.cats;
    expect(bad).toMatchObject({ home: [{ id: 'soot', name: 'Gimbap', love: 0 }], things: { bowl: 0, bed: STEPS_UP, toy: 0, light: 0 }, neon: ['sign'], fish: 0, present: false });
    expect(Object.keys(bad.things)).toHaveLength(4);
  });

  it('can have any short name', () => {
    expect(['  Sir   Fluff ', '   ', '', 'A very long name indeed', '나비', '🐟🐟🐟🐟🐟🐟🐟🐟🐟🐟🐟🐟🐟'].map(cleanName)).toEqual(['Sir Fluff', '', '', 'A very long', '나비', '🐟'.repeat(12)]);
    const s = on(4);
    adopt(s, 'ginger', cleanName(' Sir Fluff '));
    expect(parseSave(JSON.stringify(s))!.cats.home[0].name).toBe('Sir Fluff');
  });

  it('are all there, each with its own way of helping', () => {
    expect(new Set(EVERY_CAT.map((c) => c.help)).size).toBe(Object.keys(HELPS).length);
    expect(CATS.length - 1).toBeLessThanOrEqual(STEPS_UP);
    for (const c of EVERY_CAT) expect(new Set(c.names).size).toBe(3);
    for (const { steps } of THINGS) expect(steps).toHaveLength(STEPS_UP + 1);
    expect(DECOR.filter((d) => d.price === undefined && !d.page && !d.story && !PLUSHIES.includes(d.id))).toEqual([]);
    for (let day = 1; day < 40; day++) expect(parseSave(JSON.stringify({ ...on(day), cats: catsBefore(day) }))!.cats).toEqual(catsBefore(day));
    expect([catsBefore(4).home.length, catsBefore(6).home.length, catsBefore(30).home.length]).toEqual([0, 1, 4]);
  });
});
