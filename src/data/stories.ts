import type { Ticket } from '../logic/tickets';
import { BALANCE } from './balance';

/** A story, and what is left on the counter in it: a humming parcel, a napkin with a drawing on it, or an envelope of money. */
export type StoryId = 'parcel' | 'napkin' | 'bribe';

export interface Story {
  id: StoryId;
  /** What the stamp book calls it. */
  name: string;
  /** The earliest night it can begin, and who has to have been to the stall by then. */
  day: number;
  met: string[];
  /** Who has to come on the night for it to work. */
  needs: string[];
  /** Who is waiting as the stall opens, and what they say. They put it on the counter with their last line. */
  who: string;
  lines: string[];
}

/** In the order they are told. Lines are up to 60 letters, like everything people say. */
export const STORIES: Story[] = [
  { id: 'parcel', name: 'The humming box', day: 4, met: ['dae'], needs: ['lucia', 'minji', 'dae'], who: 'dash', lines: ['Parcel for you! There’s no name on it.', 'It just says “For the one who’s always listening”.'] },
  { id: 'napkin', name: 'The usual', day: 6, met: ['omar'], needs: [], who: 'omar', lines: ['I dug this up, right under your stall.', 'It’s somebody’s usual order. It must be years old.'] },
  { id: 'bribe', name: 'Ruby’s envelope', day: 12, met: ['viktor', 'ruby'], needs: ['viktor'], who: 'ruby', lines: ['Viktor eats here tonight. My second husband, darling.', 'Burn his dog, and this is yours.'] },
];
export const story = (id: StoryId): Story => STORIES.find((s) => s.id === id)!;

/** Who the parcel is for, and what everybody else makes of it once they have ordered. */
export const OWNER = 'dae';
export const HUMS: Record<string, string> = {
  dae: '…Do you hear that? No, listen.',
  lucia: 'That box is humming! It’s got a good beat, too.',
  minji: 'Is that box purring? It isn’t mine. I checked.',
  jun: 'Can I shake that box? Just once?',
  bex: 'Whoever owns that box has good taste. Or bees.',
  omar: 'Don’t look at me. I only dig things up.',
};
/** What somebody says when they are given it. */
export const THANKS: Record<string, string[]> = {
  dae: ['My beat box! I’ve looked everywhere for it.', 'You’re a good listener too, you know.'],
  minji: ['For me? It isn’t even my birthday!'],
  lucia: ['A box that keeps time! I’ll dance to it.'],
  jun: ['Finders keepers!'],
};
export const ANYBODY = ['For me? Well, if you’re sure…'];
export const NOT_MINE = 'That isn’t mine.';

/** Whoever used to run the stall, and what they always had. It can be made from the day the napkin turns up. */
export const USUAL: Ticket = { top: 'mozzarella', bottom: 'sausage', batter: 'classic', coating: 'potato', fry: 'golden', finish: ['sugar', 'mustard', 'parmesan'] };
export const STRANGER = {
  order: 'The usual, please.',
  hint: ['You don’t know it? I drew it for somebody once.', 'On a napkin, I think.'],
  shown: ['Well, well. You kept it.'],
  right: ['That’s it. That’s exactly how I used to make them.', 'This was my stall, you know.'],
  wrong: ['Close. But that isn’t the usual.', 'I’ll try you again another night.'],
};
export const VIKTOR = {
  burnt: ['Charcoal. It takes me back to my second wedding.'],
  fair: ['Not burnt! Ruby owes me ten dollars.', 'You keep it.'],
  told: ['She paid you to burn it? How very like her.', 'I’ll be keeping this. Thank you.'],
};

/** How each story can end, for the paper: dollars and stars that came of it, and who is in the photograph. */
export interface Ending { id: StoryId; at: string; title: string; text: string; who: string[]; pay?: number; star?: string }
/** `at` is how it ended. The parcel ends with whoever it was given to. */
export const endingOf = (id: StoryId, at: string, name: string): Ending => ({ id, at, ...write(id, at, name) });
function write(id: StoryId, at: string, name: string): Omit<Ending, 'id' | 'at'> {
  if (id === 'parcel') return at === OWNER
    ? { title: 'Lost beat box found', text: 'Dae says the stall has the best ears in the market.', who: [OWNER], pay: 15 }
    : { title: 'Who has the humming box?', text: `${name} was seen carrying it home. Dae is still looking for his.`, who: [at] };
  if (id === 'napkin') return at === 'right'
    ? { title: 'Old owner comes back', text: 'He asked for the usual, and he got it. “It’s in good hands,” he said.', who: ['stranger'], pay: 25 }
    : { title: 'Stranger leaves hungry', text: 'Nobody could make him his usual. He says he will be back.', who: ['stranger'] };
  return at === 'burnt'
    ? { title: 'Viktor served charcoal', text: 'Madame Ruby could be heard laughing from across the street.', who: ['ruby', 'viktor'], pay: 30 }
    : at === 'told'
    ? { title: 'Burnt dog plot uncovered', text: 'Viktor kept the envelope. Madame Ruby says it was a birthday card.', who: ['viktor', 'ruby'], star: 'viktor' }
    : { title: 'Viktor wins his bet', text: 'He told Madame Ruby this stall would never burn a dog for money.', who: ['viktor', 'ruby'], pay: 10, star: 'viktor' };
}

/** Every way a story can end, in the order the stamp book shows them. The parcel ends with whoever has it. */
export const ENDINGS: Record<StoryId, string[]> = { parcel: [OWNER, 'other'], napkin: ['right'], bribe: ['burnt', 'fair', 'told'] };
/** Which of those an ending was, or null while the story is still going. */
export const endingSlot = (id: StoryId, at: string): string | null => (id === 'parcel' && at !== 'held' ? (at === OWNER ? OWNER : 'other') : ENDINGS[id].includes(at) ? at : null);

/**
 * What is different for good because of how a story ended. Every story has to leave something like this behind, that can't be
 * had any other way, as well as its stamp. `who` is somebody it is about.
 */
export type Reward =
  | { kind: 'song' | 'recipe' | 'sign'; name: string; text: string }
  | { kind: 'friend' | 'foe' | 'away' | 'hum'; who: string; name: string; text: string };
export function rewardsOf(id: StoryId, at: string, name: string): Reward[] {
  const { friend, ally, foe, away } = BALANCE.stories;
  const more = (k: number) => `${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}% tips`;
  const friendly = (who: string, called: string, k: number): Reward => ({ kind: k > 1 ? 'friend' : 'foe', who, name: called, text: `${more(k)}, for good` });
  if (id === 'parcel') return at === OWNER
    ? [{ kind: 'song', name: 'Dae’s song', text: 'Made with his beat box. It’s yours to play' }]
    : [{ kind: 'hum', who: at, name: `${name} hums`, text: 'You’ll hear it whenever they visit' }];
  if (id === 'napkin') return at === 'right'
    ? [{ kind: 'recipe', name: 'The Old Owner’s Usual', text: 'The best special there is' }, { kind: 'sign', name: 'The first sign', text: 'Hang it up under Decorate' }]
    : [];
  return at === 'burnt'
    ? [friendly('ruby', 'Madame Ruby', friend), { kind: 'away', who: 'viktor', name: 'Viktor', text: `Stays away for ${away} nights` }]
    : [friendly('viktor', 'Viktor', at === 'told' ? ally : friend), friendly('ruby', 'Madame Ruby', foe)];
}

/** What people say about it on later visits, once they have ordered. */
export const AFTERWARDS: Record<string, string[]> = {
  lost: ['Some nights I still hear my box. Humming.', 'Somebody is humming my song. I know it.'],
  hum: ['Hmm, hmm, hmmm… it’s catchy, isn’t it?', 'It never stops humming. I sleep like a baby.'],
  rubyGlad: ['There’s my favourite cook.', 'Still charcoal on his teeth, darling.'],
  rubyCold: ['I had such hopes for you.', 'Cook it properly. You do love that.'],
  viktorGlad: ['The honest cook. My usual table, please.', 'I tell everyone about this stall.'],
  viktorHurt: ['Not burnt this time, if you please.', 'I nearly didn’t come back.'],
};
