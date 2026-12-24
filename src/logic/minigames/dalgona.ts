import { BALANCE } from '../../data/balance';

const G = BALANCE.games.dalgona;
export type ShapeId = 'circle' | 'star' | 'heart' | 'umbrella';
export const SHAPES: ShapeId[] = ['circle', 'star', 'heart', 'umbrella'];
export const CANDY = { x: 640, y: 378, r: 250 };
interface Pt { x: number; y: number }
const STEP = 5;
/** Speed is the distance covered in this many seconds, so a hitch or one quick twitch is forgiven. */
const WINDOW = 0.25;

function corners(id: ShapeId): Pt[] {
  const out: Pt[] = [];
  const add = (x: number, y: number) => out.push({ x, y });
  if (id === 'circle') for (let i = 0; i <= 90; i++) add(Math.sin((i / 90) * Math.PI * 2) * 160, -Math.cos((i / 90) * Math.PI * 2) * 160);
  if (id === 'star') for (let i = 0; i <= 10; i++) { const r = i % 2 ? 86 : 186; add(Math.sin((i / 10) * Math.PI * 2) * r, -Math.cos((i / 10) * Math.PI * 2) * r + 8); }
  if (id === 'heart') for (let i = 0; i <= 90; i++) {
    const a = (i / 90) * Math.PI * 2;
    add(16 * Math.sin(a) ** 3 * 10.5, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 10.5 - 10);
  }
  if (id === 'umbrella') {
    for (let i = 0; i <= 40; i++) add(Math.sin((i / 40 - 0.5) * Math.PI) * 170, 0 - Math.cos((i / 40 - 0.5) * Math.PI) * 165);
    // Back along the scalloped edge, with the handle hanging down the middle.
    const scallop = (from: number, to: number) => { for (let i = 1; i <= 10; i++) add(from + ((to - from) * i) / 10, -Math.sin((i / 10) * Math.PI) * 28); };
    scallop(170, 85); scallop(85, 14);
    add(14, 120);
    for (let i = 0; i <= 10; i++) add(-14 + Math.cos((i / 10) * Math.PI) * 28, 120 + Math.sin((i / 10) * Math.PI) * 28);
    add(-14, 120); add(-14, 0);
    scallop(-14, -85); scallop(-85, -170);
  }
  return out;
}

/** The outline as evenly spaced points, starting at the top or the left and ending where it began. */
export function outline(id: ShapeId): Pt[] {
  const raw = corners(id);
  const out: Pt[] = [];
  let carry = 0;
  for (let i = 1; i < raw.length; i++) {
    const [a, b] = [raw[i - 1], raw[i]];
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    let along = carry;
    for (; along < d; along += STEP) out.push({ x: CANDY.x + a.x + ((b.x - a.x) * along) / d, y: CANDY.y + a.y + ((b.y - a.y) * along) / d });
    carry = along - d;
  }
  return out;
}

export type CrackWhy = 'stray' | 'rush' | 'lift';

export class DalgonaGame {
  path: Pt[];
  time = 0;
  /** How many points of the path have been traced. */
  at = 0;
  started = false;
  holding = false;
  /** 0 to 1 and over: how close the needle is to going too fast. */
  heat = 0;
  cracks: { p: Pt; why: CrackWhy }[] = [];
  onCrack: (why: CrackWhy) => void = () => {};
  private pen: Pt = { x: 0, y: 0 };
  private moves: { from: number; t: number; d: number }[] = [];
  private still = 0;
  private safe = 0;
  private off = false;

  constructor(readonly shape: ShapeId) { this.path = outline(shape); }

  get finished(): boolean { return this.at >= this.path.length - 3; }
  get broken(): boolean { return this.cracks.length >= G.cracks || (this.time >= G.seconds && !this.finished); }
  get done(): boolean { return this.finished || this.broken; }
  get next(): Pt { return this.path[Math.min(this.at, this.path.length - 1)]; }

  down(p: Pt): boolean {
    if (this.done || Math.hypot(p.x - this.next.x, p.y - this.next.y) > G.tolerance * 1.7) return false;
    this.started = this.holding = true;
    this.off = false;
    this.pen = p;
    this.moves = [];
    this.heat = 0;
    return true;
  }

  /** `t` is when the hand was there, in seconds. Frames can be late, so they can't be used to judge speed. */
  move(p: Pt, t: number): void {
    if (!this.holding || this.done) return;
    this.moves.push({ from: this.moves.at(-1)?.t ?? t, t, d: Math.hypot(p.x - this.pen.x, p.y - this.pen.y) });
    this.moves = this.moves.filter((m) => m.t > t - WINDOW);
    this.heat = this.moves.reduce((sum, m) => sum + m.d, 0) / Math.max(WINDOW, t - this.moves[0].from) / G.speed;
    this.still = 0;
    if (this.heat > 1) this.crack('rush');
    // Long jumps between two events are walked in small steps, so nothing is skipped.
    const from = this.pen;
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.y - from.y) / STEP));
    for (let i = 1; i <= steps && !this.done; i++) this.trace({ x: from.x + ((p.x - from.x) * i) / steps, y: from.y + ((p.y - from.y) * i) / steps });
    this.pen = p;
  }

  /** Lets go without a crack, for a pause. */
  cancel(): void { this.holding = false; this.heat = 0; }

  up(): void {
    if (!this.holding) return;
    this.holding = false;
    this.heat = 0;
    if (this.at > 3) this.crack('lift');
  }

  update(dt: number): void {
    if (!this.started || this.done) return;
    this.time += dt;
    this.safe -= dt;
    this.still += dt;
    if (this.still > 0.1) this.heat *= Math.exp(-8 * dt);
  }

  private trace(p: Pt): void {
    const n = this.path.length;
    const far = (i: number) => Math.hypot(p.x - this.path[i].x, p.y - this.path[i].y);
    // Either way round is fine. Near a sharp corner both ways look alike, so stay open to a change of mind.
    if (this.at < 16) {
      let [ahead, behind] = [Infinity, Infinity];
      for (let i = 0; i < 24; i++) { ahead = Math.min(ahead, far(i)); behind = Math.min(behind, far(n - 1 - i)); }
      if (behind + 4 < ahead) { this.path.reverse(); this.at = 0; }
    }
    let best = -1;
    let near = G.tolerance;
    for (let i = Math.max(0, this.at - 8); i < Math.min(n, this.at + 9); i++) if (far(i) <= near) { near = far(i); best = i; }
    if (best >= 0) { this.at = Math.max(this.at, best); this.off = false; } else if (!this.off) { this.off = true; this.crack('stray'); }
  }

  /** One slip makes one crack, even if it is both off the line and too fast. */
  private crack(why: CrackWhy): void {
    if (this.done || this.safe > 0) return;
    this.safe = 0.8;
    this.cracks.push({ p: this.next, why });
    this.onCrack(why);
  }
}
