import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance';
import { CUTSCENES, mendedScene } from '../src/data/cutscenes';
import type { Cutscene } from '../src/data/cutscenes';
import { DECOR } from '../src/data/decor';
import { LAST, STAGES } from '../src/data/fixup';
import type { Stage } from '../src/data/fixup';
import { UPGRADES } from '../src/data/upgrades';
import { fixesOf, fixTo, hasPhoto, photoDue, roomOf, stageAt, stageOf, toNext } from '../src/logic/fixup';
import { perksFor } from '../src/logic/perks';
import { newSave, parseSave } from '../src/logic/save';
import { closeDay, Shift } from '../src/logic/shift';

const at = (stage: Stage) => { const save = newSave(); fixTo(save, stage); return save; };

describe('the old shop', () => {
  it('starts worn, and gets better with everything that is bought for it', () => {
    expect(stageOf(newSave())).toBe(0);
    expect(STAGES.map((s) => stageAt(s.fixes))).toEqual([0, 1, 2, 3, 4]);
    expect(stageAt(STAGES[1].fixes - 1)).toBe(0);
    const save = newSave();
    save.upgrades.push('chime'); save.decor.push('lights_paper');
    expect(fixesOf(save)).toBe(2);
    expect(toNext(save)).toEqual({ part: 2 / 3, left: 1 });
    expect(toNext(at(LAST))).toEqual({ part: 1, left: 0 });
  });

  it('can be finished with things that are for sale', () => {
    const forSale = UPGRADES.filter((u) => !u.recipe).length + DECOR.filter((d) => d.price).length;
    expect(STAGES[LAST].fixes).toBeLessThan(forSale);
  });

  it('shows what is owned', () => {
    const save = at(2);
    const room = roomOf(save);
    expect([room.stage, room.has, room.photo]).toEqual([2, save.upgrades, false]);
  });

  it('brings the old owner back with his camera once it is whole and he has had his usual', () => {
    const save = at(LAST);
    expect(photoDue(save)).toBe(false);
    save.tales.napkin = { at: 'right', day: 1 };
    expect(photoDue({ ...at(3), tales: save.tales })).toBe(false);
    expect(photoDue(save)).toBe(true);
    const before = perksFor(save).wait, had = save.money;
    const report = closeDay(new Shift(save));
    expect(report.paper.map((p) => p.id)).toEqual(['shop']);
    expect(save.money).toBe(had + report.tips + 50);
    expect(save.book.stamps).toContain('stories:shop');
    expect([hasPhoto(save), photoDue(save)]).toEqual([true, false]);
    save.day = 1;
    expect(perksFor(save).wait).toBeCloseTo(before * BALANCE.stories.photo);
    expect(closeDay(new Shift(save)).paper).toEqual([]);
  });

  it('is remembered, and an old save starts as good as it has earned', () => {
    const save = { ...at(3), fixed: 3 as Stage, tales: { shop: { at: 'whole', day: 9 } } };
    const back = parseSave(JSON.stringify(save))!;
    expect([back.fixed, back.tales.shop]).toEqual([3, { at: 'whole', day: 9 }]);
    const { fixed: _, ...old } = save;
    expect(parseSave(JSON.stringify(old))!.fixed).toBe(3);
    expect(parseSave(JSON.stringify({ ...newSave(), fixed: 4 }))!.fixed).toBe(0);
  });

  it('has scenes that are short, and lines short enough to read', () => {
    const scenes: Cutscene[] = [CUTSCENES.intro, CUTSCENES.owner, CUTSCENES.ownerWhole, CUTSCENES.whole, ...STAGES.slice(1).map((s) => mendedScene(s.found))];
    for (const { who, shots } of scenes) for (const s of shots) {
      expect(s.say?.length ?? 0, s.say).toBeLessThanOrEqual(60);
      if (!who) expect(['both', 'face']).not.toContain(s.view);
      if (['room', 'shut', 'photo'].includes(s.view)) expect(s.room).toBeTruthy();
      if (s.say) expect(s.by ?? who).toBeTruthy();
    }
  });
});
