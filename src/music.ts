/**
 * Quiet background music, written out as notes and played live. The recordings are the other choice.
 * What is written is all in C, the same key as the cheerful sounds.
 */
import { track } from './data/tracks';
import type { TrackId } from './data/tracks';

/** The night market, the song Dae makes once he has his beat box back, and Burnt Batter's first single. */
type Written = 'market' | 'dae' | 'band';
/** Those, and any of the recordings in `data/tracks.ts`. */
export type Song = Written | TrackId;
export const WRITTEN: Written[] = ['market', 'dae', 'band'];
const written = (song: Song | null): song is Written => WRITTEN.includes(song as Written);

/** Loud enough to notice, and under every sound that tells you something. */
const LEVEL = 1.6;
/** Notes are booked this far ahead, in seconds, so a busy moment in the game never makes it stumble. */
const AHEAD = 1.2;

/** Beat, key and length of each note, over four bars. */
type Phrase = [beat: number, key: number, long: number][];
const REST: Phrase = [];
interface Piece {
  /** Seconds in a beat. */
  beat: number;
  /** One for each bar, as a bass note, then the notes above it. Numbers are piano keys: 60 is middle C. */
  chords: number[][];
  /** What the melody does in each run through the chords, four bars at a time. The rests keep it from wearing thin. */
  tune: Phrase[][];
  /** Soft drums, made with the mouth. The market has none, to keep out of the way. */
  boots?: boolean;
  /** A guitar turned down low. */
  strum?: boolean;
}

const F: number[] = [41, 57, 60, 64, 67];
const E: number[] = [40, 55, 59, 62, 67];
const D: number[] = [38, 57, 60, 65, 69];
const C: number[] = [36, 55, 59, 64, 67];
const A: number[] = [45, 55, 60, 64, 67];
const G: number[] = [43, 57, 60, 62, 65];
const ASK: Phrase = [[1, 76, 1], [2, 79, 1], [3, 81, 2], [5.5, 79, 0.5], [6, 76, 2], [9, 74, 1], [10, 76, 1], [11, 72, 3]];
const ANSWER: Phrase = [[1, 76, 1], [2, 74, 1], [3, 72, 2], [6, 69, 1], [7, 72, 2], [9.5, 74, 0.5], [10, 72, 1], [11, 67, 3]];
const CLIMB: Phrase = [[0.5, 72, 0.5], [1, 76, 1], [2, 81, 2], [5, 79, 1], [6, 83, 2], [9, 81, 1], [10, 79, 1], [11, 76, 1], [12, 79, 3]];
const FALL: Phrase = [[1, 84, 1], [2, 81, 1], [3, 79, 2], [6, 76, 1], [7, 74, 1], [8.5, 72, 1], [10, 74, 1], [12, 69, 1], [13, 67, 3]];

/** The three notes that the parcel hums, going up, turned into a hook. */
const HOOK: Phrase = [[0, 67, 0.5], [0.5, 71, 0.5], [1, 74, 1.5], [3.5, 72, 0.5], [4, 71, 1], [5.5, 67, 0.5], [6, 69, 2], [8, 67, 0.5], [8.5, 71, 0.5], [9, 74, 1], [10.5, 76, 0.5], [11, 79, 1], [12.5, 76, 0.5], [13, 74, 2]];
const REPLY: Phrase = [[0.5, 76, 0.5], [1, 79, 1], [2.5, 76, 0.5], [3, 74, 1], [4.5, 72, 0.5], [5, 74, 1.5], [8.5, 72, 0.5], [9, 71, 0.5], [9.5, 69, 0.5], [10, 72, 1.5], [12, 71, 0.5], [12.5, 67, 2]];
const HIGH: Phrase = [[0, 79, 1], [1.5, 81, 0.5], [2, 79, 1.5], [4, 76, 1], [5.5, 79, 0.5], [6, 76, 2], [8, 81, 1], [9.5, 79, 0.5], [10, 76, 1], [11.5, 74, 0.5], [12, 76, 3]];

/** Bex's riff, and what everybody shouts along to. */
const RIFF: Phrase = [[0, 69, 0.5], [0.5, 72, 0.5], [1, 76, 1], [2.5, 74, 0.5], [3, 72, 1], [4, 72, 0.5], [4.5, 69, 0.5], [5, 72, 1.5], [8, 72, 0.5], [8.5, 76, 0.5], [9, 79, 1], [10.5, 76, 0.5], [11, 74, 1], [12, 74, 0.5], [12.5, 71, 0.5], [13, 74, 2]];
const SHOUT: Phrase = [[0, 81, 1], [1.5, 79, 0.5], [2, 76, 1], [4, 77, 1], [5.5, 76, 0.5], [6, 72, 1.5], [8, 79, 1], [9.5, 76, 0.5], [10, 72, 1], [12, 74, 1], [13, 76, 1], [14, 79, 1.5]];

const PIECES: Record<Written, Piece> = {
  market: { beat: 60 / 68, chords: [F, E, D, C, F, E, D, C, A, E, F, C, A, E, D, G], tune: [[REST, ASK, REST, ANSWER], [ASK, ANSWER, CLIMB, FALL], [REST, REST, CLIMB, REST], [ASK, REST, FALL, ANSWER]] },
  dae: { beat: 60 / 84, chords: [F, E, A, C, D, G, C, A], tune: [[HOOK, REST], [HOOK, REPLY], [HIGH, REPLY], [REST, HOOK]], boots: true },
  band: { beat: 60 / 116, chords: [A, F, C, G, A, F, C, G], tune: [[RIFF, REST], [RIFF, RIFF], [SHOUT, RIFF], [SHOUT, SHOUT]], boots: true, strum: true },
};

const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12);

export class Music {
  /** Everything in the song that is playing goes through this, so that it can fade as one. */
  private bus!: GainNode;
  private echo!: DelayNode;
  private song: Written | null;
  /** The recording, once one has been asked for. */
  private tape: Tape | null = null;
  private bar = 0;
  private next = 0;
  private breath: AudioBuffer;

  constructor(private ctx: BaseAudioContext, private out: AudioNode, song: Song | null) {
    this.song = written(song) ? song : null;
    if (song && !written(song)) this.record(song);
    this.breath = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate);
    const data = this.breath.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.open();
  }

  private get piece(): Piece { return PIECES[this.song ?? 'market']; }

  private open(): void {
    const { ctx } = this;
    this.bus = ctx.createGain();
    this.bus.gain.value = this.song ? LEVEL : 0;
    this.bus.connect(this.out);
    this.echo = ctx.createDelay(2);
    this.echo.delayTime.value = this.piece.beat * 0.75;
    const again = ctx.createGain();
    again.gain.value = 0.32;
    this.echo.connect(again).connect(this.echo);
    this.echo.connect(this.bus);
  }

  /** Fades out whatever is playing, and starts something else from the beginning. */
  setSong(next: Song | null): void {
    this.record(next && !written(next) ? next : null);
    const song = written(next) ? next : null;
    if (song === this.song) return;
    this.song = song;
    const old = this.bus;
    old.gain.setTargetAtTime(0, this.ctx.currentTime, 0.25);
    setTimeout(() => old.disconnect(), 3000);
    this.bar = this.next = 0;
    this.open();
  }

  private record(id: TrackId | null): void {
    if (id) this.tape ??= new Tape(this.ctx as AudioContext, this.out);
    this.tape?.play(id);
  }
  /** Whoever is listening has gone, or come back. */
  sleep(away: boolean): void { this.tape?.sleep(away); }

  /** Books any bars that are nearly due. Call it often. */
  tick(): void {
    const now = this.ctx.currentTime;
    // Starts the piece again from a clean bar after being off.
    if (!this.song) { this.next = 0; return; }
    if (this.next < now) this.next = now + 0.15;
    while (this.next < now + AHEAD) {
      this.play(this.bar++, this.next);
      this.next += this.piece.beat * 4;
    }
  }

  private play(bar: number, t: number): void {
    const { beat: BEAT, chords, tune, boots, strum } = this.piece;
    const step = bar % chords.length;
    const [root, ...notes] = chords[step];
    for (const key of notes) this.pad(key, t, BEAT * 4);
    if (boots) this.groove(bar, root, t, BEAT);
    else {
      this.note(root + 12, t, BEAT * 2.6, 0.085, 'sine', 0.03);
      this.note(root + 12, t + BEAT * 2.5, BEAT * 1.4, 0.05, 'sine', 0.03);
    }
    if (strum) for (const [at, long] of [[0, 1], [1.5, 0.4], [2, 0.8], [3.5, 0.4]]) this.strum(root + 12, t + at * BEAT, long * BEAT);
    // A gently rolled chord, with one note answering it.
    notes.forEach((key, i) => this.note(key + 12, t + BEAT * (1 + i * 0.09), 2.2, 0.02, 'sine', 0.012));
    this.note(notes[1 + (bar % 3)] + 12, t + BEAT * 3.5, 1.4, 0.022, 'sine', 0.012);
    const phrase = tune[Math.floor(bar / chords.length) % tune.length][Math.floor(step / 4)];
    for (const [beat, key, long] of phrase) if (Math.floor(beat / 4) === step % 4) this.pluck(key, t + this.swing(beat % 4) * BEAT, 0.9 + long * 0.5);
  }
  /** Dae plays the half beats a little late. */
  private swing(beat: number): number { return this.piece.boots && beat % 1 === 0.5 ? beat + 0.08 : beat; }

  /** A round bass and somebody saying boots and cats very quietly. */
  private groove(bar: number, root: number, t: number, BEAT: number): void {
    const at = (beat: number) => t + this.swing(beat) * BEAT;
    for (const [beat, up, long, v] of [[0, 12, 1.3, 0.09], [1.5, 12, 0.7, 0.05], [2.5, 19, 0.7, 0.045], [3.5, bar % 2 ? 24 : 14, 0.5, 0.04]]) this.note(root + up, at(beat), BEAT * long * 1.6, v, 'sine', 0.02);
    // It takes a bar before the drums join in, and they drop out for a breath now and then.
    if (bar < 1 || bar % 16 === 15) return;
    for (const beat of bar % 2 ? [0, 2, 2.5] : [0, 2.5]) this.boot(at(beat));
    for (const beat of [1, 3]) this.puff(at(beat), 1500, 0.09, 0.05);
    for (const beat of [0.5, 1.5, 2.5, 3.5]) this.puff(at(beat), 5200, 0.035, 0.012);
  }
  /** Two strings a fifth apart, with the edge taken off. */
  private strum(key: number, t: number, length: number): void {
    const soft = this.ctx.createBiquadFilter();
    soft.type = 'lowpass'; soft.frequency.value = 780;
    soft.connect(this.bus);
    for (const up of [0, 7, 12]) this.note(key + up, t + up * 0.0012, length, 0.02, 'sawtooth', 0.008, soft);
  }
  private boot(t: number): void {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.1);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.13, t + 0.008);
    gain.gain.setTargetAtTime(0, t + 0.03, 0.055);
    osc.connect(gain).connect(this.bus);
    osc.start(t); osc.stop(t + 0.4);
  }
  private puff(t: number, freq: number, length: number, volume: number): void {
    const src = this.ctx.createBufferSource();
    const soft = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = this.breath;
    soft.type = 'bandpass'; soft.frequency.value = freq; soft.Q.value = 0.9;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume * (0.85 + Math.random() * 0.3), t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(soft).connect(gain).connect(this.bus);
    src.start(t, Math.random() * 0.3); src.stop(t + length + 0.02);
  }

  private note(key: number, t: number, length: number, volume: number, type: OscillatorType, attack: number, to: AudioNode = this.bus): void {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = pitch(key);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.setTargetAtTime(0, t + attack, length / 4);
    osc.connect(gain).connect(to);
    osc.start(t);
    osc.stop(t + attack + length * 1.4);
  }

  /** A soft plucked string, like a music box, with a faint echo. */
  private pluck(key: number, t: number, length: number): void {
    const v = 0.05 * (0.85 + Math.random() * 0.3);
    const late = t + Math.random() * 0.015;
    this.note(key, late, length, v, 'triangle', 0.006);
    this.note(key + 12, late, length * 0.4, v * 0.25, 'sine', 0.004);
    this.note(key, late, length * 0.7, v * 0.4, 'sine', 0.006, this.echo);
  }

  /** One note of the warm chord underneath. It swells in and overlaps the next. */
  private pad(key: number, t: number, BAR: number): void {
    const soft = this.ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 850;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.016, t + 1.1);
    gain.gain.setValueAtTime(0.016, t + BAR - 0.4);
    gain.gain.linearRampToValueAtTime(0, t + BAR + 1);
    soft.connect(gain).connect(this.bus);
    for (const cents of [-5, 5]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = pitch(key);
      osc.detune.value = cents;
      osc.connect(soft);
      osc.start(t);
      osc.stop(t + BAR + 1.05);
    }
  }
}

/** Plays a recording over and over, straight from its file, so that only the one being listened to is ever fetched. */
class Tape {
  private el = new Audio();
  private gain: GainNode;
  private id: TrackId | null = null;
  private swap = 0;

  constructor(private ctx: AudioContext, out: AudioNode) {
    this.el.loop = true;
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    ctx.createMediaElementSource(this.el).connect(this.gain).connect(out);
  }

  /** Fades to another one, or to nothing. */
  play(id: TrackId | null): void {
    if (id === this.id) return;
    const was = this.id;
    this.id = id;
    this.gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
    clearTimeout(this.swap);
    this.swap = window.setTimeout(() => {
      if (!id) { this.el.pause(); return; }
      const { url, gain } = track(id);
      this.el.src = url;
      this.sleep(document.hidden);
      this.gain.gain.setTargetAtTime(gain, this.ctx.currentTime, 0.3);
    }, was ? 350 : 0);
  }

  sleep(away: boolean): void { if (away || !this.id) this.el.pause(); else void this.el.play().catch(() => {}); }
}
