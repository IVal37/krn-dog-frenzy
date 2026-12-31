import type { Ticket } from '../logic/tickets';
import type { Song } from '../music';
import { BALANCE } from './balance';
import { MOON } from './customers';

/**
 * A story, and what is left on the counter in it: a humming parcel, a napkin with a drawing on it, an envelope of money, a torn
 * photo, a letter that is fifteen years late, a band's demo tape, a tip jar that somebody has been at, or a petition to save the street.
 */
export type KeepsakeId = 'parcel' | 'napkin' | 'bribe' | 'letter' | 'band' | 'thief' | 'half' | 'street';
/** The shop is a story too: whoever had it before, and what they left behind in it. It is told in `fixup.ts`. */
export type StoryId = KeepsakeId | 'shop';

export interface Story {
  id: KeepsakeId;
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
  /** A cutscene that is played instead of them saying anything at the counter. */
  scene?: 'dug' | 'letter' | 'offer' | 'photoOne' | 'photoTwo' | 'photoThree';
  /** Nothing has to be done about it on the night, so it can begin on a hurried one as well. */
  light?: boolean;
  /** Part of how the game ends, so nothing else gets in its way once it is due. */
  last?: boolean;
}

/** In the order they are told. Lines are up to 60 letters, like everything people say. */
export const STORIES: Story[] = [
  { id: 'parcel', name: 'The humming box', day: 4, met: ['dae'], needs: ['lucia', 'minji', 'dae'], who: 'dash', lines: ['Parcel for you! There’s no name on it.', 'It just says “For the one who’s always listening”.'] },
  { id: 'napkin', name: 'The usual', day: 6, met: ['omar'], needs: [], who: 'omar', lines: [], scene: 'dug', light: true },
  { id: 'band', name: 'Burnt Batter', day: 10, met: ['bex', 'kofi', 'sooah'], needs: [], who: 'bex', lines: ['My band needs beats and records.', 'Play our tape to anyone who’s got them.'] },
  { id: 'letter', name: 'Fifteen years late', day: 13, met: [], needs: [], who: 'dash', lines: [], scene: 'letter', light: true },
  { id: 'half', name: 'Half a photo', day: 16, met: ['halmoni', 'nari'], needs: ['halmoni'], who: 'nari', lines: ['…This fell out of a library book.', 'Isn’t that your shop behind him?'] },
  { id: 'thief', name: 'The tip jar thief', day: 21, met: ['mei', 'bex'], needs: ['bex'], who: 'mei', lines: [], scene: 'photoOne', light: true },
  { id: 'bribe', name: 'Ruby’s envelope', day: 26, met: ['viktor', 'ruby'], needs: ['viktor'], who: 'ruby', lines: ['Viktor eats here tonight. My second husband, darling.', 'Burn his dog, and this is yours.'] },
  { id: 'street', name: 'Save the street', day: 29, met: ['goh'], needs: [], who: 'goh', lines: [], scene: 'offer', light: true, last: true },
];
export const story = (id: KeepsakeId): Story => STORIES.find((s) => s.id === id)!;
/** Who brings the second and third photos of the thief. Whoever they blame is there on the night, to be asked about it. */
export const PHOTOS: Pick<Story, 'who' | 'needs' | 'scene'>[] = [{ who: 'viktor', needs: ['ruby'], scene: 'photoTwo' }, { who: 'bok', needs: ['halmoni'], scene: 'photoThree' }];
/** Every story in the order of the stamp book. */
export const TOLD: { id: StoryId; name: string }[] = [{ id: 'shop', name: 'The old shop' }, ...STORIES];

/** Who the parcel is for. */
export const OWNER = 'dae';
/** What people make of whatever is on the counter, once they have ordered. */
export const REMARKS: Partial<Record<KeepsakeId, Record<string, string>>> = {
  parcel: {
    dae: '…Do you hear that? No, listen.',
    lucia: 'That box is humming! It’s got a good beat, too.',
    minji: 'Is that box purring? It isn’t mine. I checked.',
    jun: 'Can I shake that box? Just once?',
    bex: 'Whoever owns that box has good taste. Or bees.',
    omar: 'Don’t look at me. I only dig things up.',
  },
  half: { minji: 'Who tears a photo in half? That’s so sad.', halmoni: 'What’s that you’ve got… Never mind. One dog, dear.' },
  street: { minji: 'They want to close the street?! Where do I sign?', omar: 'I laid half this street. Nobody’s knocking it down.', dash: 'No street, no deliveries. Got a pen?', viktor: 'Sell this street? Over my dead tie.', bex: 'No street, no gigs. I’m signing it twice.' },
  letter: { nari: 'I’d read the last line first.', viktor: 'One should never open old letters. I always do.' },
  // Some of these are clues, and some of them only sound guilty.
  thief: {
    minji: 'It wasn’t me! …Why did I say that?',
    bex: 'Everyone looks at the one with the mohawk.',
    mei: 'It was Bex. I don’t need proof, I have a grudge.',
    viktor: 'Count your spoons when Ruby leaves.',
    ruby: 'Viktor said WHAT? I only steal husbands, darling.',
    bok: 'Ask Halmoni Park where she was last night!',
    gus: 'Something had half my bait, too. Left the hook.',
    halmoni: 'In my day, thieves had two legs.',
    sooah: '…I heard little footsteps. Very little.',
    dash: 'I’m fast. I’m not THAT fast.',
    omar: 'There were paw prints in my wet cement. Again.',
    jun: 'I’ll catch them! What do they look like?',
  },
};
/** What somebody else says when they are given it. The right person has a cutscene, in `cutscenes.ts`. */
export const THANKS: Record<string, string[]> = {
  minji: ['For me? It isn’t even my birthday!'],
  lucia: ['A box that keeps time! I’ll dance to it.'],
  jun: ['Finders keepers!'],
};
export const ANYBODY = ['For me? Well, if you’re sure…'];
/** What people say when they are held out something that isn't for them, which points to whoever it is for. */
/** What they say when it is clearly not for them. For the tip jar it is what they say to being accused. */
export const HINTS: Record<KeepsakeId, { own: Record<string, string>; any: string[] }> = {
  parcel: {
    own: {
      minji: 'Not mine! The boy with the headphones, maybe?',
      lucia: 'I wish! That’s headphones boy’s kind of beat.',
      jun: 'Not mine. Headphones guy hums that all day!',
      bex: 'Nope. Try the guy in the teal headphones.',
      omar: 'I’d only bury it. Who’s always got headphones on?',
      kofi: 'Wrong headphones! Mine are gold. His are teal.',
    },
    any: ['Not mine. Isn’t there a boy who lives in headphones?', 'No, but I’ve seen who hums that. Big headphones.', 'Not me. Who never takes his headphones off?'],
  },
  napkin: {
    own: { omar: 'I only dug it up! It’s been down there for years.', harabeoji: 'Not mine. But I’ve had one of those, years ago.' },
    any: ['Not mine. Doesn’t somebody just ask for “the usual”?', 'I can’t draw. Nice hat in the corner, though!', 'Not my order. Is that a little green hat?'],
  },
  bribe: {
    own: { ruby: 'Put that away, darling! It’s about Viktor.' },
    any: ['Not mine! Isn’t that Ruby’s seal? Ask Viktor.', 'Money? I wish. Show the man in the pinstripes.', 'Not for me. Viktor would want to know about that.'],
  },
  half: {
    own: {
      nari: '…It was in a cookbook. Page of corn dogs.',
      yeon: '…That sleeve is hand sewn. Purple, with flowers.',
      harabeoji: 'Ha! Those two. Ask her yourself. I value my life.',
      viktor: 'That stall? I was still washing dishes back then.',
    },
    any: ['Before my time. Ask somebody with grey hair?', 'I don’t know him. Who wears purple flowers like that?', 'Whose arm is that? Nice sleeve.'],
  },
  street: {
    own: { goh: 'I’ve made up my mind. …Is my dog ready?' },
    any: ['I’ll sign it! Dog first, though.', 'Feed me well and I’ll sign anything.', 'Save the street? Save my dog first!'],
  },
  letter: {
    own: { critic: 'That seal… My dog first. Then we’ll talk.', dash: 'I only carry them. Fifteen years late, but still.', nari: '…Whoever wrote this uses a very good pen.' },
    any: ['It isn’t for me. It’s for the shop.', 'Fancy seal. Is that a pen nib?', 'Who still writes letters? With a real pen?'],
  },
  band: {
    own: {
      lucia: 'I only dance to it! Dae makes beats, though.',
      minji: 'I only play the triangle! Dae’s always tapping.',
      viktor: 'This is noise. That man Kofi collects noise.',
      halmoni: 'Turn it up, dear. No, I don’t play.',
      jun: 'I can clap! No? Then ask Kofi. He’s got records.',
      omar: 'I only play the jackhammer. Ask the headphones lads.',
      nari: '…Too loud for me. Kofi brings records to the library.',
    },
    any: ['Not me. Who’s always got headphones on?', 'I only clap. Dae’s the one with the beat box.', 'Not me. But Kofi owns four hundred records.'],
  },
  thief: {
    own: {
      bex: 'Because of the hair? Look at the photo again!',
      minji: 'I was at the library! …Okay, I was here. Eating.',
      jun: 'I’d need a ladder! Those prints are tiny.',
      gus: 'With these hands? I’d never fit in the jar.',
      dash: 'I was across town. Ask the ducks.',
      ruby: 'Darling, I tip in rubies. Look lower down.',
      mei: 'ME? I’m the one who brought you the photo!',
      viktor: 'I do not take tips. I own a restaurant.',
      halmoni: 'I feed people, dear. I don’t rob them.',
      farah: 'I took the pictures! Look at them properly.',
    },
    any: ['Me?! I’m too tall to be in that photo!', 'I’d never! Whoever it is has very small hands.', 'It wasn’t me. Does it look like it has… ears?'],
  },
};
/** `n` is anything that differs between customers, so that they don't all say the same. */
/** The same for the tape, once all that the band is missing is a voice. */
export const VOICE_HINTS: typeof HINTS.band = {
  own: {
    lucia: 'I dance. Soo-ah knows every word, though.',
    minji: 'I can’t sing! Soo-ah hums when nobody’s looking.',
    halmoni: 'With this throat? Ask the quiet one, dear.',
    nari: '…Too loud for me. Soo-ah writes lovely words.',
  },
  any: ['I can’t sing a note. Isn’t there a pop star about?', 'Not me. But the shy one hums, you know.'],
};
export const hintFrom = (from: typeof HINTS.band, who: string, n: number): string => from.own[who] ?? from.any[n % from.any.length];

/** Whoever used to run the stall, and what they always had. It can be made from the day the napkin turns up. */
export const USUAL: Ticket = { top: 'mozzarella', bottom: 'sausage', batter: 'classic', coating: 'potato', fry: 'golden', finish: ['sugar', 'mustard', 'parmesan'] };
/** Until he has said who he is, that is all he ever talks about. For everything else there is `silent`. */
export const STRANGER = { order: 'The usual.', hint: ['…But what was it again?'], silent: ['…'],
  right: ['That’s the one. Just how I used to make it.'], wrong: ['Not quite. I’ll try you again another night.'] };
export const VIKTOR = {
  burnt: ['Charcoal. It takes me back to my second wedding.'],
  fair: ['Not burnt! Ruby owes me ten dollars.', 'You keep it.'],
};

/** Who can be in the band. One of each is enough, and either singer will do. The shy one has to be asked twice. */
export type Part = 'beats' | 'records' | 'voice';
export const PARTS: { id: Part; who: string[] }[] = [{ id: 'beats', who: ['dae'] }, { id: 'records', who: ['kofi'] }, { id: 'voice', who: ['luna', 'sooah'] }];
/** What Bex says the night after, once that is all they need. */
export const VOICE_WANTED = ['Beats, check. Records, check!', 'Now we need a voice. Somebody here can sing.'];
export const JOINING: Record<string, string> = { dae: 'Burnt Batter? I’m in. I’ll bring the beats.', kofi: 'Four hundred records, finally with a purpose.' };
export const SHY = { who: 'sooah', line: '…Me? No, no. …Is it a sad song?' };
/** Halmoni Park always wears this when she is asked about the photo, as it is the sleeve in it. */
export const WITNESS = 'halmoni';
export const PAIR = {
  /** Once it is in one piece. */
  joined: ['It fits! Who are those two?', 'They look so happy. Are they still friends?'],
  /** If it is one of them who is shown it. */
  own: { stranger: '…You found the rest of it.', halmoni: 'Not now, dear. He’s looking.' } as Record<string, string>,
  /** Whoever has eaten first. */
  first: { stranger: ['…That’s my usual. And is that…?'], halmoni: ['…I’d know that silly hat anywhere.'] } as Record<string, string[]>,
  wrong: { stranger: ['Not quite. …Perhaps another night.'], halmoni: ['Not tonight, dear. That dog was all wrong.'] } as Record<string, string[]>,
};
/** Mr. Goh, on a night without enough names. */
export const GOH_WAITS = ['Is that all of them? …You have one more night.'];
export const CRITIC_SAYS = { bad: ['For a moment I thought… No. It’s nothing.'] };
/** What it says in the letter. */
export const REVIEW = 'One bite, and I was a boy again. Perfect.';

/** How each story can end, for the paper: dollars and stars that came of it, and who is in the photograph. */
export interface Ending { id: StoryId; at: string; title: string; text: string; who: string[]; pay?: number; star?: string }
/** `at` is how it ended. The parcel ends with whoever it was given to. */
export const endingOf = (id: StoryId, at: string, name: string): Ending => ({ id, at, ...write(id, at, name) });
function write(id: StoryId, at: string, name: string): Omit<Ending, 'id' | 'at'> {
  if (id === 'parcel') return at === OWNER
    ? { title: 'Lost beat box found', text: 'Dae says the stall has the best ears in the market.', who: [OWNER], pay: 15 }
    : { title: 'Who has the humming box?', text: `${name} was seen carrying it home. Dae is still looking for his.`, who: [at] };
  if (id === 'napkin') return at === 'right'
    ? { title: 'Somebody knew his usual', text: `The man in the green hat is ${MOON}. Long ago, that shop was his.`, who: ['stranger'], pay: 25 }
    : { title: 'Stranger leaves hungry', text: 'Nobody could make him his usual. He will be back.', who: ['stranger'] };
  if (id === 'half') return { title: 'Old partners share a table', text: `Halmoni Park and ${MOON} opened that shop together. They are talking again.`, who: ['halmoni', 'stranger'], pay: 40 };
  if (id === 'street') return { title: 'Our street is not for sale', text: 'Mr. Goh read every name, tore up his offer, and signed at the bottom.', who: ['goh'], pay: 60 };
  if (id === 'letter') return { title: 'Critic Oh loved it all along', text: 'His review said “perfect”. It got lost in the post, and the old owner thought he never wrote one.', who: ['critic'], pay: 40 };
  if (id === 'band') return { title: 'Burnt Batter find a voice', text: at === 'luna' ? 'Nobody can say who the masked singer is. Everybody knows it is Luna Vox.' : 'Soo-ah whispered the first line. By the last one, the whole street was singing.', who: ['bex', at], pay: 20 };
  if (id === 'thief') return at === 'cat'
    ? { title: 'Tip jar thief has whiskers', text: 'The masked thief gave everything back, and seems to be staying.', who: [], pay: BALANCE.stories.stolen * 3 + 20 }
    : { title: `${name} didn’t do it`, text: `The real thief has whiskers. ${name} would like that in writing.`, who: [at], pay: BALANCE.stories.stolen * 3 };
  if (id === 'shop') return { title: 'The old shop shines again', text: 'Fifteen years in the dark, and now there are three of them in the picture.', who: ['stranger'], pay: 50 };
  return at === 'burnt'
    ? { title: 'Viktor served charcoal', text: 'Madame Ruby could be heard laughing from across the street.', who: ['ruby', 'viktor'], pay: 30 }
    : at === 'told'
    ? { title: 'Burnt dog plot uncovered', text: 'Viktor kept the envelope. Madame Ruby says it was a birthday card.', who: ['viktor', 'ruby'], star: 'viktor' }
    : { title: 'Viktor wins his bet', text: 'He told Madame Ruby this stall would never burn a dog for money.', who: ['viktor', 'ruby'], pay: 10, star: 'viktor' };
}

/** Stories that can end with anybody at all, and how they end if that goes well. */
const ANYONE: Partial<Record<StoryId, string>> = { parcel: OWNER, thief: 'cat' };
/** Whether how it ended is somebody's id, for looking up what they are called. */
export const endsWith = (id: StoryId, at: string): boolean => id in ANYONE && at !== 'cat' && at !== 'held';
/** Every way a story can end, in the order the stamp book shows them. */
export const ENDINGS: Record<StoryId, string[]> = { parcel: [OWNER, 'other'], napkin: ['right'], bribe: ['burnt', 'fair', 'told'], shop: ['whole'], letter: ['read'], band: ['luna', 'sooah'], thief: ['cat', 'other'], half: ['mended'], street: ['saved'] };
/** Which of those an ending was, or null while the story is still going. */
export const endingSlot = (id: StoryId, at: string): string | null => (id in ANYONE && at !== 'held' ? (at === ANYONE[id] ? at : 'other') : ENDINGS[id].includes(at) ? at : null);

/**
 * What is different for good because of how a story ended. Every story has to leave something like this behind, that can't be
 * had any other way, as well as its stamp. `who` is somebody it is about.
 */
export type Reward =
  | { kind: 'song'; song: Song; name: string; text: string }
  | { kind: 'sign' | 'photo' | 'mended' | 'review' | 'cat' | 'flags'; name: string; text: string }
  | { kind: 'recipe'; of: string; name: string; text: string }
  | { kind: 'live'; who: string; name: string; text: string }
  | { kind: 'friend' | 'foe' | 'away' | 'hum' | 'helper'; who: string; name: string; text: string };
export function rewardsOf(id: StoryId, at: string, name: string): Reward[] {
  const { friend, ally, foe, away } = BALANCE.stories;
  const more = (k: number) => `${k > 1 ? '+' : '−'}${Math.round(Math.abs(k - 1) * 100)}% tips`;
  const friendly = (who: string, called: string, k: number): Reward => ({ kind: k > 1 ? 'friend' : 'foe', who, name: called, text: `${more(k)}, for good` });
  if (id === 'parcel') return at === OWNER
    ? [{ kind: 'song', song: 'dae', name: 'Dae’s song', text: 'Made with his beat box. It’s yours to play' }]
    : [{ kind: 'hum', who: at, name: `${name} hums`, text: 'You’ll hear it whenever they visit' }];
  if (id === 'napkin') return at === 'right'
    ? [{ kind: 'recipe', of: 'stranger', name: 'The Usual', text: 'The best special there is' }, { kind: 'sign', name: 'The first sign', text: 'Hang it up under Decorate' }]
    : [];
  if (id === 'half') return [{ kind: 'mended', name: 'The whole photo', text: 'In the empty frame on your wall' }, { kind: 'recipe', of: 'founders', name: 'The Founders', text: 'His dog and hers, in one. Every bonus there is' },
    { kind: 'helper', who: 'halmoni', name: 'Halmoni Park helps', text: `Every third night she pours tea. People wait ${Math.round((BALANCE.stories.tea - 1) * 100)}% longer` }];
  if (id === 'street') return [{ kind: 'flags', name: 'The street’s flags', text: `Up over the street, for good. All tips +${Math.round(BALANCE.stories.street * 100)}%` }, friendly('goh', 'Mr. Goh', friend)];
  if (id === 'letter') return [{ kind: 'review', name: 'Five stars', text: `Framed on your wall. Rank points +${Math.round((BALANCE.stories.review - 1) * 100)}%, for good` }, friendly('critic', 'Critic Oh', friend)];
  if (id === 'band') return [{ kind: 'song', song: 'band', name: 'Burnt Batter', text: 'Their first single. It’s yours to play' }, { kind: 'live', who: at, name: 'Live at festivals', text: `Tips +${Math.round(BALANCE.stories.live * 100)}%, and ${at === 'luna' ? 'one more customer' : 'people are happy to wait'}` }];
  if (id === 'thief') return [{ kind: 'cat', name: 'A masked cat', text: 'Moves into the alley, and finds coins for you' }, ...(at === 'cat' ? [] : [friendly(at, name, foe)])];
  if (id === 'shop') return [{ kind: 'photo', name: 'His photograph', text: `On your wall. Customers wait ${Math.round((BALANCE.stories.photo - 1) * 100)}% longer, for good` }];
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
  half: ['He’s late. An hour, this time. Not fifteen years.', 'He still stands crooked. Look at that photo.'],
  goh: ['I’m in a meeting. If anybody asks.', 'I might buy a dog. Only a dog.'],
  letter: ['I still have that first bite in my notebook.', 'Fifteen years. It was worth the wait.'],
  band: ['Next festival, we’re loud. Bring earplugs.', 'We’ve got a fan! It’s my mum. But still!'],
  blamed: ['Counting your tips? I’m only looking at the menu.', 'I hope you’ve said sorry to your jar.'],
  viktorHurt: ['Not burnt this time, if you please.', 'I nearly didn’t come back.'],
};

/** What can be done with something on the counter, for beside it and for the top of the screen. */
const TASKS: Record<KeepsakeId, string> = { parcel: 'Tap the person it’s for', napkin: 'Tap the person whose usual this is', bribe: 'Burn it, don’t, or show Viktor', half: 'Who has the other half?', letter: 'Who signs a letter “O.”?', band: '', thief: 'Tap the thief, or wait for another photo', street: '' };
/** For the photo: on the night there is somebody to ask, and on the night that they both come. */
export const PHOTO_TASKS = { ask: 'Tap somebody who might know him', both: 'Get both of their orders right' };
export const signTask = (names: number): string => `Happy customers sign it. ${Math.min(names, BALANCE.stories.names)} of ${BALANCE.stories.names}`;
/** The third photo of the thief leaves no doubt about it. */
export const CAT_TASK = 'It’s a cat! Catch it after closing';
/** What people say if they are still accused then. */
export const CLEARLY = ['Me? That’s clearly a cat!', 'With those ears? That’s a cat!', 'I don’t have a tail. That’s a cat!'];
/** Whoever has already been blamed for it has more to say. */
export const CLEARLY_OWN: Record<string, string> = { bex: 'Ears! I TOLD you it wasn’t hair!', ruby: 'It’s a cat, darling. And it dresses better than Viktor.', halmoni: 'I’m eighty-one, dear. I don’t fit in a cat costume.', bok: 'I still say it’s a costume!', viktor: 'So it is a cat. I will not be telling Ruby.' };
/** What somebody says once they really have been accused, which is always a mistake. They say so, and why. */
export const WRONGLY = 'It wasn’t me! …I’m going to remember this.';
export const WRONGLY_OWN: Record<string, string> = { bex: 'It wasn’t me! Mei just hates my hair!', ruby: 'It wasn’t me, darling. Viktor blames me for rain.', halmoni: 'It wasn’t me, dear. Did Chef Bok put you up to this?' };
/** Under each photo, close up. */
export const CAPTIONS = ['Night one', 'Night two', 'Night three: it’s a cat!'];
const NEEDED: Record<Part, string> = { beats: 'beats', records: 'records', voice: 'a voice' };
/** `parts` is what the band is looking for tonight. */
export const taskOf = (id: KeepsakeId, parts: Part[]): string => (id === 'band' ? `Play the tape to find ${parts.map((p) => NEEDED[p]).join(', ').replace(/, ([^,]*)$/, ' and $1')}` : TASKS[id]);
