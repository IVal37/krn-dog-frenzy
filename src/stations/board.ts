import type { App, DropArea } from '../app';
import { BALANCE } from '../data/balance';
import { item } from '../data/ingredients';
import { isEmpty, rowsFor, startLayer } from '../logic/dog';
import type { Dog } from '../logic/dog';
import { addFront, addRolled, smooth } from '../logic/grid';
import { AMBER, box, clamp, DISPLAY, ease, ellipse, INK, inside, TEAL, text } from '../render/draw';
import type { Ctx, Point, Rect } from '../render/draw';
import { drawDog, halfOf, HL, R, roomFor, stickOf } from '../render/dog';
import { drawIcon, drawShaker, SHELF } from '../render/food';
import { seat } from '../render/drops';
import { drawBoard, drawPan } from '../render/pan';
import type { Cue } from '../render/pointers';
import { areaAt, binAt, BINS, drawAreas, drawSpreadMap, LEAVES, SPOT } from './common';

/** These are laid out in a tray and the dog is rolled in them. Sauces and toppings are used by hand. */
const ROLLED = ['batter', 'coating', 'dusting'];
const isRolled = (id: string) => ROLLED.includes(item(id).category);
/** Size of a dog in the hand. */
const HELD = 0.42;

interface Held { from: Point; grip: Point; at: Point; pos: Point; size: number; moved: boolean; back: boolean }

/** How big bottles and shakers are in use, and how far the tip is from the middle at that size. */
const IN_USE = { sauce: { scale: 1.9, reach: 50, gap: 0 }, topping: { scale: 1.6, reach: 36, gap: 14 } };
const inUse = (id: string) => IN_USE[item(id).category as 'sauce' | 'topping'];

/** A bottle or shaker being dragged from its shelf to the dog. */
interface Hand { id: string; from: Point; at: Point }

/** Something put down, on its way back to its shelf. */
interface Return { id: string; at: Point; to: Point; size: number; tip: number }

/** The dog on the bench, plus whatever tool is being used on it. Prep and Finish share this. */
export class Board {
  tool: string | null = null;
  private roll = 0;
  private pressed = false;
  private p: Point = { x: 0, y: 0 };
  private lastPos = 0;
  /** Pixels moved since the last shake, and when that was. */
  private shaken = 0;
  private shookAt = 0;
  private hand: Hand | null = null;
  private returns: Return[] = [];
  /** The middle of the bottle or shaker that is out, and its place on the shelf. */
  private bottle: Point = { x: 0, y: 0 };
  private shelf: Point = { x: 0, y: 0 };
  /** How far it is tipped over, 0 to 1, and its size. */
  private tip = 0;
  private size = 1;
  /** Where along the dog it floats while it waits to be used. */
  private floatX = 0;
  /** Whether anything has come out since the pointer went down. It goes back once it has. */
  private used = false;
  /** The last thing used, so its map stays up after it is put away. */
  private last: string | null = null;
  /** The tray under the dog, and how far it has come out, 0 to 1. */
  private pan: { id: string; out: number } | null = null;
  /** False from when a tray is laid out until the dog is first rolled in it. */
  private rolling = false;
  /** Half the length of the dog on the bench, and how far its stick reaches. */
  private hl = HL;
  private reach = HL + 110;
  private pouring = false;
  /** How fast the bottle is moving along the dog. Sauce stops while it is held still, so pausing to think leaves no blob. */
  private speed = 0;
  private moving = 0;
  /** Seconds the sauce can still be heard for. It bridges short pauses, so one line is one smooth sound. */
  private heard = 0;
  /** The dog while it is picked up or sliding back to the bench. */
  private held: Held | null = null;

  /** `to` is where dogs go from here. */
  constructor(private app: App, readonly cx: number, readonly cy: number, readonly scale: number, private to: 'fry' | 'serve') {}

  reset(): void {
    this.tool = this.last = null;
    this.returns = [];
    this.roll = this.heard = 0;
    this.pressed = this.pouring = false;
    this.held = this.hand = null;
    this.pan = null;
    this.app.trash.hover = false;
  }

  /** The end of the stick that sticks out past the tray. Always picks the dog up. */
  get stick(): Rect {
    const x = this.cx + this.hl * this.scale + 40;
    return { x, y: this.cy - 46, w: (this.reach + 12 - this.hl) * this.scale - 40, h: 92 };
  }
  /** The dog is off the board, in the player's hand. */
  get lifted(): boolean { return !!this.held?.moved && !this.held.back; }
  private measure(dog: Dog): void { this.hl = halfOf(dog); this.reach = stickOf(dog); }

  private get rolled(): boolean { return !!this.tool && isRolled(this.tool); }
  private posOf(x: number): number { return (x - this.cx) / (this.hl * 2 * this.scale) + 0.5; }

  private over(p: Point, pad = 70): boolean {
    const pos = this.posOf(p.x);
    return pos > -0.1 && pos < 1.1 && Math.abs(p.y - this.cy) < R * this.scale + pad;
  }

  /** Whether a bottle or shaker held here has the dog under it. Others stand close behind it and in front of it. */
  private under(p: Point): boolean {
    const pos = this.posOf(p.x);
    const dy = p.y - this.cy;
    return pos > -0.1 && pos < 1.1 && dy > -R * this.scale - 74 && dy < R * this.scale + 60;
  }

  /** Whether a bottle or shaker is away from its shelf. */
  out(id: string): boolean {
    return this.hand?.id === id || (this.tool === id && !this.rolled) || this.returns.some((r) => r.id === id);
  }

  /** A bottle or shaker is floating over the dog or being used. */
  private get armed(): boolean { return !!this.tool && !this.rolled; }
  /** One is on its way to the dog. */
  get fetching(): boolean { return !!this.hand; }

  /** Picks a bottle or shaker up from its place on the shelf. */
  grab(id: string, p: Point, shelf: Point): void {
    this.putAway();
    const back = this.returns.find((r) => r.id === id);
    this.returns = this.returns.filter((r) => r !== back);
    this.hand = { id, from: p, at: p };
    this.shelf = shelf;
    this.bottle = { ...(back?.at ?? shelf) };
    this.size = back?.size ?? SHELF[item(id).category as 'sauce' | 'topping'].scale;
    this.tip = back?.tip ?? 0;
    this.app.sound.tap();
  }

  /** Lays out a tray of batter, coating or dusting under the dog, ready to roll. */
  lay(id: string): void {
    this.putAway();
    this.tool = id;
    this.pan = { id, out: this.pan?.out ?? 0 };
    this.rolling = false;
    this.app.sound.pop();
  }

  /** Let go over the dog it stays there, floating, until it is used. Anywhere else it goes back. */
  private letGo({ id, at, from }: Hand): void {
    this.hand = null;
    if (this.under(at)) {
      this.tool = id;
      this.used = this.pressed = false;
      this.float(at.x);
      this.app.sound.pop();
      return;
    }
    if (Math.hypot(at.x - from.x, at.y - from.y) < 14) this.app.toast('Drag it over the dog and let go');
    this.sendBack(id, at.x > -100);
  }

  private float(x: number): void {
    const half = this.hl * this.scale - 30;
    this.floatX = clamp(x, this.cx - half, this.cx + half);
  }

  private sendBack(id: string, seen = true): void {
    if (!this.app.fx.calm && seen) this.returns.push({ id, at: { ...this.bottle }, to: this.shelf, size: this.size, tip: this.tip });
  }

  /** Puts the bottle or shaker back on its shelf. */
  putAway(): void {
    if (!this.armed) return;
    this.sendBack(this.tool!);
    this.tool = null;
    this.pressed = this.pouring = false;
  }

  /** Shows how to use what is laid out or floating until the player starts. */
  prompt(): Cue | null {
    if (!this.tool || this.hand || this.held) return null;
    if (this.armed) {
      if (this.pressed) return null;
      const { cx, cy } = this;
      return item(this.tool).category === 'sauce' ? { kind: 'line', from: { x: cx - this.hl * 0.96, y: cy }, to: { x: cx + this.hl * 0.96, y: cy } } : { kind: 'rub', at: { x: cx, y: cy } };
    }
    if (this.rolling) return null;
    return { kind: item(this.tool).category === 'batter' ? 'swirl' : 'rub', at: { x: this.cx, y: this.cy } };
  }

  down(p: Point, dog: Dog): void {
    this.measure(dog);
    if (inside(p, this.stick) || (!this.tool && this.over(p))) {
      this.putAway();
      const home = { x: this.cx, y: this.cy };
      this.held = { from: p, grip: { x: p.x - home.x, y: p.y - home.y }, at: p, pos: home, size: this.scale, moved: false, back: false };
      return;
    }
    this.p = p;
    if (this.armed) {
      // Pressing the bottle itself is as good as pressing the dog under it.
      if (!this.under(p) && Math.hypot(p.x - this.bottle.x, p.y - this.bottle.y) > 60) return;
      this.pressed = true;
      this.used = false;
      this.shaken = this.speed = 0;
      this.lastPos = this.posOf(p.x);
      return;
    }
    this.pressed = true;
    if (this.rolled && this.over(p)) startLayer(dog, this.tool!);
  }

  /** Starts rolling with a pointer that came down elsewhere, once it reaches the dog. Says whether it has. */
  join(p: Point, dog: Dog): boolean {
    this.measure(dog);
    if (!this.rolled || !this.over(p, 10)) return false;
    this.p = p;
    this.pressed = true;
    startLayer(dog, this.tool!);
    return true;
  }

  move(p: Point, dog: Dog): void {
    const { held } = this;
    if (this.hand) {
      this.hand.at = this.p = p;
      return;
    }
    if (held && !held.back) {
      held.at = p;
      if (!held.moved && Math.hypot(p.x - held.from.x, p.y - held.from.y) > 14) { held.moved = true; this.app.sound.tap(); }
      return;
    }
    const from = this.p;
    this.p = p;
    if (!this.pressed || !this.tool || !(this.rolled ? this.over(p) : this.under(p))) return;
    if (!this.rolled) {
      if (item(this.tool).category === 'topping') this.shake(dog, this.tool, Math.hypot(p.x - from.x, p.y - from.y));
      return;
    }
    const grid = startLayer(dog, this.tool);
    if (!grid) return;
    const category = item(this.tool).category as 'batter' | 'coating' | 'dusting';
    const dist = Math.hypot(p.x - from.x, p.y - from.y);
    const steps = Math.max(1, Math.ceil(dist / 10));
    for (let i = 0; i < steps; i++) {
      const x = from.x + ((p.x - from.x) * (i + 0.5)) / steps;
      addRolled(grid, this.posOf(x), this.roll, (dist / steps) * (HL / this.hl), BALANCE.apply[category]);
      this.roll += ((dist / steps) / BALANCE.apply.pixelsPerTurn) * Math.PI * 2;
    }
    if (category === 'batter' && this.app.shift.perks.smooth) smooth(grid, Math.min(0.5, dist * BALANCE.boosts.smooth));
    this.moving = 0.12;
    this.rolling = true;
    if (category !== 'batter' && Math.random() < 0.4) this.app.fx.crumb(p.x, this.cy + R * this.scale, item(this.tool).color);
  }

  /** Returns the area a held dog was let go over. It slides back unless the station moves it on. */
  up(p: Point): DropArea | null {
    const { pressed } = this;
    this.pressed = this.pouring = false;
    if (this.armed && pressed) {
      if (this.used) { this.putAway(); this.app.sound.tap(); } else if (p.x > -100) {
        this.float(p.x);
        this.app.toast(item(this.tool!).category === 'sauce' ? 'Hold and drag along the dog to pour' : 'Hold and shake along the dog');
      }
      return null;
    }
    if (this.hand) { this.hand.at = p; this.letGo(this.hand); return null; }
    const { held } = this;
    if (!held || held.back) return null;
    if (!held.moved) { this.held = null; return null; }
    held.back = true;
    return areaAt(p);
  }

  private carry(dt: number, dog: Dog): void {
    const { held } = this;
    const area = held && !held.back && held.moved ? areaAt(held.at) : null;
    this.app.trash.hover = area === 'trash';
    if (!held?.moved) return;
    if (held.back) {
      held.size = ease(held.size, this.scale, dt, 14);
      held.pos = { x: ease(held.pos.x, this.cx, dt, 14), y: ease(held.pos.y, this.cy, dt, 14) };
      if (Math.hypot(held.pos.x - this.cx, held.pos.y - this.cy) < 2) this.held = null;
      return;
    }
    // Over an area the dog settles into it, so it is clear where it will land.
    const bin = binAt(BINS.table);
    const place = area === 'on' ? seat(LEAVES[this.to].on, SPOT) : area ? { at: { x: bin.x - 4, y: bin.y }, size: 0.21 } : null;
    held.size = ease(held.size, place ? place.size * roomFor(dog) : HELD, dt, 16);
    const k = held.size / this.scale;
    const to = place?.at ?? { x: held.at.x - held.grip.x * k, y: held.at.y - held.grip.y * k };
    held.pos = { x: ease(held.pos.x, to.x, dt, 30), y: ease(held.pos.y, to.y, dt, 30) };
  }

  update(dt: number, dog: Dog | null): void {
    if (dog) { this.measure(dog); this.carry(dt, dog); }
    if (this.pan) {
      const to = this.tool === this.pan.id ? 1 : 0;
      this.pan.out = this.app.fx.calm ? to : ease(this.pan.out, to, dt, 16);
      if (!to && this.pan.out < 0.03) this.pan = null;
    }
    if (this.tool) this.last = this.tool;
    this.moveBottle(dt);
    this.moving = Math.max(0, this.moving - dt);
    const pour = this.moving > 0 ? 0.12 : 0;
    this.heard = Math.max(0, this.heard - dt);
    if (!this.rolled) {
      const turn = Math.PI * 2;
      this.roll %= turn;
      this.roll = ease(this.roll, this.roll > Math.PI ? turn : 0, dt, 10);
      if (turn - this.roll < 0.01) this.roll = 0;
    }
    if (dog && this.tool && this.pressed && item(this.tool).category === 'sauce') {
      const pos = this.posOf(this.p.x);
      if (this.under(this.p)) {
        // Averaged, as the pointer does not report in every frame. The cap lets a fast arrival settle quickly.
        const { full } = BALANCE.apply.sauce;
        const now = (Math.abs(pos - this.lastPos) * this.hl * 2 * this.scale) / dt;
        this.speed = ease(this.speed, Math.min(full * 5, now), dt, 14);
        const flow = Math.min(1, this.speed / full);
        if (flow > 0.04) { this.squeeze(dog, this.tool, pos, dt * flow); this.heard = 0.7; }
      } else this.pouring = false;
      this.lastPos = pos;
    }
    this.app.sound.setLoop('pour', pour);
    // Swells and fades gently instead of following every change of speed.
    this.app.sound.setLoop('sauce', this.pressed && this.heard ? 0.17 : 0, 0.22);
  }

  private moveBottle(dt: number): void {
    const { cy, scale: s, p, hand } = this;
    const { calm } = this.app.fx;
    const glide = (from: number, to: number, speed: number) => (calm ? to : ease(from, to, dt, speed));
    for (const r of this.returns) {
      r.at = { x: glide(r.at.x, r.to.x, 13), y: glide(r.at.y, r.to.y, 13) };
      r.size = glide(r.size, SHELF[item(r.id).category as 'sauce' | 'topping'].scale, 13);
      r.tip = glide(r.tip, 0, 13);
    }
    this.returns = this.returns.filter((r) => Math.hypot(r.at.x - r.to.x, r.at.y - r.to.y) > 3);
    const id = hand?.id ?? (this.armed ? this.tool! : null);
    if (!id) return;
    const { scale, reach, gap } = inUse(id);
    // In the hand it follows the pointer. Over the dog it tips up, ready. Then it floats until it is pressed.
    let to = { x: p.x, y: p.y - 10 };
    let speed = 45;
    if (!hand && !this.pressed) {
      to = { x: this.floatX, y: cy - R * s - 12 - reach + (calm ? 0 : Math.sin(this.app.clock * 2.6) * 5) };
      speed = 14;
    } else if (!hand && this.under(p)) to = { x: p.x, y: clamp(p.y, cy - R * s * 0.75, cy - R * s * 0.3) - gap - reach };
    this.bottle = { x: glide(this.bottle.x, to.x, speed), y: glide(this.bottle.y, to.y, hand ? 45 : 18) };
    this.size = glide(this.size, scale, 16);
    this.tip = glide(this.tip, !hand || this.under(p) ? 1 : 0, 14);
  }

  /** Toppings fall as the shaker moves, so holding it still or tapping does nothing. */
  private shake(dog: Dog, id: string, dist: number): void {
    const t = BALANCE.apply.topping;
    this.shaken += dist;
    if (this.shaken < t.travel || this.app.clock - this.shookAt < t.gap) return;
    this.shaken = 0;
    this.used = true;
    this.shookAt = this.app.clock;
    addFront(startLayer(dog, id)!, this.posOf(this.p.x), HL / this.hl / t.shakes, this.app.has('shaker') ? t.wideSigma : t.sigma, Math.random);
    this.app.sound.shake();
    for (let i = 0; i < 3; i++) this.app.fx.crumb(this.p.x, this.cy - R, item(id).color);
  }

  private squeeze(dog: Dog, id: string, pos: number, dt: number): void {
    const cfg = BALANCE.apply.sauce;
    const share = this.app.has('steady') ? cfg.steadyShare : 0;
    const amount = ((dt * HL) / this.hl / cfg.seconds) * (1 - share) + Math.abs(pos - this.lastPos) * share;
    const grid = startLayer(dog, id)!;
    // Fill in between frames so a quick swipe leaves a line, not dots.
    const steps = Math.max(1, Math.ceil(Math.abs(pos - this.lastPos) * 40));
    if (!this.pouring) {
      dog.drizzles.push({ item: id, pts: [] });
      this.pouring = this.used = true;
    }
    const line = dog.drizzles[dog.drizzles.length - 1].pts;
    for (let i = 1; i <= steps; i++) {
      const at = this.lastPos + ((pos - this.lastPos) * i) / steps;
      addFront(grid, at, amount / steps, cfg.sigma);
      const t = this.app.clock - dt + (dt * i) / steps;
      line.push((clamp(at, 0, 1) - 0.5) * (this.hl * 2 - 24), Math.sin(t * 21) * 27);
    }
  }

  /** `ready` lights up the stick and the way out. `can` is whether the dog may leave at all. */
  /** The bare board, waiting for a dog. */
  drawBare(ctx: Ctx, dog?: Dog): void {
    const w = (dog ? halfOf(dog) : HL) * 2 * this.scale + 92;
    this.wood(ctx, { x: this.cx - w / 2, y: this.cy - 92, w, h: 184 });
  }

  private wood(ctx: Ctx, area: Rect): void {
    drawBoard(ctx, area);
  }

  draw(ctx: Ctx, dog: Dog, { slots, ready, can, loose = false }: { slots: boolean; ready: boolean; can: boolean; loose?: boolean }): void {
    this.measure(dog);
    const { cx, cy, scale: s, hl } = this;
    const area = { x: cx - hl * s - 46, y: cy - 92, w: hl * 2 * s + 92, h: 184 };
    const cat = this.tool ? item(this.tool).category : null;
    const pulse = this.app.fx.calm ? 0.5 : (Math.sin(this.app.clock * 5) + 1) / 2;
    const out = this.pan?.out ?? 0;
    if (out < 0.97) {
      ctx.save();
      ctx.globalAlpha = 1 - out;
      this.wood(ctx, area);
      ctx.restore();
    }
    if (this.pan) {
      // Slides up from below as it is laid out.
      ctx.save();
      ctx.globalAlpha = Math.min(1, out * 1.6);
      drawPan(ctx, { x: area.x - 6, y: area.y - 4 + (1 - out) * 70, w: area.w + 12, h: area.h + 8 }, this.pan.id);
      ctx.restore();
    }

    // The number on its ticket, so the two are easy to match.
    const tag = { x: area.x + 8, y: area.y + 30 };
    ellipse(ctx, tag.x, tag.y, 23, 23, INK); ellipse(ctx, tag.x, tag.y, 20, 20, AMBER);
    text(ctx, String(this.app.active!.id), tag.x, tag.y + 1, 23, INK, { font: DISPLAY, weight: 400 });

    const inHand = !!this.held?.moved;
    drawAreas(ctx, this.app, { to: this.to, can, ready, held: loose || (inHand && !this.held!.back), over: this.held && !this.held.back && inHand ? areaAt(this.held.at) : null, pulse });
    if (inHand) return;

    const sway = this.pressed && this.rolled && this.over(this.p);
    const dx = sway ? clamp((this.p.x - cx) * 0.1, -16, 16) : 0;
    const dy = sway ? clamp((this.p.y - cy) * 0.35, -30, 30) : 0;
    if (ready && !sway) {
      const x = cx + hl * s + 50;
      ctx.save();
      ctx.shadowColor = TEAL; ctx.shadowBlur = 14 + pulse * 14;
      box(ctx, { x, y: cy - 15, w: cx + (this.reach + 6) * s - x, h: 30 }, 15, 'rgba(46,230,214,.3)', TEAL, 4);
      ctx.restore();
    }
    if (this.pan && out > 0.5) {
      // It lies in the tray, not on the picture of one.
      const now = ctx.getTransform().a;
      ctx.save();
      ctx.shadowColor = 'rgba(44,14,24,.6)'; ctx.shadowBlur = 16 * now; ctx.shadowOffsetY = 9 * now;
      ctx.fillStyle = 'rgba(44,14,24,.5)';
      const r = (isEmpty(dog) ? 7 : dog.batter ? R - 6 : 28) * s;
      ctx.beginPath(); ctx.roundRect(cx + dx - hl * s + 8, cy + dy - r, hl * 2 * s - 16, r * 2, r); ctx.fill();
      ctx.restore();
    }
    drawDog(ctx, dog, cx + dx, cy + dy, s, this.roll, slots);
    if (cat === 'batter' && sway) {
      // The lower edge sits in the batter.
      ctx.globalAlpha = 0.55;
      ellipse(ctx, cx + dx, cy + dy + R * s, hl * s, 15, item(this.tool!).color);
      ctx.globalAlpha = 1;
    }
  }

  drawHeld(ctx: Ctx, dog: Dog): void {
    if (this.held?.moved) drawDog(ctx, dog, this.held.pos.x, this.held.pos.y, this.held.size, 0, true);
  }

  /** The bottle or shaker that is out, and any on their way back. Drawn last so they sit on top. */
  drawTool(ctx: Ctx): void {
    for (const r of this.returns) this.drawBottle(ctx, r.id, r.at, r.size, r.tip);
    if (this.held?.moved) return;
    if (this.hand) this.drawBottle(ctx, this.hand.id, this.bottle, this.size, this.tip);
    else if (this.armed) this.drawBottle(ctx, this.tool!, this.bottle, this.size, this.tip, true);
  }

  /** `tip` turns it from upright to upside down. */
  private drawBottle(ctx: Ctx, id: string, { x, y }: Point, size: number, tip: number, live = false): void {
    const sauce = item(id).category === 'sauce';
    const pouring = live && this.pouring && this.heard > 0.4;
    ctx.save();
    if (pouring) {
      ctx.strokeStyle = item(id).color; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y + inUse(id).reach - 5); ctx.lineTo(x, Math.max(y + inUse(id).reach, this.cy)); ctx.stroke();
    }
    if (live && !this.pressed) {
      ctx.shadowColor = TEAL;
      ctx.shadowBlur = 20 + (this.app.fx.calm ? 6 : (Math.sin(this.app.clock * 5) + 1) * 8);
    }
    const jolt = live && this.pressed && !sauce && this.app.clock - this.shookAt < 0.15 ? Math.sin(this.app.clock * 50) * 5 : 0;
    ctx.translate(x, y + jolt);
    ctx.rotate(tip * Math.PI);
    // Pinched in while it is squeezed.
    if (pouring) ctx.scale(0.92, 1);
    (sauce ? drawIcon : drawShaker)(ctx, id, 0, 0, size);
    ctx.restore();
  }

  drawMap(ctx: Ctx, dog: Dog, y: number): void {
    const id = this.tool ?? this.last;
    if (!id) return;
    const it = item(id);
    drawSpreadMap(ctx, dog.layers[id] ?? null, rowsFor(it.category), it.name, this.cx, y);
  }
}
