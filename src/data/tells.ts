import type { Role } from './chatter';

/** When a customer says something to the player: as they finish ordering, as they wait, or once they have eaten. */
export type Moment = 'order' | 'wait' | 'after';
/** How their food was. */
export type Verdict = 'good' | 'fine' | 'bad';

/** Something a customer tells the player, one bubble for each line. */
export interface Tell {
  /** Kept in the save once it has been heard, so never change or reuse one. */
  id: string;
  who: Role;
  when: Moment;
  lines: string[];
  /** Only said about food that was this good. */
  how?: Verdict;
}

type Say = string | string[];
const list = (say: Say): string[] => (typeof say === 'string' ? [say] : say);

/** One thing somebody says at each moment. What they say after eating is praise, so it waits for a good dog. */
const from = (who: string, order: Say, wait: Say, after: Say): Tell[] => [
  { id: `you-${who}-order`, who, when: 'order', lines: list(order) },
  { id: `you-${who}-wait`, who, when: 'wait', lines: list(wait) },
  { id: `you-${who}-after`, who, when: 'after', lines: list(after), ...(who === 'critic' ? {} : { how: 'good' as const }) },
];
const say = (when: Moment, id: string, who: Role, ...lines: string[]): Tell => ({ id: `you-${when}-${id}`, who, when, lines });
const ate = (how: Verdict, id: string, line: string): Tell => ({ id: `you-${how}-${id}`, who: 'any', when: 'after', how, lines: [line] });

/** Lines are up to 60 letters. None may sound like a change to the order, as the player would believe it. */
export const TELLS: Tell[] = [
  ...from('minji', 'If my mum asks, I ordered a salad.', 'I can wait. My homework can wait longer.', 'Ten out of ten. My best mark all week.'),
  ...from('dae', 'Say that back to me. It had a nice beat.', 'Don’t mind me. I’m recording the sizzle.', 'I’m naming a song after you.'),
  ...from('lucia', 'You move well back there. Do you dance?', 'I’m not impatient. I’m warming up.', 'My taste buds are doing the cha-cha!'),
  ...from('jun', 'I’m still growing, so this counts as medicine.', 'Bet you can’t make it in ten seconds.', 'Four bites! That’s a new record!'),
  ...from('bex', 'I look scary, but I do say thank you.', 'I like your sign. Very loud.', 'That crunch was louder than my band.'),
  ...from('omar', 'I’ve been thinking about this since six this morning.', 'Solid counter, this. I’d know.', 'Right. I could dig up another road now.'),
  ...from('winnie', 'Eye on the ball. And on the dog.', 'I’m timing you. No pressure!', ['Home run!', 'That means it was good.']),
  ...from('sooah', '…Sorry. Was that too loud?', '…I practised my order on the way here.', '…I’m going to write a poem about this.'),
  ...from('kofi', 'Good food has rhythm. You’ve got it.', 'Your fryer keeps better time than my drummer.', 'That one goes straight to number one.'),
  ...from('halmoni', 'You look thin. Do they let you eat here?', 'Stand up straight, dear. Mind your back.', 'Almost as good as mine. Almost.'),
  ...from('nari', 'Long day. You’re the best part of it.', 'Take your time. I brought a book.', 'Better than the last chapter. No spoilers.'),
  ...from('marisol', 'Make it with passion. I can taste if you don’t.', 'I don’t wait for just anybody, you know.', 'Magnificent. I may faint. Somebody catch me.'),
  ...from('viktor', 'I trust you have cooked for royalty.', 'I am not waiting. I am allowing you time.', ['Acceptable.', 'That is the kindest thing I have ever said.']),
  ...from('priya', 'How are your feet? You stand all night!', 'I’d plant marigolds along this counter.', 'Oh, that was lovely. I’ll tell the whole bus.'),
  ...from('haneul', 'I’ll probably drop it, but thank you.', 'No hurry. Nothing good lasts anyway.', ['I felt something.', 'I think it was happiness.']),
  ...from('gus', ['Would you take a fish for it?', 'Worth asking.'], 'Fishing teaches you patience. And lying.', 'I’ll tell everyone it was THIS big.'),
  ...from('mei', 'I hope you wrote that down neatly.', 'Your napkins were crooked. I fixed them.', ['No complaints.', 'I did look for some.']),
  ...from('harabeoji', 'In my day these cost one button.', 'I once waited nine years for a letter. This is nothing.', 'That made me feel seventy again.'),
  ...from('sanna', 'Is it warm here, or am I just from the north?', 'Back home we’d be singing by now.', 'So good I could swim home. I might.'),
  ...from('tui', 'No worries, no rush, no sharing.', 'Waves come when they come. So do snacks.', 'That was the perfect wave. On a stick.'),
  ...from('yeon', '…I like your apron.', '…I’m fine. I’m counting the lights.', '…I smiled. Did you see?'),
  ...from('dash', 'I’ve got four deliveries after this one.', 'I’m jogging on the spot. You can’t see my feet.', 'Gone already? That was fast, even for me.'),
  ...from('farah', 'Hold that pose. No, the tired one.', 'Your counter has wonderful light.', 'I’ll remember that one without a photo.'),
  ...from('bomi', 'Should I call you chef, or just genius?', 'I told two million people I’m standing here.', 'Five stars. And I only ever give four.'),
  ...from('elliot', ['Can I pay you in paintings?', 'Everyone says that.'], 'I’m drawing you. You’ve got tired eyebrows.', 'THAT was art. I’m almost jealous.'),
  ...from('goh', 'If my office calls, you never saw me.', 'I bill by the minute, you know.', 'Approved. I’d sign anything right now.'),
  ...from('ruby', 'Darling, cook as if I were famous.', 'I’ve kept kings waiting. I suppose it’s fair.', 'I’d marry that, darling. I’ve married worse.'),
  ...from('luna', 'Act normal. I’m in disguise.', 'Three fans walked by. Not one looked up.', ['Encore!', 'Sorry. Habit.']),
  ...from('bok', 'I’ll be watching your hands. Professionally.', 'Mm. I’d have held that spoon differently.', 'Who taught you that? Never mind. I’ll steal it.'),
  ...from('pyo', 'Keep your voice down. The parrot’s listening.', ['A captain never rushes the cook.', 'It ends badly at sea.'], 'Better than treasure, and easier to find.'),
  ...from('titan', 'Sorry if I’m blocking your lights.', 'I’m being very gentle with your counter.', 'That beat me fair and square.'),
  ...from('critic', 'Pretend I’m nobody. Nobody important.', 'Ignore the notebook. It’s a shopping list.', ['I have written down one word.', 'No, you can’t see it.']),

  say('order', 'all-day', 'any', 'I’ve been looking forward to this all day.'),
  say('order', 'everything', 'any', 'That’s everything. I think. Yes. That’s it.'),
  say('order', 'too-fast', 'any', 'I said that too fast, didn’t I?'),
  say('order', 'judge', 'any', 'Please don’t judge me.'),
  say('order', 'practised', 'any', 'I practised saying that in the mirror.'),
  say('order', 'watering', 'any', 'My mouth’s watering already.'),
  say('order', 'first-time', 'new', 'It’s my first time. I’m a bit excited.'),
  say('order', 'sent', 'new', 'My friend sent me. No pressure.'),
  say('order', 'sunny', 'sunny', 'Thank you! You’re wonderful!'),
  say('order', 'content', 'content', 'Lovely. No hurry.'),
  say('order', 'shy', 'shy', '…That’s all. Sorry.'),
  say('order', 'sly', 'sly', 'You didn’t hear it from me.'),
  say('order', 'tired', 'tired', 'Sorry. Was I ordering or dreaming?'),
  say('order', 'gloomy', 'gloomy', 'It’s the only good thing in my week.'),
  say('order', 'grumpy', 'grumpy', 'And no singing.'),
  say('order', 'snooty', 'snooty', 'Do try to make it look expensive.'),

  say('wait', 'this-side', 'any', 'It smells even better from this side.'),
  say('wait', 'mine', 'any', 'Is that one mine? What about that one?'),
  say('wait', 'easy', 'any', 'You make that look easy.'),
  say('wait', 'stomach', 'any', 'I can hear my stomach from here. Can you?'),
  say('wait', 'dream', 'any', 'I’ll just stand here and dream.'),
  say('wait', 'guarding', 'any', 'Don’t mind me. I’m guarding my spot.'),
  say('wait', 'eat-it-all', 'any', 'How do you not eat it all yourself?'),
  say('wait', 'famous', 'new', 'So this is the famous stall.'),
  say('wait', 'sunny', 'sunny', 'This is the best part of my day!'),
  say('wait', 'content', 'content', 'It’s nice to stand still for once.'),
  say('wait', 'shy', 'shy', '…Hi.', '…That’s all.'),
  say('wait', 'sly', 'sly', 'I’d never cut in line. Again.'),
  say('wait', 'tired', 'tired', 'If I fall asleep, just poke me.'),
  say('wait', 'gloomy', 'gloomy', 'My phone died. I know how it feels.'),
  say('wait', 'grumpy', 'grumpy', 'I’m not cross. This is my face.'),
  say('wait', 'snooty', 'snooty', 'Is there a velvet rope I should stand behind?'),

  ate('good', 'perfect', 'That was perfect. Really.'),
  ate('good', 'moment', 'I need a moment.'),
  ate('good', 'never-move', 'Don’t ever move this stall.'),
  ate('good', 'everyone', 'I’m telling everyone. No. I’m telling no one.'),
  ate('good', 'every-minute', 'Worth every minute.'),
  ate('good', 'anything-else', 'How am I meant to eat anything else now?'),
  ate('fine', 'not-bad', 'Not bad at all.'),
  ate('fine', 'spot', 'That hit the spot.'),
  ate('fine', 'again', 'I’d eat that again.'),
  ate('fine', 'back', 'Thanks. I’ll be back.'),
  ate('fine', 'so-close', 'Nearly perfect. So close.'),
  ate('fine', 'full', 'Well, I’m not hungry any more.'),
  ate('bad', 'rough-night', 'Rough night, was it?'),
  ate('bad', 'worse', 'I’ve had worse. Once.'),
  ate('bad', 'off-days', 'It’s all right. Everybody has off days.'),
  ate('bad', 'meant-to', 'Was it meant to taste like that?'),
  ate('bad', 'believe', 'I still believe in you.'),
  ate('bad', 'dog', 'My dog will be very happy tonight.'),
];
