/** The parts a customer is put together from. Any mix of them works. */
export type FaceShape = 'round' | 'oval' | 'long' | 'square' | 'heart' | 'jowly';
export type Nose = 'button' | 'long' | 'wide' | 'hook' | 'pointy';
export type Eyes = 'round' | 'lidded' | 'soft' | 'baggy' | 'lashes';
export type Brows = 'thin' | 'thick' | 'bushy';
export type Lips = 'line' | 'full' | 'painted';
export type Beard = 'none' | 'stubble' | 'mustache' | 'handlebar' | 'goatee' | 'beard' | 'long';
export type HairStyle =
  | 'crop' | 'part' | 'slick' | 'quiff' | 'spiky' | 'messy' | 'afro' | 'perm' | 'bob' | 'long' | 'curls'
  | 'bun' | 'ponytail' | 'pigtails' | 'locs' | 'mohawk' | 'balding' | 'bald' | 'spacebuns' | 'shortcurls';
/** How short it is round the ears. */
export type Sides = 'normal' | 'buzzed' | 'fade' | 'shaved';
export type Hat =
  | 'none' | 'cap' | 'visor' | 'beanie' | 'bucket' | 'helmet' | 'hardhat' | 'flatcap' | 'beret' | 'fedora'
  | 'headband' | 'headphones' | 'bow' | 'toque' | 'tricorn';
export type Specs = 'none' | 'round' | 'square' | 'half' | 'shades' | 'cateye' | 'stars' | 'patch';
export type Fit =
  | 'tee' | 'shirt' | 'suit' | 'hoodie' | 'puffer' | 'denim' | 'overalls' | 'hivis' | 'vest' | 'fur' | 'dress'
  | 'uniform' | 'hanbok' | 'turtleneck' | 'leather' | 'varsity' | 'sweater' | 'track'
  | 'stage' | 'chef' | 'captain' | 'wrestler' | 'apron';
export type Pattern = 'plain' | 'stripes' | 'pinstripe' | 'plaid' | 'floral' | 'dots';
export type Extra =
  | 'hoops' | 'studs' | 'piercing' | 'freckles' | 'mole' | 'plaster' | 'mask' | 'pearls' | 'chain' | 'scarf'
  | 'towel' | 'camera' | 'straps' | 'sparkle' | 'necklace' | 'goldchain' | 'silverchain'
  | 'mic' | 'ladle' | 'parrot' | 'lucha';
export type Build = 'small' | 'slim' | 'average' | 'broad' | 'round' | 'giant';
/** How they look when nothing in particular is going on. */
export type Temper = 'sunny' | 'content' | 'shy' | 'sly' | 'tired' | 'gloomy' | 'grumpy' | 'snooty';
/** What sort of clothes they own. Someone in a costume never changes out of it. */
export type Means = 'rich' | 'smart' | 'casual' | 'street' | 'worn' | 'costume';

export interface Look {
  skin: string;
  face: FaceShape;
  nose: Nose;
  eyes: Eyes;
  brows: Brows;
  lips: Lips;
  /** Lipstick, for painted lips. */
  lipColor: string;
  beard: Beard;
  hair: string;
  style: HairStyle;
  sides: Sides;
  hat: Hat;
  hatColor: string;
  specs: Specs;
  fit: Fit;
  top: string;
  trim: string;
  pattern: Pattern;
  extras: Extra[];
  build: Build;
  /** Height, 1 is average. */
  size: number;
  /** 0 is young, 1 has a few lines, 2 has many. */
  age: 0 | 1 | 2;
  /** 0 is spotless, 1 is smudged, 2 is patched and stained too. */
  grime: 0 | 1 | 2;
  temper: Temper;
  means: Means;
}

const PLAIN: Look = {
  skin: '#eebf97', face: 'oval', nose: 'button', eyes: 'round', brows: 'thin', lips: 'line', lipColor: '#c8304a', beard: 'none',
  hair: '#2a1f2e', style: 'crop', sides: 'normal', hat: 'none', hatColor: '#d9324f', specs: 'none',
  fit: 'tee', top: '#2f6fdb', trim: '#ffffff', pattern: 'plain', extras: [],
  build: 'average', size: 1, age: 0, grime: 0, temper: 'content', means: 'casual',
};
export const look = (parts: Partial<Look>): Look => ({ ...PLAIN, ...parts });

type Clothes = Pick<Look, 'fit' | 'top' | 'trim' | 'pattern'>;
const w = (fit: Fit, top: string, trim: string, pattern: Pattern = 'plain'): Clothes => ({ fit, top, trim, pattern });

/** Other clothes people turn up in, by what they can afford. */
export const WARDROBE: Record<Means, Clothes[]> = {
  costume: [],
  rich: [w('suit', '#3a2350', '#ffcf5c', 'pinstripe'), w('fur', '#efe6da', '#8f1d3f'), w('turtleneck', '#1c1b2a', '#ffcf5c'), w('suit', '#f1ece2', '#1f8f7a')],
  smart: [w('suit', '#33405f', '#d9324f'), w('shirt', '#dbe8ff', '#24304f', 'stripes'), w('turtleneck', '#7c2b46', '#f3d7a4'), w('sweater', '#40735f', '#f5e6c4')],
  casual: [w('tee', '#f5c542', '#d9324f', 'stripes'), w('hoodie', '#5d7fd1', '#e9f0ff'), w('denim', '#4a6fa5', '#f2b25c'), w('sweater', '#c9563c', '#ffe3b8'), w('puffer', '#2b9c8c', '#d8fff6')],
  street: [w('hoodie', '#2b2b3a', '#2ee6d6'), w('varsity', '#7b2ff0', '#f4f0ff'), w('track', '#d92f55', '#ffffff'), w('leather', '#25222f', '#ff4f9a'), w('puffer', '#f07f2e', '#33203a')],
  worn: [w('hoodie', '#6d6a5b', '#b9b196'), w('shirt', '#94573f', '#e2c79a', 'plaid'), w('sweater', '#64704e', '#c8b98a'), w('denim', '#53617a', '#a98c5e')],
};

/** What someone wears on a given day. Their face, hair and hat stay theirs, and most days so do the clothes. */
export function lookOn(own: Look, id: string, day: number): Look {
  let n = day * 7919;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  n = (n ^ (n >>> 13)) >>> 0;
  const rack = WARDROBE[own.means].filter((c) => c.fit !== own.fit);
  if (n % 5 < 3 || !rack.length) return own;
  return { ...own, ...rack[(n >>> 4) % rack.length] };
}
