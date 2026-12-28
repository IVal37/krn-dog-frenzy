import type { TwistId } from './nights';

export type FryLevel = 'light' | 'golden' | 'extra';

/** Every tuning number in the game lives here. Times are seconds, money is dollars. */
export const BALANCE = {
  weights: { spread: 0.35, fry: 0.35, speed: 0.3 },
  /** How much on a patch counts as even. Rolling goes round and round, so it takes much more to overdo it: `rolled` is the limit there. */
  spread: { low: 0.6, high: 1.4, rolled: 1.9 },
  fry: {
    target: { light: 15, golden: 20, extra: 25 } as Record<FryLevel, number>,
    /** How many real seconds each of the seconds here takes, so that there is time to see to something else. */
    slow: 1.15,
    /** Every doneness bar is the same: raw, then a part this long centred on each target, then burnt up to `end`. The green reaches a little into the parts beside it. */
    part: 5,
    end: 30,
    /** Seconds away from the target, either way: full marks, then nearly right, then raw or burnt. */
    zones: { perfect: 3.25, near: 6, zero: 11 },
    closerZones: { perfect: 1.1, near: 4.5, zero: 9 },
    /** What is left of the score at the edge of nearly right. */
    nearScore: 70,
  },
  speed: {
    take: { full: 20, zero: 75 },
    fulfil: { full: 146, zero: 336 },
  },
  penalty: { wrong: 15, missing: 15, extra: 10, order: 5 },
  /** An item only counts as used once this much of it is on the dog on average. */
  usedThreshold: 0.06,
  tips: { max: 5, minScore: 50, closer: 2, regular: 1.2 },
  /** Lasting bonuses, each a share on top of normal. Decorations count once for every one owned. */
  perks: { stools: 0.25, sign: 0.1, awning: 0.03, lights: 0.02, counter: 0.02, closer: 0.05, buddy: 0.04, gift: 0.01 },
  /** One-night boosts. `samples` and `oil` multiply, `jar` adds, `smooth` is per pixel of swirling. */
  boosts: { most: 2, samples: 2, jar: 0.2, oil: 1.5, flyers: 1, smooth: 0.0008 },
  festival: { every: 5, lanternGuests: 2, lanternTip: 0.15, pairGap: 2, criticPoints: 3, blackoutTip: 2 },
  /** Nights with a twist. `guests` are added, `tip` is a share on top, and the rest multiply. */
  twists: {
    stroll: { guests: 2, wait: 1.5 },
    quick: { guests: -2, gap: 0.75, wait: 0.7, tip: 0.4 },
    craving: { tip: 0.2 },
    quiet: { guests: -3, tip: 0.6 },
    crispy: { green: 0.75, tip: 0.25 },
    picky: { points: 1.5, weights: { spread: 0.55, fry: 0.25, speed: 0.2 } },
  } as Record<TwistId, { guests?: number; gap?: number; wait?: number; tip?: number; green?: number; points?: number; weights?: { spread: number; fry: number; speed: number } }>,
  /**
   * The special of the night. This many customers order it, or `many` once `manyFrom` are coming. `offerAt` is
   * the score a regular wants before they share a recipe. `tip` is a share on top, and the rest multiply.
   */
  special: { orders: 2, many: 3, manyFrom: 7, offerAt: 90, tip: 0.5, points: 2, wait: 1.5, green: 1.4 },
  /** `chance` is how likely a regular is to want a drink, `share` how much of the score it is worth, `tip` the most it adds in dollars, and `seconds` how much longer they wait for it. */
  drinks: {
    chance: 0.38, share: 0.1, tip: 1.5, seconds: 20,
    /** Seconds to fill a cup, where the line is, and how far from it still scores in full, or at all. */
    pour: { seconds: 5, line: 0.82, full: 0.06, zero: 0.35 },
    /** Points off a drink for each thing that isn't what they asked for. */
    wrong: { flavor: 45, top: 30, ice: 25 },
  },
  /** One customer who wants two dogs. */
  party: { day: 18, chance: 0.34, seconds: 75, bonus: 0.2, goodAt: 80 },
  /** An XL dog, with a third filling in the middle. `length` is next to a normal one, and `tip` multiplies what it earns. */
  xl: { day: 22, chance: 0.12, length: 1.3, tip: 1.4, seconds: 25 },
  /**
   * Chatter in the line. Seconds before the first conversation and between them, how long a line stays up, how much
   * likelier a conversation is for naming somebody, for suiting a mood or the night, and for earning a stamp, and how
   * many days until one is as likely as if it were new.
   */
  /** `talkers` is the share of customers with something to tell the player, about two or three a night. */
  chatter: { talkers: 0.22, first: 1.5, gap: [4, 8], read: { base: 1.1, letter: 0.05 }, named: 10, mood: 2, stamp: 2, forget: 8, toYou: 0.5 },
  /**
   * Time attack and arcade. Both are played in a stall of their own, on a `day` with no drinks, sides or special nights
   * and with the menu of this `rank`. `crowd` is the most customers waiting at once, and `pass` the lowest score that is
   * good enough. Each opens on the title screen once the player's own stall reaches the rank in `unlock`.
   */
  modes: {
    day: 4, crowd: 6, upgrades: ['fryer3', 'fryer4', 'bell', 'baskets'],
    time: { unlock: 5, rank: 10, seconds: 300, gap: 1.5, pass: 80, weights: { spread: 0.5, fry: 0.5, speed: 0 } },
    /**
     * It gets harder until `hardest` dogs have been served: the seconds between customers go from the first `gap` to the
     * second, and patience shrinks to `wait`. The menu gains an ingredient every `menuEvery` dogs. A customer whose
     * patience is under `warn` percent is about to leave.
     */
    arcade: { unlock: 10, rank: 5, pass: 80, gap: [32, 16], wait: 0.6, hardest: 16, menuEvery: 2, warn: 25 },
  },
  /**
   * Stories. `back` is how many nights after the napkin turns up its owner can come, and `grace` how many seconds more he waits.
   * What was done about the bribe is remembered: `friend` or `ally` and `foe` multiply somebody's tips for good, and `away` is
   * how many nights Viktor stays at home.
   */
  stories: { back: 3, grace: 60, friend: 1.5, ally: 1.75, foe: 0.8, away: 4, photo: 1.1 },
  /** What earns a stamp in the book. */
  book: { good: 90, uses: 5, night: 85, special: 3 },
  /** The first day whose shop, the evening before it, has each part. */
  opens: { tonight: 4, decorate: 5 },
  charmsShown: 8,
  /**
   * The strays. The first is found on the night of this `day`. `love` is what each kindness is worth, and `hearts` how much
   * a cat needs for each heart. Every heart is worth `help`. Another cat comes for each whole set of things in the alley.
   */
  cats: {
    day: 3, welcome: 2,
    love: { meal: 1, pet: 1, treat: 3 }, hearts: [1, 5, 11, 19, 30], help: 0.01,
    /** Days from finding the first until the old neon can be mended. */
    neon: 2,
    /** Dollars for a treat, and for a fish when there aren't enough. A night's average earns a fish for each mark it reaches. */
    treat: 4, fish: { price: 2, marks: [0, 65, 85] },
    /** Dollars that they find, on top of one for everything that has been improved. */
    present: { coins: 3 },
  },
  stars: { gainAt: 80, loseBelow: 60, max: 5 },
  rank: { max: 23, first: 150, step: 50 },
  day: {
    /**
     * A gentle start: day 1 is the first line, day 2 the second, and so on. `customers` counts
     * the closer. After the last line, days follow rank and never drop below its customer count.
     */
    early: [
      { customers: 2, gap: 36 },
      { customers: 4, gap: 53 },
      { customers: 5, gap: 53 },
      { customers: 6, gap: 51 },
      { customers: 6, gap: 48 },
      { customers: 6, gap: 46 },
    ],
    /** The second and third customers come sooner than the rest, so that the night gets going. Shares of the usual gap. */
    start: [0.3, 0.63],
    /** Seconds on top of the gap before the sixth customer, the seventh, and everybody after that, so there is time to make something again. */
    later: [2, 3.5, 5],
    /** Closers need both this day and this rank. */
    closerDay: 3,
    closerRank: 2,
    secondCloserRank: 10,
    baseCustomers: 5,
    ranksPerExtra: 4,
    maxCustomers: 9,
    firstArrival: 1.5,
    slowGap: 44,
    fastGap: 37,
    fastGapRank: 18,
    /** With nobody in the stall, the next customer turns up this soon. */
    idleGap: 3,
  },
  ticket: {
    dustingRank: 2, toppingRank: 4, secondSauceRank: 6, secondToppingRank: 12, thirdToppingRank: 14,
    /** Until these ranks, everyone who would ask for that level has golden instead. */
    fryRank: { golden: 1, light: 5, extra: 7 } as Record<FryLevel, number>,
  },
  fryers: { start: 2, max: 4 },
  /** How each layer goes on. `travel` is pixels of movement for an ideal coat. */
  apply: {
    batter: { travel: 1700, sigma: 0.2, wrap: 0.9 },
    coating: { travel: 1900, sigma: 0.16, wrap: 0.7 },
    dusting: { travel: 1400, sigma: 0.18, wrap: 0.8 },
    pixelsPerTurn: 260,
    /** Sauce runs fully once the bottle moves along the dog at `full` pixels a second, and not at all when it is still. */
    sauce: { seconds: 2.4, sigma: 0.07, steadyShare: 0.65, full: 60 },
    /** One shake for every `travel` pixels moved, but no faster than one per `gap` seconds. */
    topping: { shakes: 18, sigma: 0.06, wideSigma: 0.1, travel: 35, gap: 0.04 },
  },
  minBatterToFry: 0.3,
  /** How long a customer takes to eat before they give their verdict. */
  eatSeconds: 3.5,
  /** How much longer two dogs take than one. */
  eatTwo: 1.7,
  /** How long the customer takes to say an order while the pen writes it down. */
  writeSeconds: 2,
};
