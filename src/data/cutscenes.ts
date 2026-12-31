import type { Mood } from '../render/customer';
import { MIRROR } from './closet';
import { MOON } from './customers';
import type { StoryId } from './stories';
import { TAPES, track } from './tracks';
import type { TrackId } from './tracks';
import { REVIEW } from './stories';

/** The napkin being drawn, a busy night, the sign going up, when it got too much for him, the critic who left without a word, the last night, the years after it, and the night that somebody new got his envelope.
 * The last three are of the street: its lights going out, the tower that could stand there, and all of the lights on again. */
export type Moment = 'sketch' | 'busy' | 'sign' | 'tired' | 'critic' | 'leaving' | 'watching' | 'chosen' | 'fading' | 'tower';
/** A state of the shop for a shot of it: as it was found, as it is once swept, as it was before the last repair, and as it is now. */
export type RoomId = 'found' | 'worn' | 'before' | 'now';

/**
 * One cut of a cutscene. Some have nobody in them: `door` is an envelope coming under it, `shut` is the old shutter being
 * unlocked, `room` is the shop, `photo` is a picture being taken, `jar` is the tip jar late at night,
 * and `caught` is whoever was at it. `frame` is the empty frame on the wall, and `read` is the letter, close enough to read. `gift` is a customer sliding a tape over the counter, and `tape` is the tape, playing. `stage` is Burnt Batter, with the customer singing. `then` is a memory of whoever had the shop before. `you` is whoever has the shop now, opening the envelope. `two` is the customer with `beside` next to them. `suspect` is the customer picturing whoever they think did it. Of the others, `both` is the customer behind the counter with whatever they were given, `prop` is a close-up of it
 * being opened, and `face` is a close-up of them.
 */
export interface Shot {
  view: 'both' | 'prop' | 'face' | 'door' | 'shut' | 'room' | 'photo' | 'stage' | 'jar' | 'caught' | 'frame' | 'read' | 'gift' | 'tape' | 'two' | 'then' | 'you' | 'suspect' | 'sneak';
  /** Whoever has the shop now is in the picture as well. */
  you?: boolean;
  /** The counter is full of happy regulars. */
  crowd?: boolean;
  /** It goes on from where the shot before left off. */
  on?: boolean;
  /** Which memory, for `then`. */
  moment?: Moment;
  mood: Mood;
  /** Up to 60 letters. A shot without a line is over quickly. */
  say?: string;
  /** What there is to read in the picture, for anybody who can't see it. */
  alt?: string;
  /** Whether it has been opened by now, when it is on the counter, or read. */
  open?: boolean;
  /** The petition has all its names. */
  signed?: boolean;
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
export interface Cutscene { who?: string; /** Somebody else in it. */ beside?: string; prop: StoryId | 'tape'; /** Which photo of the thief they bring, and who they blame for it. */ photo?: number; suspect?: string; /** The one that is given. */ tape?: TrackId; shots: Shot[] }

/** The two of them at the counter. It says in the frame on the wall what he never knew, if it is up there. */
const PARTNERS = (framed: boolean): Shot[] => [
  { view: 'two', mood: 'calm', say: 'Fifteen years, and you still order the same.', by: 'Halmoni Park' },
  { view: 'two', mood: 'sad', say: 'I got too old. And that critic never even wrote to us.', by: MOON },
  ...(framed ? [{ view: 'read', mood: 'calm', open: true, say: 'Look at the wall, you old fool. He loved it.', by: 'Halmoni Park' } as const] : []),
  { view: 'face', mood: 'wow', say: framed ? 'Perfect? …All this time?' : 'You kept it? …All this time?', by: MOON },
  { view: 'prop', mood: 'glad', open: true, lasts: 2.4 },
  { view: 'two', mood: 'glad', say: 'Sit down. Your dog’s getting cold.', by: 'Halmoni Park' },
];

/** What became of his shop, and why he gave it away. */
const KEYS: Shot[] = [
  { view: 'both', mood: 'calm', say: 'The envelope under your door? That was me.', by: MOON },
  { view: 'prop', mood: 'calm' },
  { view: 'then', moment: 'sign', mood: 'glad', say: 'I hung that first sign myself. It was never straight.', by: MOON, lasts: 4.2 },
  { view: 'then', moment: 'tired', mood: 'sad', say: 'But I got too old. I couldn’t take care of her anymore.', by: MOON, lasts: 4.4 },
  { view: 'then', moment: 'critic', mood: 'sad', say: 'Then a critic came, and didn’t bother to leave a review.', by: MOON, lasts: 4.8 },
  { view: 'then', moment: 'leaving', mood: 'sad', say: 'That was the last straw. I had to close her down.', by: MOON, lasts: 4.2 },
  { view: 'then', moment: 'watching', mood: 'sad', say: 'She stood empty for years. It broke my heart.', by: MOON, lasts: 4.8 },
  { view: 'then', moment: 'chosen', mood: 'glad', say: 'She needed somebody new. That’s why I gave her to you.', by: MOON, lasts: 4.8 },
  { view: 'both', mood: 'glad', say: 'When she’s finished, I’d like to take a picture.', open: true, by: MOON },
];

/** The shots to play. Without a character of their own, the player is only heard. */
export const shotsOf = ({ shots }: Cutscene): Shot[] => (MIRROR ? shots : shots.filter((s) => s.view !== 'you').map(({ you: _, on: __, ...s }) => s));

/** To add one, write its shots here and call `app.cutscene` with its name. */
export const CUTSCENES = {
  // Before the first day.
  intro: { prop: 'shop', shots: [
    { view: 'door', mood: 'calm', lasts: 2.6 },
    { view: 'you', mood: 'calm', lasts: 1.45 },
    { view: 'prop', mood: 'calm', on: true, say: 'My old shop is yours now. Take care of her.', by: 'A note', lasts: 3.6 },
    { view: 'shut', mood: 'calm', room: 'found', lasts: 2.7 },
    { view: 'room', mood: 'calm', room: 'found', say: 'Nobody has been in here for years…', by: 'You', you: true },
    { view: 'room', mood: 'calm', from: 'found', room: 'worn', lasts: 2.3 },
    { view: 'room', mood: 'glad', room: 'worn', say: 'It’s a start. Tomorrow, we open!', by: 'You', you: true },
  ] },
  // Once he has had his usual.
  owner: { who: 'stranger', prop: 'shop', shots: KEYS },
  // The same, if he got it without anybody showing him the napkin.
  guessed: { who: 'stranger', prop: 'shop', shots: [
    { view: 'both', mood: 'wow', say: 'You made my usual. Nobody told you how?' },
    { view: 'then', moment: 'busy', mood: 'glad', say: 'This was my shop. I ran it for twenty years.', lasts: 4 },
    { view: 'face', mood: 'glad', say: 'Everybody here used to call me Mr. Moon.', by: MOON },
    ...KEYS,
  ] },
  // After closing on the last night.
  whole: { who: 'stranger', beside: 'halmoni', prop: 'shop', shots: [
    { view: 'room', mood: 'calm', room: 'now', say: 'Would you look at her. Just like the day we opened.', by: MOON },
    { view: 'two', mood: 'glad', say: 'In the middle, dear. And don’t blink!', by: 'Halmoni Park' },
    { view: 'photo', mood: 'wow', room: 'now', lasts: 3 },
    { view: 'two', mood: 'glad', say: 'There. Now she’s really yours.', by: MOON },
  ] },
  // How it began, the other way round.
  epilogue: { prop: 'shop', shots: [
    { view: 'room', mood: 'calm', room: 'now', say: 'There was a second envelope under the till…', by: 'You', you: true },
    { view: 'prop', mood: 'calm', lasts: 2 },
    { view: 'room', mood: 'calm', room: 'now', say: 'I know somebody who’d love a shop of their own.', by: 'You', you: true },
    { view: 'door', mood: 'calm', lasts: 3 },
  ] },
  parcel: { who: 'dae', prop: 'parcel', shots: [
    { view: 'both', mood: 'calm', say: 'Wait… I know that hum.' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'My beat box! I’ve looked everywhere!' },
    { view: 'both', mood: 'glad', say: 'Thank you! You’re a good listener too.', open: true },
  ] },
  // As the stall opens.
  dug: { who: 'omar', prop: 'napkin', shots: [
    { view: 'both', mood: 'calm', say: 'I dug this up, right under your stall.' },
    { view: 'prop', mood: 'calm', say: 'It’s somebody’s usual. It must be years old.', lasts: 3.6 },
    { view: 'face', mood: 'wow', say: 'They signed it with a little green hat!' },
    { view: 'both', mood: 'glad', say: 'Keep it handy. Somebody might want it back.', open: true },
  ] },
  // He hasn't said a word about himself until now.
  napkin: { who: 'stranger', prop: 'napkin', shots: [
    { view: 'both', mood: 'calm', say: '…Where did you find that?' },
    { view: 'prop', mood: 'calm', lasts: 1.8 },
    { view: 'then', moment: 'sketch', mood: 'glad', say: 'I drew it myself, so I’d never forget my usual.', lasts: 4 },
    { view: 'then', moment: 'busy', mood: 'glad', say: 'This was my shop. I ran it for twenty years.', lasts: 4 },
    { view: 'face', mood: 'glad', say: 'Everybody here used to call me Mr. Moon.', by: MOON },
    { view: 'both', mood: 'glad', say: 'Would you make me one? It’s been a long time.', open: true, by: MOON },
  ] },
  bribe: { who: 'viktor', prop: 'bribe', shots: [
    { view: 'both', mood: 'calm', say: 'An envelope? For me?' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'wow', say: 'She paid you to burn my dog?!' },
    { view: 'both', mood: 'happy', say: 'How very like her. I’ll keep this. Thank you.', open: true },
  ] },
  // Whose sleeve is in it is plain to see, if anybody is looking. She has had the rest of it all along.
  half: { who: 'halmoni', prop: 'half', shots: [
    { view: 'both', mood: 'calm', say: 'Show me, dear. My eyes aren’t what they were.' },
    { view: 'prop', mood: 'calm' },
    { view: 'face', mood: 'sad', say: '…Where did you find this?' },
    { view: 'prop', mood: 'calm', open: true, say: 'We opened that shop together, him and me.', lasts: 3.4 },
    { view: 'face', mood: 'sad', say: 'Then one night he closed up, and he was gone.' },
    { view: 'both', mood: 'calm', say: '…He eats here? What does he order these days?', open: true },
  ] },
  together: { who: 'stranger', beside: 'halmoni', prop: 'half', shots: PARTNERS(true) },
  // Without the review on the wall.
  reunited: { who: 'stranger', beside: 'halmoni', prop: 'half', shots: PARTNERS(false) },
  // As the stall opens.
  offer: { who: 'goh', prop: 'street', shots: [
    { view: 'both', mood: 'calm', say: 'I’m buying this street. All of it.' },
    { view: 'prop', mood: 'calm', say: 'Forty floors of offices. The plans are ready.', lasts: 3.2 },
    // Why he wants to.
    { view: 'then', moment: 'fading', mood: 'calm', say: 'These shops have all been closing, one by one.', lasts: 4.6 },
    { view: 'then', moment: 'tower', mood: 'calm', say: 'An empty street makes no money. A tower would.', lasts: 4.2 },
    { view: 'room', room: 'now', mood: 'glad', say: 'But look at mine! People love it here!', by: 'You', you: true, crowd: true, lasts: 3.8 },
    { view: 'face', mood: 'calm', say: 'A few good nights. Is it really worth saving?' },
    { view: 'both', mood: 'calm', say: 'Then prove it. Seven names by closing time.', open: true },
    { view: 'face', mood: 'calm', say: 'Get them all, and I’ll tear up the plans myself.' },
  ] },
  street: { who: 'goh', prop: 'street', shots: [
    { view: 'both', mood: 'calm', say: 'So many names. For corn dogs?', open: true, signed: true },
    { view: 'face', mood: 'sad', say: 'My office pressured me into closing this street.', lasts: 3.4 },
    { view: 'sneak', mood: 'happy', say: 'They don’t know I sneak out every night to eat here.', lasts: 3.8 },
    { view: 'sneak', mood: 'happy', on: true, say: 'They think I’m in meetings!', lasts: 3.4 },
    { view: 'prop', mood: 'wow', open: true, say: 'I’m happy to keep it open.', lasts: 3 },
    { view: 'face', mood: 'glad', say: '…Is there room for one more name?' },
  ] },
  // As the stall opens. Everything about it is on the page.
  letter: { who: 'dash', prop: 'letter', shots: [
    { view: 'both', mood: 'calm', say: 'This was stuck behind a cabinet at the depot.' },
    { view: 'face', mood: 'calm', say: 'It’s for your shop. It’s… fifteen years late.' },
    { view: 'prop', mood: 'calm', lasts: 2 },
    { view: 'read', mood: 'calm', alt: `${REVIEW} Signed, O.`, lasts: 6 },
    { view: 'read', mood: 'calm', say: 'Perfect?! …But who’s “O.”?', by: 'You', open: true },
  ] },
  critic: { who: 'critic', prop: 'letter', shots: [
    { view: 'both', mood: 'calm', say: '…Wait. I’ve had this before.' },
    { view: 'face', mood: 'wow', say: 'Fifteen years ago. This street. This very dog!' },
    { view: 'both', mood: 'calm', say: 'That’s my letter. So you know what I thought of it.', open: true },
    { view: 'face', mood: 'sad', say: 'It never got here? They must think I never bothered…' },
    { view: 'both', mood: 'glad', say: 'You’ve earned it as well. Hang it up.', open: true },
  ] },
  bandLuna: { who: 'luna', prop: 'band', shots: [
    { view: 'stage', mood: 'wow', lasts: 2.4 },
    { view: 'stage', mood: 'glad', say: 'We’re BURNT BATTER! See you at the next festival!', by: 'Bex' },
    { view: 'face', mood: 'glad', say: 'Best show in years. And nobody knew it was me!' },
  ] },
  bandSooah: { who: 'sooah', prop: 'band', shots: [
    { view: 'stage', mood: 'wow', lasts: 2.4 },
    { view: 'stage', mood: 'glad', say: 'We’re BURNT BATTER! See you at the next festival!', by: 'Bex' },
    { view: 'face', mood: 'glad', say: '…Can we do that again?' },
  ] },
  // As the stall opens, a photo a night. Each of them is sure that it was somebody they can't stand.
  photoOne: { who: 'mei', prop: 'thief', photo: 0, suspect: 'bex', shots: [
    { view: 'both', mood: 'calm', say: 'You’ve been robbed! Farah’s camera caught something.' },
    { view: 'prop', mood: 'calm', say: 'Look at that hair! Standing straight up!', lasts: 3.4 },
    { view: 'suspect', mood: 'happy', say: 'It’s Bex! Proof? I can’t stand that mohawk!', lasts: 3.8 },
    { view: 'face', mood: 'calm', say: 'I asked about it once. The answer was VERY rude.' },
    { view: 'prop', mood: 'calm', on: true, say: 'That’s a grudge, not proof. Is that even hair?', by: 'You', lasts: 3 },
  ] },
  photoTwo: { who: 'viktor', prop: 'thief', photo: 1, suspect: 'ruby', shots: [
    { view: 'both', mood: 'calm', say: 'Your thief came back. I bring another photo.' },
    { view: 'prop', mood: 'calm', say: 'Tiny feet. And they ate the good fish.', lasts: 3.4 },
    { view: 'suspect', mood: 'happy', say: 'It is my ex-wife, Ruby. I blame her for everything.', lasts: 3.8 },
    { view: 'face', mood: 'sad', say: 'She took my house. My boat. Even my good spoons.' },
    { view: 'prop', mood: 'calm', on: true, say: 'So, no proof. Does Ruby walk on four feet?', by: 'You', lasts: 3 },
  ] },
  photoThree: { who: 'bok', prop: 'thief', photo: 2, suspect: 'halmoni', shots: [
    { view: 'both', mood: 'calm', say: 'Aha! I have your thief, clear as broth!' },
    { view: 'prop', mood: 'wow', say: 'A mask! Whiskers! What a clever costume!', lasts: 3.4 },
    { view: 'suspect', mood: 'happy', say: 'It’s Halmoni Park! She’s after my secret recipes!', lasts: 3.8 },
    { view: 'face', mood: 'sad', say: 'I offered to improve her kimchi. Twice! She hates me.' },
    { view: 'prop', mood: 'calm', on: true, say: 'Chef… that’s a cat.', by: 'You', lasts: 2.6 },
    { view: 'face', mood: 'wow', say: 'That’s what she WANTS you to think!' },
  ] },
  // After closing, with the lights off.
  caught: { prop: 'thief', shots: [
    { view: 'jar', mood: 'calm', room: 'now', lasts: 3 },
    { view: 'caught', mood: 'wow', room: 'now', say: '…Mew?', by: 'The thief', lasts: 2.6 },
    { view: 'caught', mood: 'glad', room: 'now', say: 'You could have just asked. Are you hungry?', by: 'You' },
  ] },
} satisfies Record<string, Cutscene>;
export type CutsceneId = keyof typeof CUTSCENES;

/** All that has been bought so far takes the shop to a new state, and something turns up in it. */
export const mendedScene = ({ found, frame }: { found: string; frame?: string }): Cutscene => ({ prop: 'shop', shots: [
  { view: 'room', mood: 'calm', from: 'before', room: 'now', mend: true, say: 'All these repairs are adding up!', by: 'You', lasts: 2.8 },
  { view: 'room', mood: 'glad', room: 'now', say: found, by: 'You' },
  ...(frame ? [{ view: 'frame', mood: 'calm', room: 'now', say: frame, by: 'You' } as const] : []),
] });

/** What each of them thinks of the food, and what they say as they hand their music over. */
const SHARING: Record<string, [mood: Mood, dog: string, tape: string]> = {
  lucia: ['wow', 'This dog makes me want to DANCE!', 'So take my party tape! Now your kitchen dances too.'],
  halmoni: ['glad', 'Almost as good as mine. Don’t tell anybody.', 'Something for your kitchen, dear. Sit down for once.'],
  kofi: ['glad', 'That crunch! Best beat I’ve heard all year!', 'You feed me this well, you get one off my shelf.'],
  viktor: ['happy', 'I am… happy. How unusual.', 'Please. A kitchen this good deserves real music.'],
  nari: ['wow', 'Oh! I’m awake! This is SO good!', 'You get me through the night. So does this. Keep it.'],
};
export const tapeScene = (id: TrackId): Cutscene => {
  const { giver, name } = track(id), [mood, dog, tape] = SHARING[giver!];
  return { who: giver!, prop: 'tape', tape: id, shots: [
    { view: 'face', mood, say: dog, lasts: 3.2 },
    { view: 'gift', mood: 'glad', say: tape, lasts: 3.4 },
    { view: 'tape', mood: 'glad', alt: `A tape, called ${name}.`, lasts: 4.5 },
  ] };
};
export const TAPE_SCENES: Cutscene[] = TAPES.map((t) => tapeScene(t.id));

/** How long a shot stays up if nobody taps. */
export const secondsOf = ({ say, lasts }: Shot): number => lasts ?? (say ? 1.1 + say.length * 0.036 : 1.35);
