import { MIRROR } from './data/closet';
import { newMe } from './logic/me';
import type { Me } from './logic/me';
import { myLook, setMe } from './render/me';
import { creatorScreen } from './ui/creator';
import '@fontsource/black-han-sans/400.css';
import '@fontsource/ibm-plex-sans-kr/latin-500.css';
import '@fontsource/ibm-plex-sans-kr/latin-700.css';
import './style.css';
import type { App, DropArea, Sign, Station, StationId } from './app';
import { Sound } from './audio';
import { Bench, isBoard } from './logic/bench';
import { marksFor } from './logic/checks';
import { canFry, hasFillings, isEmpty, rowsFor } from './logic/dog';
import { mean } from './logic/grid';
import { loadBests, recordBest } from './logic/best';
import type { Bests } from './logic/best';
import { Run } from './logic/run';
import { loadSave, newSave, writeSave } from './logic/save';
import type { Save } from './logic/save';
import type { Marks } from './logic/checks';
import { drinkLines, servesDrinks } from './data/drinks';
import { guest, GUESTS } from './data/guests';
import { FESTIVALS } from './data/festivals';
import { TWISTS } from './data/nights';
import { NEWS, STEP_IDS, STEPS, YOUR_TURN } from './data/lessons';
import type { NewsId, NewsSpot, StepId } from './data/lessons';
import { knowsDrinks, newsFor, seenAs } from './logic/news';
import { BALANCE } from './data/balance';
import { item } from './data/ingredients';
import type { ModeId } from './data/modes';
import { stampAll } from './logic/book';
import { begun as inCup, cap } from './logic/drinks';
import type { Drink } from './logic/drinks';
import { unlockedCustomers } from './logic/progress';
import { linesOn } from './logic/tickets';
import { closeDay, isLead, leadOf, orderOf, planDay, Shift, toMake, verdictOf } from './logic/shift';
import type { DayReport, Order } from './logic/shift';
import { hasBandit, hasSong, playsTonight, settle, singer, Tale, talesBefore, talesOn } from './logic/tale';
import { Tutorial } from './logic/tutorial';
import type { Act, Lesson } from './logic/tutorial';
import { H, W } from './render/draw';
import type { Point, Rect } from './render/draw';
import { drawDog } from './render/dog';
import { Effects } from './render/effects';
import { drawTray, Flight } from './render/drops';
import { TrashBin } from './render/trash';
import type { Carrier, Landing } from './render/drops';
import { Handoff, handoffArt } from './render/handoff';
import { drawCue } from './render/pointers';
import type { Cue } from './render/pointers';
import { clearPictures } from './render/icons';
import type { PictureId } from './render/icons';
import { backdrop, clearBackdrops, dress, paintRoom, roomNow } from './render/scene';
import type { Room } from './render/room';
import { streetAir } from './render/room';
import { fixTo, roomOf, stageOf } from './logic/fixup';
import { LAST, STAGES } from './data/fixup';
import type { Stage } from './data/fixup';
import { idly, warm } from './render/warm';
import { drinksArt, DrinksStation, SERVED } from './stations/drinks';
import { FryStation } from './stations/fry';
import { OrderStation } from './stations/order';
import { NIGHTS } from './data/calendar';
import type { KeepsakeId, StoryId } from './data/stories';
import { ON_BOARD, TableStation } from './stations/build';
import { binArt, rackTray, SPOT } from './stations/common';
import { newDog, startLayer } from './logic/dog';
import { Coach } from './ui/coach';
import type { Bubble } from './ui/coach';
import { helpScreen } from './ui/help';
import { drawMoving } from './ui/motion';
import { homeOf, Hud } from './ui/hud';
import type { Slip } from './ui/hud';
import { helloScreen, HAND_MODES, paperScreen, pauseScreen, endingScreen, summaryScreen, titleScreen } from './ui/screens';
import type { HandMode } from './ui/screens';
import { cutsceneScreen } from './cutscene/screen';
import { customer } from './data/customers';
import { CUTSCENES, mendedScene, tapeScene } from './data/cutscenes';
import type { Cutscene, CutsceneId, RoomId } from './data/cutscenes';
import { voiceOf } from './render/customer';
import { cornerScreen, foundScreen, joinsCard, presentCard } from './ui/alley';
import { bookScreen } from './ui/book';
import { h } from './ui/h';
import { endLine, modeScreen, overScreen } from './ui/modes';
import { shopScreen } from './ui/shop';
import { lightTour } from './ui/shoptour';
import { Corner } from './alley/corner';
import { Found } from './alley/found';
import type { Scene } from './alley/scene';
import { NEONS } from './data/cats';
import { adopt, catsBefore, improve, mend, neonDue, powerOf, strayDue, treat } from './logic/cats';
import type { Song } from './music';
import { isTrack, TAPES, TRACKS } from './data/tracks';
import type { TrackId } from './data/tracks';


const STATION_NAMES: Record<StationId, string> = { order: 'Order', prep: 'Build', fry: 'Fry', finish: 'Finish', drinks: 'Drinks' };
const MUTE_KEY = 'krn-dog-frenzy-muted';
const MUSIC_KEY = 'krn-dog-frenzy-music';
const HAND_KEY = 'krn-dog-frenzy-hand';
/** Development only: ?rank=10 starts there without touching the real save, ?speed=4 runs faster, ?people=4 is a short night of about that many, ?alley=5 goes to the cats on the evening after day 5 (with &neon=all, sign, street or none), and ?tales=bribe:burnt picks how stories ended. */
const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : new URLSearchParams();
/** Playing somewhere made up, so nothing is saved. */
const pretend = dev.has('rank') || dev.has('alley');

class Game implements App {
  shift!: Shift;
  active: Order | null = null;
  /** Which dogs are on the boards at Build and Finish. */
  bench!: Bench;
  clock = 0;
  /** When the player was last told no. */
  private refused = -9;
  readonly sound = new Sound();
  readonly fx = new Effects();
  readonly trash = new TrashBin();
  private flight: Flight | null = null;
  /** A finished order on its way to its customer. */
  private handoff: Handoff | null = null;
  private save: Save;
  private bests: Bests = { time: 0, arcade: 0 };
  private station: StationId = 'order';
  private stations: Record<StationId, Station>;
  private counter: OrderStation;
  private fry: FryStation;
  private finish: TableStation;
  private drinks: DrinksStation;
  private hud: Hud;
  private playing = false;
  /** The alley, on the evening between two days. The stall is closed while there is one. */
  private scene: Scene | null = null;
  private paused = false;
  private endIn = 0;
  /** The last second of a run that ticked, and who has been warned about. */
  private ticked = 0;
  private warned = new Set<Order>();
  readonly receipts: Order[] = [];
  /** The verdict on screen, and when it came up. */
  private review: { o: Order; at: number } | null = null;
  /** Runs only while the first customer is being served. */
  private tutor: Tutorial | null = null;
  private lesson: Lesson | null = null;
  /** The send-off after the tutorial. */
  private yourTurn = false;
  /** What the next lesson is about, and seconds until it is shown, so that the screen can catch up first. */
  private news = { of: '', in: 0 };
  /** Seconds that an order has been complete for. */
  private sendIn = 0;
  /** A new closer who has yet to say hello. */
  private greet: { o: Order; in: number } | null = null;
  /** Steps with time running that the player has said they have read. Until then everything stands still. */
  private readSteps = new Set<StepId>();
  private pen: { o: Order; t: number; lines: number } | null = null;
  private coach: Coach;
  private handFade = 0;
  /** What Esc does on the paused screen that is showing. */
  private back: () => void = () => {};
  private helping = false;
  /** The order whose drink has just got its lid, and seconds until the player goes on to the next thing. */
  private capped: { o: Order; in: number } | null = null;
  /** Seconds until tonight's twist or festival is introduced, the first time it comes round. */
  private nightIn: number | null = null;
  /** Opens or closes the shop's own help, while the shop is showing. */
  private shopHelp: ((open?: boolean) => void) | null = null;
  private shopBook: ((open?: boolean) => void) | null = null;
  /** Brings the panel beside the alley up to date, while it is showing. */
  private refresh: (() => void) | null = null;
  /** The stamp book is open over the stall. */
  private reading = false;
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
  private hand: HandMode = 'always';
  private demo = this.demoDog();

  constructor() {
    this.save = this.loadOrNew();
    this.fry = new FryStation(this);
    this.finish = new TableStation(this, 'finish');
    this.drinks = new DrinksStation(this);
    this.stations = { order: (this.counter = new OrderStation(this)), prep: new TableStation(this, 'prep'), fry: this.fry, finish: this.finish, drinks: this.drinks };
    this.hud = new Hud({
      go: (s) => this.visit(s),
      select: (o) => this.pickTicket(o),
      send: () => this.send(),
      pause: () => this.pause(),
      help: () => this.openHelp(),
      mute: () => this.mute(),
      quest: (id) => this.quest(id),
    });
    this.coach = new Coach({ next: () => { if (this.yourTurn) this.setHand('always'); this.nextLesson(); }, other: () => { this.setHand('off'); this.nextLesson(); }, skip: () => this.skipTutorial() });
    try {
      this.sound.muted = localStorage.getItem(MUTE_KEY) === '1';
      const song = localStorage.getItem(MUSIC_KEY);
      this.sound.song = song === '0' ? null : song === 'dae' || song === 'band' || isTrack(song) ? song : 'market';
      this.bests = loadBests(localStorage);
      this.hand = HAND_MODES.find(([id]) => id === localStorage.getItem(HAND_KEY))?.[0] ?? 'always';
    } catch { /* storage blocked */ }
    this.hud.setMuted(this.sound.muted);
    this.listen();
    this.resize();
    this.title();
    void document.fonts.ready.then(clearBackdrops);
    void Promise.all([
      document.fonts.load('400 40px "Black Han Sans"', 'KRN 원조 핫도그야시장냥골목밀술라면약국노래방네온만두음식물임대'),
      document.fonts.load('700 18px "IBM Plex Sans KR"'),
    ]).then(() => { clearBackdrops(); clearPictures(); }, () => {}).then(() => { this.paintAhead(); if (dev.get('alley')) this.evening(); if (dev.has('scene')) { const id = dev.get('scene')!, tape = TAPES.find((t) => `tape-${t.id}` === id); if (tape) this.gifted(tape.id, () => this.title()); else this.play(CUTSCENES[id as CutsceneId] ?? CUTSCENES.intro, () => this.title()); }; });
    requestAnimationFrame((t) => { this.last = t; this.frame(t); });
  }

  private loadOrNew(): Save {
    const after = Number(dev.get('alley'));
    const rank = Number(dev.get('rank')) || Math.min(BALANCE.rank.max, after && after + 1);
    if (rank) {
      const day = after ? after + 1 : Number(dev.get('day')) || rank;
      // Everyone who would have been by now, apart from anyone due tonight.
      const met = [...unlockedCustomers(rank - 1), ...GUESTS.filter((g) => g.day < day).map((g) => g.id), ...(rank >= BALANCE.day.secondCloserRank ? ['goh', 'ruby'] : [])];
      const save = { ...newSave(), rank, stars: Object.fromEntries(met.map((id) => [id, Number(dev.get('stars')) || 3])), money: Number(dev.get('money')) || 0, day, tales: talesBefore(day, dev.get('tales')), cats: catsBefore(day) };
      const neon = dev.get('neon');
      if (neon && save.cats.home.length) save.cats.neon = NEONS.map((n) => n.id).filter((id) => neon === 'all' || neon.split(',').includes(id));
      if (dev.get('songs') === 'all') save.songs = TAPES.map((t) => t.id);
      // Has a recipe already, as the first one would put the tape off for a night.
      if (dev.has('stars')) save.recipes = [met[0]];
      settle(save);
      if (hasBandit(save) && save.cats.home.length) save.cats.home.push({ id: 'bandit', name: 'Penny', love: 6, petted: 0, treated: 0 });
      // About as far along as most people are by then.
      const fix = dev.get('fix') ?? (day >= 20 ? '4' : day >= 15 ? '3' : day >= 7 ? '2' : day >= 4 ? '1' : '');
      if (dev.get('look') !== 'new') save.me = newMe();
      if (fix) fixTo(save, Math.min(LAST, Number(fix)) as Stage);
      save.fixed = stageOf(save);
      // What they would have had by now isn't news.
      stampAll(save);
      save.book.fresh = [];
      return save;
    }
    return this.stored() ?? newSave();
  }
  private stored(): Save | null {
    try { return loadSave(localStorage); } catch { return null; }
  }
  private persist(): boolean {
    if (pretend) return true;
    try { return writeSave(localStorage, this.save); } catch { return false; }
  }

  // Screens

  private show(screen: HTMLElement | null, hud = false): void {
    this.screen = screen;
    this.helping = false;
    this.shopHelp = this.shopBook = this.refresh = null;
    this.reading = false;
    this.ui.replaceChildren(...(hud ? [this.hud.el, this.coach.el] : []), ...(screen ? [screen] : []));
    screen?.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true });
  }

  private title(): void {
    this.playing = false;
    this.gig(false);
    this.scene = null;
    this.quiet();
    // Without storage, the stall lasts as long as the page is open.
    const saved = pretend ? this.save : this.stored() ?? (this.save.day > 1 ? this.save : null);
    // Somebody new sees what it can become. How it starts is for them to find out.
    setMe(saved?.me ?? null);
    dress(saved ? roomOf(saved) : { stage: 4, has: [], look: {}, charms: [], photo: false });
    this.tune(saved);
    this.show(titleScreen(saved, this.bests, {
      // Nothing is lost until they have made somebody new.
      fresh: () => {
        const begin = (me: Me | null) => { this.save = { ...newSave(), me }; this.tune(this.save); this.persist(); this.intro(() => this.startDay()); };
        if (MIRROR) this.mirror(newMe(), [], begin, () => this.title()); else begin(null);
      },
      change: () => this.mirror(saved!.me!, saved!.closet, (me) => { this.save = saved!; this.save.me = me; this.persist(); this.title(); }, () => this.title()),
      // Saves from before the stamp book may have earned some already.
      resume: () => {
        if (saved) this.save = saved;
        stampAll(this.save);
        const go = () => { if (strayDue(this.save)) this.evening(); else this.shop(); };
        // Somebody from before there was a mirror gets to look in it once.
        if (!MIRROR || this.save.me) go(); else this.mirror(newMe(), this.save.closet, (me) => { this.save.me = me; this.persist(); go(); });
      },
      mode: (id) => this.pickMode(id),
    }));
  }

  /** Makes or changes whoever runs the stall. */
  private mirror(me: Me, closet: string[], done: (me: Me) => void, back?: () => void): void {
    this.show(creatorScreen(me, closet, this.fx.calm, { pick: () => this.sound.pop(), done: (now) => { setMe(now); this.sound.fanfare(); done(now); }, back }));
  }

  /** How it all began. Shown before the first day. */
  private intro(then: () => void): void { this.play(CUTSCENES.intro, then); }

  // Time attack and arcade

  /** The time attack or arcade game being played, if it is one. */
  private get run(): Run | null { return this.playing && this.shift instanceof Run ? this.shift : null; }

  private pickMode(id: ModeId): void {
    if (!this.save.seen.includes(`mode:${id}`)) { this.save.seen.push(`mode:${id}`); if (this.save.day > 1) this.persist(); }
    // Everything that could be on the menu by the end.
    this.paintAhead(id === 'arcade' ? BALANCE.rank.max : BALANCE.modes[id].rank, BALANCE.modes.day);
    this.show(modeScreen(id, this.bests[id], { start: () => this.startRun(id), back: () => this.title() }));
  }
  private startRun(id: ModeId): void {
    this.ticked = 0;
    this.warned.clear();
    this.begin(new Run(id, this.bests[id]));
  }

  /** What a run needs besides the stall: the last seconds ticking, and a warning before anyone leaves. */
  private runOn(run: Run, dt: number): void {
    if (run.over) {
      if (!this.endIn) this.finale(run);
      this.endIn += dt;
      if (this.endIn > 2.6) this.endRun(run);
      return;
    }
    const secs = Math.ceil(run.left ?? 99);
    if (secs <= 10 && secs !== this.ticked) this.sound.tap();
    this.ticked = secs;
    for (const o of run.late) if (!this.warned.has(o)) { this.warned.add(o); this.sound.bell(); }
    for (const o of this.warned) if (!run.late.includes(o)) this.warned.delete(o);
  }
  /** Stops the stall where it is, with whoever ended the run in sight. */
  private finale(run: Run): void {
    this.letGo();
    if (this.station !== 'order') this.go('order');
    this.quiet();
    const end = run.over!;
    if (end.why === 'time') this.sound.fanfare(); else this.sound.sad();
    if (end.why === 'poor') this.showReview(end.o);
    this.hud.banner(endLine(run.report));
  }
  private endRun(run: Run): void {
    this.playing = false;
    this.quiet();
    const { report } = run;
    const fresh = recordBest(this.bests, run.mode, report.score, { getItem: () => null, setItem: (k, v) => { if (!pretend) localStorage.setItem(k, v); } });
    if (fresh) this.sound.fanfare(); else this.sound.cash();
    this.show(overScreen(report, { score: this.bests[run.mode], fresh }, { again: () => this.startRun(run.mode), quit: () => this.title() }));
  }

  private dress(): void { dress(roomOf(this.save)); }

  /** Something else to listen to. It is remembered for next time. */
  private playSong(song: Song | null): void {
    this.usual = undefined;
    this.sound.setMusic(song);
    try { localStorage.setItem(MUSIC_KEY, song === null ? '0' : song === 'market' ? '1' : song); } catch { /* storage blocked */ }
  }
  /** For a button that tries a song out. */
  private readonly player = { on: (song: Song) => this.sound.song === song, toggle: (song: Song) => this.playSong(this.sound.song === song ? 'market' : song) };
  /** For reading the stamp book. */
  private readonly album = { player: this.player, seen: () => { this.persist(); } };
  /** What there is to listen to so far. */
  private songs(save: Save | null): Song[] { return ['market', ...TRACKS.filter((t) => !('giver' in t) || save?.songs.includes(t.id)).map((t) => t.id), ...(save && hasSong(save) ? ['dae' as const] : []), ...(save && singer(save) ? ['band' as const] : [])]; }
  /** A song belongs to the stall that it was made for. */
  private tune(save: Save | null): void { const { song } = this.sound; if (song && !this.songs(save).includes(song)) this.sound.setMusic('market'); }
  /** What was on before the band started to play, for once they have finished. Nothing plays for anybody who has the music off. */
  private usual: Song | undefined;
  private gig(on: boolean): void {
    if (on && this.sound.song) { this.usual = this.sound.song; this.sound.setMusic('band'); } else if (!on && this.usual) { this.sound.setMusic(this.usual); this.usual = undefined; }
  }

  // The alley

  /** What happens after the results, on the way to the shop: a stray to find, or the ones that already live there. */
  private evening(): void {
    this.dress();
    this.fx.clear();
    if (strayDue(this.save)) this.findStray();
    else if (this.save.cats.home.length) this.visitCats();
    else this.shop();
  }

  private findStray(): void {
    const ui = foundScreen({
      next: () => scene.next(), share: () => { this.sound.pop(); scene.share(); },
      later: () => { this.save.cats.later = this.save.day; this.persist(); this.shop(); },
      name: (name) => { adopt(this.save, 'ginger', name); this.persist(); this.sound.fanfare(); this.visitCats(); },
    });
    const scene = new Found(this, (beat) => ui.at(beat));
    this.scene = scene;
    this.show(ui.el);
  }

  private visitCats(): void {
    const { save } = this;
    let card: HTMLElement | null = null;
    const open = (el: HTMLElement) => { card = el; ui.el.append(el); el.querySelector<HTMLElement>('button.main')?.focus({ preventScroll: true }); };
    const close = () => { card?.remove(); card = null; corner.busy = false; ui.refresh(); };
    const changed = () => { this.persist(); ui.refresh(); };
    const corner = new Corner(this, save, {
      changed, denied: () => this.sound.no(),
      present: (got, from) => { changed(); this.dress(); open(presentCard(got, from, () => { this.sound.pop(); close(); })); },
      joins: (id) => open(joinsCard(id, (name) => { adopt(save, id, name); this.persist(); this.sound.fanfare(); close(); corner.welcome(id); })),
    });
    const ui = cornerScreen(save, () => this.sound.muted, {
      feed: () => corner.feed(),
      treat: (id) => { if (corner.busy) return; if (treat(save, id)) { this.sound.pop(); corner.cheer(id, 5); changed(); } else this.sound.no(); },
      improve: (id) => { if (corner.busy) return; if (improve(save, id)) { this.sound.cash(); corner.show(id); changed(); } else this.sound.no(); },
      mend: (id) => { if (corner.busy) return; if (mend(save, id)) { this.sound.spark(); corner.spark(id); changed(); } else this.sound.no(); },
      next: () => { if (!corner.busy) this.shop(); },
      mute: () => this.mute(),
    });
    this.scene = corner;
    this.show(ui.el);
    this.refresh = ui.refresh;
    const stops = [...(save.seen.includes('alley') ? [] : ui.tour), ...(neonDue(save) && !save.seen.includes('neon') ? ui.neon : [])];
    if (!stops.length) return;
    save.seen = [...new Set([...save.seen, 'alley' as const, ...(neonDue(save) ? ['neon' as const] : [])])];
    this.persist();
    corner.busy = true;
    lightTour(ui.el, stops, () => { corner.busy = false; });
  }

  private shop(): void {
    this.dress();
    // Something new may have been unlocked.
    this.paintAhead();
    this.scene = null;
    let before = roomOf(this.save);
    const shop = shopScreen(this.save, {
      bought: () => { this.sound.cash(); this.persist(); this.mended(before); before = roomOf(this.save); },
      denied: () => this.sound.no(),
      changed: () => { this.sound.pop(); this.persist(); this.dress(); },
      open: () => this.startDay(),
      quit: () => { this.sound.tap(); this.title(); },
      toured: () => { this.save.toured = true; this.persist(); },
      alley: this.save.cats.home.length ? () => this.evening() : null,
      book: this.album,
    });
    this.show(shop.el);
    this.shopHelp = shop.guide;
    this.shopBook = shop.book;
    if (this.save.day === 2 && !this.save.toured) shop.tour();
  }

  /** Something was bought. If that takes the shop to its next state, it is shown off, and then the shopping goes on. */
  private mended(before: Room): void {
    this.dress();
    const { save, screen } = this;
    const stage = stageOf(save);
    if (stage <= save.fixed) return;
    save.fixed = stage;
    this.persist();
    const { shopHelp, shopBook } = this;
    setTimeout(() => {
      if (this.screen !== screen) return;
      this.play(mendedScene(STAGES[stage]), () => { this.show(screen); this.shopHelp = shopHelp; this.shopBook = shopBook; this.sound.fanfare(); }, false, before);
    }, 450);
  }

  private startDay(): void {
    this.scene = null;
    this.dress();
    // Someone who has been open for a while knows their way round already.
    const { seen, rank } = this.save;
    const basics = (['mix', 'dusting', 'topping', 'level'] as const).map(seenAs);
    if (rank >= 8 && !basics.some((id) => seen.includes(id))) seen.push(...basics);
    // The rooms may have changed since they were last painted.
    this.paintAhead();
    this.begin(this.tonightsShift());
    this.gig(!!playsTonight(this.save));
    const night = this.night;
    // A quiet one speaks for itself.
    if (night && night.id !== 'quiet' && !seen.includes(`night:${night.id}`)) this.nightIn = 0.6;
  }

  private tonightsShift(): Shift {
    const few = Number(dev.get('people'));
    if (!few) return new Shift(this.save);
    const { needs } = talesOn(this.save);
    const all = planDay(this.save).filter((v) => !v.closer);
    // Whoever tonight's story needs comes whatever happens.
    const must = all.filter((v) => v.secret || v.critic || needs.includes(v.who.id));
    const rest = all.filter((v) => !must.includes(v)).slice(0, Math.max(1, few - must.length));
    return new Shift(this.save, Math.random, all.filter((v) => must.includes(v) || rest.includes(v)), new Tale(this.save));
  }

  /** What makes tonight different, if anything does. */
  private get night(): { id: PictureId; name: string; text: string } | null {
    return FESTIVALS.find((f) => f.id === this.shift.festival) ?? TWISTS.find((t) => t.id === this.shift.twist) ?? null;
  }

  /** Opens the stall, for a day or for a run. */
  private begin(shift: Shift): void {
    this.shift = shift;
    this.bench = new Bench(this.shift);
    this.shift.onArrive = (o) => {
      if (this.has('chime')) this.sound.chime();
      if (this.station !== 'order') this.hud.remind((shift.tale?.quests ?? []).filter((q) => q.ask && !q.done).map((q) => q.id));
      if (o.exact) {
        // Someone new says hello. Everyone else important is announced.
        const known = shift.save.seen.includes(o.critic ? 'critic' : 'closer');
        if (!known || (guest(o.who.id) && !(o.who.id in shift.save.stars))) this.greet = { o, in: 0.8 };
        if (known || this.station !== 'order') this.hud.splash(o);
        this.sound.fanfare();
      }
      if (o.guided) { this.tutor = new Tutorial(o, this.shift.greenFrom(o)); this.shift.hold = true; }
    };
    this.shift.onGreen = (o) => { if (this.has('bell')) { this.sound.beep(); this.fry.ding(o); } };
    this.shift.onEaten = (o) => this.eaten(o);
    this.active = null;
    this.receipts.length = 0;
    this.review = null;
    this.tutor = this.lesson = null;
    this.readSteps.clear();
    this.yourTurn = false;
    this.pen = this.greet = this.capped = this.nightIn = null;
    this.endIn = 0;
    this.playing = true;
    this.paused = false;
    this.fx.clear();
    this.clearTray();
    this.hud.reset();
    this.go('order');
    this.show(null, true);
  }

  private endDay(): void {
    this.letGo();
    this.playing = false;
    this.quiet();
    this.gig(false);
    const { tale } = this.shift;
    this.untold = tale?.telling.size ? [...tale.telling.values()] : [];
    const report = closeDay(this.shift);
    this.paintAlley();
    const saved = this.persist();
    if (report.ranks.length) this.sound.fanfare(); else this.sound.cash();
    this.show(summaryScreen(report, this.save, saved, this.fx.calm, () => this.gifted(report.song, () => this.paper(report))), false);
  }

  /** Somebody stays behind to give the player a tape, which plays for as long as they are there. */
  private gifted(id: TrackId | null, then: () => void): void {
    if (!id) { then(); return; }
    const { song } = this.sound;
    this.play(tapeScene(id), () => { if (this.sound.song !== song) this.sound.setMusic(song); then(); });
  }

  /** Scenes that were due when the night ended. */
  private untold: CutsceneId[] = [];
  /** The last scene of the story has been played tonight, so how it all began comes round again. */
  private over = false;
  /** Any stories that ended tonight, on the way from the results to the rest of the evening. */
  private paper({ day, paper }: DayReport, n = 0): void {
    if (n >= paper.length) {
      if (this.over) { this.over = false; this.play(CUTSCENES.epilogue, () => this.paper({ day, paper } as DayReport, n)); return; }
      if (day < NIGHTS || this.save.seen.includes('end')) { this.evening(); return; }
      this.save.seen.push('end');
      this.persist();
      this.sound.fanfare();
      this.show(endingScreen(this.save, () => { this.sound.tap(); this.evening(); }));
      return;
    }
    const read = () => this.article({ day, paper }, n);
    // Anybody who never got to say it, the old owner with his camera, and the thief, all come before what the paper says.
    const { id } = paper[n];
    const about: Partial<Record<CutsceneId, StoryId>> = { owner: 'napkin', guessed: 'napkin', critic: 'letter', together: 'half', reunited: 'half', street: 'street' };
    const untold = this.untold.find((x) => about[x] === id);
    this.untold = this.untold.filter((x) => x !== untold);
    if (id === 'shop') this.over = true;
    const scene = id === 'shop' ? 'whole' : id === 'thief' ? 'caught' : untold;
    if (scene) this.play(CUTSCENES[scene], read); else read();
  }
  private article({ day, paper }: Pick<DayReport, 'day' | 'paper'>, n: number): void {
    this.sound.ticket();
    this.show(paperScreen(day, paper[n], this.player, () => this.paper({ day, paper } as DayReport, n + 1)));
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
    this.show(null, true);
  }
  private setHand(mode: HandMode): void {
    this.hand = mode;
    try { localStorage.setItem(HAND_KEY, mode); } catch { /* storage blocked */ }
  }

  private pauseMenu(): void {
    this.back = () => this.resume();
    const hand = (mode: HandMode) => this.setHand(mode);
    const music = (song: Song | null) => this.playSong(song);
    const now = { hand: this.hand, music: this.sound.song, songs: this.songs(this.save), fresh: this.save.book.fresh.length > 0 };
    this.show(pauseScreen(now, { hand, music, resume: this.back, help: () => this.openHelp(), book: this.run ? undefined : () => this.openBook(), quit: () => this.title() }), true);
  }

  /** Stops every clock. Closing it returns to the stall, or to the pause menu if that was open. */
  private openHelp(): void {
    if (!this.playing || this.helping) return;
    this.letGo();
    this.back = this.paused ? () => this.pauseMenu() : () => this.resume();
    this.paused = true;
    this.quiet();
    this.show(helpScreen(this.station, servesDrinks(this.shift.save.day), this.back), true);
    this.helping = true;
  }

  /** The stamp book, with the stall paused. */
  private openBook(): void {
    if (!this.playing || this.reading || this.run) return;
    this.letGo();
    this.back = this.paused ? () => this.pauseMenu() : () => this.resume();
    this.paused = true;
    this.quiet();
    this.show(bookScreen(this.save, this.back, this.album, 'Back to cooking'), true);
    this.reading = true;
  }

  /** Introduces a new closer or critic once they are at the counter and you are there to see them. */
  private welcome(dt: number): void {
    const greet = this.greet!;
    greet.in -= dt;
    if (greet.o.stage !== 'queue') { this.greet = null; return; }
    if (greet.in > 0 || this.station !== 'order' || this.pen || this.due.length || this.pointer !== null) return;
    this.greet = null;
    this.paused = true;
    this.quiet();
    this.back = () => this.resume();
    this.save.seen.push(greet.o.critic ? 'critic' : 'closer');
    this.persist();
    this.show(helloScreen(greet.o.who, greet.o.critic, guest(greet.o.who.id), () => { this.sound.pop(); this.resume(); }), true);
  }

  /** The lessons that what is on screen calls for. Two at a time is plenty. */
  private get due(): NewsId[] { return this.dueFor(this.active); }
  private dueFor(o: Order | null): NewsId[] {
    if (!o || this.tutor || this.yourTurn || this.pen || this.run?.over) return [];
    return newsFor(o, this.station, this.save.seen, this.bench.has(o)).slice(0, 2);
  }

  /** Shows them with the stall paused, once everything has come to rest. */
  private teachNew(dt: number): void {
    // Any dog at the fryers may call for one, or any order waiting on the counter, whichever ticket is up.
    const { tickets } = this.shift;
    const about = this.station === 'fry' ? tickets : this.station === 'order' ? tickets.filter((o) => o.stage === 'ready') : [];
    if (this.pointer === null && !this.due.length) this.active = about.find((o) => this.dueFor(o).length) ?? this.active;
    const { due, news } = this;
    if (!due.length) { news.of = ''; return; }
    const of = `${this.station}:${this.active!.id}:${due.join()}`;
    if (of !== news.of) this.news = { of, in: 0.35 };
    if (this.pointer !== null || this.flight || this.handoff || this.hud.sliding || (this.news.in -= dt) > 0) return;
    news.of = '';
    this.save.seen.push(...due.map(seenAs));
    this.persist();
    this.paused = true;
    this.quiet();
    const screen = h('div', { class: 'lesson' });
    this.back = () => this.resume();
    this.show(screen, true);
    lightTour(screen, due.map((id) => { const { at, ...stop } = NEWS[id]; return { ...stop, place: at, parts: () => this.newsRects(at) }; }), () => this.resume(), true);
  }

  /** A few seconds of story. The stall is paused, so nothing burns and nobody gets impatient. */
  cutscene(id: CutsceneId, then: () => void): void {
    if (!this.live) return;
    this.letGo();
    this.paused = true;
    this.quiet();
    const end = () => { this.sound.shutOut(false); this.resume(); then(); };
    this.back = end;
    this.play(CUTSCENES[id], end, true);
  }

  /** Plays a cutscene over whatever there is, and goes on to `end`. `before` is the shop as it was, when it has just been mended. */
  private play(scene: Cutscene, then: () => void, hud = false, before?: Room): void {
    this.sound.shutOut(true);
    const end = () => { this.sound.shutOut(false); then(); };
    const { who, beside, prop, tape } = scene;
    const scale = Math.min(2, this.scale);
    const now = roomOf(this.save), bare: Room = { stage: 0, has: [], look: {}, charms: [], photo: false };
    const room = (id: RoomId) => paintRoom(id === 'now' ? now : id === 'before' ? before ?? now : { ...bare, found: id === 'found' }, scale);
    this.show(cutsceneScreen(scene, { scale, calm: this.fx.calm, room, end, cut: ({ view, mood, say, by, open, from, moment, you, on, crowd }) => this.sound.over(() => {
      // Nothing plays for anybody who has the music off.
      if (view === 'tape') { this.sound.pop(); if (this.sound.song) this.sound.setMusic(tape!); return; }
      if (view === 'door') { this.sound.knock(); return; }
      if (view === 'you') { this.sound.ticket(); return; }
      if (view === 'read') { if (!open) this.sound.ticket(); return; }
      if (view === 'frame') { this.sound.pop(); return; }
      if (view === 'then') { if (moment === 'sketch' || moment === 'critic') this.sound.scribble(); else if (moment === 'chosen') this.sound.ticket(); else if (moment === 'busy') this.sound.cash(); else if (moment === 'sign') this.sound.spark(); else if (moment === 'fading') this.sound.drip(); else if (moment === 'tower') this.sound.shutter(); else if (moment === 'tired') this.sound.drip(); else if (moment === 'leaving') this.sound.shutter(); if (say && who) this.sound.mumble(voiceOf(you ? myLook() : customer(who).look)); return; }
      if (view === 'shut') { this.sound.shutter(); return; }
      if (from) { this.sound.sweep(); return; }
      if (crowd) this.sound.spark();
      if (view === 'photo') { this.sound.snap(); return; }
      if (view === 'jar') { this.sound.sneak(); return; }
      if (view === 'caught') { if (mood === 'wow') { this.sound.snap(); this.sound.mew(1.5); } else this.sound.purr(); return; }
      if (view === 'stage') { if (mood === 'wow') this.sound.riff(); else this.sound.cash(); return; }
      if (view === 'sneak') { if (on) this.sound.boxHum(); else this.sound.pop(); if (say) this.sound.mumble(voiceOf(customer(who!).look)); return; }
      if (view === 'suspect') { this.sound.sneak(); if (say) this.sound.mumble(voiceOf(customer(who!).look)); return; }
      if (view === 'prop' && prop === 'thief') { if (on) { if (say) this.sound.mumble(voiceOf(myLook())); } else { this.sound.snap(); if (say) this.sound.mumble(voiceOf(customer(who!).look)); } return; }
      if (view === 'prop' && prop === 'street') { if (open) this.sound.ticket(); else this.sound.no(); if (open && say) this.sound.mumble(voiceOf(customer(who!).look)); return; }
      if (view === 'prop') { this.sound.pop(); this.sound.chime(); }
      if (view === 'both' && prop === 'parcel') this.sound.boxHum();
      if (open) this.sound.cash(); else if (mood === 'wow') this.sound.pop();
      if (you && say) this.sound.mumble(voiceOf(myLook()));
      if (say && who) this.sound.mumble(voiceOf(customer(beside && by === customer(beside).name ? beside : who).look));
    }) }), hud);
  }

  /** What is different tonight, the first time it comes round. */
  private showNight(): void {
    const { night } = this;
    if (!night || this.pointer !== null || this.pen || this.station !== 'order') return;
    this.nightIn = null;
    this.save.seen.push(`night:${night.id}`);
    this.persist();
    this.paused = true;
    this.quiet();
    const screen = h('div', { class: 'lesson' });
    this.back = () => this.resume();
    this.show(screen, true);
    lightTour(screen, [{ place: 'tonight', icon: night.id, title: night.name, text: night.text, next: 'Got it', parts: () => [this.hud.part('tonight')!.getBoundingClientRect()] }], () => this.resume(), true);
  }

  /** Paints whatever tomorrow or today will show while nothing else is going on. */
  private paintAlley(): void {
    if (!this.save.cats.home.length && !strayDue(this.save)) return;
    const c = document.createElement('canvas').getContext('2d')!;
    c.canvas.width = c.canvas.height = 8;
    // As it is, and as it would be with whatever can be mended tonight.
    const now = powerOf(this.save), can = NEONS.filter((n) => neonDue(this.save) && !now[n.id] && this.save.money >= n.price);
    idly([now, ...can.map((n) => ({ ...now, [n.id]: true }))].map((power) => () => backdrop(c, 'alley', this.scale, power)));
  }

  private paintAhead(rank = this.save.rank, day = this.save.day): void { warm(rank, this.scale, (ctx) => [...(['street', 'table', 'kitchen'] as const).map((room) => () => backdrop(ctx, room, this.scale)), () => drawTray(ctx, rackTray), ...handoffArt(ctx), ...binArt(ctx), ...drinksArt(ctx, day)]); }

  private newsRects(at: NewsSpot): { left: number; top: number; right: number; bottom: number }[] {
    if (at === 'ticket' || at === 'drinks' || at === 'filling' || at === 'fry') return [(this.hud.part(at === 'fry' ? 'fryLine' : at) ?? this.hud.el).getBoundingClientRect()];
    const s = this.stage.getBoundingClientRect();
    // The machine or the toppings for drinks, or things on the table at Finish.
    const parts: Rect[] = at === 'tops' || at === 'drink' ? this.drinks.areas(at) : [this.finish.matOf(at) ?? { x: 200, y: 230, w: 780, h: 90 }];
    return parts.map(({ x, y, w, h: height }) => ({ left: s.left + x * this.fit, top: s.top + y * this.fit, right: s.left + (x + w) * this.fit, bottom: s.top + (y + height) * this.fit }));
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

  has(upgrade: string): boolean { return this.shift.save.upgrades.includes(upgrade); }
  toast(message: string): void { this.hud.toast(message); }
  unflag(): void { this.hud.unflag(); }
  sign(words: string, ...signs: Sign[]): void { this.hud.show(words, signs); }
  refuse(): void { this.refused = this.clock; this.sound.no(); }
  get sway(): number {
    const k = (this.clock - this.refused) / 0.36;
    return k >= 1 || this.fx.calm ? 0 : Math.sin(k * Math.PI * 5) * 11 * (1 - k);
  }
  select(o: Order | null): void { this.active = o; }

  /** The player tapping a ticket on the rail. */
  private pickTicket(o: Order): void {
    if (this.run?.over || this.busy()) return;
    const { bench } = this;
    if ((this.station === 'finish' && o.stage !== 'finish' && bench.locked) || (o.stage === this.station && !bench.put(o))) { this.refuse(); return; }
    this.letGo();
    this.select(o);
    this.sound.ticket();
  }

  /** Tonight's lesson comes first, if there is one. */
  get calling(): boolean { return !!this.shift.tale?.opening && this.nightIn === null; }
  get writing(): { o: Order; lines: number } | null { return this.pen; }
  get covered(): Rect | null { return this.rectOf(this.hud.part('card')); }
  get teaching(): StepId | null { return this.lesson && !this.lesson.go ? this.lesson.step : null; }

  tell(o: Order): void {
    this.active = o;
    this.pen = { o, t: 0, lines: 1 };
    this.sound.pop();
    if (o.secret) this.sound.scribble();
  }

  /** Completes a ticket that is still being written. */
  private finishWriting(): void {
    if (!this.pen) return;
    this.active = leadOf(this.pen.o);
    this.pen = null;
    this.sound.ticket();
  }

  private write(dt: number): void {
    const { pen } = this;
    if (!pen) return;
    pen.t += dt;
    // However much goes into it, all he says is that he wants his usual.
    const usual = !!pen.o.secret, seconds = usual ? BALANCE.usualSeconds : BALANCE.writeSeconds;
    const count = usual ? 1 : linesOn(pen.o.ticket) + (pen.o.drink ? drinkLines(pen.o.drink.want).length : 0);
    const lines = Math.min(count, 1 + Math.floor((pen.t / seconds) * count));
    if (lines > pen.lines) this.sound.scribble();
    pen.lines = lines;
    if (pen.t < seconds + 0.15) return;
    // Then their second dog, if they want one.
    const second = isLead(pen.o) && pen.o.party?.[1];
    if (!second) { this.finishWriting(); return; }
    this.sound.ticket();
    this.active = second;
    this.pen = { o: second, t: 0, lines: 1 };
  }

  get flying(): Order | null {
    const { flight, handoff: out } = this;
    return flight?.o ?? (out && (out.gathering || this.station === 'order') ? out.o : null);
  }

  fly(o: Order, on: Carrier, from: Landing, to?: Landing): void { if (!this.fx.calm) this.flight = new Flight(o, on, from, to); }

  drop(o: Order, area: DropArea): void {
    if (area === 'trash') {
      const { dog } = o;
      if (isEmpty(dog) || !this.shift.bin(o)) return;
      this.trash.toss(dog);
      // It is made again from the start.
      this.go('prep', o);
    } else if (o.stage === 'prep') {
      if (!this.guard({ do: 'send' })) return;
      if (!canFry(o.dog)) {
        const { top, bottom, batter } = o.ticket;
        const id = hasFillings(o.dog) ? batter : o.dog.top ? bottom : top;
        this.sign(`${item(id).name} first`, { item: id });
        this.refuse();
      } else if (this.shift.sendToFry(o)) { this.sound.pop(); this.go('fry'); this.fly(o, 'tray', SPOT); }
    } else if (this.guard({ do: 'plate' }) && this.shift.plate(o)) this.sendOut(o);
  }

  /**
   * A finished dog goes straight to its customer. It waits on the counter if there is more to come with it. If that is a
   * drink, the player goes to make it. Otherwise they get on with the earliest order that has something left to
   * do, and only go along to the counter if there is none.
   */
  private sendOut(o: Order): void {
    this.sound.pop();
    const missing = this.shift.missing(o);
    if (!missing && !this.fx.calm) { this.handOver(o); return; }
    const next = missing && !('stage' in missing) ? leadOf(o) : this.bench.next;
    if (next && !this.tutor) {
      this.onTo(next);
      if (missing) this.waitsFor(o);
      else {
        this.sayGone(o);
        this.serve(o);
      }
      // Off to the counter by way of its tab.
      this.fly(o, 'none', { at: SPOT.at, scale: 0.36 }, { at: { x: 66, y: 690 }, scale: 0.14 });
      return;
    }
    this.go('order');
    if (!missing) { this.serve(o); this.fly(o, 'none', { at: SPOT.at, scale: 0.36 }); return; }
    this.waitsFor(o);
    // On to their other dog, if that is what is left.
    this.active = 'stage' in missing ? missing : leadOf(o);
    this.fly(o, 'plate', SPOT);
  }

  /** Brings the food and the tickets of a finished order together on a tray, which then goes to the customer. */
  private handOver(o: Order): void {
    // What is being finished here comes from where it is. Anything finished earlier turns up beside it.
    const { drink } = leadOf(o);
    const dishes = orderOf(o).map((x) => ({ o: x, from: ON_BOARD, plated: x !== o || this.station !== 'finish' }));
    this.handoff = new Handoff(o, dishes, drink && { made: drink, from: this.station === 'drinks' ? SERVED : null }, this.hud.lift(orderOf(o)), this.run ? 1.25 : 1);
  }

  /** The tray leaves, and the player gets on with the earliest order that has something left to do, or goes along with it. */
  private launch(out: Handoff): void {
    const next = this.tutor ? null : this.bench.next;
    this.handoff = null;
    this.onTo(next);
    this.serve(out.o);
    this.handoff = out;
    // Off to the counter by way of its tab, or straight to whoever it is for.
    out.leave(() => {
      if (!next) return this.stations.order.landing!(out.o)!;
      const { x, y, w, h } = this.rectOf(this.hud.part('order'))!;
      return { at: { x: x + w / 2, y: y + h / 2 }, scale: 0.16 };
    });
  }

  private carryOut(dt: number): void {
    const { handoff: out } = this;
    if (!out) return;
    const now = out.update(dt);
    if (now === 'joined') this.sound.clink();
    else if (now === 'landed') {
      this.sound.clink();
      const { at } = this.stations.order.landing!(out.o)!;
      if (this.station === 'order') this.fx.burst(at.x, at.y, 9); else this.hud.hop('order');
    }
    if (out.gathering && out.packed) this.launch(out);
    else if (out.done) this.clearTray();
  }

  private clearTray(): void {
    this.handoff?.drop();
    this.handoff = null;
  }

  waitsFor(o: Order): void {
    const missing = this.shift.missing(o);
    if (!missing) return;
    const { who } = leadOf(o), face = { face: who.id };
    if ('stage' in missing) this.sign(`${who.name} is waiting for #${missing.id} to go with it`, face, { text: `#${missing.id}` });
    else this.sign(`${who.name} still needs a drink`, face, { item: missing.want.flavor });
  }

  /** Without the tray flying off, this is all there is to see of it. */
  private sayGone(o: Order): void {
    if (!this.run) this.sign(`#${o.id} is on its way to ${o.who.name}`, { face: o.who.id }, { picture: 'check' });
  }

  /** The drink being made at Drinks for the order on the big ticket. */
  private get cup(): Drink | null { return this.station === 'drinks' && this.active ? toMake(this.active) : null; }

  /** The big button. It looks the same and does the same however far along things are: telling when it is time is up to the player. */
  private send(): void {
    const { active: o, cup } = this;
    if (this.live && o && cup) {
      if (this.busy()) return;
      if (!inCup(cup)) { this.sign('Pour a drink first', { item: cup.want.flavor }); this.refuse(); return; }
      // It is still filling itself.
      if (cup.flowing && this.has('autofill')) { this.refuse(); return; }
      this.letGo();
      cap(cup);
      this.drinks.close();
      this.capped = { o, in: 0.5 };
      return;
    }
    if (!this.live || !o || o.stage !== this.station || !this.bench.has(o) || this.flight || this.busy()) return;
    this.letGo();
    this.drop(o, 'on');
  }

  private touchDown(o: Order): void {
    const to = this.flight?.to ? null : this.stations[this.station].landing?.(o);
    if (!to) return;
    this.sound.clink();
    this.fx.burst(to.at.x, to.at.y, 9);
  }

  /** True while a customer is still saying their order. Nothing else can be done until they finish. */
  private busy(): boolean {
    if (this.handoff?.gathering) return true;
    return !!this.shift.tale?.opening || !!this.pen;
  }

  /** The player asking to change station. */
  private visit(station: StationId): void {
    if (station !== this.station && !this.run?.over && !this.busy()) this.go(station);
  }

  /** Goes to where the next order is worked on, or to the counter without one. A fried dog waits on its shelf for the player to pick it. */
  private onTo(next: Order | null): void {
    if (next?.stage !== 'finish' || this.bench.has(next)) { this.go(next ? homeOf(next) : 'order', next); return; }
    this.active = null;
    this.go('finish');
  }

  /** Changes station. `pick` is the order to bring up there, if it matters which. */
  go(station: StationId, pick: Order | null = null): void {
    this.letGo();
    this.flight = null;
    this.clearTray();
    this.finishWriting();
    if (station !== this.station && !this.tutor) this.closeReview();
    this.station = station;
    this.capped = null;
    // Nothing runs while nobody is there to watch it, unless it stops by itself.
    if (station !== 'drinks' && !this.has('autofill')) for (const o of this.shift.tickets) if (o.drink) o.drink.flowing = false;
    // Bring up a ticket that can be worked on here, unless one already is.
    if (station !== 'prep') this.bench.leave();
    if (pick) this.active = pick;
    if (pick?.stage === station) this.bench.put(pick);
    const { active } = this;
    if (pick) { /* It is up already. */ } else if (station === 'drinks') {
      if (!active || !toMake(active)) this.active = this.shift.tickets.find((o) => toMake(o)) ?? active;
    } else if (isBoard(station)) {
      this.active = this.bench.arrive(station, active);
    } else if (station !== 'order' && (!this.active || homeOf(this.active) !== station || this.active.stage === 'served')) {
      const here = this.shift.tickets.find((o) => homeOf(o) === station);
      if (here) this.active = here;
    }
    this.sound.setLoop('pour', 0);
    this.sound.setLoop('sauce', 0);
    this.fx.clear();
    this.stations[station].enter?.();
  }

  /** Hands over everything a customer asked for. */
  private serve(o: Order): void {
    const result = this.shift.serve(o);
    if (!result) return;
    this.sound.pop();
    const { run } = this;
    if (run?.mode === 'time') {
      if (run.passes(result)) this.sound.cash();
      else { this.sign(`Not good enough to count. It needs ${BALANCE.modes.time.pass}`, { picture: 'star' }, { text: `${result.total} / ${BALANCE.modes.time.pass}` }); this.sound.no(); }
    }
    // What the player is busy with stays up. Otherwise it is on to the next.
    if (this.active && this.active.stage !== 'served') return;
    const { tickets } = this.shift;
    const { bench, station } = this;
    const held = isBoard(station) ? bench.held(station) : null;
    if (station === 'finish' && !held && bench.rack.length) { this.active = null; return; }
    this.active = held ?? (this.station === 'drinks' ? tickets.find((x) => toMake(x)) : null) ?? tickets[0] ?? null;
  }

  /** Sends out an order whose drink has just been made, once its lid is on. */
  private deliver(dt: number): void {
    if (this.handoff?.gathering) return;
    const o = this.shift.at('ready').find((x) => isLead(x) && !this.shift.missing(x));
    if (!o) { this.sendIn = 0; return; }
    if ((this.sendIn += dt) < 0.45) return;
    this.sendIn = 0;
    if (!this.fx.calm && this.capped && leadOf(this.capped.o) === o) { this.capped = null; this.handOver(o); return; }
    if (this.station !== 'order') { if (this.fx.calm) this.sayGone(o); else this.hud.hop('order'); }
    this.serve(o);
  }

  /** With the lid on, there is nothing left to do for it here, so on to the earliest order that has something. */
  private moveOn(dt: number): void {
    if (!this.capped || (this.capped.in -= dt) > 0 || this.pointer !== null) return;
    this.capped = null;
    if (this.station !== 'drinks') return;
    this.onTo(this.bench.next);
  }

  /** The dog is finished: hear the verdict if you are there, or find it on the counter later. */
  private eaten(o: Order): void {
    if (this.run) { this.eatenInRun(this.run, o); return; }
    // One that has only just come up is left to be read, so this one waits its turn on the counter.
    const reading = this.review && this.hud.part('card') && this.clock - this.review.at < 2.5;
    if ((this.station !== 'order' || reading) && !this.tutor) {
      this.receipts.push(o);
      this.sound.ticket();
      return;
    }
    const { total } = verdictOf(o);
    if (total >= 80) { this.sound.cash(); this.fx.burst(W * 0.4, 330); }
    else if (total < 50) this.sound.sad();
    else this.sound.pop();
    this.showReview(o);
  }

  /** There is no time to go through receipts in a run, so the news comes to you. */
  private eatenInRun(run: Run, o: Order): void {
    if (run.over) return;
    const passed = run.passes(o.result!);
    const here = this.station === 'order';
    // Against the clock, only a dog that didn't count has anything to explain.
    if (here && (run.mode === 'arcade' || !passed)) this.showReview(o);
    if (run.mode === 'time') return;
    this.sound.cash();
    if (here) this.fx.burst(W * 0.4, 330);
    const from: Sign[] = here ? [] : [{ face: o.who.id }, { text: `+${o.result!.total}` }];
    const fresh: Sign[] = run.fresh ? [{ item: run.fresh }, { text: 'New!' }] : [];
    if (from.length || fresh.length) this.sign([!here && `+${o.result!.total} from ${o.who.name}`, run.fresh && `New on the menu: ${item(run.fresh).name}`].filter(Boolean).join('. '), ...from, ...fresh);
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
    this.hud.showResult(o, verdictOf(o), { stay: !!this.tutor, slip, worth: !this.run ? undefined : !this.run.passes(o.result!) ? 'Not good enough' : `+${o.result!.total} points`, left: this.station === 'order' && !slip && (this.stations.order.standing?.(o) ?? 0) > 600 });
    this.review = { o, at: this.clock };
  }

  private closeReview(): void {
    this.review = null;
    this.hud.closeResult();
  }

  /** The ! at the top: over to the counter, with whatever it is about in hand. */
  private quest(id: KeepsakeId): void {
    if (!this.live || this.calling || this.pen || this.handoff) return;
    if (this.station !== 'order') this.visit('order');
    if (this.station === 'order') this.counter.pickUp(id);
  }

  // Tutorial

  private get tool(): string | null { return this.stations[this.station].tool ?? null; }

  guard(act: Act): boolean {
    const why = this.tutor?.refuse(act, this.station, this.tool, this.bench.has(this.tutor.order));
    if (!why) return true;
    this.toast(why);
    this.sound.no();
    return false;
  }

  private nextLesson(): void {
    this.sound.tap();
    if (this.lesson) { this.readSteps.add(this.lesson.step); this.tutor?.next(this.lesson.step); } else this.yourTurn = false;
  }

  private skipTutorial(): void {
    if (!this.tutor) return;
    this.shift.unguide(this.tutor.order);
    this.endTutorial();
    this.toast('Press ? for help. The pointing hand can be changed in the menu');
  }

  private endTutorial(): void {
    this.tutor = this.lesson = null;
    this.shift.hold = false;
    this.hud.closeResult();
  }

  /** A step where something is cooking, which waits until its instructions have been read. */
  private get unread(): boolean { const { lesson: l } = this; return !!l && !l.go && ['cook1', 'cook2'].includes(l.step) && !this.readSteps.has(l.step); }
  /** An instruction is up, or about to be, so nothing in the stall moves on. */
  private get still(): boolean {
    if (this.yourTurn || this.unread || this.shift.tale?.opening) return true;
    return this.pointer === null && this.due.length > 0;
  }

  /** Works out the current step and shows its bubble. */
  private teach(): void {
    const { tutor, lesson: before } = this;
    if (!tutor) {
      if (this.yourTurn && this.shift.orders[1] && this.shift.orders[1].stage !== 'queue') this.yourTurn = false;
      this.coach.update(this.yourTurn ? { key: 'yourTurn', title: YOUR_TURN.title, text: YOUR_TURN.text, picture: 'take', next: YOUR_TURN.keep, other: YOUR_TURN.off, note: YOUR_TURN.note } : null, this.station);
      return;
    }
    // Let the customer finish talking, or eating, before going on.
    if (this.pen || this.handoff?.gathering || (tutor.order.stage === 'served' && !tutor.order.eaten)) { this.lesson = null; this.coach.update(null, this.station); return; }
    const now = this.lesson = tutor.lesson(this.station, this.tool, this.bench.has(tutor.order));
    if (tutor.done || (now.step === 'score' && !this.hud.part('card'))) {
      this.endTutorial();
      this.yourTurn = true;
      return;
    }
    if (before && now.n > before.n && ['swirl', 'roll', 'drizzle', 'cook1', 'cook2'].includes(before.step)) {
      this.sound.bell();
      const { batter, coating, finish } = tutor.order.ticket;
      const id = { swirl: batter, roll: coating, drizzle: finish[0] }[before.step as string];
      if (id && tutor.evenness(id) < 80) this.toast(mean(tutor.order.dog.layers[id], rowsFor(item(id).category)) > 1.3 ? 'A bit too much!' : 'Good, but a bit uneven');
    }
    const progress = `Step ${now.n} of ${STEP_IDS.length}`;
    const bubble: Bubble = now.go
      ? { key: `go-${now.go}`, title: STATION_NAMES[now.go], icon: now.go, progress }
      : { key: `${now.step}${this.unread ? '-read' : ''}`, ...STEPS[now.step], next: now.step === 'ticket' || now.step === 'start' ? 'Next' : now.step === 'score' || this.unread ? 'Got it' : undefined, paused: this.unread, progress };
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
    if (this.handoff?.gathering) return null;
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
    if (lesson.step === 'send' || lesson.step === 'plate') {
      const r = this.rectOf(this.hud.part('send'));
      return r && { kind: 'tap', at: { x: r.x + r.w / 2, y: r.y + r.h / 2 }, rings: [r] };
    }
    return this.stations[this.station].cue(lesson.step, tutor.order);
  }

  private drawCues(dt: number): void {
    const { cueCtx: ctx } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.cueCanvas.width, this.cueCanvas.height);
    const cue = this.scene ? this.scene.cue() : this.live ? this.cue() : null;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.playing) {
      const to = this.flight && (this.flight.to ?? this.stations[this.station].landing?.(this.flight.o));
      if (to) this.flight!.draw(ctx, to);
      this.handoff?.draw(ctx);
      this.stations[this.station].drawHeld?.(ctx);
    }
    if (!cue) { this.handFade = 0; return; }
    // Get the hand out of the way while the player is doing it themselves.
    this.handFade = this.pointer !== null ? -0.6 : Math.min(1, this.handFade + dt * 3);
    const on = this.hand === 'always' || (this.hand === 'tutorial' && !!this.tutor);
    drawCue(ctx, cue, this.clock, { calm: this.fx.calm, hand: on ? Math.max(0, this.handFade) : 0 });
  }

  /** On the first two days, the tab for whatever is worth doing next lights up. */
  private guide(): StationId | null {
    if (this.tutor) return null;
    const { shift } = this;
    // So does the one for Drinks until it has been found, once the dog is on its way.
    if (this.station !== 'drinks' && !knowsDrinks(this.save.seen) && shift.tickets.some((o) => toMake(o) && !['prep', 'served'].includes(o.stage))) return 'drinks';
    if (shift.save.day > 2) return null;
    const order: [StationId, boolean][] = [
      ['fry', shift.at('frying').some((o) => o.dog.cook[o.dog.side] > BALANCE.fry.target[o.ticket.fry] - 5)],
      ['order', shift.at('queue').length > 0],
      ['finish', shift.at('finish').length > 0],
      ['fry', shift.at('rack').length > 0],
      ['prep', shift.at('prep').length > 0],
    ];
    const next = order.find(([, on]) => on)?.[0] ?? null;
    return next === this.station ? null : next;
  }

  /** What has been done of the order on the big ticket. */
  private get marks(): Marks | null {
    const { active: o, shift } = this;
    // Checks would give away what somebody's usual is.
    if (!o || o.secret) return null;
    return marksFor(o, shift.greenFrom(o));
  }

  // Input

  /** Whether the stall is open and nothing is over it. */
  private get live(): boolean { return this.playing && !this.paused; }

  /** Ends a drag without dropping anything, for when the game takes over mid-drag. */
  private letGo(): void {
    if (this.pointer === null) return;
    this.pointer = null;
    const nowhere = { x: -999, y: -999 };
    this.stations[this.station].move(nowhere);
    this.stations[this.station].up(nowhere);
  }

  private listen(): void {
    const at = (e: PointerEvent): Point => {
      const r = this.stage.getBoundingClientRect();
      return { x: (e.clientX - r.left) / this.fit, y: (e.clientY - r.top) / this.fit };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.scene && e.button === 0) { this.scene.down(at(e)); return; }
      if (!this.live || this.pointer !== null || e.button !== 0 || this.run?.over) return;
      // Nothing in the stall can be touched until the order is written down.
      if (!this.calling && this.busy()) return;
      if (this.yourTurn || this.unread) { if (!this.fx.calm) this.coach.shake(); return; }
      this.pointer = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
      const p = at(e);
      this.flight = null;
      const station = this.stations[this.station];
      station.move(p);
      station.down(p);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.live || (this.pointer !== null && this.pointer !== e.pointerId)) return;
      for (const step of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) this.stations[this.station].move(at(step));
    });
    const end = (e: PointerEvent) => {
      if (this.pointer !== e.pointerId) return;
      this.pointer = null;
      if (this.live) this.stations[this.station].up(at(e));
    };
    // Otherwise the browser reads a drag as a scroll and ignores a button tapped straight after it.
    this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.canvas.addEventListener('pointerup', end);
    this.canvas.addEventListener('pointercancel', (e) => { if (this.pointer === e.pointerId) this.letGo(); });
    addEventListener('pointerdown', () => this.sound.unlock());
    addEventListener('keydown', (e) => {
      this.sound.unlock();
      // Letters typed into a name are not shortcuts.
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target instanceof HTMLInputElement) return;
      const key = e.key.toLowerCase();
      if (key === 'm') { this.mute(); this.refresh?.(); }
      if (key === '?' || key === 'h') this.shopHelp?.();
      if (key === 'b') this.shopBook?.();
      if (key === 'escape') { this.shopHelp?.(false); this.shopBook?.(false); }
      if (!this.playing) return;
      if (key === 'p' || key === 'escape') {
        if (this.paused) this.back(); else this.pause();
      }
      if (key === '?' || key === 'h') { if (this.helping) this.back(); else this.openHelp(); }
      if (key === 'b') { if (this.reading) this.back(); else this.openBook(); }
      if (this.calling && !this.paused && this.playing && (key === ' ' || key === 'enter')) this.stations.order.down({ x: 0, y: 0 });
      const to = (['order', 'prep', 'fry', 'finish', 'drinks'] as const)[Number(key) - 1];
      if (to && !this.paused && (to !== 'drinks' || servesDrinks(this.shift.save.day))) this.visit(to);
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
      if (!this.still) this.shift.update(dt * speed);
      this.stations[this.station].update(dt * speed);
      const cooking = this.shift.at('frying').length;
      // Something at the counter may just have stopped everything.
      if (this.live) this.sound.setLoop('sizzle', cooking ? (this.station === 'fry' ? 0.14 : 0.035) + cooking * 0.01 : 0);
      this.fx.update(dt);
      if (this.trash.update(dt)) this.sound.bang();
      if (this.flight?.update(dt)) this.touchDown(this.flight.o);
      if (this.flight?.done) this.flight = null;
      this.carryOut(dt);
      this.write(dt * speed);
      this.teach();
      const glow = this.lesson ? this.lesson.go : this.guide();
      const { active } = this;
      const { cup, capped } = this;
      const send = cup || (capped && capped.o === active) ? 'order' : active && active.stage === this.station && !this.flight && this.bench.has(active) ? active.stage === 'prep' ? 'fry' : 'order' : null;
      this.hud.update(this.shift, { active, station: this.station, marks: this.marks, send, nudge: this.handoff?.gathering ? null : glow, leaving: !!this.handoff?.gathering, calling: !!this.shift.tale?.opening, ready: this.nightIn === null && !this.greet, writing: this.pen, alarms: [...(this.run?.late.length && this.station !== 'order' ? ['order' as const] : []), ...(this.has('bell') && this.shift.due ? ['fry' as const] : [])] });
      if (this.nightIn !== null && (this.nightIn -= dt) <= 0) this.showNight();
      else if (this.greet) this.welcome(dt);
      this.teachNew(dt);
      this.deliver(dt);
      this.moveOn(dt);
      if (this.run) this.runOn(this.run, dt);
      // Somebody at the counter still has something to say.
      else if (this.shift.done && !(this.station === 'order' && this.shift.tale?.telling.size)) {
        this.endIn += dt;
        // Longer when there are still receipts to look at.
        if (this.endIn > (this.receipts.length ? 7 : 3.2)) this.endDay();
      }
    }
    if (this.scene) { this.scene.update(dt); this.fx.update(dt); }
    this.draw();
    this.drawCues(dt);
    drawMoving(now / 1000, this.fx.calm);
    requestAnimationFrame((t) => this.frame(t));
  }

  private draw(): void {
    const { ctx } = this;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    if (this.playing) {
      this.stations[this.station].draw(ctx, this.scale);
      this.fx.draw(ctx);
    } else if (this.scene) {
      this.scene.draw(ctx, this.scale);
      this.fx.draw(ctx);
    } else {
      backdrop(ctx, 'street', this.scale);
      if (!this.fx.calm) streetAir(ctx, this.clock, roomNow());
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
