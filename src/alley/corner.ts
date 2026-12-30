import type { CatId, NeonId, ThingId } from '../data/cats';
import { feed, isFed, mealFor, newcomer, openPresent, pet, powerOf } from '../logic/cats';
import type { Present } from '../logic/cats';
import type { Save } from '../logic/save';
import { drawBed, drawCare, drawMeal, drawThing, GROUND, PERCH, PLACES } from '../render/alley';
import { drawAir, lampAt } from '../render/backalley';
import type { Power } from '../render/backalley';
import { drawCat, drawHeart, tallCat } from '../render/cats';
import type { Pose } from '../render/cats';
import { clamp, ellipse } from '../render/draw';
import type { Ctx, Point } from '../render/draw';
import { drawPicture } from '../render/icons';
import type { Cue } from '../render/pointers';
import { backdrop } from '../render/scene';
import { Hearts } from './scene';
import type { Scene, Stage } from './scene';

type Plan = 'rest' | 'eat' | 'bed' | 'toy' | 'arrive';
interface Actor { id: CatId; x: number; y: number; to: Point | null; plan: Plan; pose: Pose; flip: boolean; left: number; happy: number; seed: number }

const GIFT = { x: 566, y: 652 };
/** Where they stand round the bowl, and which way they face. */
const SEATS = [[-150, 4, false], [150, 4, true], [-122, -46, false], [122, -46, true], [6, -92, false]] as const;
const WANDER: Point[] = [{ x: 250, y: 646 }, { x: 640, y: 610 }, { x: 824, y: 636 }, { x: 590, y: 560 }, { x: 370, y: 548 }, { x: 796, y: 672 }, { x: 838, y: 590 }, { x: 480, y: 668 }];
const EAT = 3.6;
/** They are a little bigger nearer the front. */
const near = (y: number): number => 1.06 + ((y - 480) / 180) * 0.32;

/** The strays' corner of the alley, which the player visits every evening. */
export class Corner implements Scene {
  private actors: Actor[];
  /** Seconds they have been eating for, or null when they aren't. */
  private meal: number | null = null;
  private hearts: Hearts;
  /** Something is up in front, so nothing here can be touched. */
  /** Seconds left of a sign catching, and what worked before it did. */
  private sparks = 0;
  private before: Power = { sign: false, street: false };
  busy = false;
  private comes: CatId | null = null;

  constructor(private stage: Stage, private save: Save, private on: { present(got: Present, from: string): void; changed(): void; denied(): void; joins(id: CatId): void }) {
    this.hearts = new Hearts(stage.fx.calm);
    const hungry = !isFed(save);
    const taken: Point[] = [];
    this.actors = save.cats.home.map(({ id }, i) => {
      // Never where somebody already is, or nobody could tell them apart.
      const spots = WANDER.map((_, n) => WANDER[(i * 3 + save.day + n) % WANDER.length]);
      const at = hungry && i < 2 ? { x: PLACES.bowl.x + (i ? 112 : -114), y: 634 } : spots.find((w) => taken.every((t) => Math.hypot(t.x - w.x, t.y - w.y) > 118)) ?? spots[0];
      taken.push(at);
      return { id, ...at, to: null, plan: 'rest', pose: i % 3 === 2 ? 'loaf' : 'sit', flip: false, left: 5 + i * 2.5, happy: 0, seed: i * 1.7 };
    });
  }

  // What the player does

  get canFeed(): boolean { return !isFed(this.save) && this.meal === null; }
  feed(): void {
    if (this.busy || !this.canFeed) return;
    if (!feed(this.save)) { this.on.denied(); return; }
    this.stage.sound.pop();
    this.stage.sound.mew(this.actors.length > 1 ? 1.1 : 1.2);
    this.meal = 0;
    const { x, y } = PLACES.bowl;
    this.actors.forEach((a, i) => { const [dx, dy] = SEATS[i]; Object.assign(a, { plan: 'eat', to: { x: x + dx, y: y + dy }, left: EAT }); });
    this.on.changed();
  }
  /** Hearts for one of them, who has just been given something. */
  cheer(id: CatId, n = 4): void {
    const a = this.actors.find((x) => x.id === id);
    if (!a) return;
    a.happy = 1.8;
    this.stage.sound.purr();
    this.hearts.add(a.x, this.top(a) - 8, n);
  }
  /** Something has just been bought. */
  show(id: ThingId): void { const { x, y } = PLACES[id]; this.stage.fx.burst(x, y - (id === 'light' ? 0 : 44), 26); }
  /** Something that was broken has just been switched back on, which takes it a moment. */
  spark(id: NeonId): void { this.before = { ...powerOf(this.save), [id]: false }; this.sparks = this.stage.fx.calm ? 0 : 1.25; const [x, y] = id === 'sign' ? [764, 170] : [836, 330]; this.stage.fx.burst(x, y, 30); }
  /** Somebody new has been given a name. */
  welcome(id: CatId): void { this.comes = null; this.busy = false; const a = this.actors.find((x) => x.id === id)!; a.plan = 'rest'; a.left = 4; this.cheer(id, 5); }

  private top(a: Actor): number { return this.lift(a) - tallCat(a.id, a.pose) * near(a.y); }
  /** Where its feet are, when it is up on something. */
  private lift(a: Actor): number { return a.plan === 'toy' && !a.to ? a.y - PERCH[this.save.cats.things.toy].up : a.plan === 'bed' && !a.to ? a.y - [30, 30, 30, 30, 52, 50][this.save.cats.things.bed] : a.y; }

  down(p: Point): void {
    if (this.busy) return;
    const { sound, fx } = this.stage;
    if (this.save.cats.present && Math.abs(p.x - GIFT.x) < 52 && Math.abs(p.y - (GIFT.y - 30)) < 56) {
      const got = openPresent(this.save)!;
      sound.chime();
      fx.burst(GIFT.x, GIFT.y - 30, 26);
      this.busy = true;
      this.on.present(got, this.save.cats.home[this.save.cats.brought % this.save.cats.home.length].name);
      return;
    }
    const cat = this.actors.filter((a) => Math.abs(p.x - a.x) < 56 * near(a.y) && p.y > this.top(a) - 8 && p.y < this.lift(a) + 14).sort((a, b) => b.y - a.y)[0];
    if (cat && cat.plan !== 'arrive') {
      if (cat.plan !== 'eat') { cat.to = null; if (cat.pose === 'walk') cat.pose = 'sit'; cat.left = Math.max(cat.left, 3); }
      const first = pet(this.save, cat.id);
      this.cheer(cat.id, first ? 4 : 1);
      if (first) this.on.changed();
      return;
    }
    const { x, y } = PLACES.bowl;
    if (Math.abs(p.x - x) < 62 && Math.abs(p.y - (y - 18)) < 48) this.feed();
  }

  cue(): Cue | null {
    if (this.busy) return null;
    if (this.save.cats.present) return { kind: 'tap', at: { x: GIFT.x + 4, y: GIFT.y - 34 } };
    const { fish, money } = mealFor(this.save);
    return this.canFeed && (fish || this.save.money >= money) ? { kind: 'tap', at: { x: PLACES.bowl.x, y: PLACES.bowl.y - 22 } } : null;
  }

  // What they do

  private choose(a: Actor): void {
    const { bed, toy } = PLACES;
    const { things } = this.save.cats;
    const free = (plan: Plan) => !this.actors.some((x) => x !== a && x.plan === plan);
    const r = Math.random();
    if (r < 0.34 && free('bed')) { a.plan = 'bed'; a.to = { x: bed.x, y: bed.y }; a.left = 12 + Math.random() * 8; return; }
    if (r < 0.66 && things.toy && free('toy')) { a.plan = 'toy'; a.to = { x: toy.x + PERCH[things.toy].dx, y: toy.y + 3 }; a.left = 6 + Math.random() * 5; return; }
    const spots = WANDER.filter((w) => this.actors.every((x) => x === a || Math.hypot((x.to ?? x).x - w.x, (x.to ?? x).y - w.y) > 118));
    a.plan = 'rest';
    a.to = spots[Math.floor(Math.random() * spots.length)] ?? null;
    a.left = 5 + Math.random() * 6;
  }
  private settle(a: Actor): void {
    const { toy } = this.save.cats.things;
    const { calm } = this.stage.fx;
    if (a.plan === 'eat') { a.pose = 'eat'; a.flip = SEATS[this.actors.indexOf(a)][2]; }
    else if (a.plan === 'bed') { a.pose = this.save.cats.things.bed === 3 ? 'loaf' : 'sleep'; a.flip = false; }
    else if (a.plan === 'toy') { const { up, dx } = PERCH[toy]; a.pose = up || calm ? 'sit' : 'play'; a.flip = up > 0 && dx > -50; }
    else if (a.plan === 'arrive') { a.pose = 'sit'; this.busy = true; this.stage.sound.mew(this.pitch(a.id)); this.on.joins(a.id); }
    else a.pose = Math.random() < 0.4 ? 'loaf' : 'sit';
  }
  private pitch(id: CatId): number { return { ginger: 1.2, smoke: 0.88, soot: 1.35, mochi: 1.08, bandit: 1.5 }[id]; }

  update(dt: number): void {
    this.sparks = Math.max(0, this.sparks - dt);
    this.hearts.update(dt);
    const { calm } = this.stage.fx;
    const next = newcomer(this.save);
    if (next && !this.comes && !this.busy && this.meal === null && !this.save.cats.present) {
      this.comes = next;
      // Out from behind the stall, to where everybody can see who it is.
      const free = [{ x: 640, y: 632 }, { x: 770, y: 640 }, { x: 520, y: 616 }].find((w) => this.actors.every((a) => Math.hypot((a.to ?? a).x - w.x, (a.to ?? a).y - w.y) > 118)) ?? { x: 640, y: 632 };
      this.actors.push({ id: next, x: 170, y: 622, to: free, plan: 'arrive', pose: 'walk', flip: false, left: 99, happy: 0, seed: 3 });
    }
    for (const a of this.actors) {
      a.happy = Math.max(0, a.happy - dt);
      if (a.to) {
        const dx = a.to.x - a.x, dy = a.to.y - a.y;
        const far = Math.hypot(dx, dy);
        const step = (a.plan === 'eat' ? 260 : 125) * dt;
        if (far <= step || calm) { a.x = a.to.x; a.y = a.to.y; a.to = null; this.settle(a); continue; }
        a.pose = 'walk';
        a.x += (dx / far) * step; a.y += (dy / far) * step;
        if (Math.abs(dx) > 3) a.flip = dx < 0;
        continue;
      }
      if (this.busy || a.plan === 'eat' || a.plan === 'arrive' || (a.left -= dt) > 0) continue;
      this.choose(a);
    }
    if (this.meal === null) return;
    if (this.actors.some((a) => a.plan === 'eat' && a.to)) return;
    const before = Math.floor(this.meal / 0.5);
    this.meal += dt;
    if (Math.floor(this.meal / 0.5) > before && this.meal < EAT) this.stage.sound.munch();
    if (this.meal < EAT) return;
    this.meal = null;
    for (const a of this.actors) if (a.plan === 'eat') { a.plan = 'rest'; a.pose = 'sit'; a.left = 2.5 + a.seed; a.happy = 2; this.hearts.add(a.x, this.top(a), 2); }
    this.stage.sound.purr();
  }

  draw(ctx: Ctx, scale: number): void {
    const { fx } = this.stage;
    const clock = fx.calm ? 0 : this.stage.clock;
    const { things, present } = this.save.cats;
    // It catches a few times before it stays on.
    const s = this.sparks, off = s > 1.1 || (s > 0.8 && s < 0.98) || (s > 0.46 && s < 0.7) || (s > 0.2 && s < 0.26);
    const power = off ? this.before : powerOf(this.save);
    backdrop(ctx, 'alley', scale, power);
    drawAir(ctx, clock, power);
    const { bed, toy, bowl, light } = PLACES;
    drawThing(ctx, 'light', things.light, light.x, light.y, light.scale);
    if (things.light) {
      const warm = ctx.createRadialGradient(light.x, GROUND + 90, 10, light.x, GROUND + 90, 220 + Math.min(4, things.light) * 90);
      warm.addColorStop(0, `rgba(255,${['190,120', '190,120', '190,120', '150,190', '210,130', '140,90'][things.light]},${0.13 + Math.min(4, things.light) * 0.06})`); warm.addColorStop(1, 'rgba(255,170,120,0)');
      ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = warm; ctx.fillRect(0, 0, 1280, 720); ctx.restore();
    }
    const show = (a: Actor, x = a.x, y = this.lift(a), s = near(a.y), shadow = this.lift(a) === a.y) => {
      const t = clock + a.seed;
      const face = a.happy > 0 ? 'happy' : (this.canFeed && !a.to && a.plan === 'rest') || a.plan === 'arrive' ? 'wide' : 'calm';
      drawCat(ctx, a.id, x, y, a.pose, t, { scale: s, flip: a.flip, face, blink: !fx.calm && t % 3.7 < 0.13, shadow, lit: 0.25 + 0.75 * lampAt(x, y), wet: shadow ? 0.2 : 0 });
    };
    const inBed = this.actors.find((a) => a.plan === 'bed' && !a.to);
    const list: { y: number; draw(): void }[] = [
      { y: bed.y, draw: () => drawBed(ctx, things.bed, bed.x, bed.y, bed.scale, inBed && ((x, y, s) => show(inBed, x, y, s, false))) },
      { y: toy.y, draw: () => drawThing(ctx, 'toy', things.toy, toy.x, toy.y, toy.scale) },
      { y: bowl.y, draw: () => { drawThing(ctx, 'bowl', things.bowl, bowl.x, bowl.y, bowl.scale); if (this.meal !== null) drawMeal(ctx, things.bowl, clamp(1 - this.meal / EAT, 0, 1)); } },
      { y: 634, draw: () => drawCare(ctx, 'water', 730, 634, 1.05) },
      { y: 644, draw: () => drawCare(ctx, 'milk', 672, 644, 1.2) },
      ...this.actors.filter((a) => a !== inBed).map((a) => ({ y: a.y, draw: () => show(a) })),
    ];
    if (present) list.push({ y: GIFT.y, draw: () => {
      const hop = fx.calm ? 0 : Math.max(0, Math.sin(clock * 5)) * 5 * (clock % 2.4 < 1.2 ? 1 : 0);
      ellipse(ctx, GIFT.x, GIFT.y + 1, 40, 8, 'rgba(14,8,36,.4)');
      drawPicture(ctx, 'gift', GIFT.x, GIFT.y - 34 - hop, 1.65);
    } });
    list.sort((a, b) => a.y - b.y).forEach((x) => x.draw());
    this.hearts.draw((x, y, s, a) => drawHeart(ctx, x, y, s, a));
  }
}
