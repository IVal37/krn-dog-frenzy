/**
 * Recordings to choose the music from. All of them are in the public domain (CC0), from opengameart.org, where `page` is what comes after `/content/`.
 * `gain` makes them as loud as the music that is written out in `music.ts`. `giver` hands it over on a tape once they are happy enough, which
 * `render/tapes.ts` draws. One without a giver is there from the start.
 */
interface Track { id: string; name: string; by: string; page: string; file: string; gain: number; giver?: string }
export const TRACKS = [
  { id: 'cat', name: 'Cat Cafe', by: 'TAD', page: 'lofi-compilation', file: 'cat.mp3', gain: 0.7 },
  { id: 'bossa', name: 'Bossa Shop', by: 'SpringySpringo', page: 'bossa-shop-theme-in-low-fi-and-hd', file: 'bossa.mp3', gain: 1.1, giver: 'lucia' },
  { id: 'tea', name: 'A Cup of Tea', by: 'TAD', page: 'lofi-compilation', file: 'tea.mp3', gain: 0.4, giver: 'halmoni' },
  { id: 'city', name: 'Cool City', by: 'MintoDog', page: 'cool-city', file: 'city.mp3', gain: 0.26, giver: 'kofi' },
  { id: 'piano', name: 'Chill Piano', by: 'omfgdude, qubodup', page: 'chill-lofi-inspired-loop-edit', file: 'piano.ogg', gain: 0.42, giver: 'viktor' },
  { id: 'twoam', name: 'Since 2 A.M.', by: 'TAD', page: 'since-2-am', file: 'twoam.mp3', gain: 0.65, giver: 'nari' },
] as const satisfies readonly Track[];
export type TrackId = (typeof TRACKS)[number]['id'];

const all: readonly (Track & { id: TrackId })[] = TRACKS;
const urls = import.meta.glob<string>('../tracks/*', { query: '?url', import: 'default', eager: true });
export const isTrack = (id: string | null): id is TrackId => all.some((t) => t.id === id);
export const track = (id: TrackId): Track & { url: string } => { const t = all.find((x) => x.id === id)!; return { ...t, url: urls[`../tracks/${t.file}`] }; };
/** The ones that somebody has to give you, and what one person has to give. */
export const TAPES = all.filter((t) => t.giver);
export const tapeFrom = (who: string) => TAPES.find((t) => t.giver === who);
