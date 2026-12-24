/**
 * Quiet background music, written out as notes and played live, so there are no audio files.
 * It is in C, the same key as the cheerful sounds, and has no drums or hiss to get in their way.
 */
const BEAT = 60 / 68;
const BAR = BEAT * 4;
/** Loud enough to notice, and under every sound that tells you something. */
const LEVEL = 1.6;
/** Notes are booked this far ahead, in seconds, so a busy moment in the game never makes it stumble. */
const AHEAD = 1.2;

/** Chords as a bass note, then the notes above it. Numbers are piano keys: 60 is middle C. */
const F: number[] = [41, 57, 60, 64, 67];
const E: number[] = [40, 55, 59, 62, 67];
const D: number[] = [38, 57, 60, 65, 69];
const C: number[] = [36, 55, 59, 64, 67];
const A: number[] = [45, 55, 60, 64, 67];
const G: number[] = [43, 57, 60, 62, 65];
const CHORDS = [F, E, D, C, F, E, D, C, A, E, F, C, A, E, D, G];

/** Beat, key and length of each note, over four bars. */
type Phrase = [beat: number, key: number, long: number][];
const REST: Phrase = [];
const ASK: Phrase = [[1, 76, 1], [2, 79, 1], [3, 81, 2], [5.5, 79, 0.5], [6, 76, 2], [9, 74, 1], [10, 76, 1], [11, 72, 3]];
const ANSWER: Phrase = [[1, 76, 1], [2, 74, 1], [3, 72, 2], [6, 69, 1], [7, 72, 2], [9.5, 74, 0.5], [10, 72, 1], [11, 67, 3]];
const CLIMB: Phrase = [[0.5, 72, 0.5], [1, 76, 1], [2, 81, 2], [5, 79, 1], [6, 83, 2], [9, 81, 1], [10, 79, 1], [11, 76, 1], [12, 79, 3]];
const FALL: Phrase = [[1, 84, 1], [2, 81, 1], [3, 79, 2], [6, 76, 1], [7, 74, 1], [8.5, 72, 1], [10, 74, 1], [12, 69, 1], [13, 67, 3]];
/** What the melody does in each run through the chords, four bars at a time. The rests keep it from wearing thin. */
const TUNE: Phrase[][] = [[REST, ASK, REST, ANSWER], [ASK, ANSWER, CLIMB, FALL], [REST, REST, CLIMB, REST], [ASK, REST, FALL, ANSWER]];

const pitch = (key: number) => 440 * 2 ** ((key - 69) / 12);

export class Music {
  private bus: GainNode;
  private echo: DelayNode;
  private bar = 0;
  private next = 0;

  constructor(private ctx: BaseAudioContext, out: AudioNode, private on: boolean) {
    this.bus = ctx.createGain();
    this.bus.gain.value = on ? LEVEL : 0;
    this.bus.connect(out);
    this.echo = ctx.createDelay(2);
    this.echo.delayTime.value = BEAT * 0.75;
    const again = ctx.createGain();
    again.gain.value = 0.32;
    this.echo.connect(again).connect(this.echo);
    this.echo.connect(this.bus);
  }

  setOn(on: boolean): void {
    this.on = on;
    this.bus.gain.setTargetAtTime(on ? LEVEL : 0, this.ctx.currentTime, 0.25);
  }

  /** Books any bars that are nearly due. Call it often. */
  tick(): void {
    const now = this.ctx.currentTime;
    // Starts the piece again from a clean bar after being off.
    if (!this.on) { this.next = 0; return; }
    if (this.next < now) this.next = now + 0.15;
    while (this.next < now + AHEAD) {
      this.play(this.bar++, this.next);
      this.next += BAR;
    }
  }

  private play(bar: number, t: number): void {
    const step = bar % CHORDS.length;
    const [root, ...notes] = CHORDS[step];
    for (const key of notes) this.pad(key, t);
    this.note(root + 12, t, BEAT * 2.6, 0.085, 'sine', 0.03);
    this.note(root + 12, t + BEAT * 2.5, BEAT * 1.4, 0.05, 'sine', 0.03);
    // A gently rolled chord, with one note answering it.
    notes.forEach((key, i) => this.note(key + 12, t + BEAT * (1 + i * 0.09), 2.2, 0.02, 'sine', 0.012));
    this.note(notes[1 + (bar % 3)] + 12, t + BEAT * 3.5, 1.4, 0.022, 'sine', 0.012);
    const phrase = TUNE[Math.floor(bar / CHORDS.length) % TUNE.length][Math.floor(step / 4)];
    for (const [beat, key, long] of phrase) if (Math.floor(beat / 4) === step % 4) this.pluck(key, t + (beat % 4) * BEAT, 0.9 + long * 0.5);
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
  private pad(key: number, t: number): void {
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
