import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { customer, MOON } from '../src/data/customers';
import { festivalOn } from '../src/data/festivals';
import { twistOn } from '../src/data/nights';
import { AFTERWARDS, ANYBODY, CAPTIONS, CAT_TASK, CLEARLY, CLEARLY_OWN, GOH_WAITS, PAIR, endingOf, ENDINGS, endingSlot, HINTS, rewardsOf, JOINING, REMARKS, SHY, STORIES, STRANGER, TOLD, THANKS, USUAL, VIKTOR, VOICE_HINTS, VOICE_WANTED, WRONGLY, WRONGLY_OWN } from '../src/data/stories';
import { unlockedItems } from '../src/data/unlocks';
import { newsFor } from '../src/logic/news';
import { unlockedCustomers } from '../src/logic/progress';
import { Run } from '../src/logic/run';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { closeDay, closerOn, crowdFor, eatTime, isLead, orderOf, planDay, Shift } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { stampAll, stamped } from '../src/logic/book';
import { CUTSCENES } from '../src/data/cutscenes';
import type { Cutscene } from '../src/data/cutscenes';
import { decor } from '../src/data/decor';
import { RECIPES } from '../src/data/recipes';
import { recipeTicket } from '../src/logic/tickets';
import { page } from '../src/data/book';
import { awayFrom, favour, gohDue, hasBandit, hasReview, reunited, streetSaved, teaTonight, hasSong, holding, hummer, knowsMoon, settle, singer, talesBefore, talesOn } from '../src/logic/tale';
import { fixTo, photoDue } from '../src/logic/fixup';
import { NIGHTS } from '../src/data/calendar';
import { catsBefore, foundCoins, newcomer, nextCat } from '../src/logic/cats';
import { perksFor } from '../src/logic/perks';
import { itemsOn } from '../src/logic/tickets';

const met = (rank: number, more: string[] = []) => Object.fromEntries([...unlockedCustomers(rank), ...more].map((id) => [id, 3]));
const guests = ['goh', 'ruby', 'luna', 'bok', 'titan', 'pyo'];
const on = (day: number, rank: number, over: Partial<Save> = {}): Save => ({ ...newSave(), day, rank, stars: met(rank, guests.slice(0, day > 24 ? 6 : day > 20 ? 5 : day > 18 ? 4 : day > 8 ? 3 : day > 3 ? 2 : 0)), tales: talesBefore(day), ...over });

/** Opens the stall and brings everybody in. */
function open(save: Save): Shift {
  const shift = new Shift(save); shift.started = true;
  shift.tale!.begin();
  while (shift.toCome) shift.update(5);
  return shift;
}
const who = (shift: Shift, id: string): Order => shift.orders.find((o) => o.who.id === id)!;
/** Makes and serves an order, both dogs if there are two, and sees it eaten. */
function serve(shift: Shift, o: Order, { cook = 20, top = o.ticket.top } = {}): void {
  shift.take(o);
  for (const x of orderOf(o)) {
    const { dog, ticket: t } = x;
    dog.top = x === o ? top : t.top; dog.middle = t.middle ?? null; dog.bottom = t.bottom; dog.batter = t.batter; dog.coating = t.coating === 'plain' ? null : t.coating;
    for (const id of [t.batter, t.coating, ...t.finish]) if (id !== 'plain') dog.layers[id] = Array(1600).fill(1) as never;
    dog.cook = [cook, cook]; dog.log = [...t.finish];
    x.stage = 'ready'; x.drink = null;
  }
  shift.serve(o);
  shift.update(eatTime(o) + 0.1);
}

describe('stories', () => {
  it('begin on their nights, one thing at a time, and never when something else is new', () => {
    expect(talesOn(on(3, 3)).opens).toBeNull();
    expect(talesOn(on(4, 4)).opens?.id).toBe('parcel');
    expect(talesOn(on(6, 5)).opens?.id).toBe('napkin');
    expect(talesOn(on(7, 7))).toMatchObject({ opens: null, stranger: true });
    // One story at most between the thief and the ending.
    for (const day of [9, 15, 20, 24, 25, 27, 28]) expect(talesOn(on(day, Math.min(day, 23)))).toMatchObject({ opens: null, stranger: false, critic: false, asking: false, pair: false });
    expect([talesOn(on(16, 16)).opens?.id, talesOn(on(26, 23)).opens?.id]).toEqual(['half', 'bribe']);
    for (let day = 1; day < 60; day++) for (const tales of [{}, talesBefore(day), { napkin: { at: 'held', day: 1 } }]) {
      const { opens, stranger, critic } = talesOn(on(day, 23, { tales }));
      expect([!!opens, stranger, critic].filter(Boolean).length).toBeLessThan(2);
      if (festivalOn(day)) expect([!!opens, stranger, critic]).toEqual([false, false, false]);
    }
  });

  it('are spread over the game, with as much in one half as in the other', () => {
    // How many nights of a typical game have a story in them.
    const busy = Array.from({ length: NIGHTS }, (_, i) => i + 1).filter((day) => { const t = talesOn(on(day, Math.min(23, day + 1), { cats: catsBefore(day) })); return t.opens || t.again || t.stranger || t.asking || t.pair || day === NIGHTS || (festivalOn(day) === 'critic') || (day > 21 && day < 24); });
    expect(busy).toEqual([4, 6, 7, 10, 11, 13, 14, 16, 17, 21, 22, 23, 26, 29, 30]);
    // Never long without one.
    for (let i = 1; i < busy.length; i++) expect(busy[i] - busy[i - 1]).toBeLessThan(5);
  });

  it('bring whoever they need, without changing how many come', () => {
    for (let i = 0; i < 60; i++) for (const [day, rank] of [[4, 4], [6, 5], [7, 7], [10, 10], [11, 11], [16, 16], [17, 17], [26, 23], [29, 23]]) {
      const save = on(day, rank);
      const ids = planDay(save).map((v) => v.who.id);
      expect(ids).toHaveLength(crowdFor(save).people);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of talesOn(save).needs) expect(ids).toContain(id);
      if (day === 4) expect(ids[0]).not.toBe('dae');
      // She would give it away.
      if (day === 16) expect(ids[0]).not.toBe('halmoni');
      if (day === 7 || day === 17) expect(ids.indexOf('stranger')).toBeGreaterThan(0);
      else expect(ids).not.toContain('stranger');
    }
  });

  it('all have endings, lines short enough to read, and people who exist', () => {
    const cuts = Object.values(CUTSCENES) as Cutscene[];
    for (const c of cuts) if (c.who) expect(customer(c.who).id).toBe(c.who);
    for (const { own } of Object.values({ ...HINTS, VOICE_HINTS })) for (const id of Object.keys(own)) expect(customer(id).id).toBe(id);
    for (const r of Object.values(REMARKS)) for (const id of Object.keys(r!)) expect(customer(id).id).toBe(id);
    const said = [...cuts.flatMap((c) => c.shots.flatMap((s) => s.say ?? [])), ...Object.values({ ...HINTS, VOICE_HINTS }).flatMap((h) => [...Object.values(h.own), ...h.any]), ...STORIES.flatMap((s) => s.lines), ...VOICE_WANTED, ...Object.values(REMARKS).flatMap((r) => Object.values(r!)), ...Object.values(JOINING), SHY.line, ...PAIR.joined, ...Object.values({ ...PAIR.first }).flat(), ...Object.values(PAIR.wrong).flat(), ...GOH_WAITS, ...Object.values(THANKS).flat(), ...ANYBODY, STRANGER.order, ...STRANGER.hint, ...STRANGER.silent, ...STRANGER.right, ...STRANGER.wrong, ...Object.values(PAIR.own), ...Object.values(VIKTOR).flat(), ...Object.values(AFTERWARDS).flat()];
    for (const line of said) expect(line.length, line).toBeLessThanOrEqual(60);
    for (const e of [endingOf('parcel', 'dae', 'Dae'), endingOf('parcel', 'jun', 'Teo'), endingOf('napkin', 'right', ''), endingOf('napkin', 'wrong', ''), ...['burnt', 'fair', 'told'].map((at) => endingOf('bribe', at, '')), endingOf('half', 'mended', ''), endingOf('street', 'saved', ''), endingOf('letter', 'sealed', ''), endingOf('band', 'luna', ''), endingOf('band', 'sooah', ''), endingOf('thief', 'cat', ''), endingOf('thief', 'bex', 'Bex')]) for (const id of e.who) expect(customer(id).id).toBe(id);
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
      const save = on(26, 23);
      const shift = open(save);
      const viktor = who(shift, 'viktor');
      expect(shift.tale!.give('bribe', shift.orders.find((o) => o !== viktor)!).took).toBe(false);
      if (tell) expect(shift.tale!.give('bribe', viktor).took).toBe(true);
      serve(shift, viktor, { cook });
      return { end: closeDay(shift).paper.find((p) => p.id === 'bribe')!, at: save.tales.bribe!.at };
    };
    expect(night(30)).toMatchObject({ at: 'burnt', end: { pay: 30 } });
    expect(night(20)).toMatchObject({ at: 'fair', end: { pay: 10, star: 'viktor' } });
    expect(night(30, true).at).toBe('told');
    expect(night(30, true).end.pay).toBeUndefined();
  });

  it('stamp Mr. Moon in the book once he has had his usual, and not before', () => {
    const save = on(9, 9), stamps = () => stampAll(save).stamps.filter((s) => s.id === 'stranger' && s.page === 'customers');
    save.tales.napkin = { at: 'held', day: 7, n: 2 };
    expect([knowsMoon(save), stamps()]).toEqual([true, []]);
    save.tales.napkin = { at: 'right', day: 8 };
    expect([stamps().length, stamps().length]).toEqual([1, 0]);
  });

  it('give nothing away about the usual, and bring the stranger back if it is wrong', () => {
    const play = (top?: string) => {
      const save = on(7, 7);
      const shift = open(save);
      const o = who(shift, 'stranger');
      expect([o.secret, o.ticket]).toEqual(['unread', USUAL]);
      // Whatever he is shown or asked, that is all there is to it.
      expect([o.who.name, shift.tale!.quietly(o), shift.tale!.give('parcel', o).lines]).toEqual(['Stranger', true, ['…']]);
      shift.take(o);
      expect(shift.tale!.ordered(o)).toEqual(['…But what was it again?']);
      expect(newsFor(o, 'prep', [], true)).toEqual([]);
      expect(shift.tale!.give('napkin', shift.orders.find((x) => x !== o)!).took).toBe(false);
      expect(shift.tale!.give('napkin', o).took).toBe(true);
      expect([o.secret, shift.tale!.quietly(o)]).toEqual(['read', false]);
      shift.tale!.introduce(o);
      expect(o.who.name).toBe(MOON);
      serve(shift, o, { top });
      expect([shift.tale!.after(o), o.who.name]).toEqual([top ? STRANGER.wrong : STRANGER.right, MOON]);
      const report = closeDay(shift);
      expect('stranger' in save.stars || 'stranger' in save.book.visits).toBe(false);
      return { save, report };
    };
    const right = play();
    expect([right.save.tales.napkin!.at, right.report.paper[0].pay]).toEqual(['right', 25]);
    const { save } = play('cheddar');
    expect(save.tales.napkin).toEqual({ at: 'held', day: 7, n: 2 });
    expect(parseSave(JSON.stringify(save))!.tales.napkin).toEqual(save.tales.napkin);
    // He is known by name from then on, and has his napkin, so the ticket says what to make.
    const back = open({ ...save, day: 9, stars: met(9, guests.slice(0, 3)), tales: { ...talesBefore(9), napkin: save.tales.napkin } }), him = who(back, 'stranger');
    expect([him.who.name, him.secret, back.tale!.items]).toEqual([MOON, 'read', []]);
    // Somebody who never showed him the napkin still finds out who he is, if they make it right.
    const lucky = open(on(7, 7)), o = who(lucky, 'stranger');
    serve(lucky, o, {});
    expect([[...lucky.tale!.telling.values()], o.who.name]).toEqual([['guessed'], MOON]);
    // He leaves a couple of nights, and doesn't get in the way of anything else.
    const then = (day: number) => talesOn({ ...save, day, stars: met(17, guests), tales: { ...talesBefore(day), napkin: save.tales.napkin } });
    expect([8, 9, 10, 11, 13, 15].map((d) => then(d).stranger)).toEqual([false, true, false, false, false, true]);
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
    const shift = new Shift(on(6, 6, { tales: { parcel: { at: 'minji', day: 4 }, napkin: { at: 'held', day: 6 } } })); shift.started = true;
    while (shift.toCome) shift.update(5);
    const minji = who(shift, 'minji');
    if (minji) expect(AFTERWARDS.hum).toContain(shift.tale!.ordered(minji)![0]);
  });

  it('leave the old owner’s recipe and sign, once, without taking anything down', () => {
    const save = on(14, 14, { decor: ['sign_mint'], wearing: { sign: 'sign_mint' }, recipes: [] });
    settle(save); settle(save);
    expect([save.recipes, save.decor, save.wearing]).toEqual([['stranger'], ['sign_mint', 'sign_old'], { sign: 'sign_mint' }]);
    expect(decor('sign_old')).toMatchObject({ spot: 'sign', story: 'napkin' });
    // It is the very dog that was drawn on the napkin, and the best special there is.
    expect(recipeTicket('stranger')).toEqual(USUAL);
    for (const [id, r] of Object.entries(RECIPES)) if (id !== 'stranger' && id !== 'founders') expect(r.bonus.length).toBeLessThan(RECIPES.stranger.bonus.length);
    // A save from just before this gets them too.
    expect(parseSave(JSON.stringify(on(14, 14)))!.recipes).toEqual(['stranger']);
    const early = on(7, 7);
    settle(early);
    expect(early.recipes).toEqual([]);
  });

  it('keep what was done about the bribe', () => {
    const after = (at: string, day = 15) => on(day, 14, { tales: { ...talesBefore(15), bribe: { at, day: 14 } } });
    const both = (at: string) => ['ruby', 'viktor', 'dae'].map((id) => favour(after(at), id));
    expect(both('burnt')).toEqual([1.5, 1, 1]);
    expect(both('fair')).toEqual([0.8, 1.5, 1]);
    expect(both('told')).toEqual([0.8, 1.75, 1]);
    expect(both('held')).toEqual([1, 1, 1]);
    expect([15, 16, 17].map((d) => awayFrom(after('burnt', d)).filter((id) => id !== SHY.who))).toEqual([['viktor'], ['viktor'], []]);
    expect(awayFrom(after('fair'))).toEqual([]);
    for (let i = 0; i < 40; i++) {
      const save = after('burnt', 15 + (i % 2));
      const ids = planDay(save).map((v) => v.who.id);
      expect(ids).toHaveLength(crowdFor(save).people);
      expect(ids).not.toContain('viktor');
    }
    // It reaches the tip, and only theirs.
    const shift = new Shift(after('fair', 20)); shift.started = true;
    while (shift.toCome) shift.update(5);
    for (const o of shift.orders) if (!o.special) expect(o.perks.tip).toBeCloseTo(shift.perks.tip * (o.who.id === 'viktor' ? 1.5 : o.who.id === 'ruby' ? 0.8 : 1));
  });

  /** A stall that has got as far as the later stories. */
  const later = (day: number, over: Partial<Save> = {}): Save => { const s = on(day, 16, { cats: catsBefore(day), ...over }); fixTo(s, 2); return s; };
  /** Shuts the stall, and comes to the next night that is wanted. */
  const night = (save: Save, day = save.day): Shift => { save.day = day; return open(save); };

  it('put the photo back together over two nights in a row, and the two who are in it', () => {
    const save = later(16);
    expect(talesOn(save)).toMatchObject({ opens: { id: 'half' }, asking: true });
    // Somebody who forgets to ask can do it on the next night with time for it.
    const forgot = later(16);
    expect(closeDay(night(forgot)).paper).toEqual([]);
    expect([talesOn(forgot).asking, talesOn(forgot).opens]).toEqual([true, null]);
    // She always comes, but never first, which would give it away.
    for (let i = 0; i < 80; i++) expect(planDay(save).findIndex((v) => v.who.id === 'halmoni')).toBeGreaterThan(0);
    const second = night(save), her = who(second, 'halmoni');
    // The sleeve in it has to be the one that she is wearing.
    expect([her.who.look.top, her.who.look.pattern]).toEqual([customer('halmoni').look.top, 'floral']);
    const other = second.orders.find((o) => o !== her)!;
    expect(second.tale!.give('half', other).took).toBe(false);
    expect(second.tale!.quests[0]).toMatchObject({ id: 'half', art: 'half', ask: true, done: false });
    expect(second.tale!.give('half', her)).toMatchObject({ took: true, scene: 'half' });
    expect(second.tale!.quests[0]).toMatchObject({ art: 'bothHalves', done: true });
    expect([second.tale!.items, closeDay(second).paper, save.tales.half]).toEqual([['half'], [], { at: 'held', day: 16, n: 1 }]);
    // On the second they both come, one right behind the other.
    for (let i = 0; i < 80; i++) {
      const plan = planDay(save), ids = plan.map((v) => v.who.id), at = ids.indexOf('halmoni');
      expect([at > 0, ids[at + 1], plan[at + 1].gap, ids.length]).toEqual([true, 'stranger', BALANCE.stories.behind, crowdFor(save).people]);
    }
    const play = (cook: number) => {
      const copy = parseSave(JSON.stringify(save))!, shift = night(copy), a = who(shift, 'halmoni'), b = who(shift, 'stranger');
      expect([b.secret, b.ticket, b.who.name, shift.tale!.quietly(b)]).toEqual(['read', USUAL, MOON, false]);
      serve(shift, a, { cook: 20 });
      // She waits for him.
      expect([shift.tale!.lingers(a), shift.tale!.after(a)]).toEqual([true, PAIR.first.halmoni]);
      serve(shift, b, { cook });
      return { copy, shift, a, b, report: closeDay(shift) };
    };
    const good = play(20);
    expect([...good.shift.tale!.telling]).toEqual([[good.b, 'together']]);
    expect(good.report.paper.map((p) => [p.id, p.at])).toEqual([['half', 'mended']]);
    expect([reunited(good.copy), good.copy.recipes.includes('founders'), 'stranger' in good.copy.stars]).toEqual([true, true, false]);
    // One bad dog, and they try again on the next night without a new guest, whatever else is on.
    const poor = play(0);
    expect([poor.shift.tale!.lingers(poor.a), poor.shift.tale!.after(poor.b), poor.report.paper]).toEqual([false, PAIR.wrong.stranger, []]);
    expect([18, 19].map((day) => talesOn({ ...poor.copy, day, stars: { ...poor.copy.stars, ...(day > 18 ? { bok: 3 } : {}) } }).pair)).toEqual([false, true]);
    // She pours tea every third night, and isn't in the line then.
    const tea = { ...good.copy, day: 19 };
    expect([17, 18, 19, 20, 21, 22].map((day) => teaTonight({ ...good.copy, day }))).toEqual([false, false, true, false, false, true]);
    // Chef Bok says that she is the thief, so she is in the line that night to answer him.
    expect(teaTonight({ ...good.copy, day: 23 })).toBe(false);
    for (let i = 0; i < 30; i++) expect(planDay(tea).some((v) => v.who.id === 'halmoni')).toBe(false);
    expect(perksFor(tea).wait / perksFor({ ...tea, tales: { ...tea.tales, half: undefined } }).wait).toBeCloseTo(BALANCE.stories.tea);
    // It was once over in one night, without an answer.
    expect(parseSave(JSON.stringify({ ...save, tales: { half: { at: 'kept', day: 10 } } }))!.tales.half).toBeUndefined();
  });

  it('save the street with enough names, over as many nights as it takes, and then take the last photo', () => {
    const save = later(29), { names } = BALANCE.stories;
    expect(gohDue({ ...save, day: 28 })).toBe(false);
    expect(closerOn({ ...save, day: 28 })?.who.id).not.toBe('goh');
    expect([talesOn(save).opens?.id, closerOn(save)?.who.id]).toEqual(['street', 'goh']);
    const shift = night(save), goh = who(shift, 'goh');
    expect([shift.tale!.items, shift.tale!.quests[0].count]).toEqual([['street'], `0/${names}`]);
    const crowd = shift.orders.filter((o) => o !== goh && isLead(o));
    // Only somebody who enjoyed it signs.
    serve(shift, crowd[0], { cook: 0, top: 'cheddar' });
    for (const o of crowd.slice(1, names)) serve(shift, o);
    expect([shift.tale!.signed.length, shift.tale!.quests[0].done]).toEqual([names - 1, false]);
    const short = parseSave(JSON.stringify(save))!;
    serve(shift, goh);
    expect([shift.tale!.after(goh), closeDay(shift).paper, save.tales.street?.has?.length]).toEqual([GOH_WAITS, [], names - 1]);
    expect(short.tales.street).toBeUndefined();
    // They are still there the next night, which is a festival, and so is he.
    expect([save.day, closerOn(parseSave(JSON.stringify(save))!)?.who.id]).toEqual([30, 'goh']);
    const again = night(parseSave(JSON.stringify(save))!), more = again.orders.find((o) => isLead(o) && o.who.id !== 'goh' && !again.tale!.signed.includes(o.who.id))!;
    serve(again, more);
    expect(again.tale!.quests[0].done).toBe(true);
    serve(again, who(again, 'goh'));
    expect([...again.tale!.telling.values()]).toEqual(['street']);
    expect([photoDue(again.save), closeDay(again).paper.map((p) => p.id)]).toEqual([false, ['street', 'shop']]);
    expect([again.save.day, streetSaved(again.save), again.save.tales.shop?.n]).toEqual([NIGHTS + 1, true, 3]);
    expect(perksFor({ ...again.save, day: 31 }).tip - perksFor({ ...again.save, day: 31, tales: {} }).tip).toBeCloseTo(BALANCE.stories.street);
    expect([favour(again.save, 'goh'), closeDay(night(again.save)).paper]).toEqual([1.5, []]);
  });

  it('bring the critic back for his letter the night after, once the dog is as good as it was', () => {
    const play = (cook = 20) => {
      const save = later(13);
      expect(talesOn(save).opens).toMatchObject({ id: 'letter', scene: 'letter' });
      closeDay(night(save));
      const shift = night(save, 14);
      expect(shift.tale!.items).toContain('letter');
      const critic = shift.orders.find((o) => o.critic)!;
      expect(shift.tale!.give('letter', critic).took).toBe(false);
      serve(shift, critic, { cook });
      return { save, shift, critic, report: closeDay(shift) };
    };
    const good = play();
    expect([...good.shift.tale!.telling]).toEqual([[good.critic, 'critic']]);
    expect([good.save.tales.letter?.at, favour(good.save, 'critic'), hasReview(good.save)]).toEqual(['read', 1.5, true]);
    // It could be kept sealed once, which came to the same thing.
    expect(parseSave(JSON.stringify({ ...good.save, tales: { letter: { at: 'sealed', day: 15 } } }))!.tales.letter?.at).toBe('read');
    expect(perksFor(good.save).points / perksFor({ ...good.save, tales: {} }).points).toBeCloseTo(BALANCE.stories.review);
    // A poor one leaves it for another night.
    const poor = play(1);
    expect([poor.report.paper.length, poor.save.tales.letter?.at]).toEqual([0, 'held']);
    // His own night is a long way off by now, so he comes by himself, once no other story is waiting to begin.
    const again = Array.from({ length: 12 }, (_, i) => on(17 + i, 16, { tales: { ...talesBefore(17 + i), letter: poor.save.tales.letter } })).find((s) => talesOn(s).critic)!;
    expect(festivalOn(again.day)).toBeNull();
    const ids = planDay(again).filter((v) => v.critic);
    expect([planDay(again).at(-1)!.critic, planDay(again).some((v) => v.closer)]).toEqual([true, false]);
    expect([ids.length, planDay(again).length]).toEqual([1, crowdFor(again).people]);
  });

  it('put a band together over two nights in a row, with nothing else in between, and either singer', () => {
    // The first is for beats and records, and nobody who could sing is there.
    for (let i = 0; i < 30; i++) {
      const start = later(10), here = planDay(start).map((v) => v.who.id);
      expect(here).toEqual(expect.arrayContaining(['dae', 'kofi']));
      expect(here.filter((id) => ['luna', 'sooah'].includes(id))).toEqual([]);
    }
    const start = later(10), one = night(start);
    expect(one.tale!.sought).toEqual(['beats', 'records']);
    const quest = (shift: Shift) => shift.tale!.quests.find((q) => q.id === 'band')!;
    expect(quest(one)).toMatchObject({ ask: true, done: false, task: 'Play the tape to find beats and records' });
    for (const id of ['dae', 'kofi']) { expect(quest(one).done).toBe(false); expect(one.tale!.give('band', { who: customer(id), id: 1 } as Order).joined).toBe(true); }
    expect(quest(one).done).toBe(true);
    closeDay(one);
    // Then she comes back to ask for a voice, whatever else is waiting.
    const waiting = { ...start, tales: { ...start.tales, napkin: { at: 'held', day: 6 }, letter: { at: 'held', day: 15 }, thief: undefined, bribe: undefined } };
    expect(start.day).toBe(11);
    for (const s of [start, waiting]) expect(talesOn(s)).toMatchObject({ opens: null, stranger: false, critic: false, again: { id: 'band' } });
    for (let i = 0; i < 30; i++) expect(planDay(start).map((v) => v.who.id)).toEqual(expect.arrayContaining(['luna', 'sooah']));
    const two = new Shift(start);
    expect(two.tale!.opening!.lines).toEqual(VOICE_WANTED);
    two.tale!.begin();
    expect([two.tale!.items, two.tale!.sought, quest(two).task]).toEqual([['band'], ['voice'], 'Play the tape to find a voice']);
    closeDay(two);
    // She only asks once.
    expect([start.tales.band!.n, talesOn({ ...start, day: 24 }).again]).toEqual([1, null]);

    const save = later(10);
    expect(talesOn(save).opens?.id).toBe('band');
    const first = night(save);
    const audition = (shift: Shift, id: string) => shift.tale!.give('band', { who: customer(id), id: 1 } as Order);
    expect(audition(first, 'minji')).toEqual({ took: false, lines: [HINTS.band.own.minji] });
    expect(audition(first, 'dae')).toMatchObject({ took: false, joined: true });
    expect(audition(first, 'dae').joined).toBeUndefined();
    closeDay(first);
    expect(save.tales.band).toMatchObject({ at: 'held', has: ['dae'] });
    expect(parseSave(JSON.stringify(save))!.tales.band).toEqual(save.tales.band);
    for (const [day, singing, scene] of [[11, 'luna', 'bandLuna'], [11, 'sooah', 'bandSooah']] as const) {
      const copy = parseSave(JSON.stringify(save))!;
      const next = night(copy, day);
      expect(audition(next, 'kofi').joined).toBe(true);
      if (singing === 'sooah') expect(audition(next, 'sooah')).toEqual({ took: false, lines: [SHY.line] });
      expect(audition(next, singing)).toMatchObject({ took: true, scene });
      closeDay(next);
      expect(singer(copy)).toBe(singing);
      // They play at festivals, and only then.
      const at = (d: number) => ({ ...copy, day: d }), without = (d: number) => ({ ...copy, day: d, tales: {} });
      expect(perksFor(at(37)).tip - perksFor(without(37)).tip).toBeCloseTo(BALANCE.stories.live);
      expect(perksFor(at(34)).tip).toBeCloseTo(perksFor(without(34)).tip);
      expect(crowdFor(at(37)).people - crowdFor(without(37)).people).toBe(singing === 'luna' ? 1 : 0);
      expect(perksFor(at(37)).wait > perksFor(without(37)).wait).toBe(singing === 'sooah');
    }
  });

  it('have somebody new bring each photo of the thief, and whoever they blame come that night', () => {
    const cast = [[21, 'mei', 'bex', 'photoOne'], [22, 'viktor', 'ruby', 'photoTwo'], [23, 'bok', 'halmoni', 'photoThree']] as const;
    for (const [i, [day, brings, suspect, scene]] of cast.entries()) {
      const save = later(day), tale = new Shift(save).tale!;
      expect(tale.opening).toMatchObject({ id: 'thief', who: brings, scene });
      expect(CUTSCENES[scene]).toMatchObject({ who: brings, suspect, photo: i });
      expect(tale.photos).toBe(i + 1);
      for (let n = 0; n < 20; n++) { const ids = planDay(save).map((v) => v.who.id); expect(ids).toContain(suspect); expect(ids).toHaveLength(crowdFor(save).people); expect(ids[0]).not.toBe(brings); }
      tale.begin();
      expect([tale.opening, tale.items]).toEqual([null, ['thief']]);
    }
    // Something else that begins on the night comes after the photo, and isn't lost.
    const both = later(29, { tales: { ...talesBefore(29), thief: { at: 'held', day: 28, n: 1 } } }), { tale } = new Shift(both);
    expect(tale!.opening!.who).toBe('viktor');
    tale!.begin(); expect(tale!.opening!.id).toBe('street');
    tale!.begin(); expect([tale!.opening, tale!.items.includes('street')]).toEqual([null, true]);
  });

  it('catch the thief on the third night, or sooner if somebody is blamed', () => {
    const start = () => { const s = later(21, { money: 100 }); return s; };
    const save = start();
    expect(talesOn(save).opens?.id).toBe('thief');
    expect(talesOn({ ...save, cats: catsBefore(3) }).opens?.id).not.toBe('thief');
    const one = night(save);
    expect([one.tale!.photos, one.tale!.stolen]).toEqual([1, 0]);
    expect(one.tale!.task('thief')).not.toBe(CAT_TASK);
    expect(closeDay(one).paper).toEqual([]);
    // Nobody was served, so all that has changed is what was taken.
    expect(save.money).toBeCloseTo(100 - BALANCE.stories.stolen);
    const two = night(save);
    expect([two.tale!.photos, two.tale!.stolen]).toEqual([2, BALANCE.stories.stolen]);
    closeDay(two);
    expect(newcomer(save)).toBeNull();
    const three = night(save);
    expect(three.tale!.photos).toBe(3);
    // The cat is in the picture by now, so nobody can be blamed, however often they are asked.
    const plain = three.orders.find((x) => !x.exact && !x.secret)!;
    for (let i = 0; i < 3; i++) { const said = three.tale!.give('thief', plain); expect([said.took, [...CLEARLY, CLEARLY_OWN[plain.who.id]].includes(said.lines[0])]).toEqual([false, true]); }
    expect(three.tale!.task('thief')).toBe(CAT_TASK);
    expect([...CLEARLY, ...Object.values(CLEARLY_OWN), WRONGLY, ...Object.values(WRONGLY_OWN), ...CAPTIONS, CAT_TASK].every((l) => l.length <= 60)).toBe(true);
    expect(closeDay(three).paper).toMatchObject([{ id: 'thief', at: 'cat' }]);
    expect([hasBandit(save), newcomer(save)]).toEqual([true, 'bandit']);

    const hasty = start();
    const shift = night(hasty);
    // Somebody who isn't already a friend, as friends tip more.
    const o = shift.orders.find((x) => !x.exact && favour(hasty, x.who.id) === 1)!;
    expect(shift.tale!.give('thief', o).took).toBe(false);
    expect(shift.tale!.give('thief', o)).toMatchObject({ took: true, blamed: true, lines: [WRONGLY_OWN[o.who.id] ?? WRONGLY] });
    expect(closeDay(shift).paper).toMatchObject([{ id: 'thief', at: o.who.id }]);
    expect(endingSlot('thief', o.who.id)).toBe('other');
    expect([hasBandit(hasty), favour(hasty, o.who.id)]).toEqual([true, 0.8]);
  });

  it('give the thief a home that doesn’t count towards the next cat, and coins to find', () => {
    const save = later(20);
    const before = nextCat(save);
    save.cats.home.push({ id: 'bandit', name: 'Penny', love: 5, petted: 0, treated: 0 });
    expect(nextCat(save)).toEqual(before);
    expect(foundCoins(save)).toBe(2);
    expect(parseSave(JSON.stringify(save))!.cats.home.map((c) => c.id)).toContain('bandit');
  });

  it('keep what takes time for nights that have it', () => {
    const slow = STORIES.filter((s) => !s.light).map((s) => s.id);
    expect(slow).toEqual(['parcel', 'band', 'half', 'bribe']);
    for (let day = 4; day <= 90; day++) for (const { id } of STORIES) {
      const s = later(day); delete s.tales[id];
      const { opens } = talesOn(s);
      if (!opens) continue;
      expect(festivalOn(day)).toBeNull();
      if (!opens.light) expect(['quick', 'crispy']).not.toContain(twistOn(day)?.id);
      // Nobody has a story of their own in the middle of another.
      if (opens.id === 'thief') expect(holding(s, 'band')).toBe(false);
      if (opens.id !== 'street') expect(closerOn(s)?.who.id).not.toBe(opens.who);
    }
    // All but the first of them have a quiet night to themselves.
    for (const s of STORIES) if (!s.light && s.id !== 'parcel') expect([s.id, twistOn(s.day)?.id]).toEqual([s.id, 'quiet']);
    // Something that is still on the counter waits through a hurried night without a word.
    const rush = night(later(13, { tales: { ...talesBefore(13), napkin: { at: 'held', day: 6 } } }), 13);
    expect(rush.tale!.quests.map((q) => q.id)).not.toContain('napkin');
    expect(twistOn(13)!.id).toBe('quick');
  });

  it('say what there is to do tonight, until it is done', () => {
    const list = (shift: Shift) => shift.tale!.quests.map((q) => [q.id, q.ask, q.done]);
    const one = later(16), first = night(one);
    expect(list(first)).toEqual([['half', true, false]]);
    first.tale!.look('half');
    expect(list(first)).toEqual([['half', true, false]]);
    first.tale!.give('half', who(first, 'halmoni'));
    expect(list(first)).toEqual([['half', true, true]]);
    // Whoever wrote the letter comes the night after, so until then it is something to wonder about.
    const two = later(13), post = night(two);
    expect(list(post)).toEqual([['letter', false, false]]);
    expect(post.tale!.quests[0].task).toContain('“O.”');
    post.tale!.look('letter');
    expect(list(post)).toEqual([['letter', false, false]]);
    closeDay(post);
    expect(list(night(two, 15)).find(([id]) => id === 'letter')).toBeUndefined();
    expect(list(night(later(14), 14))).toContainEqual(['letter', true, false]);
    // There is a new photo every night.
    expect(list(night(later(21), 21))).toContainEqual(['thief', false, false]);
    expect(list(night(later(7), 7))).toEqual([['napkin', true, false]]);
  });

  it('never cover the whole counter', () => {
    const held = { at: 'held', day: 1 };
    const save = later(26, { tales: { parcel: held, band: held, napkin: held, bribe: held } });
    expect(talesOn(save).opens).toBeNull();
    // Everybody who is looked for can be found.
    const needs = talesOn(save).needs;
    expect(needs).toEqual(expect.arrayContaining(['dae']));
    for (let i = 0; i < 30; i++) { const ids = planDay(save).map((v) => v.who.id); for (const id of needs) expect(ids).toContain(id); expect(new Set(ids).size).toBe(ids.length); }
    expect(holding(save, 'band')).toBe(true);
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
