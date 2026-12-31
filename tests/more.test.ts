import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { page, PAGES } from '../src/data/book';
import { BOOSTS } from '../src/data/boosts';
import { CLOSERS, CUSTOMERS } from '../src/data/customers';
import { DECOR, decor, PLUSHIES } from '../src/data/decor';
import { DRINK_PARTS, FLAVORS, partsOn, TOPS } from '../src/data/drinks';
import type { DrinkOrder } from '../src/data/drinks';
import { festivalOn, FESTIVALS } from '../src/data/festivals';
import { GUESTS } from '../src/data/guests';
import { nightOf, NIGHTS } from '../src/data/calendar';
import { twistOn, TWISTS } from '../src/data/nights';
import { RECIPES } from '../src/data/recipes';
import { Bench } from '../src/logic/bench';
import { marksFor } from '../src/logic/checks';
import { newsFor, seenAs } from '../src/logic/news';
import { newBook, stampAll } from '../src/logic/book';
import { hasFillings, newDog, startLayer } from '../src/logic/dog';
import { begun, cap, drinkMarks, isOver, isRipe, newDrink, redo, run, scoreDrink, tapFlavor, tapIce, tapTop } from '../src/logic/drinks';
import { perksFor, withSpecial } from '../src/logic/perks';
import { buy, chooseSpecial } from '../src/logic/progress';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { scoreOrder, tipFor } from '../src/logic/scoring';
import { closeDay, closerOn, crowdFor, isLead, orderOf, planDay, Shift, verdictOf, toMake } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { canMake, cravingOn, itemsOn, recipeTicket, withCraving } from '../src/logic/tickets';

const everyone = [...CUSTOMERS, ...CLOSERS];
const known = (n = 3) => Object.fromEntries(everyone.map((c) => [c.id, n]));
const save = (over: Partial<Save> = {}): Save => ({ ...newSave(), day: 42, rank: 23, money: 1000, stars: known(), ...over });
const board = (special: string, over: Partial<Save> = {}) => save({ upgrades: ['specials'], recipes: [special], special, ...over });

/** Everyone has been apart from these. */
const without = (...ids: string[]) => Object.fromEntries(Object.entries(known()).filter(([id]) => !ids.includes(id)));

/** A dog made just as the ticket says. */
function make(o: Order): void {
  const { ticket: t, dog } = o;
  Object.assign(dog, newDog(!!t.middle), { top: t.top, middle: t.middle ?? null, bottom: t.bottom });
  for (const id of [t.batter, ...(t.coating === 'plain' ? [] : [t.coating]), ...t.finish]) startLayer(dog, id)!.fill(1);
  if (t.coating === 'plain') dog.coating = 'plain';
  dog.cook = [BALANCE.fry.target[t.fry], BALANCE.fry.target[t.fry]];
  if (o.drink) o.drink.score = 100;
  o.stage = 'ready';
}
/** Plays the day, serving everyone as they arrive. */
function play(s: Save, spoil: (o: Order) => void = () => {}) {
  const shift = new Shift(s);
  for (let i = 0; i < 40000 && !shift.done; i++) {
    shift.update(0.1);
    const { open } = shift;
    for (const o of open) { shift.take(o); make(o); spoil(o); }
    for (const o of open) shift.serve(o);
  }
  return { shift, report: closeDay(shift) };
}

describe('twist nights', () => {
  it('each come round in the 30 nights, clear of guests', () => {
    const news = [BALANCE.party.day, BALANCE.xl.day, ...GUESTS.flatMap((g) => [g.day, g.back])];
    const nights = Array.from({ length: NIGHTS }, (_, i) => i + 1);
    for (const day of nights) if (twistOn(day)) expect([day, festivalOn(day), news.includes(day)]).toEqual([day, null, false]);
    expect(nights.filter((d) => twistOn(d)?.id === 'quiet')).toEqual([10, 16, 23, 26]);
    for (const { id } of [...TWISTS, ...FESTIVALS]) expect(nights.map(nightOf)).toContain(id);
    for (const day of [31, 36, 60, 85]) expect(nightOf(day)).toBe(nightOf(day - 25));
    // Never the same thing two nights running.
    for (let day = 2; day < 90; day++) if (nightOf(day)) expect(nightOf(day)).not.toBe(nightOf(day - 1));
  });

  it('change the crowd, the bonuses and what people ask for', () => {
    const base = crowdFor(save({ day: 42 })).people;
    const on = (id: string) => { let day = 7; while (twistOn(day)?.id !== id || day < 30) day++; return save({ day }); };
    expect(crowdFor(on('stroll')).people).toBe(base + 2);
    expect(crowdFor(on('quick')).people).toBe(base - 2);
    expect(crowdFor(on('quiet')).people).toBe(base - 2);
    expect(perksFor(on('stroll')).wait).toBe(1.5);
    expect(perksFor(on('quick'))).toMatchObject({ wait: 0.7, tip: 1.4 });
    expect(perksFor(on('quiet'))).toMatchObject({ tip: 1.4, wait: 1.25, points: 1.3 });
    expect(perksFor(on('crispy'))).toMatchObject({ green: 0.75, tip: 1.25 });
    expect(perksFor(on('picky')).points).toBe(1.5);
    expect(play(on('crispy')).shift.orders.every((o) => o.ticket.fry === 'extra')).toBe(true);
    const crave = on('craving');
    const id = crowdFor(crave).craving!;
    expect(play(crave).shift.orders.every((o) => itemsOn(o.ticket).includes(id))).toBe(true);
    // Never fewer than two people, however quiet it is.
    for (let day = 7; day < 60; day++) for (let rank = 1; rank <= 23; rank++) expect(crowdFor(save({ day, rank })).people).toBeGreaterThanOrEqual(2);
  });

  it('count evenness for more with picky eaters', () => {
    const [o] = play(save()).shift.orders;
    o.dog.layers[o.ticket.batter].fill(0.3);
    const { weights } = BALANCE.twists.picky;
    expect(scoreOrder(o.ticket, o.dog, 0, 0, { weights }).total).toBeLessThan(scoreOrder(o.ticket, o.dog, 0, 0).total);
  });

  it('name a boost that exists', () => { for (const t of TWISTS) if (t.suits) expect(BOOSTS.some((b) => b.id === t.suits)).toBe(true); });

  it('work a craving into any order without doubling up', () => {
    for (const c of everyone) for (let day = 1; day < 40; day++) {
      const id = cravingOn(day, 23);
      const t = withCraving(recipeTicket(c.id), id);
      expect(itemsOn(t)).toContain(id);
      expect(new Set(t.finish).size).toBe(t.finish.length);
    }
  });
});

describe('specials', () => {
  it('are shared by a regular who had a great dog, one a night, once you can make it', () => {
    const s = save({ day: 42, rank: 23, stars: known(5) });
    const { report } = play(s);
    expect(s.recipes).toEqual([report.recipe]);
    expect(play(save({ stars: known(5) }), (o) => { o.dog.cook = [0, 0]; }).report.recipe).toBeNull();
    expect(play(save({ stars: known(3) })).report.recipe).toBeNull();
    expect([canMake('jun', 4), canMake('jun', 3), canMake('lucia', 14), canMake('lucia', 15)]).toEqual([true, false, false, true]);
    expect(Object.keys(RECIPES).sort()).toEqual([...everyone.map((c) => c.id), 'founders', 'stranger'].sort());
  });

  it('need the board, which is only sold after the first recipe', () => {
    const s = save();
    expect([buy(s, 'specials'), chooseSpecial(s, 'jun')]).toEqual([false, false]);
    s.recipes = ['jun'];
    expect([buy(s, 'specials'), chooseSpecial(s, 'dae'), chooseSpecial(s, 'jun'), s.special]).toEqual([true, false, true, 'jun']);
    expect(chooseSpecial(s, null)).toBe(true);
    expect(s.special).toBeNull();
  });

  it('are ordered by enough people, but never by closers, critics or whoever shared it', () => {
    for (let day = 6; day <= 60; day++) for (const rank of [6, 12, 23]) {
      const s = board('jun', { day, rank });
      const visits = planDay(s);
      const { people, craving } = crowdFor(s);
      const wanted = (people >= 7 ? 3 : 2) + (craving && itemsOn(recipeTicket('jun')).includes(craving) ? 1 : 0);
      const got = visits.filter((v) => v.special);
      const able = visits.filter((v) => !v.closer && !v.critic && !v.second).length;
      expect([day, rank, got.length]).toEqual([day, rank, Math.min(able, wanted)]);
      if (able > wanted + 1) expect(got.some((v) => v.who.id === 'jun')).toBe(false);
    }
    expect(planDay(save({ recipes: ['jun'], special: 'jun' })).some((v) => v.special)).toBe(false);
  });

  it('each bring their bonus, only on their own orders', () => {
    const base = perksFor(save());
    expect(withSpecial(base, 'minji')).toEqual({ ...base, tip: 1.5 });
    expect(withSpecial(base, 'dae')).toEqual({ ...base, points: 2 });
    expect(withSpecial(base, 'omar')).toEqual({ ...base, wait: 1.5 });
    expect(withSpecial(base, 'jun')).toEqual({ ...base, green: 1.4 });
    expect(withSpecial(base, 'goh')).toEqual({ ...base, tip: 1.5, points: 2 });
    expect(crowdFor(board('lucia')).people).toBe(crowdFor(board('minji')).people + 1);
    // The bonus is added to what a hurried night gives, not multiplied.
    expect(withSpecial(perksFor(save({ day: 38 })), 'minji').tip).toBeCloseTo(1.9);
    const { shift } = play(board('minji'));
    for (const o of shift.orders) expect([o.special, o.perks.tip]).toEqual([o.special, o.special ? 1.5 : 1]);
    expect(shift.orders.filter((o) => o.special).every((o) => o.ticket.batter === 'classic' && o.ticket.top === 'mozzarella')).toBe(true);
  });

  it('give double rank points on their own dogs only', () => {
    const s = board('dae', { rank: 22, points: 0, day: 42 });
    const { shift, report } = play(s);
    expect(report.points).toBe(shift.orders.reduce((sum, o) => sum + o.result!.total * (o.special ? 2 : 1), 0));
  });
});

describe('drinks', () => {
  const want = (over: Partial<DrinkOrder> = {}): DrinkOrder => ({ flavor: 'taro', top: 'boba', ice: true, ...over });
  /** Made just as it was asked for, up to the line. */
  const made = (order: DrinkOrder, fill = BALANCE.drinks.pour.line) => {
    const d = newDrink(order);
    tapFlavor(d, order.flavor);
    run(d, fill * BALANCE.drinks.pour.seconds);
    if (d.flowing) tapFlavor(d, order.flavor);
    if (order.top) tapTop(d, order.top);
    if (order.ice) tapIce(d);
    return d;
  };

  it('arrive a few parts at a time, with something new in the first one of its day', () => {
    expect([7, 8, 15, 18, 21, 23, 25, 28].map((d) => [partsOn(d, FLAVORS).length, partsOn(d, TOPS).length])).toEqual([[0, 0], [3, 0], [4, 0], [4, 2], [5, 2], [5, 3], [5, 4], [6, 4]]);
    for (const { id, day } of DRINK_PARTS) if (day > 8 && day !== 18) for (let i = 0; i < 20; i++) expect(planDay(save({ day })).some((v) => v.drink && [v.drink.flavor, v.drink.top].includes(id)), id).toBe(true);
    for (let day = 1; day < 8; day++) expect(planDay(save({ day })).some((v) => v.drink)).toBe(false);
  });

  it('come with and without ice, and only ever have what has arrived', () => {
    for (let day = 8; day <= 40; day++) {
      const all = Array.from({ length: 30 }, () => planDay(save({ day }))).flat().flatMap((v) => v.drink ?? []);
      expect(new Set(all.map((d) => d.ice)).size).toBe(2);
      for (const d of all) for (const id of [d.flavor, d.top]) if (id) expect(partsOn(day).some((p) => p.id === id)).toBe(true);
      if (day > 18) expect(all.every((d) => d.top)).toBe(true);
    }
  });

  it('have no topping until somebody has asked for one', () => {
    for (let i = 0; i < 40; i++) {
      const visits = planDay(save({ day: 18, stars: without('bok') }));
      expect(visits.at(-1)!).toMatchObject({ who: { id: 'bok' }, drink: { top: expect.any(String) } });
      expect(visits.slice(0, -1).every((v) => !v.drink?.top)).toBe(true);
    }
  });

  it('pour from one tap to the next, and stop by themselves when they run over', () => {
    const { seconds, line } = BALANCE.drinks.pour;
    const d = newDrink(want());
    expect([begun(d), tapFlavor(d, 'taro'), d.flowing, begun(d)]).toEqual([false, 'pour', true, true]);
    run(d, seconds / 2);
    expect(tapFlavor(d, 'taro')).toBe('stop');
    run(d, 9);
    expect([d.fill, isRipe(d)]).toEqual([0.5, false]);
    // One cup, one flavour.
    expect([tapFlavor(d, 'matcha'), d.flavor, d.flowing]).toEqual(['other', 'taro', false]);
    tapFlavor(d, 'taro'); run(d, (line - 0.5) * seconds);
    expect([isRipe(d), isOver(d)]).toEqual([true, false]);
    // Any flavour stops one that is running.
    expect([tapFlavor(d, 'matcha'), d.flowing]).toEqual(['stop', false]);
    tapFlavor(d, 'taro'); run(d, 9);
    expect([d.fill, d.flowing, isOver(d), tapFlavor(d, 'taro')]).toEqual([1, false, true, 'full']);
    redo(d);
    expect([begun(d), d.fill]).toEqual([false, 0]);
  });

  it('stop at the line by themselves with the Auto-fill cup, which has to wait until somebody wants a drink', () => {
    const { seconds, line } = BALANCE.drinks.pour;
    const d = newDrink(want());
    expect(tapFlavor(d, 'taro', true)).toBe('pour');
    run(d, seconds / 2, true);
    // Another tap doesn't get in its way.
    expect([tapFlavor(d, 'taro', true), tapFlavor(d, 'matcha', true), d.flowing]).toEqual(['full', 'full', true]);
    run(d, 9, true);
    expect([d.fill, d.flowing, isRipe(d), isOver(d), tapFlavor(d, 'taro', true)]).toEqual([line, false, true, false, 'full']);
    const s = save({ stars: without('luna') });
    expect([buy(s, 'autofill'), buy({ ...s, stars: known() }, 'autofill')]).toEqual([false, true]);
    // It goes on filling in a shift, whatever else is being done.
    const shift = new Shift(save({ upgrades: ['autofill'] })); shift.started = true;
    while (shift.toCome) shift.update(5);
    const o = shift.orders.find((x) => x.drink)!; shift.take(o);
    tapFlavor(o.drink!, o.drink!.want.flavor, true); shift.update(9);
    expect(o.drink!.fill).toBe(line);
  });

  it('take a topping or ice in and out again', () => {
    const d = newDrink(want());
    tapTop(d, 'boba'); tapTop(d, 'star_jelly');
    expect(d.top).toBe('star_jelly');
    tapTop(d, 'star_jelly'); tapIce(d); tapIce(d);
    expect([d.top, d.ice, begun(d)]).toEqual([null, false, false]);
  });

  it('tick off their lines on the ticket', () => {
    const d = newDrink(want());
    expect(drinkMarks(d)).toEqual([0, 0, 0]);
    tapTop(d, 'rainbow_jelly'); tapFlavor(d, 'matcha');
    expect(drinkMarks(d)).toEqual(['wrong', 'wrong', 0]);
    expect(drinkMarks(made(want()))).toEqual([1, 1, 1]);
    expect(drinkMarks(made(want(), 1))[0]).toBe('wrong');
    // No ice is done once it is poured, unless some goes in.
    const plain = newDrink(want({ top: null, ice: false }));
    expect(drinkMarks(plain)).toEqual([0, 0]);
    tapFlavor(plain, 'taro'); run(plain, BALANCE.drinks.pour.line * BALANCE.drinks.pour.seconds);
    expect(drinkMarks(plain)).toEqual([1, 1]);
    tapIce(plain); expect(drinkMarks(plain)).toEqual([1, 'wrong']);
  });

  it('score by how close they are to the line, less whatever is wrong', () => {
    const { wrong, pour } = BALANCE.drinks;
    expect([scoreDrink(made(want())), scoreDrink(made(want({ top: null, ice: false })))]).toEqual([100, 100]);
    expect(scoreDrink(made(want(), pour.line + 0.18))).toBeLessThan(80);
    expect(scoreDrink(made(want(), 0.4))).toBeLessThan(20);
    const but = (over: Partial<DrinkOrder>) => { const d = made(want()); d.want = want(over); return scoreDrink(d); };
    expect([but({ flavor: 'matcha' }), but({ top: 'star_jelly' }), but({ top: null }), but({ ice: false })]).toEqual([100 - wrong.flavor, 100 - wrong.top, 100 - wrong.top, 100 - wrong.ice]);
    expect(but({ flavor: 'matcha', top: 'star_jelly', ice: false })).toBe(0);
    const d = made(want()); tapFlavor(d, 'taro'); cap(d);
    expect([d.score, d.flowing]).toEqual([100, false]);
  });

  it('count for a tenth of the score, and never change an order without one', () => {
    const [o] = play(save({ day: 6 })).shift.orders;
    const score = (drink?: number | null) => scoreOrder(o.ticket, o.dog, 0, 0, { drink }).total;
    expect([score(), score(null), score(100), score(0)]).toEqual([100, 100, 100, 90]);
    expect([tipFor(100), tipFor(100, { drink: 100 }), tipFor(100, { drink: 50, closer: true }), tipFor(40, { drink: 100 })]).toEqual([5, 6.5, 10.75, 0]);
  });

  it('must be ready before the order is served', () => {
    const shift = new Shift(save({ day: 8 })); shift.started = true;
    let o: Order | undefined;
    while (!(o = shift.orders.find((x) => x.drink))) shift.update(0.5);
    expect(toMake(o)).toBeNull();
    shift.take(o); make(o); o.drink!.score = null;
    expect([toMake(o), shift.missing(o), shift.serve(o)]).toEqual([o.drink, o.drink, null]);
    o.drink!.score = 80;
    expect([toMake(o), shift.missing(o)]).toEqual([null, null]);
    expect(shift.serve(o)!.total).toBe(98);
    expect(o.grace).toBe(20);
    const report = closeDay(shift);
    expect([report.day, shift.save.book.used[o.drink!.want.flavor]]).toEqual([8, 1]);
  });

  it('pay back what isn’t sold any more', () => {
    const old = parseSave('{"v":1,"day":19,"rank":7,"points":20,"money":40,"upgrades":["bell","sign","timer"]}')!;
    expect([old.money, old.upgrades]).toEqual([125, ['bell']]);
    expect(parseSave(JSON.stringify(old))!.money).toBe(125);
  });
});

describe('two-dog orders', () => {
  const find = (s: Save) => { for (let i = 0; i < 400; i++) { const shift = new Shift(s); shift.started = true; while (shift.toCome) shift.update(5); const o = shift.orders.find((x) => x.party); if (o) return { shift, o }; } throw new Error('none'); };

  it('come every night once they have been introduced, now and then twice, but never on a hurried one', () => {
    for (let day = 1; day <= 60; day++) for (let i = 0; i < 12; i++) {
      const all = planDay(save({ day })).filter((v) => v.second), n = all.filter((v) => !v.closer);
      const none = day < 24 || twistOn(day)?.id === 'quick';
      expect(n.length, String(day)).toBeGreaterThanOrEqual(none ? 0 : 1);
      expect(all.length, String(day)).toBeLessThanOrEqual(none ? 1 : 2);
      if (none) expect(n).toHaveLength(0);
      expect(n.every((v) => !v.critic && !v.special && !v.xl)).toBe(true);
    }
    // Nobody but him on the night he shows them off.
    expect(planDay(save({ day: 24, stars: without('pyo') })).filter((v) => v.second).map((v) => v.who.id)).toEqual(['pyo']);
    const twice = Array.from({ length: 600 }, () => planDay(save({ day: 42 })).filter((v) => v.second && !v.closer).length > 1).filter(Boolean).length / 600;
    expect(twice).toBeLessThan(0.35);
  });

  it('are taken and served together, with one verdict', () => {
    const { shift, o } = find(save({ day: 24, stars: known(2) }));
    const [a, b] = o.party!;
    expect([a, isLead(a), isLead(b), orderOf(b)]).toEqual([o, true, false, [a, b]]);
    shift.take(a);
    expect([a.stage, b.stage, a.grace - (a.drink ? 20 : 0)]).toEqual(['prep', 'prep', 75]);
    make(a);
    expect([shift.missing(a), shift.serve(a), a.stage]).toEqual([b, null, 'ready']);
    make(b); shift.bin(b);
    expect(shift.serve(a)).toBeNull();
    make(b); b.dog.cook = [BALANCE.fry.target[b.ticket.fry] + 9, BALANCE.fry.target[b.ticket.fry]];
    let heard = 0;
    shift.onEaten = () => { heard++; };
    a.takenAt = a.arrivedAt = b.takenAt = b.arrivedAt = shift.time;
    const r = shift.serve(b)!;
    expect(r.total).toBe(Math.round((a.result!.total + b.result!.total) / 2));
    expect(r.tip).toBeCloseTo(a.result!.tip + b.result!.tip);
    // Both were good, so both tips are a fifth bigger.
    expect(b.result!.tip).toBeCloseTo(b.result!.total / 20 * 1.2, 1);
    for (let i = 0; i < 60; i++) shift.update(0.1);
    expect([heard, a.eaten, b.eaten]).toEqual([1, true, true]);
    const { id } = a.who;
    const { save: s } = shift;
    const report = closeDay(shift);
    expect([s.stars[id], s.book.visits[id], report.orders.filter((x) => x.name === a.who.name).length]).toEqual([3, 1, 1]);
    expect(verdictOf(b).tip).toBe(r.tip);
  });

  it('may have one special in them, on top of the usual ones', () => {
    let both = 0;
    for (let i = 0; i < 300; i++) {
      const visits = planDay(board('jun', { day: 24 }));
      if (visits.some((v) => v.second === 'special')) both++;
      expect(visits.filter((v) => v.special)).toHaveLength(3);
    }
    expect(both).toBeGreaterThan(25);
    let found: Order | undefined;
    while (!found) { const { o } = find(board('minji', { day: 24 })); if (o.party![1].special) found = o; }
    expect(found.party!.map((x) => [x.special, x.perks.tip])).toEqual([[false, 1], [true, 1.5]]);
  });
});

describe('XL dogs', () => {
  it('come every night once they have been introduced, on ordinary orders only', () => {
    let n = 0;
    for (let day = 1; day <= 60; day++) for (let i = 0; i < 20; i++) {
      const xl = planDay(board('jun', { day })).filter((v) => v.xl);
      expect(xl.every((v) => !v.closer && !v.critic && !v.special && !v.second)).toBe(true);
      if (day < 20) expect(xl).toHaveLength(0);
      if (day > 20) { n += xl.length; expect(xl.length, String(day)).toBeGreaterThan(0); }
    }
    expect(n / (40 * 20)).toBeLessThan(1.6);
    expect(planDay(save({ day: 20, stars: without('titan') })).some((v) => v.xl)).toBe(false);
  });

  it('need all three fillings in the right order, and tip more', () => {
    const shift = new Shift(save({ day: 20, stars: without('titan') })); shift.started = true;
    while (shift.toCome) shift.update(5);
    const o = shift.orders.at(-1)!;
    expect([o.who.id, o.closer, o.dog.xl]).toEqual(['titan', true, true]);
    expect([!!o.ticket.middle, o.grace - (o.drink ? 20 : 0)]).toEqual([true, 25]);
    shift.take(o);
    const { dog } = o;
    o.ticket = { ...o.ticket, top: 'sausage', middle: 'cheddar', bottom: 'mozzarella' };
    make(o);
    const labels = () => scoreOrder(o.ticket, dog, 0, 0).mistakes.map((m) => m.label);
    expect([hasFillings(dog), labels()]).toEqual([true, []]);
    Object.assign(dog, { top: 'cheddar', middle: 'sausage' });
    expect(labels()).toEqual(['Fillings in the wrong order']);
    Object.assign(dog, { top: 'sausage', middle: 'fish_cake' });
    expect(labels()).toEqual(['Fish cake instead of cheddar']);
    dog.middle = null;
    expect([hasFillings(dog), labels()]).toEqual([false, ['Missing cheddar']]);
    shift.bin(o);
    expect(o.dog.xl).toBe(true);
    expect([tipFor(100), tipFor(100, { xl: true })]).toEqual([5, 7]);
  });
});

describe('guests', () => {
  const wants = (v: ReturnType<typeof planDay>[number]) => !!(v.drink || v.second || v.xl);

  it('each close their first night, and are the only one to order what they bring', () => {
    for (const g of GUESTS) for (let i = 0; i < 40; i++) {
      const met = without(...GUESTS.filter((x) => x.day >= g.day).map((x) => x.id));
      const s = save({ day: g.day, stars: met });
      expect(closerOn(s)).toMatchObject({ who: { id: g.id }, news: 'new' });
      const visits = planDay(s);
      const last = visits.at(-1)!;
      expect([last.who.id, last.closer, visits.length]).toEqual([g.id, true, crowdFor(s).people]);
      const rest = visits.slice(0, -1);
      if (g.brings === 'drink') expect([!!last.drink, last.drink!.top, rest.some((v) => v.drink)]).toEqual([true, null, false]);
      else if (g.brings === 'top') expect([!!last.drink!.top, rest.some((v) => v.drink?.top)]).toEqual([true, false]);
      else expect(rest.some((v) => (g.brings === 'pair' ? v.second : v.xl))).toBe(false);
    }
  });

  it('come even if you have hardly started, and one a night to a stall that is already past them', () => {
    expect(planDay({ ...newSave(), day: 8 }).at(-1)!.who.id).toBe('luna');
    const s = save({ day: 31, stars: { minji: 3, dae: 3 } });
    const seen = Array.from({ length: 5 }, () => { const { shift } = play(s); return shift.orders.filter((o) => o.closer).at(-1)!.who.id; });
    expect(seen.slice(0, 4)).toEqual(['luna', 'bok', 'titan', 'pyo']);
    expect(seen[4]).not.toBe('pyo');
  });

  it('bring what they want every time, and one of them returns with something new to put on it', () => {
    const back = GUESTS.filter((g) => g.back);
    expect(back.map((g) => [g.id, g.back])).toEqual([['luna', 25]]);
    for (const g of back) for (let i = 0; i < 30; i++) {
      const visits = planDay(save({ day: g.back }));
      expect(visits.at(-1)!.who.id).toBe(g.id);
      expect(visits.at(-1)!.drink!.top).toBe('whipped_cream');
      expect(visits.slice(0, -1).some((v) => v.drink)).toBe(false);
    }
    const [o] = play(save({ day: 20, stars: without('titan') })).shift.orders.filter((x) => x.closer);
    expect(o.ticket).toMatchObject({ top: 'sausage', middle: 'cheddar', bottom: 'sausage' });
    const pair = play(save({ day: 24, stars: without('pyo') })).shift.orders.filter((x) => x.closer);
    expect(pair.map((x) => [x.who.id, x.ticket.top])).toEqual([['pyo', 'fish_cake'], ['pyo', 'rice_cake']]);
  });

  it('leave new orders to people who have been before, and themselves', () => {
    for (let day = 8; day <= 60; day++) for (let i = 0; i < 15; i++) {
      const s = save({ day, stars: Object.fromEntries(Object.entries(known()).filter(([id], n) => n % 2 || GUESTS.some((g) => g.id === id))) });
      for (const v of planDay(s)) if (wants(v)) expect(GUESTS.some((g) => g.id === v.who.id) || (v.who.id in s.stars && !v.closer && !v.critic)).toBe(true);
    }
  });

  it('take turns with the other closers, and nobody closes two nights running', () => {
    const s = save({ day: 6, stars: without(...GUESTS.map((g) => g.id)), tales: { bribe: { at: 'fair', day: 5 }, band: { at: 'luna', day: 5 }, street: { at: 'saved', day: 5 } } });
    const order: string[] = [];
    while (s.day <= 74) {
      const closer = closerOn(s);
      // The critic comes instead.
      expect(!closer, String(s.day)).toBe(festivalOn(s.day) === 'critic');
      if (!closer) { s.day++; continue; }
      const { who } = closer;
      order.push(who.id);
      s.stars[who.id] ??= 1; s.closers = [...s.closers.filter((id) => id !== who.id), who.id]; s.day++;
    }
    expect(order.every((id, i) => id !== order[i - 1])).toBe(true);
    for (const c of CLOSERS) expect(order.slice(-42).filter((id) => id === c.id).length, c.id).toBe(7);
  });

  it('remember who closed', () => {
    const s = save({ day: 40 });
    const { shift } = play(s);
    expect(s.closers).toEqual([shift.orders.find((o) => o.closer)!.who.id]);
    expect(parseSave(JSON.stringify(s))!.closers).toEqual(s.closers);
    expect(parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40}')!.closers).toEqual([]);
  });
});

describe('the stamp book', () => {
  it('stamps what has been earned, once, and hands over a prize for a page', () => {
    const s = save({ stars: { minji: 5, dae: 4 } });
    expect(stampAll(s).stamps).toEqual([{ page: 'customers', id: 'minji' }]);
    s.stars.minji = 2;
    expect(stampAll(s).stamps).toEqual([]);
    expect(s.book.stamps).toEqual(['customers:minji']);
    s.stars = known(5); s.book.best.critic = 90;
    // Mr. Moon has to have had his usual as well.
    expect(stampAll(s).pages).toEqual([]);
    s.tales.napkin = { at: 'right', day: 7 };
    expect(stampAll(s).pages).toEqual(['customers']);
    expect([s.decor, s.wearing.awning]).toEqual([['awning_gold'], 'awning_gold']);
    expect(stampAll(s).pages).toEqual([]);
  });

  it('counts a day as it closes', () => {
    const s = board('jun', { day: 33, stars: known(2) });
    const { report } = play(s);
    expect(s.book.nights[twistOn(33)?.id ?? 'none']).toBe(twistOn(33) ? 100 : undefined);
    expect(s.book.specials.jun).toBeGreaterThanOrEqual(3);
    expect(report.stamps).toContainEqual({ page: 'specials', id: 'jun' });
    expect(s.book.good.classic).toBe(s.book.used.classic);
    expect(s.book.used.plain ?? 0).toBeGreaterThanOrEqual(0);
  });

  it('has a page for everything, and prizes the cats never bring', () => {
    for (const p of PAGES) { expect(new Set(p.entries).size).toBe(p.entries.length); expect(decor(p.prize)).toMatchObject({ page: p.id }); }
    expect(PAGES.map((p) => p.entries.length)).toEqual([33, 39, 9, 33, 32, 9]);
    expect(page('food').entries).not.toContain('plain');
    expect(PLUSHIES.some((id) => decor(id)!.page)).toBe(false);
    expect(DECOR.filter((d) => d.page)).toHaveLength(PAGES.length);
  });

  it('survives old and damaged saves', () => {
    const old = parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40,"served":30,"stars":{"dae":5},"upgrades":["bell"]}')!;
    expect(old).toMatchObject({ recipes: [], special: null, book: newBook(), seen: [] });
    expect(stampAll(old).stamps).toEqual([{ page: 'customers', id: 'dae' }]);
    const bad = parseSave(JSON.stringify({ ...save(), recipes: ['jun', 'jun', 'nobody', 4], special: 'minji', book: { visits: { jun: 'x', dae: 2 }, stamps: ['customers:jun', 'no:no', 3], pages: ['food', 'x'], best: [] } }))!;
    expect(bad).toMatchObject({ recipes: ['jun'], special: null });
    expect(bad.book).toMatchObject({ visits: { dae: 2 }, stamps: ['customers:jun'], pages: ['food'], best: {} });
    expect(parseSave(JSON.stringify({ ...save(), book: 7 }))!.book).toEqual(newBook());
    const round = board('jun'); stampAll(round);
    expect(parseSave(JSON.stringify(round))).toEqual(round);
  });
});

describe('the boards at Build and Finish', () => {
  /** A night with its first customers in, all with a fried dog, and nobody wanting more than one plain order. */
  const night = () => {
    const shift = new Shift(save({ day: 6 })); shift.started = true;
    while (shift.orders.length < 4) shift.update(1);
    const orders = shift.orders.slice(0, 4);
    for (const o of orders) { o.stage = 'finish'; o.drink = null; }
    return { shift, bench: new Bench(shift), orders };
  };
  const touch = (o: Order) => { startLayer(o.dog, 'ketchup')![0] = 1; };

  it('keeps a fried dog that has been started, whatever is tapped elsewhere', () => {
    const { bench, orders: [a, b, c] } = night();
    bench.put(b);
    expect(bench.locked).toBe(false);
    touch(b);
    expect(bench.locked).toBe(true);
    bench.leave();
    c.stage = 'frying';
    for (const o of [c, a, null]) expect(bench.arrive('finish', o)).toBe(b);
    expect([bench.put(a), bench.put(b)]).toEqual([false, true]);
  });

  it('lets another be picked until the dog is started', () => {
    const { bench, orders: [a, b, c, d] } = night();
    bench.put(a);
    expect(bench.rack).toEqual([b, c, d]);
    expect(bench.put(b)).toBe(true);
    expect([bench.held('finish'), bench.rack]).toEqual([b, [a, c, d]]);
    // Picking up a tool without using it does not count.
    startLayer(b.dog, 'ketchup');
    expect(bench.put(c)).toBe(true);
    touch(c);
    expect(bench.put(a)).toBe(false);
  });

  it('never picks a fried dog for the player, or swaps the one they picked', () => {
    const { bench, orders: [a, b, c, d] } = night();
    for (const o of [null, a, b]) expect([bench.arrive('finish', o), bench.held('finish')]).toEqual([null, null]);
    expect(bench.rack).toEqual([a, b, c, d]);
    bench.put(c);
    bench.leave();
    // Nothing is on it yet, but it is still the one they want.
    for (const o of [null, a, c]) expect(bench.arrive('finish', o)).toBe(c);
    d.stage = 'prep';
    expect([bench.arrive('finish', d), bench.next]).toEqual([c, c]);
  });

  it('keeps the two boards apart, so neither dog has to wait for the other', () => {
    const { bench, orders: [a, b, c] } = night();
    b.stage = 'prep';
    expect([bench.arrive('prep', a), bench.held('prep'), bench.rack]).toEqual([b, b, expect.arrayContaining([a, c])]);
    b.dog.top = 'sausage';
    bench.leave();
    bench.put(c); touch(c);
    expect([bench.put(b), bench.has(b), bench.has(c), bench.has(a)]).toEqual([true, true, true, false]);
    expect([bench.arrive('prep', null), bench.arrive('finish', null)]).toEqual([b, c]);
    // With nothing to do at a station, the ticket that was up stays.
    b.stage = 'rack';
    expect(bench.arrive('prep', b)).toBe(b);
    expect(bench.held('prep')).toBeNull();
  });

  it('has nothing on the board once a finished dog has been sent out', () => {
    const { shift, bench, orders: [a, b] } = night();
    bench.put(b);
    touch(b);
    expect(bench.put(a)).toBe(false);
    shift.plate(b);
    expect(shift.serve(b)).not.toBeNull();
    expect([bench.held('finish'), bench.put(a)]).toEqual([null, true]);
  });

  it('lets the next one on while a finished dog waits for its drink', () => {
    const { shift, bench, orders: [a, b] } = night();
    b.drink = newDrink({ flavor: 'milk_tea', top: null, ice: true });
    bench.put(b);
    shift.plate(b);
    expect(bench.put(a)).toBe(true);
  });

  it('moves on to the earliest order with something left to do', () => {
    const { shift, bench, orders: [a, b, c, d] } = night();
    [a.stage, b.stage, c.stage, d.stage] = ['finish', 'frying', 'prep', 'queue'];
    b.stage = 'rack';
    expect(bench.next).toBe(a);
    shift.plate(a);
    expect(bench.next).toBe(b);
    // One that waits for its drink still needs making.
    a.drink = newDrink({ flavor: 'milk_tea', top: null, ice: true });
    expect(bench.next).toBe(a);
    a.drink.score = 90;
    expect(bench.next).toBe(b);
    b.stage = 'served';
    expect(bench.next).toBe(c);
    // The dog being finished on the board comes before one that would have to take its place, but not before one at Build.
    d.stage = 'finish';
    bench.put(d); touch(d);
    expect(bench.next).toBe(c);
    c.stage = 'finish';
    expect(bench.next).toBe(d);
    c.stage = d.stage = 'served';
    expect(bench.next).toBeNull();
  });

  it('goes on to the second of two dogs after the first', () => {
    const { shift, bench, orders: [a, b, c, d] } = night();
    b.party = c.party = [b, c];
    bench.put(b);
    shift.plate(b);
    a.stage = d.stage = 'served'; c.stage = 'prep';
    expect(bench.arrive('prep', b)).toBe(c);
  });

  it('lets a dog with nothing to finish go straight to the plate', () => {
    const { shift, bench, orders: [a] } = night();
    a.ticket = recipeTicket('viktor');
    expect(a.ticket.finish).toEqual([]);
    a.dog = Object.assign(newDog(), { top: a.ticket.top, bottom: a.ticket.bottom });
    for (const id of [a.ticket.batter, a.ticket.coating]) startLayer(a.dog, id)!.fill(1);
    a.dog.cook = [20, 20];
    bench.put(a);
    expect(shift.plate(a)).toBe(true);
    expect(scoreOrder(a.ticket, a.dog, 0, 0)).toMatchObject({ total: 100, mistakes: [] });
  });

  it('knows which fryer is due', () => {
    const { shift, orders: [a, b] } = night();
    for (const o of [a, b]) o.dog.cook = [0, 0];
    shift.drop(a, 0); shift.drop(b, 1);
    a.dog.cook[a.dog.side] = shift.greenFrom(a);
    expect([shift.isDue(a), shift.isDue(b), shift.due]).toEqual([true, false, true]);
    shift.flip(a);
    expect([shift.isDue(a), shift.due]).toEqual([false, false]);
    a.dog.cook = [20, 40];
    shift.flip(a);
    // Overdone still wants taking out, until it is.
    expect(shift.isDue(a)).toBe(true);
    shift.pull(a);
    expect(shift.isDue(a)).toBe(false);
  });

  it('goes back to a half-built dog, but not to an empty skewer', () => {
    const { bench, orders: [a, b, c, d] } = night();
    for (const o of [a, b, c, d]) o.stage = 'prep';
    expect(bench.arrive('prep', b)).toBe(b);
    bench.leave();
    expect(bench.held('prep')).toBeNull();
    expect(bench.arrive('prep', c)).toBe(c);
    c.dog.top = 'sausage';
    bench.leave();
    expect(bench.arrive('prep', a)).toBe(c);
    // Any ticket can still be picked there.
    expect(bench.put(a)).toBe(true);
    c.dog.top = null;
    // A half-built one stays, even when a fried dog has come in.
    a.dog.top = 'sausage';
    d.stage = 'finish';
    expect(bench.arrive('prep', d)).toBe(a);
  });

  it('gives a dog back to the fryer until it has been started', () => {
    const { shift, bench, orders: [a, b] } = night();
    a.dog.cook = [12, 30];
    expect(shift.drop(a, 0)).toBe(true);
    expect([a.stage, a.fryer, a.dog.cook]).toEqual(['frying', 0, [12, 30]]);
    expect(shift.drop(b, 0)).toBe(false);
    shift.pull(a);
    expect(shift.fryers[0]).toBeNull();
    // One that goes back in the oil is no longer on the board.
    bench.put(a);
    expect([bench.rack, bench.cooked]).toEqual([expect.not.arrayContaining([a]), expect.arrayContaining([a])]);
    shift.drop(a, 0);
    expect(bench.held('finish')).toBeNull();
    shift.pull(a);
    expect(bench.held('finish')).toBeNull();
    touch(b);
    expect(shift.canTakeBack(b)).toBe(false);
    expect(shift.drop(b, 0)).toBe(false);
  });

  it('starts a dog that is thrown away again at Build', () => {
    const { shift, bench, orders: [, b] } = night();
    bench.put(b);
    touch(b);
    expect(bench.cooked).not.toContain(b);
    shift.bin(b);
    expect([bench.held('finish'), bench.locked, b.stage]).toEqual([null, false, 'prep']);
    expect([bench.put(b), bench.held('prep')]).toEqual([true, b]);
  });
});

describe('ticking off the ticket', () => {
  const order = () => {
    const shift = new Shift(save({ day: 6 }));
    while (!shift.orders.length) shift.update(1);
    const [o] = shift.orders;
    o.ticket = { top: 'sausage', bottom: 'cheddar', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup', 'parmesan'] };
    o.dog = newDog();
    o.exact = false;
    o.stage = 'prep';
    return { shift, o, marks: () => marksFor(o, shift.greenFrom(o)) };
  };

  it('checks each line once it is really done', () => {
    const { o, marks } = order();
    expect(marks()).toEqual({ fills: [0, 0], batter: 0, coating: 0, fry: 0, finish: [0, 0] });
    o.dog.top = 'sausage';
    o.dog.bottom = 'mozzarella';
    expect(marks().fills).toEqual([1, 'wrong']);
    o.dog.bottom = 'cheddar';
    startLayer(o.dog, 'classic')!.fill(0.4);
    expect(marks().batter).toBeCloseTo(0.42, 1);
    o.dog.layers.classic.fill(1);
    expect(marks().batter).toBe(1);
    startLayer(o.dog, 'panko')!.fill(1);
    expect(marks().coating).toBe(1);
    o.stage = 'frying';
    o.dog.cook = [0, 17.5];
    expect(marks().fry).toBeCloseTo(0.5, 1);
    o.stage = 'finish';
    o.dog.cook = [20, 20];
    expect(marks().fry).toBe(1);
    o.dog.cook = [3, 20];
    startLayer(o.dog, 'ketchup')!.fill(1); startLayer(o.dog, 'parmesan')!.fill(1);
    expect(marks().finish).toEqual([1, 1]);
  });

  it('marks the wrong batter and coating, and has nothing to do for a plain one', () => {
    const { o, marks } = order();
    startLayer(o.dog, 'squid_ink')!.fill(1); startLayer(o.dog, 'potato')!.fill(1);
    expect(marks()).toMatchObject({ batter: 'wrong', coating: 'wrong' });
    o.ticket.coating = 'plain';
    o.dog = newDog();
    expect(marks().coating).toBe(0);
    startLayer(o.dog, 'classic')!.fill(1);
    expect(marks().coating).toBe(1);
  });
});

describe('lessons, each where it is of use', () => {
  const order = () => {
    const shift = new Shift(save({ day: 6 }));
    while (!shift.orders.length) shift.update(1);
    const [o] = shift.orders;
    o.ticket = { top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'light', finish: ['sugar', 'ketchup', 'parmesan'] };
    o.dog = newDog(); o.special = false; o.party = null; o.drink = newDrink({ flavor: 'milk_tea', top: null, ice: true });
    return { shift, o, at: (seen: string[] = []) => (['order', 'prep', 'fry', 'drinks', 'finish'] as const).map((s) => newsFor(o, s, seen, true)) };
  };

  it('says nothing at the counter when an ordinary order is taken', () => {
    const { shift, o, at } = order();
    shift.take(o);
    expect(at()).toEqual([[], ['mix'], [], ['drinks'], []]);
  });

  it('keeps how brown they want it for the fryer, and the rest for a fried dog', () => {
    const { o, at } = order();
    o.stage = 'rack';
    expect(at()).toEqual([[], [], ['level'], ['drinks'], []]);
    o.stage = 'frying';
    expect(at()[2]).toEqual(['level']);
    o.dog.cook = [0, 9];
    expect(at()[2]).toEqual(['level']);
    // A save from when it was shown at the counter still gets it here, once.
    expect(at(['level:ticket'])[2]).toEqual(['level']);
    expect(at([seenAs('level')])[2]).toEqual([]);
    o.dog.cook = [0, 12];
    expect(at()[2]).toEqual([]);
    o.stage = 'finish';
    expect([at()[1], at()[4]]).toEqual([[], ['dusting', 'topping']]);
    expect(newsFor(o, 'finish', [], false)).toEqual([]);
    startLayer(o.dog, 'sugar')![0] = 1;
    expect(at()[4]).toEqual([]);
  });

  it('points out Drinks when a dog waits for its drink, unless the player knows the way', () => {
    const { o, at } = order();
    o.stage = 'ready';
    expect(at()[0]).toEqual(['wait']);
    expect(at([seenAs('drinks')])[0]).toEqual([]);
    // Toppings have a lesson of their own, for when one is asked for.
    o.drink!.want.top = 'boba';
    expect([at()[3], at([seenAs('drinks')])[3]]).toEqual([['drinks', 'tops'], ['tops']]);
    // Whoever saw the station before it was only for drinks is shown it again.
    expect(at(['drinks:station'])[3]).toEqual(['drinks', 'tops']);
  });

  it('shows each one once, and leaves a dog that has been started alone', () => {
    const { o, at } = order();
    o.stage = 'prep';
    expect(at([seenAs('mix')])[1]).toEqual([]);
    o.dog.top = 'sausage';
    expect(at()[1]).toEqual([]);
  });
});
