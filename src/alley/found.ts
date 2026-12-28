import { FOUND } from '../data/cats';
import { drawCare, drawRain, drawThing } from '../render/alley';
import { drawAir } from '../render/backalley';
import { drawCat, drawHeart } from '../render/cats';
import { drawDog } from '../render/dog';
import { clamp, ease, ellipse, H, noise, W } from '../render/draw';
import type { Ctx } from '../render/draw';
import { madeDog } from '../render/made';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { Hearts } from './scene';
import type { Scene, Stage } from './scene';

/** A noise in the rain, eyes in a box, the cat itself, and then your last corn dog and a name for it. */
export type Beat = 'noise' | 'eyes' | 'seen' | 'eats' | 'ate' | 'name';
const NEXT: Partial<Record<Beat, Beat>> = { noise: 'eyes', eyes: 'seen', ate: 'name' };

const DEAD = { sign: false, street: false };
const BOX = { x: 640, y: 540, scale: 1.7 };
/** Seconds to put the dog down, and to eat it. */
const REACH = 0.7;
const EAT = 3.4;
const LAST = madeDog({ top: 'sausage', bottom: 'mozzarella', batter: 'classic', coating: 'panko', fry: 'golden', finish: ['ketchup'] });

/** The night the first stray turns up. */
export class Found implements Scene {
  beat: Beat = 'noise';
  private t = 0;
  private rain = 1;
  private bites = 0;
  private hearts: Hearts;

  constructor(private stage: Stage, private onBeat: (b: Beat) => void) {
    this.hearts = new Hearts(stage.fx.calm);
    onBeat(this.beat);
  }

  private to(beat: Beat): void {
    this.beat = beat;
    this.t = 0;
    if (beat === 'eyes' || beat === 'seen') this.stage.sound.mew(1.25);
    if (beat === 'ate') { this.stage.sound.purr(); this.hearts.add(BOX.x, BOX.y - 120, 5); }
    this.onBeat(beat);
  }
  next(): void { const to = NEXT[this.beat]; if (to && this.t > 0.3) this.to(to); }
  share(): void { if (this.beat === 'seen') this.to('eats'); }
  down(): void { this.next(); }
  cue(): Cue | null { return null; }

  update(dt: number): void {
    this.t += dt;
    this.hearts.update(dt);
    this.rain = ease(this.rain, this.beat === 'ate' || this.beat === 'name' ? 0 : 1, dt, 1.6);
    if (this.beat !== 'eats') return;
    const bite = Math.floor(Math.max(0, this.t - REACH) / 0.42);
    if (bite > this.bites) {
      this.bites = bite;
      this.stage.sound.munch();
      for (let i = 0; i < 5; i++) this.stage.fx.crumb(this.end - 20, 566, '#e0a04a');
    }
    if (this.t > REACH + EAT) this.to('ate');
  }

  /** Where the right-hand end of the dog has got to as it is eaten. */
  private get end(): number { return 560 - clamp((this.t - REACH) / EAT, 0, 1) * 200; }

  draw(ctx: Ctx, scale: number): void {
    const { beat, t } = this;
    const { calm } = this.stage.fx;
    const clock = calm ? 0 : this.stage.clock;
    // Nothing out here has worked for years.
    backdrop(ctx, 'alley', scale, DEAD);
    drawAir(ctx, clock, DEAD);
    // Everything but the box is in the dark, until somebody is warm and fed.
    const dark = ctx.createRadialGradient(BOX.x, BOX.y - 60, 90, BOX.x, BOX.y - 60, 560);
    dark.addColorStop(0, 'rgba(8,6,34,0)'); dark.addColorStop(1, `rgba(8,6,34,${0.1 + this.rain * 0.36})`);
    ctx.fillStyle = dark; ctx.fillRect(0, 0, W, H);

    const out = beat === 'eats' || beat === 'ate' || beat === 'name';
    const shiver = beat === 'noise' && !calm && clock % 1.5 < 0.45 ? Math.sin(clock * 55) * 3 : 0;
    drawThing(ctx, 'bed', 0, BOX.x + (out ? 90 : 0) + shiver, BOX.y - (out ? 26 : 0), BOX.scale);
    const { x, y } = BOX;
    const cold = beat === 'seen' && !calm ? Math.sin(clock * 38) * 1.3 : 0;
    if (beat === 'eyes') {
      // Two eyes in the dark of the box.
      const shut = !calm && clock % 2.6 < 0.14;
      ellipse(ctx, x, y - 74, 74, 15, '#241336');
      for (const d of [-1, 1]) if (!shut) { ellipse(ctx, x + d * 19, y - 75, 11, 10, '#8fe06a'); ellipse(ctx, x + d * 19, y - 75, 5, 8.5, '#140f2e'); ellipse(ctx, x + d * 19 + 3, y - 79, 2.6, 2.6, '#fff'); }
    } else if (beat === 'seen') {
      const up = calm ? 1 : clamp(t / 0.3, 0, 1);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, y - 60); ctx.clip();
      drawCat(ctx, 'ginger', x + cold, y - 24 + (1 - up) * 90, 'sit', clock, { scale: 1.75, face: 'wide', blink: !calm && clock % 3.4 < 0.13, shadow: false });
      ctx.restore();
      for (let i = 0; i < 5; i++) { const k = (clock * 0.9 + noise(i + 60)) % 1; ellipse(ctx, x - 62 + i * 31, y - 190 + k * 100, 2.6, 5, `rgba(178,205,255,${0.85 * (1 - k)})`); }
    } else if (beat === 'eats') {
      const at = clamp(t / REACH, 0, 1);
      drawCat(ctx, 'ginger', this.end + 128, y + 34, t < REACH && !calm ? 'walk' : 'eat', clock, { scale: 1.75, flip: true });
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(this.end - 14, 500); for (let i = 0; i < 5; i++) ctx.arc(this.end - 14 + (i % 2) * 7, 520 + i * 24, 13, -Math.PI / 2, Math.PI / 2, true); ctx.lineTo(0, H); ctx.closePath();
      if (at >= 1) ctx.clip();
      drawDog(ctx, LAST, 450 - (1 - at) ** 2 * 460, 584, 0.62);
      ctx.restore();
    } else if (out) {
      drawCat(ctx, 'ginger', x - 90, y + 14, 'sit', clock, { scale: 1.85, face: 'happy' });
      // Somebody is looking after it now.
      drawCare(ctx, 'water', x + 72, y + 14, 1.3); drawCare(ctx, 'milk', x + 14, y + 24, 1.3);
    }
    this.hearts.draw((hx, hy, s, a) => drawHeart(ctx, hx - 90, hy - 30, s * 1.4, a));
    drawRain(ctx, clock, this.rain);
  }

  static caption(beat: Beat): string {
    const { lines, ate, name } = FOUND;
    return { noise: lines[0], eyes: lines[1], seen: lines[2], eats: '', ate, name }[beat];
  }
}
