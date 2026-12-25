import type { FestivalId } from './festivals';
import type { Temper } from './looks';
import type { TwistId } from './nights';

/**
 * Who can say a part: somebody in particular by id, anybody of a temper, somebody on their very first visit, or
 * anybody at all. People are only picked out by id once they have been before.
 */
export type Role = 'any' | 'new' | Temper | (string & {});

/** A few lines between two people standing next to each other. The first of the cast speaks first, and they take turns. */
export interface Chat {
  /** Kept in the save once it has been heard, so never change or reuse one. */
  id: string;
  cast: [Role, Role];
  lines: string[];
  /** Only on this festival or kind of night. */
  night?: FestivalId | TwistId;
  // For telling a story over several nights. Idle chatter needs none of these.
  /** Not before this day. */
  day?: number;
  /** Only on a later night than the one when all of these were heard. */
  after?: string[];
  /** Never said again once it has been heard. */
  once?: boolean;
}

const c = (id: string, first: Role, second: Role, ...lines: string[]): Chat => ({ id, cast: [first, second], lines });
const on = (night: FestivalId | TwistId, ...of: Parameters<typeof c>): Chat => ({ ...c(...of), night });

/** Lines are up to 60 letters. Anything `any` says has to suit everybody, on any night. */
export const CHATTER: Chat[] = [
  c('smell', 'any', 'any', 'Smells amazing, doesn’t it?', 'I followed it from three streets away.'),
  c('crunch', 'any', 'any', 'What are you getting?', 'Whatever makes the loudest crunch.'),
  c('from-the-top', 'any', 'any', 'Do you eat it from the top?', 'Is there another way?', 'I’ve seen things.'),
  c('sugar', 'any', 'any', 'Sugar on a corn dog. Too much?', 'Never too much.'),
  c('ketchup', 'any', 'any', 'Ketchup or mustard?', 'Don’t start a fight in line.'),
  c('only-look', 'any', 'any', 'I told myself I’d only look.', 'Nobody only looks.'),
  c('cheese-pull', 'any', 'any', 'How long can a cheese pull get?', 'My record is one whole arm.'),
  c('dinner', 'any', 'any', 'I skipped dinner for this.', 'This IS dinner.'),
  c('sizzle', 'any', 'any', 'Is that sizzle for us?', 'I hope so. I’ve named it.'),
  c('faint', 'any', 'any', 'Save my spot if I faint?', 'From hunger?', 'From the smell.'),
  c('sticks', 'any', 'any', 'Do you keep the stick?', 'There’s a tin for those.', 'So I shouldn’t have forty at home?'),
  c('messy', 'any', 'any', 'My friend says these are too messy.', 'Get a better friend.'),
  c('just-one', 'any', 'any', 'Who stops at just one?', 'People with no plans.'),
  c('corner', 'any', 'any', 'I’m going to save half for later.', 'You’ll finish before the corner.'),
  c('neon', 'any', 'any', 'These signs make everyone look good.', 'Speak for yourself. I looked good already.'),
  c('burnt-tongue', 'any', 'any', 'I always burn my tongue.', 'Have you tried waiting?', 'Have YOU?'),

  c('busy', 'new', 'any', 'Is it always this busy?', 'Only when the smell gets out.'),
  c('tips', 'new', 'any', 'First time here. Any tips?', 'Don’t wear white.'),
  c('lovely-line', 'sunny', 'grumpy', 'Isn’t this lovely?', 'It’s a line.', 'It’s a lovely line!'),
  c('slow-line', 'gloomy', 'sunny', 'I always pick the slow line.', 'There’s only one line!', 'Exactly.'),
  c('off-a-stick', 'snooty', 'any', 'I don’t normally eat off a stick.', 'The first one changes you.'),
  c('friday', 'tired', 'any', 'Is it Friday yet?', 'Would it help if I said yes?', 'A little.'),
  c('rumble', 'shy', 'any', '…Your stomach is rumbling.', 'I think that’s yours.', '…Oh.'),
  c('secret-menu', 'sly', 'any', 'What if I said there’s a secret menu?', 'Is there?', 'No. But you believed me.'),
  c('no-rush', 'content', 'any', 'No rush. The lights are pretty.', 'The smell’s prettier.'),

  on('rain', 'umbrella', 'any', 'any', 'Is your umbrella big enough for two?', 'It’s barely big enough for me.'),
  on('rain', 'wet-socks', 'any', 'any', 'My socks are soaked.', 'Hot food fixes socks.', 'Does it?', 'No, but you stop caring.'),
  on('lantern', 'wish', 'any', 'any', 'Did you make a wish on a lantern?', 'I wished for a shorter line.'),
  on('critic', 'act-natural', 'any', 'any', 'I heard there’s a food critic about.', 'Act natural.', 'This IS how I stand.'),
  on('blackout', 'dark', 'any', 'any', 'Who turned the lights off?', 'It’s romantic.', 'I’m standing on someone’s foot.', 'Mine.'),
  on('stroll', 'nowhere', 'any', 'any', 'I’ve got nowhere to be tonight.', 'Then you’re right on time.'),
  on('quick', 'four-minutes', 'any', 'any', 'I’ve only got four minutes.', 'Then why are we chatting?'),
  on('craving', 'same-thing', 'any', 'any', 'Is everybody ordering the same thing?', 'I dreamt about it last night.', '…So did I.'),
  on('quiet', 'too-loud', 'any', 'any', 'Quiet tonight.', 'Shh. You’ll ruin it.'),
  on('crispy', 'hear-it', 'any', 'any', 'I can hear the crunch from here.', 'That’s my favourite song.'),
  on('picky', 'layers', 'any', 'any', 'I counted the layers on my last one.', 'And?', 'I’d like to count them again.'),

  c('homework', 'minji', 'jun', 'Did you finish the maths homework?', 'There was maths homework?', 'Oh no.'),
  c('rain-sounds', 'dae', 'kofi', 'What are you listening to?', 'Rain sounds. You?', '…Also rain sounds.'),
  c('rematch', 'halmoni', 'harabeoji', 'You still owe me a board game.', 'I owe you a rematch. I won.', 'That’s not how I remember it.'),
  c('boots', 'omar', 'gus', 'Long shift?', 'Twelve hours. My boots are asleep.', 'Mine retired last week.'),
  c('this-big', 'gus', 'sanna', 'Caught a fish THIS big on Sunday.', 'Last week it was smaller.', 'It’s still growing.'),
  c('stand-still', 'elliot', 'nari', 'Can you stand still? I’m sketching.', 'I am standing still.', 'You blinked.'),
  c('standing-up', 'viktor', 'ruby', 'I never eat standing up. Except here.', 'Darling, nobody will hear it from me.'),
  c('twelve', 'bomi', 'farah', 'Take my picture?', 'That’s eleven this week.', 'Twelve is my lucky number.'),
  c('comfortable', 'mei', 'bex', 'Is that hairstyle comfortable?', 'Is that frown?', '…Fair.'),
  c('better-sport', 'winnie', 'jun', 'Baseball is clearly the better sport.', 'You mostly just stand around.', 'Yes. With snacks.'),
  c('surf', 'tui', 'haneul', 'Cheer up, there’s good surf tomorrow!', 'It’ll probably rain.', 'Rain’s just surf from above.'),
  c('tuesday', 'dash', 'omar', 'When will you finish digging up my road?', 'Tuesday.', 'Which Tuesday?'),
  c('hi', 'sooah', 'yeon', '…Hi.', '…Hi.', 'This is nice.'),
  c('dancing', 'lucia', 'marisol', 'Come dancing with me on Saturday!', 'I don’t dance. I make an entrance.'),
  c('bus', 'harabeoji', 'jun', 'At your age I ran here every night.', 'Wasn’t there a bus?', 'There was. I was chasing it.'),
  c('drawing', 'viktor', 'elliot', 'And what does the drawing say?', 'It says I’m hungry.'),
  c('grading', 'priya', 'nari', 'You look like you need a holiday.', 'I need two. One to sleep through.'),
  c('late', 'goh', 'any', 'My watch says seven minutes past.', 'Past what?', 'Past patient.'),
  c('pearls', 'ruby', 'bomi', 'Are those pearls real?', 'Are yours?', '…Lovely evening, isn’t it?'),
  c('just-hungry', 'minji', 'luna', 'Wait. Are you Luna Vox?', 'Shh. Tonight I’m just hungry.'),
  c('improve', 'bok', 'halmoni', 'I could improve this recipe, you know.', 'You said that about my kimchi. Twice.'),
  c('parrot-talk', 'jun', 'pyo', 'Does your parrot talk?', 'Aye. Mostly about cheese.'),
  c('too-thin', 'halmoni', 'titan', 'You’re too thin. Eat more.', 'I weigh a hundred and forty kilos.', 'Like I said.'),
  c('polite', 'sooah', 'titan', '…You’re very big.', 'You’re very polite.', '…Thank you.'),
];
