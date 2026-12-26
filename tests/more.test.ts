import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { page, PAGES } from '../src/data/book';
import { BOOSTS } from '../src/data/boosts';
import { CLOSERS, CUSTOMERS } from '../src/data/customers';
import { DECOR, decor, PLUSHIES } from '../src/data/decor';
import { EXTRAS, extrasOn, stepsFor } from '../src/data/extras';
import { festivalOn } from '../src/data/festivals';
import { GUESTS } from '../src/data/guests';
import { twistOn, TWISTS } from '../src/data/nights';
import { RECIPES } from '../src/data/recipes';
import { Bench, FINISH_THIS } from '../src/logic/bench';
import { builtSo, marksFor } from '../src/logic/checks';
import { newsFor, seenAs } from '../src/logic/news';
import { newBook, stampAll } from '../src/logic/book';
import { hasFillings, newDog, startLayer } from '../src/logic/dog';
import { BURNERS, evenOf, ICE, isHot, letGo, newExtra, putDown, remake, run, shake, started, stepOf } from '../src/logic/extras';
import { perksFor, withSpecial } from '../src/logic/perks';
import { buy, chooseSpecial } from '../src/logic/progress';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { scoreOrder, tipFor } from '../src/logic/scoring';
import { closeDay, closerOn, crowdFor, isLead, orderOf, planDay, Shift, verdictOf } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { canMake, cravingOn, itemsOn, recipeTicket, withCraving } from '../src/logic/tickets';

const everyone = [...CUSTOMERS, ...CLOSERS];
const known = (n = 3) => Object.fromEntries(everyone.map((c) => [c.id, n]));
const save = (over: Partial<Save> = {}): Save => ({ ...newSave(), day: 32, rank: 23, money: 1000, stars: known(), ...over });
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
  for (const e of o.extras) e.score = 100;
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
  it('fall on two of the four nights between festivals, clear of anything new', () => {
    const { drinks, sides, both, drinkSteps, sideSteps } = BALANCE.extras.days;
    const news = [drinks, sides, both, drinkSteps, sideSteps, BALANCE.party.day, BALANCE.xl.day, ...EXTRAS.map((e) => e.day)];
    for (let day = 1; day <= 60; day++) if (twistOn(day)) expect([day, festivalOn(day), news.includes(day)]).toEqual([day, null, false]);
    expect([7, 9, 11, 13, 17, 19].map((d) => twistOn(d)!.id)).toEqual(TWISTS.map((t) => t.id));
    for (let block = 1; block < 12; block++) expect([1, 2, 3, 4].filter((i) => twistOn(block * 5 + i))).toHaveLength(2);
    const order = Array.from({ length: 60 }, (_, i) => twistOn(i + 1)?.id).filter(Boolean);
    expect(order.every((id, i) => id !== order[i - 1])).toBe(true);
  });

  it('change the crowd, the bonuses and what people ask for', () => {
    const base = crowdFor(save({ day: 32 })).people;
    const on = (id: string) => { let day = 7; while (twistOn(day)?.id !== id || day < 25) day++; return save({ day }); };
    expect(crowdFor(on('stroll')).people).toBe(base + 2);
    expect(crowdFor(on('quick')).people).toBe(base - 2);
    expect(crowdFor(on('quiet')).people).toBe(base - 3);
    expect(perksFor(on('stroll')).wait).toBe(1.5);
    expect(perksFor(on('quick'))).toMatchObject({ wait: 0.7, tip: 1.4 });
    expect(perksFor(on('quiet')).tip).toBeCloseTo(1.6);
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
    const s = save({ day: 32, rank: 23, stars: known(5) });
    const { report } = play(s);
    expect(s.recipes).toEqual([report.recipe]);
    expect(play(save({ stars: known(5) }), (o) => { o.dog.cook = [0, 0]; }).report.recipe).toBeNull();
    expect(play(save({ stars: known(3) })).report.recipe).toBeNull();
    expect([canMake('jun', 4), canMake('jun', 3), canMake('lucia', 14), canMake('lucia', 15)]).toEqual([true, false, false, true]);
    expect(Object.keys(RECIPES).sort()).toEqual(everyone.map((c) => c.id).sort());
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
    // On a blackout the bonus is added to the doubled tips, not multiplied.
    expect(withSpecial(perksFor(save({ day: 40 })), 'minji').tip).toBe(2.5);
    const { shift } = play(board('minji'));
    for (const o of shift.orders) expect([o.special, o.perks.tip]).toEqual([o.special, o.special ? 1.5 : 1]);
    expect(shift.orders.filter((o) => o.special).every((o) => o.ticket.batter === 'classic' && o.ticket.top === 'mozzarella')).toBe(true);
  });

  it('give double rank points on their own dogs only', () => {
    const s = board('dae', { rank: 22, points: 0, day: 32 });
    const { shift, report } = play(s);
    expect(report.points).toBe(shift.orders.reduce((sum, o) => sum + o.result!.total * (o.special ? 2 : 1), 0));
  });
});

describe('drinks and sides', () => {
  it('arrive a few at a time, each asked for on its first day', () => {
    expect([7, 8, 12, 14, 20, 22, 26].map((d) => extrasOn(d).length)).toEqual([0, 2, 4, 5, 6, 7, 8]);
    for (const e of EXTRAS) for (let i = 0; i < 20; i++) expect(planDay(save({ day: e.day })).some((v) => v.extras?.includes(e.id) || (e.day <= 12 && v.extras))).toBe(true);
    for (let day = 1; day < 8; day++) expect(planDay(save({ day })).some((v) => v.extras)).toBe(false);
    for (let day = 8; day < 16; day++) expect(planDay(save({ day })).every((v) => (v.extras?.length ?? 0) < 2)).toBe(true);
    expect([stepsFor('drink', 23), stepsFor('drink', 24), stepsFor('side', 27), stepsFor('side', 28)]).toEqual([['pour'], ['ice', 'pour', 'shake'], ['cook'], ['cook', 'shake']]);
  });

  it('fill by themselves under the right tap, and score by how close they are to the line', () => {
    const { seconds, line } = BALANCE.extras.pour;
    const cup = (fill: number) => { const e = newExtra('yuzu_ade', 8); e.spot = 'yuzu_ade'; run(e, fill * seconds); putDown(e); return e; };
    expect(cup(line).score).toBe(100);
    expect(cup(line - 0.15).score).toBeLessThan(75);
    expect(cup(2)).toMatchObject({ fill: 1 });
    expect(cup(2).score).toBeLessThan(60);
    // Too little to call a drink, so it can go back under and be filled up.
    const e = cup(0.1);
    expect([e.score, stepOf(e), started(e)]).toEqual([null, 'pour', true]);
    run(e, 9); expect(e.fill).toBeCloseTo(0.1);
    e.spot = 'yuzu_ade'; run(e, (line - 0.1) * seconds); putDown(e);
    expect(e.score).toBe(100);
  });

  it('warm sides on a burner, with plenty of time to take them off', () => {
    const { target, window, late, least } = BALANCE.extras.cook;
    const side = (secs: number) => { const e = newExtra('tteokbokki', 12); e.spot = BURNERS[0]; run(e, secs); putDown(e); return e.score; };
    expect([side(target), side(target + window / 2), side(target + window)]).toEqual([100, 100, 100]);
    expect(side(target - 2)).toBeGreaterThan(70);
    expect(side(target + window + 4)).toBeGreaterThan(70);
    expect([side(target + window + late), side(least - 1)]).toEqual([0, null]);
    // Shorter than a dog, with a wider green.
    expect(target).toBeLessThan(BALANCE.fry.target.light);
    expect(window).toBeGreaterThan(BALANCE.fry.zones.perfect * 2);
    const e = newExtra('tteokbokki', 12); e.spot = BURNERS[1];
    expect([run(e, target - 1), isHot(e), run(e, 2), isHot(e), run(e, 2)]).toEqual([false, false, true, true, false]);
  });

  it('carry on while you are elsewhere, and say once when a side is ready', () => {
    const shift = new Shift(save({ day: 12 }));
    let o: Order | undefined;
    while (!(o = shift.orders.find((x) => x.extras.length))) shift.update(0.5);
    o.extras = [newExtra('corn_cheese', 12)];
    const rings: number[] = [];
    shift.onHot = (x) => rings.push(x.id);
    o.extras[0].spot = BURNERS[0];
    shift.update(1); expect(o.extras[0].cook).toBe(0);
    shift.take(o);
    for (let i = 0; i < 30; i++) shift.update(0.5);
    expect([rings, shift.hot, shift.making.some((m) => m.e === o!.extras[0])]).toEqual([[o.id], true, true]);
    putDown(o.extras[0]);
    expect([shift.hot, shift.making.some((m) => m.e === o!.extras[0])]).toEqual([false, false]);
  });

  it('take three steps for a late drink and two for a late side', () => {
    const e = newExtra('banana_milk', 24);
    e.spot = 'banana_milk'; run(e, 1); expect(e.fill).toBe(0);
    e.spot = ICE; run(e, 0.6);
    expect([e.ice, stepOf(e), putDown(e)]).toEqual([1, 'ice', false]);
    e.spot = ICE; run(e, 5); run(e, 5);
    expect([e.ice, stepOf(e), e.fill]).toEqual([3, 'pour', 0]);
    e.spot = 'banana_milk'; run(e, BALANCE.extras.pour.seconds * BALANCE.extras.pour.line);
    expect([putDown(e), stepOf(e), letGo(e)]).toEqual([true, 'shake', false]);
    for (let i = 0; i < 4; i++) shake(e, i % 2, 1 - (i % 2), 1);
    expect([letGo(e), stepOf(e)]).toEqual([true, null]);
    expect(e.score).toBeGreaterThan(90);
    remake(e);
    expect([e.score, stepOf(e), e.ice, started(e)]).toEqual([null, 'ice', 0, false]);
  });

  it('get an even topping from a fast hand as well as a slow one, and lose what falls beside it', () => {
    const over = (moves: number, reach = 1) => {
      const e = newExtra('tteokbokki', 28);
      e.at = e.steps.indexOf('shake');
      // Four times across, in this many jumps each.
      const at = (i: number) => { const k = (i / moves) % 2; return 0.5 + (k < 1 ? k - 0.5 : 1.5 - k) * reach; };
      for (let i = 0; i < moves * 4; i++) shake(e, at(i), at(i + 1), Math.abs(at(i + 1) - at(i)));
      return evenOf(e)!;
    };
    expect([over(2), over(5), over(60), over(5, 1.3)].every((n) => n >= 95)).toBe(true);
    expect(over(5, 0.3)).toBeLessThan(50);
  });

  it('have a timer in the shop, from the evening before there are sides', () => {
    expect([buy(save({ day: 11 }), 'timer'), buy(save({ day: 12 }), 'timer')]).toEqual([false, true]);
  });

  it('count for a tenth of the score each, and never change an order without them', () => {
    const [o] = play(save({ day: 6 })).shift.orders;
    const score = (extras?: number[]) => scoreOrder(o.ticket, o.dog, 0, 0, { extras }).total;
    expect([score(), score([]), score([100]), score([0]), score([0, 0])]).toEqual([100, 100, 100, 90, 80]);
    expect([tipFor(100), tipFor(100, { extras: [100] }), tipFor(100, { extras: [100, 50], closer: true }), tipFor(40, { extras: [100] })]).toEqual([5, 6.5, 12.25, 0]);
  });

  it('must be ready before the order is served', () => {
    const s = save({ day: 8 });
    const shift = new Shift(s);
    let o: Order | undefined;
    while (!(o = shift.orders.find((x) => x.extras.length))) { shift.update(0.5); }
    shift.take(o); make(o); o.extras[0].score = null;
    expect([shift.missing(o), shift.serve(o)]).toEqual([o.extras[0], null]);
    o.extras[0].score = 80;
    expect(shift.missing(o)).toBeNull();
    expect(shift.serve(o)!.total).toBe(98);
    expect(o.grace).toBe(20);
  });
});

describe('two-dog orders', () => {
  const find = (s: Save) => { for (let i = 0; i < 400; i++) { const shift = new Shift(s); while (shift.toCome) shift.update(5); const o = shift.orders.find((x) => x.party); if (o) return { shift, o }; } throw new Error('none'); };

  it('come from day 18, at most one a night, and stay away from busy nights', () => {
    for (let day = 1; day <= 60; day++) for (let i = 0; i < 12; i++) {
      const n = planDay(save({ day })).filter((v) => v.second && !v.closer);
      expect(n.length).toBeLessThanOrEqual(day < 18 || festivalOn(day) || twistOn(day)?.id === 'quick' ? 0 : 1);
      expect(n.every((v) => !v.closer && !v.critic && !v.special)).toBe(true);
      expect(planDay(save({ day })).filter((v) => v.second).length).toBeLessThanOrEqual(1);
    }
    const nights = Array.from({ length: 600 }, () => planDay(save({ day: 32 })).some((v) => v.second && !v.closer)).filter(Boolean).length / 600;
    expect(nights).toBeGreaterThan(0.24); expect(nights).toBeLessThan(0.44);
  });

  it('are taken and served together, with one verdict', () => {
    const { shift, o } = find(save({ day: 18, stars: known(2) }));
    const [a, b] = o.party!;
    expect([a, isLead(a), isLead(b), orderOf(b)]).toEqual([o, true, false, [a, b]]);
    shift.take(a);
    expect([a.stage, b.stage, a.grace - a.extras.length * 20]).toEqual(['prep', 'prep', 75]);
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
      const visits = planDay(board('jun', { day: 18 }));
      if (visits.some((v) => v.second === 'special')) both++;
      expect(visits.filter((v) => v.special)).toHaveLength(3);
    }
    expect(both).toBeGreaterThan(25);
    let found: Order | undefined;
    while (!found) { const { o } = find(board('minji', { day: 18 })); if (o.party![1].special) found = o; }
    expect(found.party!.map((x) => [x.special, x.perks.tip])).toEqual([[false, 1], [true, 1.5]]);
  });
});

describe('XL dogs', () => {
  it('come from day 22, now and then, on ordinary orders only', () => {
    let n = 0;
    for (let day = 1; day <= 60; day++) for (let i = 0; i < 20; i++) {
      const xl = planDay(board('jun', { day })).filter((v) => v.xl);
      expect(xl.every((v) => !v.closer && !v.critic && !v.special && !v.second)).toBe(true);
      if (day < 22) expect(xl).toHaveLength(0);
      if (day > 22) n += xl.length;
    }
    expect(n / (38 * 20)).toBeGreaterThan(0.2); expect(n / (38 * 20)).toBeLessThan(0.9);
  });

  it('need all three fillings in the right order, and tip more', () => {
    const shift = new Shift(save({ day: 22, stars: without('titan') }));
    while (shift.toCome) shift.update(5);
    const o = shift.orders.at(-1)!;
    expect([o.who.id, o.closer, o.dog.xl]).toEqual(['titan', true, true]);
    expect([!!o.ticket.middle, o.grace - o.extras.length * 20]).toEqual([true, 25]);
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
  const wants = (v: ReturnType<typeof planDay>[number]) => !!(v.extras || v.second || v.xl);
  const kinds = (ids: string[] = []) => ids.map((id) => EXTRAS.find((e) => e.id === id)!.kind);

  it('each close their first night, and are the only one to order what they bring', () => {
    for (const g of GUESTS) for (let i = 0; i < 40; i++) {
      const met = without(...GUESTS.filter((x) => x.day >= g.day).map((x) => x.id));
      const s = save({ day: g.day, stars: met });
      expect(closerOn(s)).toMatchObject({ who: { id: g.id }, news: 'new' });
      const visits = planDay(s);
      const last = visits.at(-1)!;
      expect([last.who.id, last.closer, visits.length]).toEqual([g.id, true, crowdFor(s).people]);
      const rest = visits.slice(0, -1);
      if (g.brings === 'drink' || g.brings === 'side') {
        expect(kinds(last.extras)).toEqual([g.brings]);
        expect(rest.some((v) => kinds(v.extras).includes(g.brings as 'drink'))).toBe(false);
      } else expect(rest.some((v) => (g.brings === 'pair' ? v.second : v.xl))).toBe(false);
    }
  });

  it('come even if you have hardly started, and one a night to a stall that is already past them', () => {
    expect(planDay({ ...newSave(), day: 8 }).at(-1)!.who.id).toBe('luna');
    const s = save({ day: 31, stars: { minji: 3, dae: 3 } });
    const seen = Array.from({ length: 5 }, () => { const { shift } = play(s); return shift.orders.filter((o) => o.closer).at(-1)!.who.id; });
    expect(seen.slice(0, 4)).toEqual(['luna', 'bok', 'pyo', 'titan']);
    expect(seen[4]).not.toBe('titan');
  });

  it('bring what they want every time, and the two from Extras return for the harder steps', () => {
    const back = GUESTS.filter((g) => g.back);
    expect(back.map((g) => g.back)).toEqual([BALANCE.extras.days.drinkSteps, BALANCE.extras.days.sideSteps]);
    for (const g of back) for (let i = 0; i < 30; i++) {
      const visits = planDay(save({ day: g.back }));
      expect(visits.at(-1)!.who.id).toBe(g.id);
      expect(visits.slice(0, -1).some((v) => kinds(v.extras).includes(g.brings as 'drink'))).toBe(false);
    }
    const [o] = play(save({ day: 22, stars: without('titan') })).shift.orders.filter((x) => x.closer);
    expect(o.ticket).toMatchObject({ top: 'sausage', middle: 'cheddar', bottom: 'sausage' });
    const pair = play(save({ day: 18, stars: without('pyo', 'titan') })).shift.orders.filter((x) => x.closer);
    expect(pair.map((x) => [x.who.id, x.ticket.top])).toEqual([['pyo', 'fish_cake'], ['pyo', 'rice_cake']]);
  });

  it('leave new orders to people who have been before, and themselves', () => {
    for (let day = 8; day <= 60; day++) for (let i = 0; i < 15; i++) {
      const s = save({ day, stars: Object.fromEntries(Object.entries(known()).filter(([id], n) => n % 2 || GUESTS.some((g) => g.id === id))) });
      for (const v of planDay(s)) if (wants(v)) expect(GUESTS.some((g) => g.id === v.who.id) || (v.who.id in s.stars && !v.closer && !v.critic)).toBe(true);
    }
  });

  it('take turns with the other closers, and nobody closes two nights running', () => {
    const s = save({ day: 6, stars: without(...GUESTS.map((g) => g.id)) });
    const order: string[] = [];
    while (s.day <= 70) {
      const { who } = closerOn(s)!;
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

  it('has a page for everything, and prizes the claw machine never gives', () => {
    for (const p of PAGES) { expect(new Set(p.entries).size).toBe(p.entries.length); expect(decor(p.prize)).toMatchObject({ page: p.id }); }
    expect(PAGES.map((p) => p.entries.length)).toEqual([32, 37, 10, 31, 32]);
    expect(page('food').entries).not.toContain('plain');
    expect(PLUSHIES.some((id) => decor(id)!.page)).toBe(false);
    expect(DECOR.filter((d) => d.page)).toHaveLength(5);
  });

  it('survives old and damaged saves', () => {
    const old = parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40,"served":30,"stars":{"dae":5},"upgrades":["sign"]}')!;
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

describe('the board at the Build station', () => {
  /** A night with its first customers in, all with a fried dog, and nobody wanting more than one plain order. */
  const night = () => {
    const shift = new Shift(save({ day: 6 }));
    while (shift.orders.length < 4) shift.update(1);
    const orders = shift.orders.slice(0, 4);
    for (const o of orders) { o.stage = 'finish'; o.extras.length = 0; }
    return { shift, bench: new Bench(shift), orders };
  };
  const touch = (o: Order) => { startLayer(o.dog, 'ketchup')![0] = 1; };

  it('keeps a fried dog that has been started, whatever is tapped elsewhere', () => {
    const { bench, orders: [a, b, c] } = night();
    expect(bench.arrive(b)).toBe(b);
    expect(bench.locked).toBe(false);
    touch(b);
    expect(bench.locked).toBe(true);
    bench.leave();
    c.stage = 'frying';
    expect(bench.arrive(c)).toBe(b);
    a.stage = 'prep';
    expect(bench.arrive(a)).toBe(b);
    expect(bench.arrive(null)).toBe(b);
    expect([bench.put(a), bench.put(b)]).toEqual([FINISH_THIS, null]);
  });

  it('lets another be picked until the dog is started', () => {
    const { bench, orders: [a, b, c, d] } = night();
    bench.arrive(a);
    expect(bench.rack).toEqual([b, c, d]);
    expect(bench.put(b)).toBeNull();
    expect([bench.held, bench.rack]).toEqual([b, [a, c, d]]);
    // Picking up a tool without using it does not count.
    startLayer(b.dog, 'ketchup');
    expect(bench.put(c)).toBeNull();
    touch(c);
    expect(bench.put(a)).toBe(FINISH_THIS);
  });

  it('puts one that was not started back with the others when the player leaves', () => {
    const { bench, orders: [a, b, c, d] } = night();
    bench.arrive(b);
    bench.leave();
    expect([bench.held, bench.rack]).toEqual([null, [a, b, c, d]]);
  });

  it('has nothing on the board once a finished dog has been sent out', () => {
    const { shift, bench, orders: [a, b] } = night();
    bench.arrive(b);
    touch(b);
    expect(bench.put(a)).toBe(FINISH_THIS);
    shift.plate(b);
    expect(shift.serve(b)).not.toBeNull();
    expect([bench.held, bench.put(a)]).toEqual([null, null]);
  });

  it('lets the next one on while a finished dog waits for its drink', () => {
    const { shift, bench, orders: [a, b] } = night();
    b.extras.push(newExtra('yuzu_ade', 8));
    bench.arrive(b);
    shift.plate(b);
    expect(bench.put(a)).toBeNull();
  });

  it('goes on to the second of two dogs after the first', () => {
    const { shift, bench, orders: [, b, c] } = night();
    b.party = c.party = [b, c];
    bench.arrive(b);
    shift.plate(b);
    expect(bench.arrive(b)).toBe(c);
  });

  it('lets a dog with nothing to finish go straight to the plate', () => {
    const { shift, bench, orders: [a] } = night();
    a.ticket = recipeTicket('viktor');
    expect(a.ticket.finish).toEqual([]);
    a.dog = Object.assign(newDog(), { top: a.ticket.top, bottom: a.ticket.bottom });
    for (const id of [a.ticket.batter, a.ticket.coating]) startLayer(a.dog, id)!.fill(1);
    a.dog.cook = [30, 30];
    bench.arrive(a);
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
    a.dog.cook = [30, 60];
    shift.flip(a);
    // Overdone still wants taking out, until it is.
    expect(shift.isDue(a)).toBe(true);
    shift.pull(a);
    expect(shift.isDue(a)).toBe(false);
  });

  it('goes back to a half-built dog, but not to an empty skewer', () => {
    const { bench, orders: [a, b, c, d] } = night();
    for (const o of [a, b, c, d]) o.stage = 'prep';
    expect(bench.arrive(b)).toBe(b);
    expect(bench.arrive(c)).toBe(c);
    c.dog.top = 'sausage';
    bench.leave();
    expect(bench.arrive(a)).toBe(c);
    expect(bench.unfinished).toBe(c);
    // Any ticket can still be picked there.
    expect(bench.put(a)).toBeNull();
    c.dog.top = null;
    // A fried dog that the player came with goes ahead of a half-built one.
    a.dog.top = 'sausage';
    d.stage = 'finish';
    expect(bench.arrive(d)).toBe(d);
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
    bench.arrive(a);
    shift.drop(a, 0);
    expect(bench.held).toBeNull();
    touch(b);
    expect(shift.canTakeBack(b)).toBe(false);
    expect(shift.drop(b, 0)).toBe(false);
  });

  it('starts a dog that is thrown away again on the same board', () => {
    const { shift, bench, orders: [, b] } = night();
    bench.arrive(b);
    touch(b);
    shift.bin(b);
    expect([bench.held, bench.locked, b.stage]).toEqual([b, false, 'prep']);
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
    expect([marks().batter, builtSo(o)]).toEqual([1, false]);
    startLayer(o.dog, 'panko')!.fill(1);
    expect([marks().coating, builtSo(o)]).toEqual([1, true]);
    o.stage = 'frying';
    o.dog.cook = [0, 27];
    expect(marks().fry).toBeCloseTo(0.5, 1);
    o.stage = 'finish';
    o.dog.cook = [30, 30];
    expect([marks().fry, builtSo(o)]).toEqual([1, false]);
    o.dog.cook = [5, 30];
    startLayer(o.dog, 'ketchup')!.fill(1); startLayer(o.dog, 'parmesan')!.fill(1);
    expect([marks().finish, builtSo(o)]).toEqual([[1, 1], true]);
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
    o.dog = newDog(); o.special = false; o.party = null; o.extras = [newExtra('yuzu_ade', 8)];
    return { shift, o, at: (seen: string[] = []) => (['order', 'prep', 'fry', 'extras'] as const).map((s) => newsFor(o, s, seen, true)) };
  };

  it('says nothing at the counter when an ordinary order is taken', () => {
    const { shift, o, at } = order();
    shift.take(o);
    expect(at()).toEqual([[], ['mix'], [], ['drinks']]);
  });

  it('keeps how brown they want it for the fryer, and the rest for a fried dog', () => {
    const { o, at } = order();
    o.stage = 'rack';
    expect(at()).toEqual([[], [], ['level'], ['drinks']]);
    o.stage = 'frying';
    expect(at()[2]).toEqual(['level']);
    o.dog.cook = [0, 12];
    expect(at()[2]).toEqual([]);
    o.stage = 'finish';
    expect(at()[1]).toEqual(['dusting', 'topping']);
    expect(newsFor(o, 'prep', [], false)).toEqual([]);
    startLayer(o.dog, 'sugar')![0] = 1;
    expect(at()[1]).toEqual([]);
  });

  it('points out Extras when a dog waits for its drink, unless the player knows the way', () => {
    const { o, at } = order();
    o.stage = 'ready';
    expect(at()[0]).toEqual(['wait']);
    expect(at([seenAs('drinks')])[0]).toEqual([]);
  });

  it('shows each one once, and leaves a dog that has been started alone', () => {
    const { o, at } = order();
    o.stage = 'prep';
    expect(at([seenAs('mix')])[1]).toEqual([]);
    o.dog.top = 'sausage';
    expect(at()[1]).toEqual([]);
  });
});
