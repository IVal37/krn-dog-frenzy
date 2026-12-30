import { describe, expect, it } from 'vitest';
import { GARMENTS, MIRROR, SIDES, SLOTS, STYLES } from '../src/data/closet';
import { CUTSCENES, shotsOf } from '../src/data/cutscenes';
import { anybody, lookOf, newMe, parseMe, wardrobe } from '../src/logic/me';
import { newSave, parseSave } from '../src/logic/save';
import { hasSides } from '../src/render/people/hair';

const back = (me: unknown, closet: string[] = []) => parseSave(JSON.stringify({ ...newSave(), me, closet }))!;

describe('whoever runs the stall', () => {
  it('is only in cutscenes while players can make their own', () => {
    const shots = Object.values(CUTSCENES).flatMap(shotsOf);
    expect(shots.some((s) => s.view === 'you' || s.you)).toBe(MIRROR);
    // Nothing that is said goes with them.
    for (const c of Object.values(CUTSCENES)) expect(shotsOf(c).flatMap((s) => s.say ?? [])).toEqual(c.shots.flatMap((s) => s.say ?? []));
  });

  it('has something to start with in every slot', () => {
    for (const { id } of SLOTS) expect(wardrobe([], id).length, id).toBeGreaterThan(0);
    expect(new Set(GARMENTS.map((g) => g.id)).size).toBe(GARMENTS.length);
  });

  it('is kept in the save just as they were made', () => {
    for (let i = 0; i < 200; i++) { const me = anybody([]); expect(back(me).me).toEqual(me); }
  });

  it('has a side for every cut that shows one, and the usual one from before there were any', () => {
    const { sides: _, ...old } = { ...newMe(), style: 'quiff' as const };
    expect(back(old).me).toEqual({ ...old, sides: 'normal' });
    expect(SIDES.map((sides) => lookOf(back({ ...old, sides }).me!).sides)).toEqual(SIDES);
    expect(STYLES.filter((s) => !hasSides(s))).toEqual(['locs', 'pigtails', 'balding', 'bald']);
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
