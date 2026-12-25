import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CHATTER } from '../src/data/chatter';
import { CLOSERS, CRITIC, CUSTOMERS } from '../src/data/customers';
import { TELLS } from '../src/data/tells';
import type { Moment } from '../src/data/tells';
import { Chatter, pickTell, verdict } from '../src/logic/chatter';
import type { Saying } from '../src/logic/chatter';
import { newSave } from '../src/logic/save';
import type { Save } from '../src/logic/save';
import { closeDay, Shift } from '../src/logic/shift';
import type { Order } from '../src/logic/shift';
import { voiceOf } from '../src/render/customer';

const everyone = [...CUSTOMERS, ...CLOSERS, CRITIC];
const stars = Object.fromEntries([...CUSTOMERS, ...CLOSERS].map((c) => [c.id, 2]));
const shift = (over: Partial<Save> = {}) => new Shift({ ...newSave(), day: 33, rank: 23, stars: { ...stars }, ...over }, () => 0.5);
let n = 0;
const at = (id: string): Order =>
  ({ id: ++n, who: everyone.find((c) => c.id === id)!, exact: CLOSERS.some((c) => c.id === id) || id === 'critic', critic: id === 'critic', stage: 'queue' }) as Order;
/** Random numbers that decide the first customer speaks at this moment. */
const rolls = (when: Moment) => () => ({ order: 0, wait: 0.4, after: 0.9 })[when] * BALANCE.chatter.talkers;
const run = (chat: Chatter, seconds: number, line: (Order | null)[]) => { for (let t = 0; t < seconds; t += 0.05) chat.update(0.05, line); };

describe('what customers tell you', () => {
  it('is short, and there is something personal for everybody at every moment', () => {
    const ids = [...CHATTER, ...TELLS].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const t of TELLS) for (const l of t.lines) expect(l.length, l).toBeLessThanOrEqual(60);
    for (const { id } of everyone) for (const when of ['order', 'wait', 'after']) expect(TELLS.some((t) => t.who === id && t.when === when), `${id} ${when}`).toBe(true);
  });

  it('fits how the food was', () => {
    expect([100, 80, 79, 50, 49].map(verdict)).toEqual(['good', 'good', 'fine', 'fine', 'bad']);
    for (const score of [95, 65, 20]) for (let i = 0; i < 40; i++) {
      expect(pickTell(at('jun'), 'after', shift(), () => (i + 0.5) / 40, score)!.how).toBe(verdict(score));
    }
  });

  it('comes from people who have been before, and a critic only has their own words', () => {
    const all = (id: string, s: Shift) => new Set(Array.from({ length: 200 }, (_, i) => pickTell(at(id), 'order', s, () => (i + 0.5) / 200)?.id));
    expect(all('minji', shift())).toContain('you-minji-order');
    expect(all('minji', shift({ stars: {} }))).not.toContain('you-minji-order');
    expect(all('minji', shift({ stars: {} }))).toContain('you-order-first-time');
    expect([...all('critic', shift())]).toEqual(['you-critic-order']);
    // A closer on a first visit has already introduced themselves.
    expect([...all('luna', shift({ stars: {} }))]).toEqual([undefined]);
  });

  it('is said once a visit, at one of the three moments', () => {
    for (const when of ['order', 'wait', 'after'] as const) {
      const s = shift();
      const chat = new Chatter(s, rolls(when));
      const heard: Saying[] = [];
      chat.onSay = (x) => heard.push(x);
      const o = at('jun');
      chat.ordered(o);
      expect(chat.saying?.toYou ?? false, when).toBe(when === 'order');
      run(chat, 12, [o]);
      expect(heard.length > 0, when).toBe(when !== 'after');
      const needs = chat.ate(o, 90);
      expect(needs > 0, when).toBe(when === 'after');
      run(chat, 8, [null]);
      expect(new Set(heard.map((x) => x.by))).toEqual(new Set([o]));
      expect(s.heard).toHaveLength(1);
      expect(TELLS.find((t) => t.id === s.heard[0])!.when).toBe(when);
    }
  });

  it('only comes from a few customers', () => {
    let seed = 7;
    const chat = new Chatter(shift(), () => (seed = (seed * 16807) % 2147483647) / 2147483647);
    let k = 0;
    for (let i = 0; i < 1000; i++) { if (chat.ate(at('jun'), 90)) k++; chat.again(); }
    expect(k).toBeGreaterThan(170);
    expect(k).toBeLessThan(270);
    // Everybody else eats and goes.
    expect(new Chatter(shift(), () => 0.9).ate(at('jun'), 90)).toBe(0);
  });

  it('comes out after eating if there was no chance before', () => {
    const chat = new Chatter(shift(), rolls('wait'));
    expect(chat.ate(at('jun'), 30)).toBeGreaterThan(1);
    expect(chat.saying).toMatchObject({ toYou: true, stamps: false });
  });

  it('interrupts people talking to each other, who then carry on', () => {
    const s = shift();
    const chat = new Chatter(s, rolls('after'));
    const [a, b, c] = [at('minji'), at('jun'), at('gus')];
    run(chat, 1.7, [a, b, null]);
    const before = chat.saying!;
    expect(before.toYou).toBe(false);
    const needs = chat.ate(c, 90);
    expect(chat.saying).toMatchObject({ by: c, toYou: true });
    // Nobody else who has just eaten talks over them.
    expect(chat.ate(at('omar'), 90)).toBe(0);
    run(chat, needs + 0.05, [a, b, null]);
    expect(chat.saying).toMatchObject({ by: before.by, text: before.text });
    // Looking away sends whoever was leaving on their way, and starts the others again.
    chat.ate(at('omar'), 90);
    chat.again();
    expect(chat.saying).toMatchObject({ by: before.by, text: before.text, t: 0 });
  });

  it('waits while something is in front of whoever is talking', () => {
    const chat = new Chatter(shift(), rolls('after'));
    const line = [at('minji'), at('jun')];
    const behind = (o: Order) => o === line[1];
    for (let t = 0; t < 6; t += 0.05) chat.update(0.05, line, behind);
    expect(chat.saying).toBeNull();
    run(chat, 2, line);
    const { text } = chat.saying!;
    for (let t = 0; t < 6; t += 0.05) chat.update(0.05, line, behind);
    expect(chat.saying).toMatchObject({ text, t: 0 });
  });

  it('mumbles once for every line, and again only after looking away', () => {
    const chat = new Chatter(shift(), rolls('after'));
    let said = 0;
    chat.onSay = () => { said++; };
    const line = [at('minji'), at('jun')];
    run(chat, 1.7, line);
    expect(said).toBe(1);
    run(chat, 0.5, line);
    expect(said).toBe(1);
    for (let i = 0; i < 20; i++) chat.again();
    run(chat, 0.2, line);
    expect(said).toBe(2);
  });

  it('is remembered, but is not gossip', () => {
    const s = shift();
    s.heard.push('you-minji-wait');
    const { stamps } = closeDay(s);
    expect(s.save.heard).toEqual({ 'you-minji-wait': 33 });
    expect(stamps.filter((x) => x.page === 'gossip')).toEqual([]);
  });

  it('is spoken in a voice that suits them', () => {
    const voice = (id: string) => voiceOf(everyone.find((c) => c.id === id)!.look);
    for (const { id } of everyone) { expect(voice(id), id).toBeGreaterThanOrEqual(0.68); expect(voice(id), id).toBeLessThanOrEqual(1.2); }
    expect(voice('titan')).toBeLessThan(voice('gus'));
    expect(voice('gus')).toBeLessThan(voice('minji'));
  });
});
