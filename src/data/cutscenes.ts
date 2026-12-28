import type { Mood } from '../render/customer';
import type { StoryId } from './stories';

/**
 * One cut of a cutscene. `both` is the customer behind the counter with whatever they were given, `prop` is a close-up of it
 * being opened, and `face` is a close-up of them.
 */
export interface Shot {
  view: 'both' | 'prop' | 'face';
  mood: Mood;
  /** Up to 60 letters. A shot without a line is over quickly. */
  say?: string;
  /** Whether it has been opened by now, when it is on the counter. */
  open?: boolean;
}
/** A few seconds of story in the middle of a night, with the whole stall paused. `prop` is what it is about. */
export interface Cutscene { who: string; prop: StoryId; shots: Shot[] }

/** To add one, write its shots here and call `app.cutscene` with its name. */
export const CUTSCENES = {
  parcel: { who: 'dae', prop: 'parcel', shots: [
    { view: 'both', mood: 'calm', say: 'Wait… I know that hum.' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'My beat box! I’ve looked everywhere!' },
    { view: 'both', mood: 'glad', say: 'Thank you! You’re a good listener too.', open: true },
  ] },
  napkin: { who: 'stranger', prop: 'napkin', shots: [
    { view: 'both', mood: 'calm', say: 'What’s that you’ve got there?' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'My napkin! You kept it?' },
    { view: 'both', mood: 'glad', say: 'Then you know how I like it.', open: true },
  ] },
  bribe: { who: 'viktor', prop: 'bribe', shots: [
    { view: 'both', mood: 'calm', say: 'An envelope? For me?' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'She paid you to burn my dog?!' },
    { view: 'both', mood: 'happy', say: 'How very like her. I’ll keep this. Thank you.', open: true },
  ] },
} satisfies Record<string, Cutscene>;
export type CutsceneId = keyof typeof CUTSCENES;

/** How long a shot stays up if nobody taps. */
export const secondsOf = ({ say }: Shot): number => (say ? 1.1 + say.length * 0.036 : 1.35);
