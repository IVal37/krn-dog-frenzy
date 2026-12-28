import type { Mood } from '../render/customer';
import type { StoryId } from './stories';

/** A state of the shop for a shot of it: as it was found, as it is once swept, as it was before the last repair, and as it is now. */
export type RoomId = 'found' | 'worn' | 'before' | 'now';

/**
 * One cut of a cutscene. Some have nobody in them: `door` is an envelope coming under it, `shut` is the old shutter being
 * unlocked, `room` is the shop, and `photo` is a picture being taken. Of the others, `both` is the customer behind the counter with whatever they were given, `prop` is a close-up of it
 * being opened, and `face` is a close-up of them.
 */
export interface Shot {
  view: 'both' | 'prop' | 'face' | 'door' | 'shut' | 'room' | 'photo';
  mood: Mood;
  /** Up to 60 letters. A shot without a line is over quickly. */
  say?: string;
  /** Whether it has been opened by now, when it is on the counter. */
  open?: boolean;
  /** Who says it, when it isn't the customer. */
  by?: string;
  /** Which state the shop is in, and the one it is brought out of in front of us. `mend` does it with paint instead of a broom. */
  room?: RoomId;
  from?: RoomId;
  mend?: boolean;
  /** How long it stays up, if not as long as its line takes to read. */
  lasts?: number;
}
/** A few seconds of story in the middle of a night, with the whole stall paused. `prop` is what it is about. */
/** `who` is the customer in it, if there is one. */
export interface Cutscene { who?: string; prop: StoryId; shots: Shot[] }

/** What he says about his shop. The last line depends on whether there is anything left to put right. */
const OWNER: Shot[] = [
  { view: 'both', mood: 'calm', say: 'So the keys still turn. I did wonder.' },
  { view: 'prop', mood: 'calm' },
  { view: 'face', mood: 'glad', say: 'I wasn’t sure you’d open the envelope.' },
  { view: 'room', mood: 'calm', room: 'now', say: 'She was dark for such a long time. Look at her now.' },
];

/** To add one, write its shots here and call `app.cutscene` with its name. */
export const CUTSCENES = {
  // Before the first day.
  intro: { prop: 'shop', shots: [
    { view: 'door', mood: 'calm', lasts: 2.6 },
    { view: 'prop', mood: 'calm', say: 'My old shop is yours now. Take care of her.', by: 'A note', lasts: 3.6 },
    { view: 'shut', mood: 'calm', room: 'found', lasts: 2.7 },
    { view: 'room', mood: 'calm', room: 'found', say: 'Nobody has been in here for years…', by: 'You' },
    { view: 'room', mood: 'calm', from: 'found', room: 'worn', lasts: 2.3 },
    { view: 'room', mood: 'glad', room: 'worn', say: 'It’s a start. Tomorrow, we open!', by: 'You' },
  ] },
  // Once he has had his usual.
  owner: { who: 'stranger', prop: 'shop', shots: [...OWNER, { view: 'both', mood: 'glad', say: 'When she’s finished, I’d like to take a picture.', open: true }] },
  ownerWhole: { who: 'stranger', prop: 'shop', shots: [...OWNER, { view: 'both', mood: 'glad', say: 'Stay after closing. I’ll bring my camera.', open: true }] },
  // Once she is whole, after closing.
  whole: { who: 'stranger', prop: 'shop', shots: [
    { view: 'room', mood: 'calm', room: 'now', say: 'Every light on. Just like the day I opened.', by: 'The old owner' },
    { view: 'face', mood: 'glad', say: 'Stand there, by the counter. Big smile!', by: 'The old owner' },
    { view: 'photo', mood: 'wow', room: 'now', lasts: 2.4 },
    { view: 'both', mood: 'glad', say: 'There. Now she’s really yours.', open: true, by: 'The old owner' },
  ] },
  parcel: { who: 'dae', prop: 'parcel', shots: [
    { view: 'both', mood: 'calm', say: 'Wait… I know that hum.' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'My beat box! I’ve looked everywhere!' },
    { view: 'both', mood: 'glad', say: 'Thank you! You’re a good listener too.', open: true },
  ] },
  napkin: { who: 'stranger', prop: 'napkin', shots: [
    { view: 'both', mood: 'calm', say: 'What’s that you’ve got there?' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'Ah! So that’s where I left it.' },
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

/** The shop reaches a new state, and something turns up in it. */
export const mendedScene = (found: string): Cutscene => ({ prop: 'shop', shots: [
  { view: 'room', mood: 'calm', from: 'before', room: 'now', mend: true, lasts: 2.2 },
  { view: 'room', mood: 'glad', room: 'now', say: found, by: 'You' },
] });

/** How long a shot stays up if nobody taps. */
export const secondsOf = ({ say, lasts }: Shot): number => lasts ?? (say ? 1.1 + say.length * 0.036 : 1.35);
