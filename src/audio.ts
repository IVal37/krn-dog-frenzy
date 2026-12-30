import { Music } from './music';
import type { Song } from './music';
import mewUrl from './sounds/mew.wav';
import mumbleUrl from './sounds/mumble.wav';
import purrUrl from './sounds/purr.wav';
import sauceUrl from './sounds/sauce.wav';

/** Sounds are synthesised, apart from the sauce, the voices and the cats, which are recordings. See sounds/CREDITS.md. */
/** Where each phrase starts in the recording of voices, and how long it is, in seconds. */
const PHRASES = [[0.1, 0.78], [0.88, 1.3], [2.25, 0.95], [3.2, 1.05]];

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  /** Everything that the stall makes goes through here, so that a cutscene can shut it out. Music and the cutscene's own sounds don't. */
  private stall: GainNode | null = null;
  private shut = false;
  private aside = false;
  private loops = new Map<string, GainNode>();
  private shookAt = 0;
  private purredAt = -9;
  private strong = false;
  private voices: AudioBuffer | null = null;
  private cats: Partial<Record<'mew' | 'purr', AudioBuffer>> = {};
  private phrase = 0;
  private music: Music | null = null;
  muted = false;
  /** What is playing in the background, or null for nothing. */
  song: Song | null = 'market';

  /** Browsers only allow sound after a tap or key press. */
  unlock(): void {
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return;
      }
      this.out = this.ctx.createGain();
      this.out.gain.value = this.muted ? 0 : 0.5;
      this.out.connect(this.ctx.destination);
      this.stall = this.ctx.createGain();
      this.stall.gain.value = this.shut ? 0 : 1;
      this.stall.connect(this.out);
      this.hum('sizzle', 4200, 0.6);
      this.hum('pour', 900, 1.4);
      void this.load(sauceUrl).then((x) => { if (x) this.loop('sauce', x); });
      void this.load(mumbleUrl).then((x) => { this.voices = x; });
      for (const [name, url] of [['mew', mewUrl], ['purr', purrUrl]] as const) void this.load(url).then((x) => { if (x) this.cats[name] = x; });
      this.music = new Music(this.ctx, this.out, this.song);
      this.music.tick();
      setInterval(() => { if (this.ctx?.state === 'running') this.music?.tick(); }, 200);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.out) this.out.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  /** Silences the stall for as long as a cutscene lasts, whatever is ringing or sizzling. Only what goes through `over` can be heard. */
  shutOut(on: boolean): void {
    if (this.shut === on) return;
    this.shut = on;
    if (this.ctx && this.stall) this.stall.gain.setTargetAtTime(on ? 0 : 1, this.ctx.currentTime, on ? 0.03 : 0.12);
  }
  /** The cutscene's own sounds. */
  over(make: () => void): void {
    this.aside = true;
    try { make(); } finally { this.aside = false; }
  }
  private get to(): GainNode { return (this.aside ? this.out : this.stall)!; }

  setMusic(song: Song | null): void {
    this.song = song;
    this.music?.setSong(song);
    this.music?.tick();
  }

  /** Silent while the page is out of sight. */
  sleep(away: boolean): void {
    if (this.ctx) void (away ? this.ctx.suspend() : this.ctx.resume());
    this.music?.sleep(away);
  }

  private noise(seconds = 1): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    return src;
  }

  /** Noise round one pitch, going on for ever. */
  private hum(name: string, freq: number, q: number): void {
    const filter = this.ctx!.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    // Long enough that the ear can't pick out the repeat.
    this.loop(name, this.noise(6).buffer!, filter);
  }

  /** Fetches a recording. The game carries on without it if it can't be had. */
  private async load(url: string): Promise<AudioBuffer | null> {
    try {
      const file = await fetch(url);
      return await this.ctx!.decodeAudioData(await file.arrayBuffer());
    } catch { return null; }
  }

  private loop(name: string, sound: AudioBuffer, through?: AudioNode): void {
    const src = this.ctx!.createBufferSource();
    src.buffer = sound;
    src.loop = true;
    const gain = this.ctx!.createGain();
    gain.gain.value = 0;
    (through ? src.connect(through) : src).connect(gain).connect(this.stall!);
    src.start();
    this.loops.set(name, gain);
  }

  setLoop(name: 'sizzle' | 'pour' | 'sauce', volume: number, fade = 0.08): void {
    const gain = this.loops.get(name);
    if (gain && this.ctx) gain.gain.setTargetAtTime(volume, this.ctx.currentTime, fade);
  }

  private tone(freq: number, at: number, length: number, type: OscillatorType = 'sine', volume = 0.3, to = freq): void {
    if (!this.ctx || !this.out) return;
    const t = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(this.to);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  private hiss(length: number, freq: number, volume: number): void {
    if (!this.ctx || !this.out) return;
    const t = this.ctx.currentTime;
    const src = this.noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(gain).connect(this.to);
    src.start(t);
    src.stop(t + length);
  }

  /** A burst of noise round one pitch that swells and dies away, sliding to `to`. */
  private puff(at: number, swell: number, length: number, freq: number, q: number, volume: number, to = freq): void {
    if (!this.ctx || !this.out) return;
    const t = this.ctx.currentTime + at;
    const src = this.noise();
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(to, t + length);
    // Takes the ringing top off.
    const soft = this.ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 4200;
    soft.Q.value = 0.5;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + swell);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(filter).connect(soft).connect(gain).connect(this.to);
    src.start(t, Math.random() * 0.5);
    src.stop(t + length);
  }

  /** Somebody saying something you can't make out. `voice` is 1 for an ordinary voice, and lower for a deeper one. */
  mumble(voice: number): void {
    if (!this.ctx || !this.out || !this.voices) return;
    // Never the same phrase twice running.
    this.phrase = (this.phrase + 1 + Math.floor(Math.random() * (PHRASES.length - 1))) % PHRASES.length;
    const [from, length] = PHRASES[this.phrase];
    const t = this.ctx.currentTime + 0.05;
    const end = t + length / voice;
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = this.voices;
    src.playbackRate.value = voice;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.8, t + 0.05);
    gain.gain.setValueAtTime(0.8, end - 0.12);
    gain.gain.linearRampToValueAtTime(0, end);
    src.connect(gain).connect(this.to);
    src.start(t, from, length);
  }

  private play(name: 'mew' | 'purr', rate: number, volume: number): void {
    const buffer = this.cats[name];
    if (!this.ctx || !this.out || !buffer) return;
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    gain.gain.value = volume;
    src.connect(gain).connect(this.to);
    src.start();
  }
  /** `voice` is 1 for a big cat, and higher for a smaller one. */
  mew(voice: number): void { this.play('mew', voice * (0.97 + Math.random() * 0.06), 0.42); }
  purr(): void {
    // One at a time, however many of them are pleased.
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.purredAt < 1.6) return;
    this.purredAt = now;
    this.play('purr', 1.15, 0.5);
  }

  pop(): void { this.tone(320, 0, 0.09, 'sine', 0.35, 640); }
  munch(): void { this.hiss(0.09, 1400, 0.2); this.tone(180, 0, 0.06, 'triangle', 0.12, 120); }
  clink(): void { this.tone(1900, 0, 0.12, 'sine', 0.16); this.tone(2650, 0.015, 0.16, 'sine', 0.09); this.tone(220, 0, 0.05, 'triangle', 0.14, 150); }
  bang(): void { this.hiss(0.14, 900, 0.45); this.tone(170, 0, 0.16, 'square', 0.12, 90); this.tone(640, 0.01, 0.2, 'triangle', 0.14, 560); }
  plink(): void { this.tone(1480, 0, 0.09, 'triangle', 0.16, 1100); this.tone(2200, 0.05, 0.07, 'sine', 0.08); }
  scribble(): void { this.hiss(0.07, 1800 + Math.random() * 1500, 0.16); }
  /** Two soft knocks on a door, and paper sliding over the floor. */
  knock(): void { for (const at of [0, 0.17]) this.tone(150, at, 0.12, 'sine', 0.4, 90); this.puff(0.55, 0.12, 0.5, 2400, 0.6, 0.16); }
  /** A key turning, a click, and an old shutter going up. */
  shutter(): void { this.tone(1700, 0.62, 0.05, 'triangle', 0.1); this.tone(900, 0.95, 0.06, 'triangle', 0.16, 600); for (let i = 0; i < 12; i++) this.puff(1.35 + i * 0.075, 0.01, 0.07, 520 + i * 45, 0.9, 0.24); this.tone(110, 2.28, 0.2, 'sine', 0.3, 70); }
  /** Three strokes of a broom, and then everything shines. */
  sweep(): void { for (let i = 0; i < 4; i++) this.puff(0.4 + i * 0.32, 0.08, 0.24, i % 2 ? 2100 : 1700, 0.5, 0.2); [1047, 1319, 1568].forEach((f, i) => this.tone(f, 1.7 + i * 0.09, 0.5, 'sine', 0.12)); }
  /** A camera. */
  snap(): void { this.puff(0, 0.005, 0.05, 3000, 0.7, 0.35); this.puff(0.08, 0.005, 0.07, 1800, 0.7, 0.25); [784, 1175].forEach((f, i) => this.tone(f, 0.35 + i * 0.1, 0.5, 'sine', 0.14)); }
  /** A band counting itself in: three taps, and one big soft chord. */
  riff(): void { [0, 0.16, 0.32].forEach((at) => this.tone(1300, at, 0.05, 'triangle', 0.14)); [220, 330, 440, 554].forEach((f, i) => this.tone(f, 0.5 + i * 0.012, 1.3, 'triangle', 0.15)); }
  /** Something very small, trying not to be heard. */
  sneak(): void { [0.62, 0.8, 0.98].forEach((at, i) => this.tone(340 + i * 40, at, 0.05, 'sine', 0.14)); this.tone(1900, 1.85, 0.14, 'sine', 0.16); this.tone(2650, 1.87, 0.16, 'sine', 0.08); }
  /** Water coming through a roof, into a bucket. */
  drip(): void { [0.6, 1.7, 2.8].forEach((at, i) => { this.tone(760 + i * 50, at, 0.09, 'sine', 0.2, 1250); this.tone(420, at + 0.03, 0.22, 'sine', 0.07, 380); }); }
  /** What is in the parcel. */
  boxHum(): void { [196, 247, 294].forEach((f, i) => this.tone(f, i * 0.16, 0.42, 'sine', 0.13)); }
  tap(): void { this.tone(520, 0, 0.05, 'triangle', 0.18); }
  no(): void { this.tone(200, 0, 0.16, 'square', 0.1, 140); }
  ticket(): void { this.hiss(0.09, 2500, 0.25); this.tone(660, 0.05, 0.12, 'triangle', 0.22, 880); }
  dunk(): void { this.hiss(0.7, 3000, 0.45); this.tone(140, 0, 0.2, 'sine', 0.3, 70); }
  flip(): void { this.hiss(0.3, 3500, 0.35); this.tone(260, 0, 0.12, 'sine', 0.2, 480); }
  /** Dry grains in a shaker: chk-a chk-a, loud on one stroke and soft on the next. */
  shake(): void {
    const now = this.ctx?.currentTime ?? 0;
    if (now - this.shookAt < 0.1) return;
    this.shookAt = now;
    this.strong = !this.strong;
    const v = this.strong ? 1 : 0.5;
    const f = (this.strong ? 2300 : 2800) * (0.94 + Math.random() * 0.12);
    this.puff(0, 0.03, 0.08, f, 0.7, 0.8 * v);
    this.puff(0.03, 0.006, 0.06, f * 0.7, 0.8, 0.5 * v);
  }
  chime(): void { this.tone(988, 0, 0.5, 'sine', 0.25); this.tone(784, 0.16, 0.7, 'sine', 0.25); }
  /** Beep beep beep, like a kitchen timer. */
  beep(): void {
    if (!this.ctx || !this.out) return;
    for (let i = 0; i < 3; i++) {
      const t = this.ctx.currentTime + i * 0.19;
      const osc = this.ctx.createOscillator();
      const soft = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 1245;
      soft.type = 'lowpass';
      soft.frequency.value = 3200;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.17, t + 0.005);
      gain.gain.setValueAtTime(0.17, t + 0.1);
      gain.gain.linearRampToValueAtTime(0, t + 0.115);
      osc.connect(soft).connect(gain).connect(this.to);
      osc.start(t);
      osc.stop(t + 0.13);
    }
  }
  bell(): void { this.tone(1568, 0, 0.7, 'sine', 0.3); this.tone(2093, 0.02, 0.5, 'sine', 0.14); }
  cash(): void { [784, 988, 1319].forEach((f, i) => this.tone(f, i * 0.07, 0.3, 'triangle', 0.25)); this.hiss(0.12, 6000, 0.15); }
  sad(): void { this.tone(330, 0, 0.25, 'triangle', 0.22, 294); this.tone(247, 0.2, 0.4, 'triangle', 0.22, 196); }
  /** An old sign catching: three soft ticks, then it hums and rings. */
  spark(): void { [0, 0.34, 0.6].forEach((at, i) => this.tone(1500 + i * 180, at, 0.05, 'sine', 0.12)); this.tone(196, 0.95, 0.7, 'sine', 0.16); this.tone(988, 1.05, 0.5, 'sine', 0.16); this.tone(1319, 1.17, 0.7, 'sine', 0.14); }
  fanfare(): void { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.12, 0.45, 'triangle', 0.25)); }
}
