import type { Sound } from '../audio';
import type { Ctx, Point } from '../render/draw';
import type { Effects } from '../render/effects';
import type { Cue } from '../render/pointers';

/** What goes on between two days, on the whole stage and with the stall closed. */
export interface Scene {
  down(p: Point): void;
  update(dt: number): void;
  draw(ctx: Ctx, scale: number): void;
  /** What the hand points at. */
  cue(): Cue | null;
}
export interface Stage { readonly sound: Sound; readonly fx: Effects; readonly clock: number }

export interface Heart { x: number; y: number; t: number; drift: number }
/** Hearts that float up and fade. */
export class Hearts {
  private list: Heart[] = [];
  constructor(private calm: boolean) {}
  add(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) this.list.push({ x: x + (i - (n - 1) / 2) * 24, y: y - (i % 2) * 12, t: -i * 0.09, drift: Math.random() * 6 });
  }
  update(dt: number): void { for (const h of this.list) h.t += dt; this.list = this.list.filter((h) => h.t < 1.3); }
  draw(paint: (x: number, y: number, scale: number, alpha: number) => void): void {
    for (const { x, y, t, drift } of this.list) if (t > 0) {
      const k = t / 1.3;
      paint(x + (this.calm ? 0 : Math.sin(t * 5 + drift) * 6), y - (this.calm ? 20 : k * 74), 1.2 + Math.min(1, t * 6) * 0.9, Math.min(1, (1 - k) * 2.4));
    }
  }
}
