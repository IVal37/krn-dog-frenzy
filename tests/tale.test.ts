import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { customer } from '../src/data/customers';
import { festivalOn } from '../src/data/festivals';
import { AFTERWARDS, ANYBODY, endingOf, ENDINGS, endingSlot, HINTS, rewardsOf, HUMS, STORIES, STRANGER, TOLD, THANKS, USUAL, VIKTOR } from '../src/data/stories';
import { unlockedItems } from '../src/data/unlocks';
import { newsFor } from '../src/logic/news';
import { unlockedCustomers } from '../src/logic/progress';
import { Run } from '../src/logic/run';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { closeDay, crowdFor, planDay, Shift } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { stamped } from '../src/logic/book';
import { CUTSCENES } from '../src/data/cutscenes';
import type { Cutscene } from '../src/data/cutscenes';
import { decor } from '../src/data/decor';
import { RECIPES } from '../src/data/recipes';
import { recipeTicket } from '../src/logic/tickets';
import { page } from '../src/data/book';
import { awayFrom, favour, hasSong, hummer, settle, talesBefore, talesOn } from '../src/logic/tale';
import { itemsOn } from '../src/logic/tickets';

const met = (rank: number, more: string[] = []) => Object.fromEntries([...unlockedCustomers(rank), ...more].map((id) => [id, 3]));
const guests = ['goh', 'ruby', 'luna', 'bok', 'pyo', 'titan'];
const on = (day: number, rank: number, over: Partial<Save> = {}): Save => ({ ...newSave(), day, rank, stars: met(rank, guests.slice(0, day > 12 ? 4 : day > 8 ? 3 : day > 3 ? 2 : 0)), tales: talesBefore(day), ...over });

/** Opens the stall and brings everybody in. */
function open(save: Save): Shift {
  const shift = new Shift(save);
  shift.tale!.opened();
  while (shift.toCome) shift.update(5);
  return shift;
}
const who = (shift: Shift, id: string): Order => shift.orders.find((o) => o.who.id === id)!;
/** Makes and serves an order, and sees it eaten. */
function serve(shift: Shift, o: Order, { cook = 20, top = o.ticket.top } = {}): void {
  shift.take(o);
  const { dog, ticket: t } = o;
  dog.top = top; dog.bottom = t.bottom; dog.batter = t.batter; dog.coating = t.coating === 'plain' ? null : t.coating;
  for (const id of [t.batter, t.coating, ...t.finish]) if (id !== 'plain') dog.layers[id] = Array(1600).fill(1) as never;
  dog.cook = [cook, cook]; dog.log = [...t.finish];
  o.stage = 'ready'; o.drink = null;
  shift.serve(o);
  shift.update(BALANCE.eatSeconds + 0.1);
}

describe('stories', () => {
  it('begin on their nights, one thing at a time, and never when something else is new', () => {
    expect(talesOn(on(3, 3)).opens).toBeNull();
    expect(talesOn(on(4, 4)).opens?.id).toBe('parcel');
    expect(talesOn(on(6, 5)).opens?.id).toBe('napkin');
    expect(talesOn(on(11, 12))).toMatchObject({ opens: null, stranger: true });
    expect(talesOn(on(13, 13)).opens?.id).toBe('bribe');
    for (let day = 1; day < 60; day++) for (const tales of [{}, talesBefore(day), { napkin: { at: 'held', day: 1 } }]) {
      const { opens, stranger } = talesOn(on(day, 23, { tales }));
      expect(!!opens && stranger).toBe(false);
      if (festivalOn(day)) expect(opens ?? stranger).toBe(false);
    }
  });

  it('bring whoever they need, without changing how many come', () => {
    for (let i = 0; i < 60; i++) for (const [day, rank] of [[4, 4], [6, 5], [11, 12], [13, 13]]) {
      const save = on(day, rank);
      const ids = planDay(save).map((v) => v.who.id);
      expect(ids).toHaveLength(crowdFor(save).people);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of talesOn(save).needs) expect(ids).toContain(id);
      if (day === 4) expect(ids[0]).not.toBe('dae');
      if (day === 11) expect(ids.indexOf('stranger')).toBeGreaterThan(0);
      else expect(ids).not.toContain('stranger');
    }
  });

  it('all have endings, lines short enough to read, and people who exist', () => {
    const cuts = Object.values(CUTSCENES) as Cutscene[];
    for (const c of cuts) if (c.who) expect(customer(c.who).id).toBe(c.who);
    for (const { own } of Object.values(HINTS)) for (const id of Object.keys(own)) expect(customer(id).id).toBe(id);
    const said = [...cuts.flatMap((c) => c.shots.flatMap((s) => s.say ?? [])), ...Object.values(HINTS).flatMap((h) => [...Object.values(h.own), ...h.any]), ...STORIES.flatMap((s) => s.lines), ...Object.values(HUMS), ...Object.values(THANKS).flat(), ...ANYBODY, STRANGER.order, ...[STRANGER.hint, STRANGER.right, STRANGER.wrong].flat(), ...Object.values(VIKTOR).flat(), ...Object.values(AFTERWARDS).flat()];
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(60);
    for (const e of [endingOf('parcel', 'dae', 'Dae'), endingOf('parcel', 'jun', 'Jun'), endingOf('napkin', 'right', ''), endingOf('napkin', 'wrong', ''), ...['burnt', 'fair', 'told'].map((at) => endingOf('bribe', at, ''))]) for (const id of e.who) expect(customer(id).id).toBe(id);
    // Omar comes at rank 4, and by then everything on the napkin can be made.
    for (const id of itemsOn(USUAL)) expect(unlockedItems(4).has(id), id).toBe(true);
  });

  it('give the parcel to Dae, or to anybody else who is asked twice', () => {
    const save = on(4, 4);
    const shift = open(save);
    expect(shift.tale!.items).toEqual(['parcel']);
    expect(shift.tale!.give('parcel', who(shift, 'dae'))).toEqual({ took: true, lines: [], scene: 'parcel' });
    expect(shift.tale!.items).toEqual([]);
    const { paper, tips } = closeDay(shift);
    expect(paper.map((p) => p.pay)).toEqual([15]);
    expect(save.money).toBeCloseTo(tips + 15);
    expect(save.tales.parcel).toEqual({ at: 'dae', day: 4 });

    const other = on(4, 4);
    const wrong = open(other);
    // The first time, they say whose it might be.
    expect(wrong.tale!.give('parcel', who(wrong, 'minji'))).toEqual({ took: false, lines: [HINTS.parcel.own.minji] });
    expect(wrong.tale!.give('parcel', who(wrong, 'lucia')).took).toBe(false);
    expect(wrong.tale!.items).toEqual(['parcel']);
    expect(wrong.tale!.give('parcel', who(wrong, 'minji'))).toEqual({ took: true, lines: THANKS.minji });
    expect(closeDay(wrong).paper[0].text).toContain('Minji');
    expect(other.money).toBe(0);
  });

  it('keep the parcel, and Dae coming back, until somebody has it', () => {
    const save = on(4, 4);
    expect(closeDay(open(save)).paper).toEqual([]);
    expect(save.tales.parcel?.at).toBe('held');
    for (let i = 0; i < 30; i++) expect(planDay({ ...save, day: 5 }).some((v) => v.who.id === 'dae')).toBe(true);
    expect(new Shift({ ...save, day: 5 }).tale!.items).toEqual(['parcel']);
  });

  it('pay for burning Viktor’s dog, or for not burning it, but not for telling him', () => {
    const night = (cook: number, tell = false) => {
      const save = on(13, 13);
      const shift = open(save);
      const viktor = who(shift, 'viktor');
      expect(shift.tale!.give('bribe', shift.orders.find((o) => o !== viktor)!).took).toBe(false);
      if (tell) expect(shift.tale!.give('bribe', viktor).took).toBe(true);
      serve(shift, viktor, { cook });
      return { end: closeDay(shift).paper[0], at: save.tales.bribe!.at };
    };
    expect(night(30)).toMatchObject({ at: 'burnt', end: { pay: 30 } });
    expect(night(20)).toMatchObject({ at: 'fair', end: { pay: 10, star: 'viktor' } });
    expect(night(30, true).at).toBe('told');
    expect(night(30, true).end.pay).toBeUndefined();
  });

  it('give nothing away about the usual, and bring the stranger back if it is wrong', () => {
    const play = (top?: string) => {
      const save = on(11, 12);
      const shift = open(save);
      const o = who(shift, 'stranger');
      expect([o.secret, o.ticket]).toEqual(['unread', USUAL]);
      shift.take(o);
      expect(newsFor(o, 'prep', [], true)).toEqual([]);
      expect(shift.tale!.give('napkin', shift.orders.find((x) => x !== o)!).took).toBe(false);
      expect(shift.tale!.give('napkin', o).took).toBe(true);
      expect(o.secret).toBe('read');
      serve(shift, o, { top });
      const report = closeDay(shift);
      expect('stranger' in save.stars || 'stranger' in save.book.visits).toBe(false);
      return { save, report };
    };
    const right = play();
    expect([right.save.tales.napkin!.at, right.report.paper[0].pay]).toEqual(['right', 25]);
    const { save } = play('cheddar');
    expect(save.tales.napkin).toEqual({ at: 'held', day: 11 });
    expect(talesOn({ ...save, day: 12 }).stranger).toBe(false);
    expect(Array.from({ length: 9 }, (_, i) => talesOn({ ...save, day: 14 + i, stars: met(12, guests) }).stranger)).toContain(true);
  });

  it('all leave a stamp and something that can’t be had any other way', () => {
    expect(page('stories').entries).toEqual(TOLD.map((s) => s.id));
    for (const { id } of TOLD) for (const slot of ENDINGS[id]) {
      const at = slot === 'other' ? 'minji' : slot;
      expect(endingSlot(id, at)).toBe(slot);
      expect(rewardsOf(id, at, 'Minji').length, `${id} ${at}`).toBeGreaterThan(0);
    }
    expect(endingSlot('parcel', 'held') ?? endingSlot('napkin', 'held')).toBeNull();
    const save = on(4, 4);
    const shift = open(save);
    shift.tale!.give('parcel', who(shift, 'dae'));
    expect(closeDay(shift).stamps).toContainEqual({ page: 'stories', id: 'parcel' });
    expect([stamped(save, 'stories', 'parcel'), stamped(save, 'stories', 'napkin')]).toEqual([true, false]);
  });

  it('remember who has the humming box', () => {
    const had = (at: string) => on(5, 5, { tales: { parcel: { at, day: 4 } } });
    expect([hasSong(had('dae')), hummer(had('dae'))]).toEqual([true, null]);
    expect([hasSong(had('minji')), hummer(had('minji'))]).toEqual([false, 'minji']);
    expect([hasSong(had('held')), hummer(had('held'))]).toEqual([false, null]);
    const shift = new Shift(on(6, 6, { tales: { parcel: { at: 'minji', day: 4 }, napkin: { at: 'held', day: 6 } } }));
    while (shift.toCome) shift.update(5);
    const minji = who(shift, 'minji');
    if (minji) expect(AFTERWARDS.hum).toContain(shift.tale!.ordered(minji)![0]);
  });

  it('leave the old owner’s recipe and sign, once, without taking anything down', () => {
    const save = on(12, 12, { decor: ['sign_mint'], wearing: { sign: 'sign_mint' }, recipes: [] });
    settle(save); settle(save);
    expect([save.recipes, save.decor, save.wearing]).toEqual([['stranger'], ['sign_mint', 'sign_old'], { sign: 'sign_mint' }]);
    expect(decor('sign_old')).toMatchObject({ spot: 'sign', story: 'napkin' });
    // It is the very dog that was drawn on the napkin, and the best special there is.
    expect(recipeTicket('stranger')).toEqual(USUAL);
    for (const [id, r] of Object.entries(RECIPES)) if (id !== 'stranger') expect(r.bonus.length).toBeLessThan(RECIPES.stranger.bonus.length);
    // A save from just before this gets them too.
    expect(parseSave(JSON.stringify(on(12, 12)))!.recipes).toEqual(['stranger']);
    const early = on(9, 9);
    settle(early);
    expect(early.recipes).toEqual([]);
  });

  it('keep what was done about the bribe', () => {
    const after = (at: string, day = 14) => on(day, 14, { tales: { ...talesBefore(12), bribe: { at, day: 13 } } });
    const both = (at: string) => ['ruby', 'viktor', 'dae'].map((id) => favour(after(at), id));
    expect(both('burnt')).toEqual([1.5, 1, 1]);
    expect(both('fair')).toEqual([0.8, 1.5, 1]);
    expect(both('told')).toEqual([0.8, 1.75, 1]);
    expect(both('held')).toEqual([1, 1, 1]);
    expect([14, 17, 18].map((d) => awayFrom(after('burnt', d)))).toEqual([['viktor'], ['viktor'], []]);
    expect(awayFrom(after('fair'))).toEqual([]);
    for (let i = 0; i < 40; i++) {
      const save = after('burnt', 14 + (i % 4));
      const ids = planDay(save).map((v) => v.who.id);
      expect(ids).toHaveLength(crowdFor(save).people);
      if (i % 4 < 4) expect(ids).not.toContain('viktor');
    }
    // It reaches the tip, and only theirs.
    const shift = new Shift(after('fair', 19));
    while (shift.toCome) shift.update(5);
    for (const o of shift.orders) if (!o.special) expect(o.perks.tip).toBeCloseTo(shift.perks.tip * (o.who.id === 'viktor' ? 1.5 : o.who.id === 'ruby' ? 0.8 : 1));
  });

  it('are left out of runs, and survive saving', () => {
    expect(new Run('time').tale).toBeNull();
    const save = on(11, 12);
    expect(parseSave(JSON.stringify(save))!.tales).toEqual(save.tales);
    const { tales: _, ...old } = save;
    expect(parseSave(JSON.stringify(old))!.tales).toEqual({});
    expect(parseSave(JSON.stringify({ ...save, tales: { parcel: 3, napkin: { at: 'held', day: 'x' }, nope: { at: 'held', day: 1 } } }))!.tales).toEqual({});
  });
});
