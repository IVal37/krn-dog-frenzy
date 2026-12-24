import { AMBER, clamp, CREAM, ellipse, PINK, TEAL } from './draw';
import type { Ctx } from './draw';

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'steam' | 'smoke' | 'spark' | 'crumb' }

export class Effects {
  private list: Particle[] = [];
  readonly calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  private add(p: Omit<Particle, 'max'>): void {
    if (!this.calm && this.list.length < 260) this.list.push({ ...p, max: p.life });
  }

  steam(x: number, y: number, burnt = false): void {
    this.add({ x, y, vx: Math.random() * 16 - 8, vy: -34 - Math.random() * 24, life: 1.5, size: 12 + Math.random() * 14, color: burnt ? '#1a1526' : CREAM, kind: burnt ? 'smoke' : 'steam' });
  }

  burst(x: number, y: number, count = 22): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 90 + Math.random() * 190;
      this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0.8, size: 3 + Math.random() * 4, color: [PINK, TEAL, AMBER][i % 3], kind: 'spark' });
    }
  }

  /** Drops of hot oil thrown up. */
  splash(x: number, y: number): void {
    for (let i = 0; i < 12; i++) {
      this.add({ x: x + Math.random() * 150 - 75, y, vx: Math.random() * 160 - 80, vy: -90 - Math.random() * 110, life: 0.5, size: 2.5 + Math.random() * 3, color: '#ffdf94', kind: 'spark' });
    }
  }

  crumb(x: number, y: number, color: string): void {
    this.add({ x: x + Math.random() * 40 - 20, y, vx: Math.random() * 90 - 45, vy: 40 + Math.random() * 80, life: 0.45, size: 3, color, kind: 'crumb' });
  }

  update(dt: number): void {
    for (const p of this.list) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark' || p.kind === 'crumb') p.vy += 420 * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  draw(ctx: Ctx): void {
    for (const p of this.list) {
      const t = clamp(p.life / p.max, 0, 1);
      const puff = p.kind === 'steam' || p.kind === 'smoke';
      ctx.globalAlpha = puff ? Math.sin(t * Math.PI) * (p.kind === 'smoke' ? 0.5 : 0.16) : t;
      const s = puff ? p.size * (2 - t) : p.size;
      ellipse(ctx, p.x, p.y, s, s, p.color);
    }
    ctx.globalAlpha = 1;
  }

  clear(): void { this.list = []; }
}
