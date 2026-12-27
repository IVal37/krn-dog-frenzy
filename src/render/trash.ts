import type { Dog } from '../logic/dog';
import { at, oval, rod, rr, sprite, stamp } from './art';
import { drawDog, roomFor } from './dog';
import { AMBER, box, clamp, DISPLAY, ease, noise, PINK, text } from './draw';
import type { Ctx } from './draw';
import { drawMade } from './drinks';
import type { Made } from './drinks';
import { drawIcon } from './food';
import { solid } from './solid';

/** How long something takes to fall in. */
const FALL = 0.34;
/** From the edge of the steel to the edge of the hole, with the lip of the bag in between. */
const RIM = 7;
const LIP = 17;

/** A steel bin let into the table and lined with a bag, `w` by `h` and round the middle. */
function paintBin(c: Ctx, w: number, h: number): void {
  const [l, t] = [-w / 2, -h / 2];
  const steel = { gloss: 0.7, tight: 14, bump: 0.1, grain: 0.08, tone: 0.12, dusk: '#1c1c46', ink: '#33335a' };
  solid(c, rr(l, t, w, h, 18), '#c3cadf', { ...steel, round: 5, line: 1.8, inside: (g) => { for (let i = 0; i < 70; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(50,54,100,.1)'; g.fillRect(l + noise(i) * w * 0.7, t + noise(i + 50) * h, 24 + noise(i + 9) * 50, 0.8); } } });
  // The bag is folded over the edge all the way round, and puckered.
  const lip = rr(l + RIM, t + RIM, w - RIM * 2, h - RIM * 2, 14);
  const puckers = (g: Ctx, tone: string, width: number) => {
    const n = Math.round((w + h) / 7);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + noise(i + 3) * 0.1;
      const k = Math.min(w / 2 / Math.abs(Math.cos(a) || 1e-6), h / 2 / Math.abs(Math.sin(a) || 1e-6));
      const [x, y] = [Math.cos(a) * k, Math.sin(a) * k];
      rod(g, `M${x * 0.96} ${y * 0.96}L${x * 0.74 + noise(i) * 5 - 2.5} ${y * 0.74 + noise(i + 20) * 5 - 2.5}`, tone, width * (0.6 + noise(i + 40)));
    }
  };
  solid(c, lip, '#4a4470', { round: 5, tall: 0.7, bump: 0.3, gloss: 0.75, tight: 18, line: 1.2, ink: '#17132e', dusk: '#100d28', inside: (g) => puckers(g, 'rgba(18,14,44,.45)', 2.4), carve: (g) => puckers(g, 'rgba(255,255,255,.55)', 2) });

  const hole = rr(l + LIP, t + LIP, w - LIP * 2, h - LIP * 2, 10);
  c.save();
  c.clip(hole);
  c.fillStyle = '#1b1634'; c.fillRect(l, t, w, h);
  // What is already down there: a few sticks, and screwed up napkins.
  const inside = { x: w / 2 - LIP, y: h / 2 - LIP };
  for (const [x, y, a] of [[-0.4, 0.5, -0.5], [0.45, 0.25, 0.65], [0.05, 0.75, 0.12]]) at(c, x * inside.x, y * inside.y, 1, a, () => { rod(c, 'M-24 0H24', '#8a6238', 4.4); rod(c, 'M-23-1H22', '#c79a5e', 1.4); });
  for (const [x, y, r, tone] of [[-0.62, 0.72, 15, '#b9b2c8'], [0.12, 0.42, 13, '#cfc6cf'], [0.7, 0.78, 16, '#a9a4c2'], [-0.15, 0.95, 14, '#c2bccd']] as const) at(c, x * inside.x, y * inside.y, 1, x * 2, () => {
    solid(c, `M${-r} 2C${-r - 1} ${-r * 0.6} ${-r * 0.4} ${-r} 1 ${-r * 0.86}C${r * 0.7} ${-r} ${r + 1} ${-r * 0.3} ${r * 0.9} ${r * 0.3}C${r} ${r * 0.8} ${r * 0.2} ${r} ${-r * 0.3} ${r * 0.84}C${-r * 0.8} ${r * 0.8} ${-r} ${r * 0.5} ${-r} 2z`, tone, { round: 6, bump: 1.4, grain: 0.05, tone: 0.1, gloss: 0.05, line: 1, ink: '#3a3458', dusk: '#2b2550', carve: (g) => { for (let i = 0; i < 5; i++) rod(g, `M${(noise(i + r) - 0.5) * r * 1.6} ${(noise(i + r + 9) - 0.5) * r * 1.6}l${noise(i) * 12 - 6} ${noise(i + 4) * 12 - 6}`, '#ffffff', 1.2); } });
  });
  c.fillStyle = 'rgba(208,44,52,.7)'; c.fill(oval(0.12 * inside.x + 4, 0.42 * inside.y + 1, 4, 2.6));
  // It is deep, so it gets dark quickly, most of all under the far edge.
  c.fillStyle = 'rgba(14,10,36,.42)'; c.fillRect(l, t, w, h);
  const back = c.createLinearGradient(0, t + LIP, 0, h / 2 - LIP);
  back.addColorStop(0, 'rgba(8,5,24,.96)'); back.addColorStop(0.45, 'rgba(8,5,24,.55)'); back.addColorStop(1, 'rgba(8,5,24,.05)');
  c.fillStyle = back; c.fillRect(l, t, w, h);
  for (const d of [-1, 1]) { const x = d * inside.x; const side = c.createLinearGradient(x, 0, x - d * 20, 0); side.addColorStop(0, `rgba(8,5,24,${d < 0 ? 0.75 : 0.5})`); side.addColorStop(1, 'rgba(8,5,24,0)'); c.fillStyle = side; c.fillRect(d < 0 ? x : x - 20, t, 20, h); }
  c.restore();
  c.strokeStyle = '#120e28'; c.lineWidth = 1.6; c.stroke(hole);
  rod(c, `M${l + LIP + 12} ${h / 2 - LIP + 1.4}H${-l - LIP - 12}`, 'rgba(190,180,235,.55)', 1.2);
}

/** From the edge of the steel to the edge of the lid, which covers the bag. */
const SEAT = 5;
/** How far round the lid goes when it is up: a little past straight. */
const UP = 1.75;
const STEEL = { gloss: 0.75, tight: 14, bump: 0.1, grain: 0.08, tone: 0.12, dusk: '#1c1c46', ink: '#33335a' };
/** The lid is enamelled red. */
const RED = { ...STEEL, grain: 0.04, dusk: '#4a0a2a', ink: '#4a0f22' };

/** The lid, `w` by `h` and round the middle, with its hinge along the top edge: a red plate that says what it is, with a handle at the front. */
function paintLid(c: Ctx, w: number, h: number): void {
  const [l, t] = [-w / 2, -h / 2];
  solid(c, rr(l, t, w, h, 14), '#c4161f', { ...RED, round: 5, line: 1.8 });
  const grip = Math.min(24, h * 0.24);
  const top = Math.min(12, h * 0.11);
  const press = { x: l + 13, y: t + top, w: w - 26, h: h - top - 17 - grip };
  solid(c, rr(press.x, press.y, press.w, press.h, 9), '#a51019', { ...RED, round: 4, line: 1 });
  rod(c, `M${press.x + 10} ${press.y + 3}H${press.x + press.w - 10}`, 'rgba(74,10,34,.45)', 2);
  rod(c, `M${press.x + 10} ${press.y + press.h - 2.4}H${press.x + press.w - 10}`, 'rgba(255,190,190,.7)', 1.4);
  // White, with a dark edge below so that it stands out.
  const size = Math.min(press.h * 0.72, (press.w - 20) / 3.55);
  const mid = press.y + press.h / 2 + 1;
  text(c, 'TRASH', 0, mid + 1.8, size, 'rgba(74,10,34,.75)', { font: DISPLAY, weight: 400 });
  text(c, 'TRASH', 0, mid, size, '#ffffff', { font: DISPLAY, weight: 400 });
  // The handle stands clear of the lid, so it drops a shadow.
  const y = h / 2 - 9 - grip / 2;
  const reach = w * 0.21;
  rod(c, `M${-reach + 3} ${y + 5}H${reach + 3}`, 'rgba(24,22,56,.35)', 9);
  for (const d of [-1, 1]) solid(c, oval(d * reach, y, 7, 7), '#aab2cc', { ...STEEL, round: 3, line: 1.2 });
  solid(c, rr(-reach, y - 4.5, reach * 2, 9, 4.5), '#dfe5f4', { ...STEEL, round: 4.5, line: 1.3 });
}
/** The inside of the lid, seen once it is up. It is painted the way it stands, with the hinge along the bottom. */
function paintUnder(c: Ctx, w: number, h: number): void {
  const [l, t] = [-w / 2, -h / 2];
  solid(c, rr(l, t, w, h, 14), '#a3141d', { ...RED, gloss: 0.4, round: 5, line: 1.8 });
  solid(c, rr(l + 13, t + 13, w - 26, h - 26, 9), '#87101a', { ...RED, gloss: 0.3, round: 4, line: 1 });
}

/** The middle of a bin, its size, and how tall its lid stands when it is up. */
export interface BinSpot { x: number; y: number; w: number; h: number; rise: number }

/** The lid, from 0 when it is shut to 1 when it is up. It turns on its far edge, and the near edge gets wider as it comes up. */
function drawLid(ctx: Ctx, { w, h, rise }: BinSpot, open: number): void {
  const [lw, lh] = [w - SEAT * 2, h - SEAT * 2];
  const turn = open * UP;
  const flat = Math.cos(turn) - (Math.sin(turn) * rise) / lh;
  const under = flat < 0;
  const [half, tall] = [Math.ceil(lw / 2) + 4, Math.ceil(lh / 2) + 4];
  const art = sprite(ctx, `lid:${under ? 'under' : 'top'}:${w}x${h}`, 1, (c) => (under ? paintUnder : paintLid)(c, lw, lh), half, { tall, glow: false, most: 3 });
  const hinge = -h / 2 + SEAT;
  const size = Math.abs(flat);
  const wider = Math.sin(clamp(turn, 0, Math.PI)) * 0.12;
  ctx.imageSmoothingQuality = 'high';
  // In strips, since a canvas cannot lean a picture away. When it lies still there is no need.
  const strips = open > 0.001 ? 24 : 1;
  const [sh, dh] = [art.height / strips, (tall * 2 * size) / strips];
  for (let i = 0; i < strips; i++) {
    const v = -tall + ((i + 0.5) * tall * 2) / strips;
    const out = under ? lh / 2 - v : v + lh / 2;
    const reach = half * (1 + (strips > 1 ? (wider * out) / lh : 0));
    const top = under ? hinge - (lh / 2 + tall) * size + i * dh : hinge + (lh / 2 - tall) * size + i * dh;
    ctx.drawImage(art, 0, i * sh, art.width, sh, -reach, top, reach * 2, dh + (i < strips - 1 ? 0.6 : 0));
  }
  // Its near edge has some thickness, which is all there is to see when it points straight at you.
  if (open > 0.02) {
    const y = hinge + lh * flat;
    const reach = (lw / 2) * (1 + wider) - 12;
    rod(ctx, `M${-reach} ${y}H${reach}`, '#e8434a', 4, '#4a0f22');
  }
  for (const d of [-1, 1]) box(ctx, { x: d * lw * 0.3 - 11, y: hinge - 4, w: 22, h: 8 }, 4, '#aab2cc', '#33335a', 1.5);
}

/** The trash. Its lid comes up for whatever is held over it, and drops shut again once that is let go or taken away. */
export class TrashBin {
  /** True while something is held over it. */
  hover = false;
  private glow = 0;
  private falling: { what: Dog | string | { drink: Made }; t: number } | null = null;
  private jolt = 1;
  /** How far up the lid is, from 0 to 1, how fast it is going, and how long it still waits before it shuts. */
  private speed = 0;
  private wait = 0;

  constructor(private open = 0) {}

  /** How much smaller something is shown while it is held over the hole, so that it looks as if it fits. */
  get fit(): number { return 1 - this.glow * 0.5; }

  /** A dog, a drink, or the name of a filling. */
  toss(what: Dog | string | { drink: Made }): void { this.falling = { what, t: 0 }; }

  /** Says whether something hit the bottom just now. */
  update(dt: number): boolean {
    this.jolt += dt;
    const { falling } = this;
    // Nothing goes in before the lid is out of the way.
    if (falling && this.open > 0.6) falling.t += dt;
    const landed = !!falling && falling.t >= FALL;
    if (landed) { this.falling = null; this.jolt = 0; this.wait = 0.18; }
    this.glow = ease(this.glow, this.hover ? 1 : 0, dt, 16);
    this.wait = Math.max(0, this.wait - dt);
    this.swing(Math.min(dt, 0.05), this.hover || !!this.falling || this.wait > 0);
    return landed;
  }

  /** The lid springs up, and falls shut under its own weight with a small bounce. */
  private swing(dt: number, up: boolean): void {
    if (!up && !this.open && !this.speed) return;
    this.speed += (up ? (1 - this.open) * 300 - this.speed * 24 : -22) * dt;
    this.open += this.speed * dt;
    if (this.open > 0) return;
    this.open = 0;
    this.speed = !up && this.speed < -1.6 ? this.speed * -0.24 : 0;
  }

  /** `awake` is set while there is something in the hand that can go in it, and `pulse` goes from 0 to 1. */
  draw(ctx: Ctx, spot: BinSpot, awake: boolean, pulse: number, calm: boolean): void {
    const { x, y, w, h } = spot;
    const jump = calm ? 0 : clamp(1 - this.jolt / 0.3, 0, 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + Math.sin(jump * Math.PI) * 0.035, 1 + Math.sin(jump * Math.PI) * 0.035);
    const edge = { x: -w / 2, y: -h / 2, w, h };
    if (awake) {
      ctx.save();
      ctx.shadowColor = PINK; ctx.shadowBlur = 14 + pulse * 12 + this.glow * 14;
      box(ctx, edge, 18, PINK, PINK, 7 + this.glow * 4);
      ctx.restore();
    }
    stamp(ctx, `trash:${w}x${h}`, 0, 0, 1, (c) => paintBin(c, w, h), Math.ceil(w / 2) + 4, { tall: Math.ceil(h / 2) + 4, glow: false, most: 3 });
    if (this.glow > 0.02) { ctx.save(); ctx.globalAlpha *= this.glow; box(ctx, { x: edge.x + LIP, y: edge.y + LIP, w: w - LIP * 2, h: h - LIP * 2 }, 10, 'rgba(255,79,154,.3)', AMBER, 3.5); ctx.restore(); }
    if (this.falling) {
      ctx.save();
      // It gets smaller and darker as it goes down, and never shows outside the hole.
      const k = clamp(this.falling.t / FALL, 0, 1);
      const { what } = this.falling;
      ctx.beginPath(); ctx.roundRect(edge.x + LIP, edge.y + LIP, w - LIP * 2, h - LIP * 2, 10); ctx.clip();
      ctx.globalAlpha *= 1 - k * k * 0.9;
      ctx.translate(-4 * (1 - k), k * k * 14); ctx.rotate(0.15 + k * 0.7);
      if (typeof what === 'string') drawIcon(ctx, what, 0, 0, 1.3 - k * 0.7); else if ('drink' in what) drawMade(ctx, what.drink, 0, 0, 1.7 - k * 0.9); else drawDog(ctx, what, 0, 0, (0.21 - k * 0.11) * roomFor(what));
      ctx.restore();
    }
    drawLid(ctx, spot, calm ? Number(this.open > 0.5) : this.open);
    ctx.restore();
  }
}
