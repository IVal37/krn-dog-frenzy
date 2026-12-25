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

/** Every conversation that only this person could have, because they are named in it. */
export const voicesOf = (who: string): Chat[] => CHATTER.filter((x) => x.cast.includes(who));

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
  c('pearls', 'ruby', 'bomi', 'Are those pearls real?', 'Are yours?', '…Lovely evening, isn’t it?'),
  c('just-hungry', 'minji', 'luna', 'Wait. Are you Luna Vox?', 'Shh. Tonight I’m just hungry.'),
  c('improve', 'bok', 'halmoni', 'I could improve this recipe, you know.', 'You said that about my kimchi. Twice.'),
  c('parrot-talk', 'jun', 'pyo', 'Does your parrot talk?', 'Aye. Mostly about cheese.'),
  c('too-thin', 'halmoni', 'titan', 'You’re too thin. Eat more.', 'I weigh a hundred and forty kilos.', 'Like I said.'),
  c('polite', 'sooah', 'titan', '…You’re very big.', 'You’re very polite.', '…Thank you.'),

  // What people will tell anybody. These, and those above, are what the Gossip page of the stamp book collects.
  c('minji-library', 'minji', 'any', 'I told my mum I’m at the library.', 'Is this the library?', 'It is now.'),
  c('minji-lucky-bow', 'minji', 'any', 'I own nine bows. This is the lucky one.', 'What’s it brought you?', 'Cheese, mostly.'),
  c('dae-silence', 'dae', 'any', 'There’s nothing playing in these headphones.', 'Then why wear them?', 'People tell me less.'),
  c('dae-song', 'dae', 'any', 'I’m making a song out of this street.', 'Is the sizzle in it?', 'The sizzle IS the song.'),
  c('lucia-salsa', 'lucia', 'any', 'I teach salsa on Thursdays.', 'I’ve got two left feet.', 'Good. Then they match.'),
  c('lucia-nine-hours', 'lucia', 'any', 'I once danced for nine hours straight.', 'Why did you stop?', 'I smelled this place.'),
  c('jun-five-goals', 'jun', 'any', 'I scored five goals today.', 'Who was in goal?', '…My little cousin.'),
  c('jun-plaster', 'jun', 'any', 'This plaster? I fought a bear.', 'Really?', 'I fell off a gate.'),
  c('bex-knitting', 'bex', 'any', 'Don’t tell anyone, but I knit.', 'What do you knit?', 'Tiny jackets. For my cat.'),
  c('bex-band', 'bex', 'any', 'My band’s called Burnt Batter.', 'Are you any good?', 'We’re loud.'),
  c('omar-bridge', 'omar', 'any', 'I built that bridge by the station.', 'I cross it every day!', '…Keep left.'),
  c('omar-coffees', 'omar', 'any', 'Six coffees since breakfast.', 'How do you sleep?', 'On my break.'),
  c('winnie-teeth', 'winnie', 'any', 'I once caught a ball with my teeth.', 'On purpose?', 'I say yes.'),
  c('winnie-practice', 'winnie', 'any', 'My coach thinks I’m at practice.', 'What are you practising?', 'Eating fast.'),
  c('sooah-poems', 'sooah', 'any', '…I write poems about food.', 'Read me one?', '…“Cheese. Please.” The end.'),
  c('sooah-robot', 'sooah', 'any', '…I wave at the delivery robot.', 'Does it wave back?', '…It blinked once.'),
  c('kofi-records', 'kofi', 'any', 'I own four hundred records.', 'What do you play them on?', '…I’m saving up.'),
  c('kofi-b-flat', 'kofi', 'any', 'That sizzle is in B flat.', 'You can tell?', 'No, but I say it well.'),
  c('halmoni-recipe', 'halmoni', 'any', 'My kimchi recipe goes to the grave with me.', 'Not even a hint?', 'Cabbage.'),
  c('halmoni-debts', 'halmoni', 'any', 'Three people here owe me money.', 'Am I one of them?', 'Do you feel like one?'),
  c('nari-last-page', 'nari', 'any', 'I always read the last page first.', 'That’s terrible!', 'Everyone’s fine. Don’t worry.'),
  c('nari-overdue', 'nari', 'any', 'I have a library book nineteen years overdue.', 'Take it back!', 'I’m not finished.'),
  c('marisol-raw-chilli', 'marisol', 'any', 'I eat a raw chilli every morning.', 'Doesn’t it hurt?', 'That’s how I know I’m awake.'),
  c('marisol-roses', 'marisol', 'any', 'Somebody sends me roses every Friday.', 'Who?', 'Me. I have excellent taste.'),
  c('viktor-restaurant', 'viktor', 'any', 'I own a restaurant. I’ve never eaten there.', 'Why not?', 'I’ve seen the kitchen.'),
  c('viktor-chess', 'viktor', 'any', 'I lost at chess once. In 1998.', 'Who won?', 'We do not speak of that child.'),
  c('priya-marigolds', 'priya', 'any', 'I grow marigolds on the bus stop roof.', 'That was YOU?', 'Somebody had to.'),
  c('priya-shoes', 'priya', 'any', 'I can tell your mood from your shoes.', 'So what’s mine?', 'Hungry.'),
  c('haneul-cloud', 'haneul', 'any', 'A cloud’s been following me since Monday.', 'Which one?', 'You’d better stand back.'),
  c('haneul-gerald', 'haneul', 'any', 'I give the clouds names.', 'What’s that one called?', 'Gerald. We’re not close.'),
  c('gus-prize-fish', 'gus', 'any', 'My prize fish? I bought it in a shop.', 'You didn’t catch it?', 'I caught the bus home with it.'),
  c('gus-worms', 'gus', 'any', 'I name every worm I dig up.', 'And then you fish with them?', '…We don’t discuss that.'),
  c('mei-trolleys', 'mei', 'any', 'I return shopping trolleys that aren’t mine.', 'How many today?', 'Fourteen.'),
  c('mei-council', 'mei', 'any', 'I wrote to the council about this line.', 'What did they say?', 'They’re standing in it.'),
  c('harabeoji-champion', 'harabeoji', 'any', 'I was spinning top champion in 1961.', 'Is there a trophy?', 'It’s holding my door open.'),
  c('harabeoji-eighty', 'harabeoji', 'any', 'I tell everyone I’m eighty.', 'How old are you?', 'Seventy-four. I look great for eighty.'),
  c('sanna-river', 'sanna', 'any', 'I swim in the river every morning.', 'Even in winter?', 'Winter’s when it’s good.'),
  c('sanna-quiet-life', 'sanna', 'any', 'I moved here for the quiet.', 'To a night market?', 'I was badly informed.'),
  c('tui-surfboard', 'tui', 'any', 'My surfboard has its own bedroom.', 'Where do you sleep?', 'In the bath. It’s like waves.'),
  c('tui-fish', 'tui', 'any', 'Don’t laugh. I’m scared of fish.', 'But you surf!', 'Why do you think I stay on top?'),
  c('yeon-kite', 'yeon', 'any', '…My kite got away in spring.', 'Did you find it?', '…It never writes.'),
  c('yeon-sewing', 'yeon', 'any', '…I sew all my own clothes.', 'They’re lovely.', '…There’s a pin in here somewhere.'),
  c('dash-parcel', 'dash', 'any', 'I’ve got a parcel with no address on it.', 'What’s inside?', 'It hums.'),
  c('dash-record', 'dash', 'any', 'Right across town in two minutes. My record.', 'How?', 'I’d rather not say. Ask the ducks.'),
  c('farah-blinked', 'farah', 'any', 'I’ve got a photo of everyone in this line.', 'Can I see mine?', 'You blinked.'),
  c('farah-food-photos', 'farah', 'any', 'I never photograph my food.', 'Why not?', 'It never lasts long enough.'),
  c('bomi-followers', 'bomi', 'any', 'I have a follower in every country.', 'Even the small ones?', 'ESPECIALLY the small ones.'),
  c('bomi-chandelier', 'bomi', 'any', 'My dog’s room is bigger than mine.', 'Are you jealous?', 'It has a chandelier.'),
  c('elliot-soup', 'elliot', 'any', 'I sold a painting today.', 'Congratulations!', 'To my mum. For soup.'),
  c('elliot-brown', 'elliot', 'any', 'I only paint in brown.', 'Is that a style?', 'It’s the only tube I have left.'),
  c('late', 'goh', 'any', 'My watch says seven minutes past.', 'Past what?', 'Past patient.'),
  c('goh-meeting', 'goh', 'any', 'My staff think I’m in a meeting.', 'With who?', 'With mustard.'),
  c('goh-grandad', 'goh', 'any', 'This watch was my grandfather’s.', 'Does it keep time?', 'No. But neither did he.'),
  c('ruby-four-times', 'ruby', 'any', 'I’ve been married four times, darling.', 'Which was the best?', 'The third cake.'),
  c('ruby-card-game', 'ruby', 'any', 'I won my ruby in a card game.', 'Were you lucky?', 'I was sitting by a mirror.'),
  c('luna-real-name', 'luna', 'any', 'My real name is Kim Bok-soon.', 'That’s lovely!', 'Tell nobody.'),
  c('luna-big-hit', 'luna', 'any', 'I wrote my biggest hit in this line.', 'Which one?', '“Hold the Mustard.”'),
  c('bok-research', 'bok', 'any', 'I tell people I’m here for research.', 'And really?', 'I had two last night. For research.'),
  c('bok-onions', 'bok', 'any', 'I have never once cried over an onion.', 'Never?', 'I make somebody else chop them.'),
  c('pyo-bus-nine', 'pyo', 'any', 'I’ve no ship. I came on the number 9 bus.', 'With the parrot?', 'Half fare.'),
  c('pyo-treasure', 'pyo', 'any', 'I buried treasure near here.', 'Where?', 'If I knew, would I be in line?'),
  c('titan-mask', 'titan', 'any', 'Nobody knows my face under this mask.', 'I saw you at the bakery.', 'That was ANOTHER giant.'),
  c('titan-weddings', 'titan', 'any', 'I always cry at weddings.', 'That’s sweet.', 'I’m never invited.'),
  c('critic-never-here', 'critic', 'any', 'I was never here.', 'You’re writing that down.', 'I’m writing that I was never here.'),
  c('critic-three-stars', 'critic', 'any', 'I gave my own mother three stars.', 'Out of five?', 'Out of ten.'),
  c('critic-last-meal', 'critic', 'any', 'I haven’t enjoyed a meal in fifteen years.', 'What was the last one?', 'It smelled exactly like this.'),
];
