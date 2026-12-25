import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CHATTER, voicesOf } from '../src/data/chatter';
import { page } from '../src/data/book';
import type { Chat } from '../src/data/chatter';
import { CLOSERS, CRITIC, CUSTOMERS } from '../src/data/customers';
import { FESTIVALS } from '../src/data/festivals';
import { TWISTS } from '../src/data/nights';
import { overheard, stampAll, stamped } from '../src/logic/book';
import { castings, Chatter, earns, pickChat } from '../src/logic/chatter';
import { newSave, parseSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { closeDay, Shift } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { placeBubble, rowsOf } from '../src/render/bubble';

const everyone = [...CUSTOMERS, ...CLOSERS];
const stars = Object.fromEntries(everyone.map((c) => [c.id, 2]));
/** Day 33 is a slow stroll, with no festival. */
const shift = (over: Partial<Save> = {}) => new Shift({ ...newSave(), day: 33, rank: 23, stars: { ...stars }, ...over }, () => 0.5);
let n = 0;
const at = (id: string, over: Partial<Order> = {}): Order =>
  ({ id: ++n, who: [...everyone, CRITIC].find((c) => c.id === id)!, exact: CLOSERS.some((c) => c.id === id) || id === 'critic', critic: id === 'critic', stage: 'queue', ...over }) as Order;
const says = (line: (Order | null)[], s = shift(), chats?: Chat[]) => castings(line, s, chats).map((x) => x.chat.id);

describe('conversations', () => {
  it('are all short enough to show, with real people in them', () => {
    const tempers = new Set(everyone.map((c) => c.look.temper as string));
    const nights = new Set<string>([...FESTIVALS, ...TWISTS].map((x) => x.id));
    expect(new Set(CHATTER.map((c) => c.id)).size).toBe(CHATTER.length);
    for (const c of CHATTER) {
      expect(c.lines.length, c.id).toBeGreaterThan(1);
      for (const l of c.lines) expect(l.length, l).toBeLessThanOrEqual(60);
      for (const role of c.cast) expect(['any', 'new'].includes(role) || tempers.has(role) || role in stars || role === 'critic', `${c.id}: ${role}`).toBe(true);
      if (c.night) expect(nights.has(c.night), c.id).toBe(true);
      for (const id of c.after ?? []) expect(CHATTER.some((x) => x.id === id), id).toBe(true);
    }
    // Nobody's name can be mistaken for a mood.
    for (const c of everyone) expect(tempers.has(c.id)).toBe(false);
  });

  it('need two people side by side', () => {
    expect(says([at('minji')])).toEqual([]);
    expect(says([at('minji'), null, at('jun')])).toEqual([]);
    expect(says([at('minji'), at('jun')])).toContain('homework');
    expect(says([at('jun'), at('minji')])).toContain('homework');
    expect(says([at('minji'), at('dae'), at('jun')])).not.toContain('homework');
  });

  it('go to the right people on the right night', () => {
    const cast = castings([at('jun'), at('minji')], shift()).find((x) => x.chat.id === 'homework')!.cast;
    expect(cast.map((o) => o.who.id)).toEqual(['minji', 'jun']);
    // Friends have to have been before, and only first visits ask what it is like.
    const first = shift({ stars: { jun: 1 } });
    expect(says([at('jun'), at('minji')], first)).not.toContain('homework');
    expect(says([at('jun'), at('minji')], first)).toContain('busy');
    expect(says([at('jun'), at('minji')])).not.toContain('busy');
    // A critic has things to say, but no small talk.
    expect(castings([at('jun'), at('critic')], shift()).every((x) => x.cast.some((o) => x.chat.cast.includes(o.who.id)))).toBe(true);
    expect(says([at('jun'), at('critic')])).not.toContain('smell');
    expect(says([at('jun'), at('luna')], shift({ stars: { jun: 1 } }))).toEqual([]);
    expect(says([at('jun'), at('dae')])).not.toContain('umbrella');
    expect(says([at('jun'), at('dae')], shift({ day: 10 }))).toContain('umbrella');
  });

  it('can tell a story over several nights', () => {
    const story: Chat[] = [
      { id: 'one', cast: ['minji', 'jun'], lines: ['a', 'b'], day: 5, once: true },
      { id: 'two', cast: ['jun', 'any'], lines: ['a', 'b'], after: ['one'], once: true },
    ];
    const line = [at('minji'), at('jun')];
    expect(says(line, shift({ day: 4 }), story)).toEqual([]);
    const s = shift({ day: 6 });
    expect(says(line, s, story)).toEqual(['one']);
    s.heard.push('one');
    expect(says(line, s, story)).toEqual([]);
    closeDay(s);
    expect(s.save.heard).toEqual({ one: 6 });
    const later = parseSave(JSON.stringify(s.save))!;
    expect(says(line, new Shift(later, () => 0.5), story)).toEqual(['two']);
  });

  it('favour friends over small talk, and what has not been heard lately', () => {
    const line = [at('minji'), at('jun')];
    const count = (s: Shift) => { let k = 0; for (let i = 0; i < 400; i++) if (pickChat(line, s, () => (i + 0.5) / 400)!.chat.id === 'homework') k++; return k; };
    const fresh = count(shift());
    expect(fresh).toBeGreaterThan(80);
    expect(count(shift({ heard: { homework: 32 } }))).toBeLessThan(fresh / 4);
  });

  it('play line by line, in turns, and are only heard once finished', () => {
    const s = shift();
    const chat = new Chatter(s, () => 0);
    const line = [at('minji'), at('jun')];
    const step = (seconds: number, l = line as (Order | null)[]) => { for (let t = 0; t < seconds; t += 0.05) chat.update(0.05, l); };
    step(BALANCE.chatter.first + 0.1);
    const one = chat.saying!;
    step(one.lasts);
    const two = chat.saying!;
    expect(two.by).not.toBe(one.by);
    expect(s.heard).toEqual([]);
    // Coming back to the counter starts the same line again.
    step(1); chat.again();
    expect(chat.saying).toMatchObject({ text: two.text, t: 0 });
    step(12);
    expect(s.heard.length).toBe(1);
    // Someone being served ends it early.
    while (!chat.saying) step(0.1);
    step(0.1, [line[0], null]);
    expect(chat.saying).toBeNull();
    expect(s.heard.length).toBe(1);
  });

  it('survive old and damaged saves', () => {
    expect(parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40}')!.heard).toEqual({});
    expect(parseSave('{"v":1,"day":9,"rank":7,"points":20,"money":40,"heard":{"smell":3,"x":"no"}}')!.heard).toEqual({ smell: 3 });
  });
});

describe('the Gossip page', () => {
  it('has several things to overhear from everybody, whoever they stand next to', () => {
    expect(page('gossip').entries).toHaveLength(32);
    for (const id of page('gossip').entries) {
      expect(voicesOf(id).filter((c) => c.cast.includes('any')).length, id).toBeGreaterThan(1);
      expect(voicesOf(id).length, id).toBeGreaterThan(2);
    }
  });

  it('stamps somebody once one of their lines has been heard, on the same night', () => {
    const s = shift({ stars: { minji: 2, jun: 2, dae: 2 } });
    const [talk] = castings([at('minji'), at('dae')], s).filter((x) => x.chat.id === 'minji-library');
    expect(earns(talk, s)).toBe(true);
    s.heard.push('smell', 'minji-library');
    // Nothing more to earn from the same person tonight.
    expect(castings([at('minji'), at('dae')], s).filter((x) => x.chat.id === 'minji-lucky-bow').some((x) => earns(x, s))).toBe(false);
    expect(closeDay(s).stamps).toEqual([{ page: 'gossip', id: 'minji' }]);
    expect(overheard(s.save, 'minji').map((c) => c.id)).toEqual(['minji-library']);
    expect(stamped(s.save, 'gossip', 'dae')).toBe(false);
    // Two friends talking stamps them both.
    s.save.heard.homework = 34;
    expect(stampAll(s.save).stamps).toEqual([{ page: 'gossip', id: 'jun' }]);
  });

  it('gives the magpie for a full page', () => {
    const { save } = shift();
    for (const id of page('gossip').entries) save.heard[voicesOf(id)[0].id] = 3;
    expect(stampAll(save).pages).toEqual(['gossip']);
    expect(save.decor).toEqual(['buddy_magpie']);
  });

  it('brings up what still earns a stamp more often', () => {
    const line = [at('minji'), at('dae')];
    const share = (s: Shift) => { let k = 0; for (let i = 0; i < 500; i++) if (/^minji-/.test(pickChat(line, s, () => (i + 0.5) / 500)!.chat.id)) k++; return k / 500; };
    expect(share(shift())).toBeGreaterThan(0.25);
    expect(share(shift({ heard: { homework: 20 } }))).toBeLessThan(share(shift()));
  });
});

describe('speech bubbles', () => {
  it('split text into even rows without losing any', () => {
    for (const { lines } of CHATTER) for (const l of lines) for (const k of [1, 2, 3]) {
      const rows = rowsOf(l, k);
      expect(rows.join(' ')).toBe(l);
      expect(rows.length).toBeLessThanOrEqual(k);
    }
    expect(rowsOf('one two three four', 2)).toEqual(['one two', 'three four']);
  });

  it('stay in the room and off other things when they can', () => {
    const room = { x: 0, y: 100, w: 1000, h: 200 };
    const tag = { x: 470, y: 150, w: 60, h: 40 };
    const { r } = placeBubble([{ w: 200, h: 34 }], { x: 500, y: 200 }, room, [{ r: tag, matters: 5 }]);
    expect(r.y + r.h <= tag.y || r.x + r.w <= tag.x || r.x >= tag.x + tag.w).toBe(true);
    const edge = placeBubble([{ w: 200, h: 34 }], { x: 990, y: 90 }, room, []).r;
    expect(edge.x + edge.w).toBeLessThanOrEqual(1000);
    expect(edge.y).toBeGreaterThanOrEqual(100);
  });
});
