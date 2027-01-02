import type { SoundShelf } from '../../../../lib/web/shelf';
import { isBarAudioPlatform, playsInBar, type BarAudioPlatform } from '../../../../lib/web/web-audio';
import type { WebItem } from '../../../../lib/web/types';

/** One thing to hear, as its view needs it: small enough to be kept in the browser. Pure. */
export type Sound = {
  id: string;
  kind: 'song' | 'aloud' | 'radio';
  platform: BarAudioPlatform;
  externalId: string;
  title: string;
  by?: string;
  pic?: string;
  seconds?: number;
  year?: number;
};
/** One thing heard: in which of its parts, how far in it (seconds), and when that was. */
export type Heard = { thing: Sound; index: number; at: number; when: number };

const KINDS: Readonly<Record<SoundShelf, Sound['kind']>> = { songs: 'song', aloud: 'aloud', radio: 'radio' };
/** (The old labels are set in capitals: read as words they are easier.) */
const calm = (text: string) => (/[a-z]/.test(text) ? text : text.toLowerCase().replace(/(^|[\s("'-])([a-z])/g, (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`).replace(/'([STDM]|Ll|Re|Ve)\b/g, (each) => each.toLowerCase()));

/** A name without the shelf marks of whoever put it there. */
export function soundTitle(title: string, shelf: SoundShelf): string {
  let name = title.replace(/\s+/g, ' ').trim();
  if (shelf === 'radio') name = name.replace(/\s*[-–(]*\s*(single episodes|old time radio|otr)\b.*$/i, '').replace(/\s*[-–]?\s*\(?\b\d+ eps?\b.*$/i, '');
  if (shelf === 'aloud') name = name.replace(/,? by [A-Z].*$/, '').replace(/\s*\(version \d+\)/i, '');
  if (shelf === 'songs')
    name = name
      .replace(/^[[(][\w .-]{2,24}[\])]\s*[-:]?\s*/, '')
      .replace(/\s*[[(][a-z]{1,12}[ _-]?\d{1,4}[\])]\s*$/i, '')
      .replace(/^(.*) Live at (.*) on \d{4}-\d{2}-\d{2}$/, 'Live at $2')
      .replace(/^(Various( Artists)?|VA) - /i, '');
  name = name.replace(/^["“](.*)["”]$/, '$1').replace(/[\s,;:-]+$/, '');
  return calm(name.length < 2 ? title : name);
}

function makerOf(creator: string | undefined, shelf: SoundShelf): string | undefined {
  if (creator === undefined || /old time radio|otrr|^unknown$/i.test(creator)) return undefined;
  const first = calm(creator.split(/[,;]/)[0].trim());
  return first === '' ? undefined : shelf === 'songs' ? first : creator.replace(/^(\w+), (\w[\w. ]*)$/, '$2 $1');
}

export function ofSound(item: WebItem, shelf: SoundShelf): Sound | null {
  if (!playsInBar(item) || !isBarAudioPlatform(item.platform)) return null;
  const by = makerOf(item.creator, shelf);
  const year = Number(item.publishedAt?.slice(0, 4));
  return {
    id: `${item.platform}:${item.externalId}`,
    kind: KINDS[shelf],
    platform: item.platform,
    externalId: item.externalId,
    title: soundTitle(item.title, shelf),
    ...(by === undefined ? {} : { by }),
    ...(item.thumbnailUrl ? { pic: item.thumbnailUrl } : {}),
    ...(item.durationSeconds ? { seconds: item.durationSeconds } : {}),
    // (1000 is how the shelf says: nobody knows.)
    ...(year > 1000 ? { year } : {}),
  };
}

/** 3:09, or 10 h 17 min for a book. */
export function longWords(seconds: number): string {
  if (seconds < 3600) return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
  const minutes = Math.round((seconds % 3600) / 60);
  return `${Math.floor(seconds / 3600)} h${minutes === 0 ? '' : ` ${minutes} min`}`;
}
export const soundFacts = (sound: Sound): string => [sound.by, sound.year, sound.seconds === undefined ? null : longWords(sound.seconds)].filter((each) => each !== null && each !== undefined).join(' · ');

/** A thing once, though the shelf holds it in several recordings (the most heard of them stands first). */
export function onceEach(sounds: readonly Sound[]): Sound[] {
  const seen = new Set<string>();
  return sounds.filter((each) => {
    const key = `${each.title.toLowerCase().replace(/^(the|a|an) /, '').replace(/[^a-z0-9]+/g, ' ')}|${(each.by ?? '').toLowerCase().split(' ').at(-1)}`;
    if (each.kind === 'song' || !seen.has(key)) {
      seen.add(key);
      return true;
    }
    return false;
  });
}
