import { describe, expect, it } from 'vitest';
import { GARMENTS, SLOTS } from '../src/data/closet';
import { anybody, lookOf, newMe, parseMe, wardrobe } from '../src/logic/me';
import { newSave, parseSave } from '../src/logic/save';

const back = (me: unknown, closet: string[] = []) => parseSave(JSON.stringify({ ...newSave(), me, closet }))!;

describe('whoever runs the stall', () => {
  it('has something to start with in every slot', () => {
    for (const { id } of SLOTS) expect(wardrobe([], id).length, id).toBeGreaterThan(0);
    expect(new Set(GARMENTS.map((g) => g.id)).size).toBe(GARMENTS.length);
  });

  it('is kept in the save just as they were made', () => {
    for (let i = 0; i < 200; i++) { const me = anybody([]); expect(back(me).me).toEqual(me); }
  });

  it('is nobody yet in a save from before, or a damaged one', () => {
    const { me: _, closet: __, ...old } = newSave();
    expect(parseSave(JSON.stringify(old))).toMatchObject({ me: null, closet: [] });
    expect(back('hello').me).toBeNull();
    expect(back({ skin: 'nonsense', marks: 7, wears: { top: { id: 'gone', color: 99 }, hat: { id: 'cap', color: 99 } } }).me).toEqual({ ...newMe(), wears: { top: { id: 'apron', color: 0 }, hat: { id: 'cap', color: 0 } } });
  });

  it('wears one thing in each slot, in its color', () => {
    const { colors } = GARMENTS.find((g) => g.id === 'hoodie')!;
    const l = lookOf({ ...newMe(), marks: ['freckles'], wears: { top: { id: 'hoodie', color: 1 }, hat: { id: 'cap', color: 2 }, ears: { id: 'hoops', color: 0 }, neck: { id: 'towel', color: 0 } } });
    expect(l).toMatchObject({ fit: 'hoodie', top: colors![1][0], trim: colors![1][1], hat: 'cap', specs: 'none' });
    expect(l.extras).toEqual(['freckles', 'hoops', 'towel']);
  });

  it('can’t put on what they haven’t been given', () => {
    const extra = { id: 'test-crown', slot: 'hat' as const, name: 'Crown', wears: { hat: 'toque' as const } };
    GARMENTS.push(extra);
    try {
      const me = { ...newMe(), wears: { ...newMe().wears, hat: { id: extra.id, color: 0 } } };
      expect(parseMe(me, [])!.wears.hat).toBeUndefined();
      expect(back(me, [extra.id]).me!.wears.hat).toEqual({ id: extra.id, color: 0 });
      expect(wardrobe([], 'hat')).not.toContain(extra);
    } finally { GARMENTS.pop(); }
  });
});
