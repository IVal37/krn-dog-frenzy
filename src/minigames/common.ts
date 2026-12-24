import type { Sound } from '../audio';
import type { Winnings } from '../logic/minigames';
import { AMBER, box, CREAM, DISPLAY, H, INK, neon, text, W } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import type { Effects } from '../render/effects';
import type { Cue } from '../render/pointers';
import { drawPicture } from '../render/icons';

export interface Kit { sound: Sound; fx: Effects }

export interface Minigame {
  readonly done: boolean;
  /** Paid once the game is over. */
  readonly winnings: Winnings;
  /** Notes in the save how it went, once it is over. */
  finish?(): void;
  down(p: Point): void;
  /** `t` is when it happened, in seconds. */
  move(p: Point, t: number): void;
  up(): void;
  /** The hold was cut short by a pause, which costs the player nothing. */
  cancel(): void;
  update(dt: number): void;
  draw(ctx: Ctx, t: number): void;
  /** The opening hand. Null once the player has started. */
  cue(): Cue | null;
}

/** Dims the stall behind the game. */
export function backing(ctx: Ctx): void {
  ctx.fillStyle = 'rgba(9,11,42,.72)';
  ctx.fillRect(0, 0, W, H);
}

/** The name along the top, and time left as a bar when there is a limit. */
export function header(ctx: Ctx, name: string, left: number | null): void {
  ctx.fillStyle = '#0c0c30'; ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = '#ff4f9a'; ctx.fillRect(0, 84, W, 3);
  ctx.font = `400 34px ${DISPLAY}`;
  neon(ctx, name, 26 + ctx.measureText(name).width / 2, 44, 34, AMBER);
  if (left === null) return;
  drawPicture(ctx, 'clock', 800, 43, 0.8);
  box(ctx, { x: 826, y: 32, w: 230, h: 22 }, 11, '#262262');
  const share = Math.max(0, Math.min(1, left));
  if (share > 0) box(ctx, { x: 826, y: 32, w: Math.max(22, 230 * share), h: 22 }, 11, share < 0.25 ? '#ff4f9a' : AMBER);
}

export function pill(ctx: Ctx, s: string, y: number): void {
  ctx.font = '700 21px "IBM Plex Sans KR", "Malgun Gothic", sans-serif';
  const w = ctx.measureText(s).width + 44;
  box(ctx, { x: W / 2 - w / 2, y: y - 22, w, h: 44 }, 22, CREAM);
  text(ctx, s, W / 2, y + 1, 21, INK, { weight: 700 });
}

/** Short words that rise and fade, such as +1. */
export class Notes {
  private list: { s: string; x: number; y: number; color: string; t: number; size: number; life: number }[] = [];
  add(s: string, x: number, y: number, color: string, size = 38, life = 0.9): void { this.list.push({ s, x, y, color, t: 0, size, life }); }
  update(dt: number): void {
    for (const n of this.list) n.t += dt;
    this.list = this.list.filter((n) => n.t < n.life);
  }
  draw(ctx: Ctx): void {
    for (const n of this.list) {
      ctx.globalAlpha = Math.min(1, (n.life - n.t) * 3);
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = INK;
      ctx.font = `400 ${n.size}px ${DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.strokeText(n.s, n.x, n.y - n.t * 50);
      text(ctx, n.s, n.x, n.y - n.t * 50, n.size, n.color, { font: DISPLAY, weight: 400 });
    }
    ctx.globalAlpha = 1;
  }
}
