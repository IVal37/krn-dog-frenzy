import '@fontsource/black-han-sans/400.css';
import '@fontsource/ibm-plex-sans-kr/latin-500.css';
import '@fontsource/ibm-plex-sans-kr/latin-700.css';
import './style.css';
import type { App, DropArea, Station, StationId } from './app';
import { Sound } from './audio';
import { canFry, hasFillings, isEmpty } from './logic/dog';
import { loadSave, newSave, writeSave } from './logic/save';
import type { Save } from './logic/save';
import { STEP_IDS, STEPS, YOUR_TURN } from './data/lessons';
import type { StepId } from './data/lessons';
import { BALANCE } from './data/balance';
import { closeDay, Shift } from './logic/shift';
import type { Order } from './logic/shift';
import { Tutorial } from './logic/tutorial';
import type { Act, Lesson } from './logic/tutorial';
import { H, W } from './render/draw';
import type { Point, Rect } from './render/draw';
import { drawDog } from './render/dog';
import { Effects } from './render/effects';
import { Flight, TrashCan } from './render/drops';
import type { Carrier, Landing } from './render/drops';
import { drawCue } from './render/pointers';
import type { Cue } from './render/pointers';
import { clearPictures } from './render/icons';
import { festivalOver } from './render/festival';
import { backdrop, clearBackdrops, dress } from './render/scene';
import { FinishStation } from './stations/finish';
import { FryStation } from './stations/fry';
import { OrderStation } from './stations/order';
import { PrepStation } from './stations/prep';
import { SPOT } from './stations/common';
import { newDog, startLayer } from './logic/dog';
import { Coach } from './ui/coach';
import type { Bubble } from './ui/coach';
import { helpScreen } from './ui/help';
import { homeOf, Hud } from './ui/hud';
import type { Slip } from './ui/hud';
import { HAND_MODES, pauseScreen, summaryScreen, titleScreen } from './ui/screens';
import type { HandMode } from './ui/screens';
import { gameBar, introScreen, prizeScreen } from './ui/minigames';
import { shopScreen } from './ui/shop';
import { payOut, tonightsGame } from './logic/minigames';
import { catchLevel } from './logic/minigames/catch';
import { CATCH_NEWS } from './data/minigames';
import { startGame } from './minigames';
import type { Minigame } from './minigames';

const STATION_NAMES: Record<StationId, string> = { order: 'Order', prep: 'Prep', fry: 'Fry', finish: 'Finish' };
const MUTE_KEY = 'krn-dog-frenzy-muted';
const MUSIC_KEY = 'krn-dog-frenzy-music';
const HAND_KEY = 'krn-dog-frenzy-hand';
/** Development only: ?rank=10 starts there without touching the real save, ?speed=4 runs faster. */
const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : new URLSearchParams();

class Game implements App {
  shift!: Shift;
  active: Order | null = null;
  clock = 0;
  readonly sound = new Sound();
  readonly fx = new Effects();
  readonly trash = new TrashCan();
  private flight: Flight | null = null;
  private save: Save;
  private station: StationId = 'order';
  private stations: Record<StationId, Station>;
  private fry: FryStation;
  private hud: Hud;
  private playing = false;
  /** The minigame being played. The stall is closed while there is one. */
  private mini: Minigame | null = null;
  private paused = false;
  private endIn = 0;
  readonly receipts: Order[] = [];
  /** The verdict on screen, and when it came up. */
  private review: { o: Order; at: number } | null = null;
  /** Runs only while the first customer is being served. */
  private tutor: Tutorial | null = null;
  private lesson: Lesson | null = null;
  /** The send-off after the tutorial. */
  private yourTurn = false;
  private pen: { o: Order; t: number; lines: number } | null = null;
  private coach: Coach;
  private handFade = 0;
  /** What Esc does on the paused screen that is showing. */
  private back: () => void = () => {};
  private help: { draw(t: number): void } | null = null;
  /** Opens or closes the shop's own help, while the shop is showing. */
  private shopHelp: ((open?: boolean) => void) | null = null;
  private canvas = document.querySelector<HTMLCanvasElement>('#view')!;
  private ctx = this.canvas.getContext('2d')!;
  private cueCanvas = document.querySelector<HTMLCanvasElement>('#cue')!;
  private cueCtx = this.cueCanvas.getContext('2d')!;
  private stage = document.querySelector<HTMLElement>('#stage')!;
  private ui = document.querySelector<HTMLElement>('#ui')!;
  private screen: HTMLElement | null = null;
  private fit = 1;
  private scale = 1;
  private last = 0;
  private pointer: number | null = null;
  private hand: HandMode = 'tutorial';
  private demo = this.demoDog();

  constructor() {
    this.save = this.loadOrNew();
    this.fry = new FryStation(this);
    this.stations = { order: new OrderStation(this), prep: new PrepStation(this), fry: this.fry, finish: new FinishStation(this) };
    this.hud = new Hud({
      go: (s) => this.visit(s),
      select: (o) => { if (!this.busy()) { this.letGo(); this.select(o); this.sound.ticket(); } },
      pause: () => this.pause(),
      help: () => this.openHelp(),
      mute: () => this.mute(),
    });
    this.coach = new Coach({ next: () => this.nextLesson(), skip: () => this.skipTutorial() });
    try {
      this.sound.muted = localStorage.getItem(MUTE_KEY) === '1';
      this.sound.musicOn = localStorage.getItem(MUSIC_KEY) !== '0';
      this.hand = HAND_MODES.find(([id]) => id === localStorage.getItem(HAND_KEY))?.[0] ?? 'tutorial';
    } catch { /* storage blocked */ }
    this.hud.setMuted(this.sound.muted);
    this.listen();
    this.resize();
    this.title();
    void document.fonts.ready.then(clearBackdrops);
    void Promise.all([
      document.fonts.load('400 40px "Black Han Sans"', 'KRN 핫도그야시장'),
      document.fonts.load('700 18px "IBM Plex Sans KR"'),
    ]).then(() => { clearBackdrops(); clearPictures(); }, () => {});
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }

  private loadOrNew(): Save {
    const rank = Number(dev.get('rank'));
    if (rank) {
      const base = { ...newSave(), rank, money: Number(dev.get('money')) || 0, day: Number(dev.get('day')) || rank };
      return base;
    }
    return this.stored() ?? newSave();
  }
  private stored(): Save | null {
    try { return loadSave(localStorage); } catch { return null; }
  }
  private persist(): boolean {
    if (dev.get('rank')) return true;
    try { return writeSave(localStorage, this.save); } catch { return false; }
  }

  // Screens

  private show(screen: HTMLElement | null, hud = false): void {
    this.screen = screen;
    this.help = this.shopHelp = null;
    this.ui.replaceChildren(...(hud ? [this.hud.el, this.coach.el] : []), ...(screen ? [screen] : []));
    screen?.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true });
  }

  private title(): void {
    this.playing = false;
    this.quiet();
    const saved = dev.get('rank') ? this.save : this.stored();
    if (saved) dress(saved.wearing, saved.charms);
    this.show(titleScreen(saved, {
      fresh: () => { this.save = newSave(); this.persist(); this.startDay(); },
      resume: () => { if (saved) this.save = saved; this.shop(); },
    }));
  }

  private dress(): void { dress(this.save.wearing, this.save.charms); }

  /** Tonight's minigame, if there is one, on the way from the results to the shop. */
  private evening(): void {
    const game = tonightsGame(this.save);
    if (!game) { this.shop(); return; }
    this.dress();
    const level = catchLevel(this.save);
    const news = game.id === 'catch' ? { level, text: CATCH_NEWS[level - 1] } : null;
    this.show(introScreen(game, news, { play: () => this.playMinigame(), skip: () => this.shop() }));
  }

  private playMinigame(): void {
    const game = tonightsGame(this.save);
    if (!game) return;
    this.mini = startGame(game.id, { sound: this.sound, fx: this.fx }, this.save);
    // Used up as it starts, so reloading the page can't try again.
    this.save.played = this.save.day;
    this.persist();
    this.fx.clear();
    this.endIn = 0;
    this.paused = false;
    this.show(this.miniBar());
  }
  private miniBar(): HTMLElement {
    return gameBar(this.sound.muted, { pause: () => this.pause(), mute: () => { this.mute(); this.show(this.miniBar()); } });
  }
  private endMinigame(): void {
    const won = this.mini!.winnings;
    this.mini!.finish?.();
    this.letGo();
    this.mini = null;
    const ranks = payOut(this.save, won);
    this.persist();
    this.dress();
    if (ranks.length || won.plush) this.sound.fanfare(); else this.sound.cash();
    this.show(prizeScreen(won, ranks, this.save, () => this.shop()));
  }

  private shop(): void {
    this.dress();
    const game = tonightsGame(this.save);
    const shop = shopScreen(this.save, {
      bought: () => { this.sound.cash(); this.persist(); this.dress(); },
      denied: () => this.sound.no(),
      changed: () => { this.sound.pop(); this.persist(); this.dress(); },
      open: () => this.startDay(),
      toured: () => { this.save.toured = true; this.persist(); },
      play: game && { picture: game.id, name: game.name, start: () => this.evening() },
    });
    this.show(shop.el);
    this.shopHelp = shop.guide;
    if (this.save.day === 2 && !this.save.toured) shop.tour();
  }

  private startDay(): void {
    this.dress();
    this.shift = new Shift(this.save);
    this.shift.onArrive = (o) => {
      if (this.has('chime')) this.sound.chime();
      if (o.guided) { this.tutor = new Tutorial(o, this.shift.greenFrom(o)); this.shift.hold = true; }
    };
    this.shift.onGreen = (o) => { if (this.has('bell')) { this.sound.beep(); this.fry.ding(o); } };
    this.shift.onEaten = (o) => this.eaten(o);
    this.active = null;
    this.receipts.length = 0;
    this.review = null;
    this.tutor = this.lesson = null;
    this.yourTurn = false;
    this.pen = null;
    this.endIn = 0;
    this.playing = true;
    this.paused = false;
    this.fx.clear();
    this.hud.reset();
    this.go('order');
    this.show(null, true);
  }

  private endDay(): void {
    this.letGo();
    this.playing = false;
    this.quiet();
    const report = closeDay(this.shift);
    const saved = this.persist();
    if (report.ranks.length) this.sound.fanfare(); else this.sound.cash();
    this.show(summaryScreen(report, this.save, saved, this.fx.calm, () => this.evening()), false);
  }

  private pause(): void {
    if (!this.live) return;
    this.letGo();
    this.paused = true;
    this.quiet();
    this.pauseMenu();
  }
  private resume(): void {
    this.paused = false;
    if (this.mini) this.show(this.miniBar()); else this.show(null, true);
  }
  private pauseMenu(): void {
    this.back = () => this.resume();
    const hand = (mode: HandMode) => {
      this.hand = mode;
      try { localStorage.setItem(HAND_KEY, mode); } catch { /* storage blocked */ }
    };
    const music = (on: boolean) => {
      this.sound.setMusic(on);
      try { localStorage.setItem(MUSIC_KEY, on ? '1' : '0'); } catch { /* storage blocked */ }
    };
    const now = { hand: this.hand, music: this.sound.musicOn };
    if (this.mini) {
      this.show(pauseScreen(now, { hand, music, resume: this.back, quit: () => { this.mini = null; this.paused = false; this.shop(); } }));
      return;
    }
    this.show(pauseScreen(now, { hand, music, resume: this.back, help: () => this.openHelp(), quit: () => this.title() }), true);
  }

  /** Stops every clock. Closing it returns to the stall, or to the pause menu if that was open. */
  private openHelp(): void {
    if (!this.playing || this.help) return;
    this.letGo();
    this.back = this.paused ? () => this.pauseMenu() : () => this.resume();
    this.paused = true;
    this.quiet();
    const help = helpScreen(this.station, this.fx.calm, this.back);
    this.show(help.el, true);
    this.help = help;
  }

  private mute(): void {
    this.sound.setMuted(!this.sound.muted);
    this.hud.setMuted(this.sound.muted);
    try { localStorage.setItem(MUTE_KEY, this.sound.muted ? '1' : '0'); } catch { /* storage blocked */ }
  }

  private quiet(): void {
    this.sound.setLoop('sizzle', 0);
    this.sound.setLoop('pour', 0);
    this.sound.setLoop('sauce', 0);
  }

  // What stations use

  has(upgrade: string): boolean { return this.save.upgrades.includes(upgrade); }
  toast(message: string): void { this.hud.toast(message); }
  select(o: Order | null): void { this.active = o; }

  get writing(): { o: Order; lines: number } | null { return this.pen; }
  get teaching(): StepId | null { return this.lesson && !this.lesson.go ? this.lesson.step : null; }
  get locked(): boolean { return !!this.lesson && !['send', 'plate', 'serve'].includes(this.lesson.step); }

  tell(o: Order): void {
    this.active = o;
    this.pen = { o, t: 0, lines: 1 };
    this.sound.pop();
  }

  finishWriting(): void {
    if (!this.pen) return;
    this.pen = null;
    this.sound.ticket();
  }

  private write(dt: number): void {
    const { pen } = this;
    if (!pen) return;
    pen.t += dt;
    const count = 5 + pen.o.ticket.finish.length;
    const lines = Math.min(count, 1 + Math.floor((pen.t / BALANCE.writeSeconds) * count));
    if (lines > pen.lines) this.sound.scribble();
    pen.lines = lines;
    if (pen.t >= BALANCE.writeSeconds + 0.15) this.finishWriting();
  }

  get flying(): Order | null { return this.flight?.o ?? null; }

  fly(o: Order, on: Carrier, from: Landing): void { if (!this.fx.calm) this.flight = new Flight(o, on, from); }

  drop(o: Order, area: DropArea): void {
    if (area === 'trash') {
      const { dog } = o;
      if (isEmpty(dog) || !this.shift.bin(o)) return;
      this.trash.toss(dog);
      this.toast(`Order #${o.id} starts again`);
      this.go('prep');
    } else if (o.stage === 'prep') {
      if (!this.guard({ do: 'send' })) return;
      if (!canFry(o.dog)) {
        this.toast(hasFillings(o.dog) ? 'It needs batter before it can fry' : 'Fill the skewer first');
        this.sound.no();
      } else if (this.shift.sendToFry(o)) { this.sound.pop(); this.go('fry'); this.fly(o, 'tray', SPOT); }
    } else if (this.guard({ do: 'plate' }) && this.shift.plate(o)) { this.sound.pop(); this.go('order'); this.fly(o, 'plate', SPOT); }
  }

  private touchDown(o: Order): void {
    const to = this.stations[this.station].landing?.(o);
    if (!to) return;
    this.sound.clink();
    this.fx.burst(to.at.x, to.at.y, 9);
  }

  /** True, with a message, while a customer is still saying their order. Nothing else can be done until they finish. */
  private busy(): boolean {
    if (!this.pen) return false;
    this.toast(`${this.pen.o.who.name} is still ordering`);
    return true;
  }

  /** The player asking to change station. */
  private visit(station: StationId): void {
    if (station !== this.station && !this.busy()) this.go(station);
  }

  go(station: StationId): void {
    this.letGo();
    this.flight = null;
    this.finishWriting();
    if (station !== this.station && !this.tutor) this.closeReview();
    this.station = station;
    // Bring up a ticket that can be worked on here, unless one already is.
    if (station !== 'order' && (!this.active || homeOf(this.active) !== station || this.active.stage === 'served')) {
      const here = this.shift.tickets.find((o) => homeOf(o) === station);
      if (here) this.active = here;
    }
    this.sound.setLoop('pour', 0);
    this.sound.setLoop('sauce', 0);
    this.fx.clear();
    this.stations[station].enter?.();
  }

  serve(o: Order): void {
    if (!this.shift.serve(o)) return;
    this.sound.pop();
    this.active = this.shift.tickets[0] ?? null;
  }

  /** The dog is finished: hear the verdict if you are there, or find it on the counter later. */
  private eaten(o: Order): void {
    // One that has only just come up is left to be read, so this one waits its turn on the counter.
    const reading = this.review && this.hud.part('card') && this.clock - this.review.at < 2.5;
    if ((this.station !== 'order' || reading) && !this.tutor) {
      this.receipts.push(o);
      this.sound.ticket();
      return;
    }
    const { total } = o.result!;
    if (total >= 80) { this.sound.cash(); this.fx.burst(W * 0.4, 330); }
    else if (total < 50) this.sound.sad();
    else this.sound.pop();
    this.showReview(o);
  }

  /** Picks a receipt up off the counter. It opens out into the verdict and is gone once that closes. */
  read(o: Order, from: Point, tilt: number): void {
    const i = this.receipts.indexOf(o);
    if (i < 0) return;
    this.receipts.splice(i, 1);
    this.sound.ticket();
    this.showReview(o, { at: from, tilt });
  }

  private showReview(o: Order, slip?: Slip): void {
    this.closeReview();
    this.hud.showResult(o, o.result!, { stay: !!this.tutor, slip });
    this.review = { o, at: this.clock };
  }

  private closeReview(): void {
    this.review = null;
    this.hud.closeResult();
  }

  // Tutorial

  private get tool(): string | null { return this.stations[this.station].tool ?? null; }

  guard(act: Act): boolean {
    const why = this.tutor?.refuse(act, this.station, this.tool);
    if (!why) return true;
    this.toast(why);
    this.sound.no();
    return false;
  }

  private nextLesson(): void {
    this.sound.tap();
    if (this.lesson) this.tutor?.next(this.lesson.step); else this.yourTurn = false;
  }

  private skipTutorial(): void {
    if (!this.tutor) return;
    this.shift.unguide(this.tutor.order);
    this.endTutorial();
    this.toast('Tutorial off. Press ? for help any time');
  }

  private endTutorial(): void {
    this.tutor = this.lesson = null;
    this.shift.hold = false;
    this.hud.closeResult();
  }

  /** Works out the current step and shows its bubble. */
  private teach(): void {
    const { tutor, lesson: before } = this;
    if (!tutor) {
      if (this.yourTurn && this.shift.orders[1] && this.shift.orders[1].stage !== 'queue') this.yourTurn = false;
      this.coach.update(this.yourTurn ? { key: 'yourTurn', ...YOUR_TURN, next: 'Got it' } : null, this.station);
      return;
    }
    // Let the customer finish talking, or eating, before going on.
    if (this.pen || (tutor.order.stage === 'served' && !tutor.order.eaten)) { this.lesson = null; this.coach.update(null, this.station); return; }
    const now = this.lesson = tutor.lesson(this.station, this.tool);
    if (tutor.done || (now.step === 'score' && !this.hud.part('card'))) {
      this.endTutorial();
      this.yourTurn = true;
      return;
    }
    if (before && now.n > before.n && ['swirl', 'roll', 'drizzle', 'cook1', 'cook2'].includes(before.step)) {
      this.sound.bell();
      const { batter, coating, finish } = tutor.order.ticket;
      const id = { swirl: batter, roll: coating, drizzle: finish[0] }[before.step as string];
      if (id && tutor.evenness(id) < 80) this.toast('Plenty on now, but uneven. Even layers score higher');
    }
    const progress = `Step ${now.n} of ${STEP_IDS.length}`;
    const bubble: Bubble = now.go
      ? { key: `go-${now.go}`, title: `Next stop: ${STATION_NAMES[now.go]}`, text: `Tap the glowing ${STATION_NAMES[now.go]} tab at the bottom.`, progress }
      : { key: now.step, ...STEPS[now.step], next: now.step === 'ticket' ? 'Next' : now.step === 'score' ? 'Got it' : undefined, progress };
    this.coach.update(bubble, this.station);
  }

  /** Where an HTML part of the frame sits on the stage. */
  private rectOf(el: HTMLElement | null): Rect | null {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = this.stage.getBoundingClientRect();
    return { x: (r.left - s.left) / this.fit, y: (r.top - s.top) / this.fit, w: r.width / this.fit, h: r.height / this.fit };
  }

  private cue(): Cue | null {
    const { tutor, lesson } = this;
    if (!tutor) return this.stations[this.station].prompt?.() ?? null;
    if (!lesson) return null;
    const part = (name: Parameters<Hud['part']>[0]): Cue | null => {
      const r = this.rectOf(this.hud.part(name));
      return r && { kind: 'look', rings: [r] };
    };
    if (lesson.go) {
      const tab = this.rectOf(this.hud.part(lesson.go))!;
      return { kind: 'tap', at: { x: tab.x + tab.w / 2, y: tab.y + 8 }, rings: [tab] };
    }
    if (lesson.step === 'ticket') return part('ticket');
    if (lesson.step === 'score') return part('card');
    return this.stations[this.station].cue(lesson.step, tutor.order);
  }

  private drawCues(dt: number): void {
    const { cueCtx: ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cueCanvas.width, this.cueCanvas.height);
    const cue = !this.live ? null : this.mini ? this.mini.cue() : this.cue();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.playing) {
      const to = this.flight && this.stations[this.station].landing?.(this.flight.o);
      if (to) this.flight!.draw(ctx, to);
      this.stations[this.station].drawHeld?.(ctx);
    }
    if (!cue) { this.handFade = 0; return; }
    // Get the hand out of the way while the player is doing it themselves.
    this.handFade = this.pointer !== null ? -0.6 : Math.min(1, this.handFade + dt * 3);
    const on = this.hand === 'always' || (this.hand === 'tutorial' && !!this.tutor);
    drawCue(ctx, cue, this.clock, { calm: this.fx.calm, hand: on ? Math.max(0, this.handFade) : 0 });
  }

  /** On the first two days, says what is worth doing next. Day 2 also lights up the tab for it. */
  private guide(): { text: string | null; to: StationId | null } {
    if (this.save.day > 2 || this.tutor) return { text: null, to: null };
    const { shift, active: a } = this;
    if (this.station === 'prep' && a?.stage === 'prep') {
      const { dog, ticket } = a;
      if (!hasFillings(dog)) return { text: 'Drag fillings onto the skewer to match the ticket: left filling and right filling.', to: null };
      if (!dog.batter) return { text: 'Tap the batter, then hold and swirl on the dog.', to: null };
      if (ticket.coating !== 'plain' && !dog.coating) return { text: 'Batter on evenly? Tap the coating on the ticket and roll it on.', to: null };
      if (canFry(dog)) return { text: 'Looks good? Drag the dog by its stick to the tray under the ticket.', to: null };
    }
    if (this.station === 'finish' && a?.stage === 'finish') return { text: 'Follow the numbered steps on the ticket, then drag the dog to the plate.', to: null };
    const order: [StationId, boolean, string][] = [
      ['fry', shift.at('frying').some((o) => o.dog.cook[o.dog.side] > BALANCE.fry.target[o.ticket.fry] - 8), 'Check the fryer, something is nearly done.'],
      ['order', shift.at('ready').length > 0, 'A dog is ready. Serve it at the Order station.'],
      ['order', shift.at('queue').length > 0, 'Someone is waiting at the Order station.'],
      ['finish', shift.at('finish').length > 0, 'A fried dog is waiting at Finish.'],
      ['fry', shift.at('rack').length > 0, 'A dog is ready to go in the oil.'],
      ['prep', shift.at('prep').length > 0, 'Head to Prep to build the next order.'],
    ];
    const next = order.find(([, on]) => on);
    if (!next) return { text: null, to: null };
    return next[0] === this.station ? { text: null, to: null } : { text: next[2], to: next[0] };
  }

  // Input

  /** Whether a game is running, either the stall or a minigame. */
  private get live(): boolean { return (this.playing || !!this.mini) && !this.paused; }
  /** What the pointer plays on. */
  private get board(): { down(p: Point): void; move(p: Point, t: number): void; up(p: Point): void } { return this.mini ?? this.stations[this.station]; }

  /** Ends a drag without dropping anything, for when the game takes over mid-drag. */
  private letGo(): void {
    if (this.pointer === null) return;
    this.pointer = null;
    const nowhere = { x: -999, y: -999 };
    if (this.mini) { this.mini.cancel(); return; }
    this.stations[this.station].move(nowhere);
    this.stations[this.station].up(nowhere);
  }

  private listen(): void {
    const at = (e: PointerEvent): Point => {
      const r = this.stage.getBoundingClientRect();
      return { x: (e.clientX - r.left) / this.fit, y: (e.clientY - r.top) / this.fit };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.live || this.pointer !== null || e.button !== 0) return;
      this.pointer = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
      const p = at(e);
      this.flight = null;
      this.board.move(p, e.timeStamp / 1000);
      this.board.down(p);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.live || (this.pointer !== null && this.pointer !== e.pointerId)) return;
      for (const step of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.board.move(at(step), step.timeStamp / 1000);
    });
    const end = (e: PointerEvent) => {
      if (this.pointer !== e.pointerId) return;
      this.pointer = null;
      if (this.live) this.board.up(at(e));
    };
    // Otherwise the browser reads a drag as a scroll and ignores a button tapped straight after it.
    this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', (e) => { if (this.pointer === e.pointerId) this.letGo(); });
    addEventListener('pointerdown', () => this.sound.unlock());
    addEventListener('keydown', (e) => {
      this.sound.unlock();
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const key = e.key.toLowerCase();
      if (key === 'm') { this.mute(); if (this.mini && !this.paused) this.show(this.miniBar()); }
      if (key === '?' || key === 'h') this.shopHelp?.();
      if (key === 'escape') this.shopHelp?.(false);
      if (!this.playing && !this.mini) return;
      if (key === 'p' || key === 'escape') {
        if (this.paused) this.back(); else this.pause();
      }
      if (this.mini) return;
      if (key === '?' || key === 'h') { if (this.help) this.back(); else this.openHelp(); }
      const i = ['1', '2', '3', '4'].indexOf(key);
      if (i >= 0 && !this.paused) this.visit((['order', 'prep', 'fry', 'finish'] as const)[i]);
    });
    addEventListener('resize', () => this.resize());
    document.addEventListener('visibilitychange', () => { this.sound.sleep(document.hidden); if (document.hidden) this.pause(); });
  }

  private resize(): void {
    this.fit = Math.min(innerWidth / W, innerHeight / H);
    this.stage.style.transform = `scale(${this.fit}) translate(-50%, -50%)`;
    this.scale = Math.min(2.5, Math.max(0.5, this.fit * devicePixelRatio));
    for (const c of [this.canvas, this.cueCanvas]) {
      c.width = Math.round(W * this.scale);
      c.height = Math.round(H * this.scale);
    }
  }

  // Loop

  private frame(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    if (!this.paused) this.clock += dt;
    if (this.playing && !this.paused) {
      const speed = Number(dev.get('speed')) || 1;
      this.shift.update(dt * speed);
      this.stations[this.station].update(dt * speed);
      const cooking = this.shift.at('frying').length;
      this.sound.setLoop('sizzle', cooking ? (this.station === 'fry' ? 0.14 : 0.035) + cooking * 0.01 : 0);
      this.fx.update(dt);
      if (this.trash.update(dt)) this.sound.bang();
      if (this.flight?.update(dt)) this.touchDown(this.flight.o);
      if (this.flight?.done) this.flight = null;
      this.write(dt * speed);
      this.teach();
      const guide = this.guide();
      const hint = this.tutor ? null : this.stations[this.station].hint();
      const glow = this.lesson ? this.lesson.go : this.save.day === 2 ? guide.to : null;
      this.hud.update(this.shift, { active: this.active, station: this.station, hint: hint ?? guide.text, nudge: glow, writing: this.pen, alarm: this.has('bell') && this.shift.due });
      if (this.shift.done) {
        this.endIn += dt;
        // Longer when there are still receipts to look at.
        if (this.endIn > (this.receipts.length ? 7 : 3.2)) this.endDay();
      }
    }
    if (this.mini && !this.paused) {
      this.mini.update(dt);
      this.fx.update(dt);
      if (this.mini.done) {
        this.endIn += dt;
        if (this.endIn > 1.3) this.endMinigame();
      }
    }
    this.draw();
    this.drawCues(dt);
    this.help?.draw(now / 1000);
    requestAnimationFrame((t) => this.frame(t));
  }

  private draw(): void {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.playing) {
      this.stations[this.station].draw(ctx, this.scale);
      festivalOver(ctx, this.shift.festival, this.fx.calm ? 0 : this.clock, this.station === 'order');
      this.fx.draw(ctx);
    } else {
      backdrop(ctx, 'street', this.scale);
      if (this.mini) {
        this.mini.draw(ctx, this.fx.calm ? 0 : this.clock);
        this.fx.draw(ctx);
      }
      if (this.screen?.classList.contains('title')) {
        ctx.save();
        ctx.translate(930, 400);
        ctx.rotate(1.25);
        drawDog(ctx, this.demo, 0, 0, 1.35, 0);
        ctx.restore();
      }
    }
  }

  private demoDog() {
    const dog = newDog();
    dog.top = 'mozzarella';
    dog.bottom = 'sausage';
    for (const id of ['classic', 'potato', 'ketchup', 'mustard', 'green_onion']) startLayer(dog, id)!.fill(1);
    dog.cook = [BALANCE.fry.target.golden, BALANCE.fry.target.golden];
    for (const [id, off] of [['ketchup', 0], ['mustard', 2.2]] as const) {
      const pts: number[] = [];
      for (let i = 0; i <= 160; i++) pts.push(-170 + i * 2.1, Math.sin(i * 0.3 + off) * 27);
      dog.drizzles.push({ item: id, pts });
    }
    return dog;
  }
}

const game = new Game();
if (import.meta.env.DEV) (window as unknown as { krn: Game }).krn = game;
