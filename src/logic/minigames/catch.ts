import { BALANCE } from '../../data/balance';
import { item } from '../../data/ingredients';
import { FALLING } from '../../data/minigames';
import type { Save } from '../save';
import type { Rng } from '../tickets';

export interface Falling {
  id: string;
  wanted: boolean;
  /** Counts double. */
  gold: boolean;
  /** Where it is now, and the line it falls down. It swings `sway` pixels either side of that. */
  x: number;
  y: number;
  line: number;
  sway: number;
  speed: number;
  at: number;
}

const G = BALANCE.games.catch;
export const CATCH_FIELD = { left: 110, right: 940, top: 110, tray: 590, floor: 690 };
/** Pixels fallen per radian of swing. */
const SWING = 90;
/** Seconds with nothing new falling before the ticket changes, and how soon the change shows before the next item. */
const BREAK = 3;
const WARNING = 0.9;

const shuffle = <T>(list: T[], rng: Rng): T[] =>
  list.map((v) => ({ v, sort: rng() })).sort((a, b) => a.sort - b.sort).map((x) => x.v);

const swing = (f: Falling, y: number): number => f.line + f.sway * Math.sin((y - CATCH_FIELD.top) / SWING);

/** The level this save plays at, from 1. */
export const catchLevel = (save: Save): number => Math.min(G.levels.length, save.catches + 1);

/** Moves on to the next level after a decent go, so a bad one can be tried again. */
export function finishCatch(save: Save, share: number): void {
  if (share >= G.pass) save.catches = Math.min(G.levels.length - 1, save.catches + 1);
}

/** Everyone on a level gets the same number of good and bad items, so only the catching varies. */
export class CatchGame {
  time = 0;
  /** Points caught, with gold ones worth two, and how many wrong items landed. */
  caught = 0;
  wrong = 0;
  falling: Falling[] = [];
  tray = (CATCH_FIELD.left + CATCH_FIELD.right) / 2;
  /** The most points there are to catch, and roughly how long it all takes to fall. */
  readonly best: number;
  readonly length: number;
  onCatch: (item: Falling) => void = () => {};
  /** Something that was wanted hit the floor. */
  onMiss: (item: Falling) => void = () => {};
  onTurn: () => void = () => {};
  private tickets: string[][] = [];
  private turn = 0;
  private turnAt = Infinity;
  private queue: Falling[] = [];

  constructor(rng: Rng = Math.random, readonly level = G.levels.length) {
    const L = G.levels[level - 1];
    const pool = shuffle(FALLING, rng);
    const { left, right, top } = CATCH_FIELD;
    const total = L.good + L.bad;
    let x = left + rng() * (right - left);
    let at = 0;
    for (let t = 0; t < L.tickets; t++) {
      const wanted = pool.slice(t * L.kinds, (t + 1) * L.kinds);
      this.tickets.push(wanted);
      // What was on the last ticket is wrong now, which is the catch.
      // The easy levels leave out anything of the same sort, such as another bottle, as those look alike.
      const sorts = L.kinds < 3 ? wanted.map((id) => item(id).category) : [];
      const others = shuffle(pool.filter((id) => !wanted.includes(id) && !sorts.includes(item(id).category)), rng).slice(0, Math.min(5, L.kinds + 1));
      const good = L.good / L.tickets;
      const kinds = shuffle([
        ...Array.from({ length: good }, (_, i) => wanted[i % wanted.length]),
        ...Array.from({ length: L.bad / L.tickets }, (_, i) => others[i % others.length]),
      ], rng);
      // Always open with a good one.
      const first = kinds.findIndex((id) => wanted.includes(id));
      [kinds[0], kinds[first]] = [kinds[first], kinds[0]];
      if (t) { at += BREAK - L.gap; this.turnAt = at - WARNING; }
      let golds = L.gold / L.tickets;
      kinds.forEach((id, i) => {
        // Never on top of the last one, and never too far to reach.
        const jump = (G.tray + 30 + rng() * 210) * (rng() < 0.5 ? -1 : 1);
        x = x + jump < left || x + jump > right ? x - jump : x + jump;
        if (x < left || x > right) x = (left + right) / 2;
        const isGood = wanted.includes(id);
        const gold = isGood && golds > 0 && i > kinds.length / 2;
        if (gold) golds--;
        const sway = rng() < L.sway ? G.sway * (rng() < 0.5 ? -1 : 1) : 0;
        this.queue.push({ id, wanted: isGood, gold, x, line: x, sway, y: top, speed: L.slow + ((L.fast - L.slow) * this.queue.length) / total, at });
        at += L.gap;
      });
    }
    this.best = this.queue.reduce((n, f) => n + (f.wanted ? (f.gold ? 2 : 1) : 0), 0);
    const last = this.queue[this.queue.length - 1];
    this.length = last.at + (CATCH_FIELD.tray - top) / last.speed;
  }

  /** What is on the ticket now. */
  get wanted(): string[] { return this.tickets[this.turn]; }
  get done(): boolean { return !this.queue.length && !this.falling.length; }
  get score(): number { return Math.max(0, this.caught - this.wrong); }
  /** How well it went, 0 to 1. */
  get share(): number { return this.score / this.best; }

  /** Where something will cross the plate. */
  lands(f: Falling): number { return swing(f, CATCH_FIELD.tray); }

  slide(x: number): void {
    this.tray = Math.min(CATCH_FIELD.right + 30, Math.max(CATCH_FIELD.left - 30, x));
  }

  update(dt: number): void {
    this.time += dt;
    if (this.time >= this.turnAt) { this.turnAt = Infinity; this.turn++; this.onTurn(); }
    while (this.queue.length && this.queue[0].at <= this.time) this.falling.push(this.queue.shift()!);
    this.falling = this.falling.filter((f) => {
      const before = f.y;
      f.y += f.speed * dt;
      f.x = swing(f, f.y);
      const off = Math.abs(f.x - this.tray);
      // Good items may just clip the plate; bad ones have to land on it.
      if (before < CATCH_FIELD.tray && f.y >= CATCH_FIELD.tray && off <= G.tray / 2 + (f.wanted ? 10 : -8)) {
        if (f.wanted) this.caught += f.gold ? 2 : 1; else this.wrong++;
        this.onCatch(f);
        return false;
      }
      if (f.y < CATCH_FIELD.floor) return true;
      if (f.wanted) this.onMiss(f);
      return false;
    });
  }
}
