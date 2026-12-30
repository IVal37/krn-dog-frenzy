import { BEARDS, BROWS, BUILDS, EYES, FACES, garment, GARMENTS, HAIRS, MARKS, MOUTHS, NOSES, SIDES, SKINS, SLOTS, STYLES } from '../data/closet';
import type { Garment, Mark, MouthId, SlotId } from '../data/closet';
import { look } from '../data/looks';
import type { Extra, Look } from '../data/looks';
import type { Rng } from './tickets';

/** `color` is which of its colours it is in. */
export interface Worn { id: string; color: number }
/** Whoever runs the stall, as the player made them. */
export interface Me extends Pick<Look, 'skin' | 'face' | 'build' | 'eyes' | 'brows' | 'nose' | 'style' | 'sides' | 'hair' | 'beard'> { mouth: MouthId; marks: Mark[]; wears: Partial<Record<SlotId, Worn>> }

export const newMe = (): Me => ({
  skin: SKINS[1], face: 'oval', build: 'average', eyes: 'round', brows: 'thin', nose: 'button', style: 'messy', sides: 'normal', hair: HAIRS[1], beard: 'none', mouth: 'plain', marks: [],
  wears: { top: { id: 'apron', color: 0 } },
});

/** What they can put on: what everybody starts with, and what they have been given. */
export const wardrobe = (closet: readonly string[], slot?: SlotId): Garment[] => GARMENTS.filter((g) => (g.start || closet.includes(g.id)) && (!slot || g.slot === slot));

/** They are drawn the same way as the customers. */
export function lookOf(me: Me): Look {
  const { mouth, marks, wears, ...body } = me;
  const extras: Extra[] = [...marks];
  let parts: Partial<Look> = {};
  for (const { id: slot } of SLOTS) {
    const on = wears[slot], g = on && garment(on.id);
    if (!g) continue;
    const { extras: more = [], ...rest } = g.wears, [main, other] = g.colors?.[on.color] ?? [];
    extras.push(...more);
    parts = { ...parts, ...rest, ...(main && slot === 'top' ? { top: main, trim: other } : main && slot === 'hat' ? { hatColor: main } : {}) };
  }
  return look({ ...body, ...MOUTHS[mouth], ...parts, extras, means: 'costume' });
}

const one = <T>(v: unknown, all: readonly T[], otherwise: T): T => (all.includes(v as T) ? v as T : otherwise);
/** Anything that isn't there any more goes back to how it was to begin with. */
export function parseMe(v: unknown, closet: readonly string[]): Me | null {
  if (!v || typeof v !== 'object') return null;
  const d = v as Partial<Me>, plain = newMe(), wears: Me['wears'] = {};
  for (const { id, must } of SLOTS) {
    const on = d.wears?.[id], g = on && wardrobe(closet, id).find((x) => x.id === on.id);
    if (g) wears[id] = { id: g.id, color: g.colors?.[on.color] ? on.color : 0 }; else if (must) wears[id] = plain.wears[id];
  }
  return {
    skin: one(d.skin, SKINS, plain.skin), face: one(d.face, FACES, plain.face), build: one(d.build, BUILDS, plain.build), eyes: one(d.eyes, EYES, plain.eyes), brows: one(d.brows, BROWS, plain.brows),
    nose: one(d.nose, NOSES, plain.nose), style: one(d.style, STYLES, plain.style), sides: one(d.sides, SIDES, plain.sides), hair: one(d.hair, HAIRS, plain.hair), beard: one(d.beard, BEARDS, plain.beard), mouth: one(d.mouth, Object.keys(MOUTHS) as MouthId[], plain.mouth),
    marks: MARKS.filter((m) => Array.isArray(d.marks) && d.marks.includes(m)), wears,
  };
}

/** Somebody new, in clothes that they have. */
export function anybody(closet: readonly string[], rng: Rng = Math.random): Me {
  const pick = <T>(all: readonly T[]): T => all[Math.floor(rng() * all.length)];
  const wears: Me['wears'] = {};
  for (const { id, must } of SLOTS) { const all = wardrobe(closet, id); if (all.length && (must || rng() < 0.3)) { const g = pick(all); wears[id] = { id: g.id, color: Math.floor(rng() * (g.colors?.length ?? 1)) }; } }
  return {
    skin: pick(SKINS), face: pick(FACES), build: pick(BUILDS), eyes: pick(EYES), brows: pick(BROWS), nose: pick(NOSES), style: pick(STYLES), sides: rng() < 0.5 ? 'normal' : pick(SIDES), hair: pick(HAIRS),
    beard: rng() < 0.7 ? 'none' : pick(BEARDS), mouth: rng() < 0.5 ? 'plain' : pick(Object.keys(MOUTHS) as MouthId[]), marks: MARKS.filter(() => rng() < 0.15), wears,
  };
}
