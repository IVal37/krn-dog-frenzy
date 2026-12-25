import { rod, rr } from './art';
import { noise } from './draw';
import type { Ctx } from './draw';
import { solid } from './solid';

/** A square steel tin, 92 wide, with room in it for whatever it holds. */
export function paintTin(c: Ctx): void {
  const steel = { gloss: 0.7, tight: 14, bump: 0.1, grain: 0.08, tone: 0.12, dusk: '#1c1c46', ink: '#33335a' };
  solid(c, rr(-46, -24, 92, 58, 12), '#c3cadf', { ...steel, round: 5, line: 1.6, inside: (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(50,54,100,.1)'; g.fillRect(noise(i) * 60 - 46, noise(i + 50) * 60 - 25, 20 + noise(i + 9) * 40, 0.7); } } });
  solid(c, rr(-39, -18, 78, 42, 8), '#6a7190', { ...steel, round: 6, tall: -0.7, gloss: 0.2, line: 1, inside: (g) => { const f = g.createLinearGradient(0, -18, 0, 24); f.addColorStop(0, 'rgba(20,18,56,.55)'); f.addColorStop(0.6, 'rgba(20,18,56,.1)'); g.fillStyle = f; g.fillRect(-40, -19, 80, 44); } });
}

/** Fills that tin to just under its rim. What `draw` paints is cut off by the walls, and the back wall shades it. */
export function sunk(ctx: Ctx, base: string, draw: (ctx: Ctx) => void): void {
  ctx.save();
  ctx.clip(rr(-38.4, -17.4, 76.8, 40.8, 7.6));
  ctx.fillStyle = base; ctx.fill(rr(-40, -6, 80, 34, 5));
  draw(ctx);
  const back = ctx.createLinearGradient(0, -17, 0, 1);
  back.addColorStop(0, 'rgba(26,12,44,.62)'); back.addColorStop(0.4, 'rgba(26,12,44,.36)'); back.addColorStop(1, 'rgba(26,12,44,0)');
  ctx.fillStyle = back; ctx.fillRect(-40, -18, 80, 20);
  for (const d of [-1, 1]) { const side = ctx.createLinearGradient(d * 38.4, 0, d * 31, 0); side.addColorStop(0, `rgba(26,12,44,${d < 0 ? 0.42 : 0.24})`); side.addColorStop(1, 'rgba(26,12,44,0)'); ctx.fillStyle = side; ctx.fillRect(d < 0 ? -40 : 30, -18, 10, 44); }
  ctx.restore();
  // The near rim, in front of it all.
  ctx.strokeStyle = '#33335a'; ctx.lineWidth = 1.2; ctx.stroke(rr(-38.6, -17.6, 77.2, 41.2, 7.8));
  rod(ctx, 'M-31 24.6H31', 'rgba(255,255,255,.75)', 1);
}

/** Lays `count` pieces all over the inside of the tin, from the back to the front. */
export function lay(count: number, draw: (x: number, y: number, i: number) => void, top = -9, deep = 32): void {
  for (let i = 0; i < count; i++) draw(((i * 0.618034 + 0.2) % 1) * 76 - 38 + noise(i * 3 + 7) * 3 - 1.5, top + ((i + 0.5) / count) * deep + noise(i + 9) * 3 - 1.5, i);
}
