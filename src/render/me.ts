import type { Look } from '../data/looks';
import { lookOf, newMe } from '../logic/me';
import type { Me } from '../logic/me';

/** Whoever runs the stall, for every picture that has them in it. Until they have been made, it is somebody in an apron. */
let mine = lookOf(newMe());
let n = 0;
/** Changes whenever they do, for pictures that are kept. */
export const myVersion = (): number => n;
export const myLook = (): Look => mine;
export function setMe(me: Me | null): void { mine = lookOf(me ?? newMe()); n++; }
