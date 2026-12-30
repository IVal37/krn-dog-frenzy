import { MIRROR } from '../data/closet';
import type { Look } from '../data/looks';
import { lookOf, newMe } from '../logic/me';
import type { Me } from '../logic/me';

/** Somebody in an apron, and a cap while players can't make their own. */
const anyone = (): Me => { const me = newMe(); return MIRROR ? me : { ...me, wears: { ...me.wears, hat: { id: 'cap', color: 0 } } }; };
/** Whoever runs the stall, for every picture that has them in it. */
let mine = lookOf(anyone());
let n = 0;
/** Changes whenever they do, for pictures that are kept. */
export const myVersion = (): number => n;
export const myLook = (): Look => mine;
export function setMe(me: Me | null): void { mine = lookOf((MIRROR && me) || anyone()); n++; }
