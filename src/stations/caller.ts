import type { App } from '../app';
import { customer } from '../data/customers';
import type { Customer } from '../data/customers';
import { PARTS } from '../data/stories';
import type { Story } from '../data/stories';
import { at } from '../render/art';
import { instrument } from '../render/tales';
import { Chatter } from '../logic/chatter';
import { drawBubble, rowsOf } from '../render/bubble';
import { drawCustomer, voiceOf } from '../render/customer';
import { AMBER, clamp, ellipse, INK, text } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { drawPicture, drawSymbol } from '../render/icons';
import { drawKeepsake } from '../render/keepsake';
import { COUNTER_Y } from '../render/scene';

const X = 330;
const WALK = 0.55;
/** Where they put down what they brought, before it slides to its place. */
export const PUT_DOWN: Point = { x: X + 150, y: 575 };
/** A tap this soon after a line has come up was meant for the one before. */
const TOO_SOON = 0.25;

/** Somebody who is waiting as the stall opens. They say their piece a line at a time, whenever the player taps, and leave something behind. */
export class Caller {
  private t = 0;
  private n = 0;
  private phase: 'in' | 'talk' | 'out' = 'in';
  readonly who: Customer;
  done = false;

  constructor(private app: App, readonly story: Story) { this.who = customer(story.who); }

  private get last(): boolean { return this.n === this.story.lines.length - 1; }
  private speak(): void {
    this.t = 0;
    this.app.sound.mumble(voiceOf(this.who.look));
    if (this.last) this.app.sound.pop();
  }

  tap(): void {
    if (this.phase !== 'talk' || this.t < TOO_SOON) return;
    if (this.last) { this.phase = 'out'; this.t = 0; return; }
    this.n++;
    this.speak();
  }

  update(dt: number): void {
    this.t += dt;
    const { calm } = this.app.fx;
    if (this.phase === 'in' && this.t >= (calm ? 0.1 : WALK)) { this.phase = 'talk'; this.speak(); }
    if (this.phase === 'out' && this.t >= (calm ? 0.1 : WALK)) this.done = true;
  }

  /** Whether what they brought is on the counter yet. */
  get left(): boolean { return !this.back && (this.phase === 'out' || (this.phase === 'talk' && this.last)); }
  /** What they are here about is on the counter already. */
  private get back(): boolean { return !!this.app.shift.tale?.items.includes(this.story.id); }

  private get x(): number {
    const k = clamp(this.t / WALK, 0, 1);
    if (this.phase === 'talk' || this.app.fx.calm) return X;
    return this.phase === 'in' ? X + (1 - k) ** 3 * 820 : X - k ** 2 * 560;
  }

  /** The caller, behind the counter's edge. */
  draw(ctx: Ctx): void {
    const { clock, fx } = this.app;
    const talking = this.phase === 'talk' && !fx.calm && this.t < Chatter.lasts(this.story.lines[this.n]) * 0.7;
    const bob = fx.calm ? 0 : Math.sin(clock * 2) * 2.5;
    drawCustomer(ctx, this.who.look, this.x, COUNTER_Y + 4 + bob, 1.06, 'happy', clock % 4 < 0.13, talking ? 0.12 + 0.3 * Math.abs(Math.sin(this.t * 9)) : null);
  }

  /** What they brought and what they are saying, in front of everything. */
  drawOver(ctx: Ctx): void {
    const { clock, fx } = this.app;
    if (this.left) {
      const k = this.phase === 'out' || fx.calm ? 1 : clamp(this.t / 0.22, 0, 1);
      ellipse(ctx, PUT_DOWN.x, PUT_DOWN.y + 34, 46, 9, 'rgba(50,15,20,.35)');
      drawKeepsake(ctx, this.story.id, PUT_DOWN.x, PUT_DOWN.y - (1 - k) * 70, 1.15);
    }
    if (this.phase !== 'talk') return;
    const line = this.story.lines[this.n];
    const rows = rowsOf(line, line.length > 26 ? 2 : 1);
    ctx.font = '700 25px "IBM Plex Sans KR"';
    // What Madame Ruby wants done is shown as well as said.
    const shows = this.story.id === 'bribe' && this.last;
    const w = Math.max(250, ...rows.map((r) => ctx.measureText(r).width)) + 56;
    // So is who Bex is looking for.
    const parts = this.story.id === 'band' && this.last === this.back ? PARTS.filter(({ id }) => this.app.shift.tale!.sought.includes(id)) : null;
    const h = rows.length * 33 + 30 + (shows ? 92 : parts ? 74 : 0);
    const r = { x: X + 98, y: 214 - (shows || parts ? 40 : 0), w, h };
    const pop = fx.calm ? 1 : 1 - (1 - clamp(this.t / 0.16, 0, 1)) ** 3;
    const tip = { x: X + 84, y: r.y + h + 26 };
    ctx.save();
    ctx.translate(tip.x, tip.y); ctx.scale(pop, pop); ctx.translate(-tip.x, -tip.y);
    drawBubble(ctx, r, r.x + 42, tip);
    rows.forEach((row, i) => text(ctx, row, r.x + w / 2, r.y + 15 + 33 * (i + 0.5), 25, INK, { weight: 700 }));
    parts?.forEach(({ id }, i) => at(ctx, r.x + w / 2 + (i - (parts.length - 1) / 2) * 96, r.y + h - 46, 1.35, 0, () => instrument(ctx, id)));
    if (shows) {
      const y = r.y + h - 54;
      ctx.save(); ctx.beginPath(); ctx.rect(r.x, y - 42, w, 84); ctx.clip();
      drawCustomer(ctx, customer('viktor').look, r.x + w / 2 - 116, y + 44, 0.29, 'calm');
      ctx.restore();
      drawSymbol(ctx, 'arrow', r.x + w / 2 - 56, y, 26, INK);
      drawPicture(ctx, 'crispy', r.x + w / 2, y, 1.25);
      drawSymbol(ctx, 'arrow', r.x + w / 2 + 56, y, 26, INK);
      drawKeepsake(ctx, 'bribe', r.x + w / 2 + 112, y + 6, 0.72);
    }
    // More to come, or that is all.
    const push = fx.calm ? 0 : Math.sin(clock * 6) * 3;
    ellipse(ctx, r.x + w - 4, r.y + h - 4, 21, 21, INK); ellipse(ctx, r.x + w - 4, r.y + h - 4, 17.5, 17.5, AMBER);
    drawSymbol(ctx, 'play', r.x + w - 2.5 + push * 0.5, r.y + h - 4, 18, INK);
    ctx.restore();
  }
}
