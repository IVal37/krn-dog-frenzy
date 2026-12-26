import { BALANCE } from '../data/balance';

/**
 * The dog's surface, unrolled: COLS along its length, ROWS around it.
 * 1.0 in a cell is the ideal amount. Rows 0-3 face the player at roll 0.
 */
export const COLS = 12;
export const ROWS = 8;
export const FRONT_ROWS = 4;
export type Grid = number[];

export const emptyGrid = (): Grid => new Array(COLS * ROWS).fill(0);

/** Angle of a row at roll 0. Zero faces the player, +90 degrees is the underside. */
export const rowAngle = (row: number): number => ((row - 1.5) * Math.PI) / 4;

const gauss = (d: number, sigma: number) => Math.exp((-d * d) / (2 * sigma * sigma));

const normCache = new Map<number, number[]>();
/** Average weight each column gets from an even sweep, so the ends are not short-changed. */
function columnNorm(sigma: number): number[] {
  let norm = normCache.get(sigma);
  if (!norm) {
    const steps = 200;
    norm = Array.from({ length: COLS }, (_, c) => {
      let sum = 0;
      for (let i = 0; i < steps; i++) sum += gauss((c + 0.5) / COLS - (i + 0.5) / steps, sigma);
      return sum / steps;
    });
    normCache.set(sigma, norm);
  }
  return norm;
}

/** Column weights for pressing at `pos` (0-1 along the dog). An even sweep averages 1. */
export function columnWeights(pos: number, sigma: number): number[] {
  const p = Math.min(1, Math.max(0, pos));
  const norm = columnNorm(sigma);
  return norm.map((n, c) => gauss((c + 0.5) / COLS - p, sigma) / n);
}

/** Row weights for the part touching the tray. A full turn averages 1. */
export function rowWeights(roll: number, wrap: number): number[] {
  const raw = Array.from({ length: ROWS }, (_, r) => {
    const d = rowAngle(r) + roll - Math.PI / 2;
    return gauss(Math.atan2(Math.sin(d), Math.cos(d)), wrap);
  });
  const mean = (wrap * Math.sqrt(2 * Math.PI)) / (2 * Math.PI);
  return raw.map((w) => w / mean);
}

/** Batter, coating and dusting: roll the dog while pressing at `pos`. */
export function addRolled(
  grid: Grid, pos: number, roll: number, pixels: number,
  cfg: { travel: number; sigma: number; wrap: number },
): void {
  const cw = columnWeights(pos, cfg.sigma);
  const rw = rowWeights(roll, cfg.wrap);
  const amount = pixels / cfg.travel;
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) grid[r * COLS + c] += amount * cw[c] * rw[r];
}

/** Evens a layer out a little, for the smooth batter boost. */
export function smooth(grid: Grid, share: number): void {
  const m = mean(grid);
  for (let i = 0; i < grid.length; i++) grid[i] += (m - grid[i]) * share;
}

/** Sauces and toppings: land on the front face only. */
export function addFront(
  grid: Grid, pos: number, amount: number, sigma: number, jitter?: () => number,
): void {
  const cw = columnWeights(pos, sigma);
  for (let r = 0; r < FRONT_ROWS; r++)
    for (let c = 0; c < COLS; c++)
      grid[r * COLS + c] += amount * cw[c] * (jitter ? 0.85 + jitter() * 0.3 : 1);
}

export function mean(grid: Grid, rows = ROWS): number {
  let sum = 0;
  for (let i = 0; i < rows * COLS; i++) sum += grid[i];
  return sum / (rows * COLS);
}

/** Past this a patch has too much on it. Layers that go all the way round are rolled on. */
export const tooMuch = (rows: number): number => (rows === ROWS ? BALANCE.spread.rolled : BALANCE.spread.high);

/** Percentage of cells holding close to the ideal amount. */
export function spreadPercent(grid: Grid, rows = ROWS): number {
  const { low } = BALANCE.spread;
  const high = tooMuch(rows);
  let good = 0;
  for (let i = 0; i < rows * COLS; i++) if (grid[i] >= low && grid[i] <= high) good++;
  return (good / (rows * COLS)) * 100;
}
