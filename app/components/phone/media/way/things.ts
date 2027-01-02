import type { WebItem } from '../../../../lib/web/types';
import { platformLabel } from './labels';

/** One thing to watch, as its view needs it: small enough to be kept in the browser for "go on with". Pure. */
export type Watch = {
  id: string;
  kind: 'film' | 'show' | 'video';
  platform: WebItem['platform'];
  title: string;
  pic?: string;
  maker?: string;
  about?: string;
  year?: number;
  minutes?: number;
  /** When it came out, for what is new (an ISO date). */
  since?: string;
  words: string[];
  tmdb?: number;
  /** The language it was made in, where TMDB says. */
  language?: string;
  seasons?: { season: number; episodes: number }[];
  embed?: string;
  url: string;
  music?: true;
};

const isoYear = (date: string | undefined) => (date !== undefined && /^\d{4}/.test(date) ? Number(date.slice(0, 4)) : undefined);

/** Words that say one sees music being made, and words that say it is a still with sound, or that somebody only talks about it. */
const SINGS = /\b(official (music |lyric |hd |4k )*video|music video|video ?(clip|spot)|halftime show|clip officiel|lyric video|visuali[sz]er|official visual|live (at|from|in|on|session|performance|\d{4})|full concert|in concert|arte concert|tiny desk|unplugged|(jazz|rock|blues|folk|music|montreux) festival|jazz (at|à)|mv)\b|[([]live\b|\bM\/V\b|\blive[)\]]|@ .*\b(hall|club|center|centre|theat(re|er)|arena|stadium)\b/i;
const STILL = /\b(official )?audio\b|full album|greatest hits|best of|playlist|\bmix\b/i;
const TALKS = /\b(reaction|reacts?|tutorial|lessons?|how to|review|explained|interview|podcast|documentary|trailer|teaser|behind the scenes|making of|gameplay|walkthrough|drum cover|guitar cover|piano tutorial|karaoke)\b/i;
const SINGERS = /\bvevo$|\brecords\b|\bmusic\b/i;

/**
 * Whether a video is a music video. Nothing on the site says so: read from the title, who put it up and its length (a clip of 1 to 12
 * minutes, or a concert that says it is one). Counted on 263 real videos: 94 in 100 of those marked are right, 79 in 100 of those there are found.
 */
export function isMusicVideo(item: Pick<WebItem, 'kind' | 'title' | 'creator' | 'durationSeconds' | 'tags'>): boolean {
  if (item.kind !== 'video') return false;
  const { title, creator = '' } = item;
  if (TALKS.test(title) || (STILL.test(title) && !/\bvideo\b|concert/i.test(title))) return false;
  const tagged = (item.tags ?? []).some((tag) => /^(music video|musicvideo|concerts?|live ?concert|live performance)$/i.test(tag));
  if (SINGS.test(title) || tagged) return true;
  const seconds = item.durationSeconds ?? 0;
  if (seconds < 60 || seconds > 12 * 60) return false;
  // "Singer - Song", put up by the singer himself or by a label.
  const own = creator.length > 2 && title.toLowerCase().startsWith(creator.replace(/ ?(vevo|official|music|tv)$/i, '').toLowerCase());
  return (own || SINGERS.test(creator)) && / [-–—:] /.test(title);
}

export function toWatch(item: WebItem): Watch {
  const details = item.media?.details;
  const kind = item.media?.type === 'movie' ? 'film' : item.media?.type === 'tv' ? 'show' : 'video';
  const seconds = item.durationSeconds ?? 0;
  const minutes = details?.runtimeMinutes ?? (seconds > 0 ? Math.max(1, Math.round(seconds / 60)) : undefined);
  const year = kind === 'video' ? undefined : isoYear(details?.date ?? item.publishedAt);
  return {
    id: item.id,
    kind,
    platform: item.platform,
    title: details?.title ?? item.title,
    ...(item.thumbnailUrl ? { pic: item.thumbnailUrl } : {}),
    ...(item.creator ? { maker: item.creator } : {}),
    ...(details?.overview ?? item.description ? { about: (details?.overview ?? item.description ?? '').slice(0, 700) } : {}),
    ...(year !== undefined ? { year } : {}),
    ...(minutes !== undefined ? { minutes } : {}),
    ...(kind === 'video' && item.publishedAt ? { since: item.publishedAt } : {}),
    words: (details?.genres ?? []).map((word) => word.toLowerCase()).slice(0, 5),
    ...(item.media?.tmdbId !== undefined ? { tmdb: item.media.tmdbId } : {}),
    ...(kind !== 'video' && (details?.language ?? item.language) ? { language: details?.language ?? item.language } : {}),
    ...(details?.seasons ? { seasons: details.seasons.filter((each) => each.season >= 1 && each.episodes > 0) } : {}),
    ...(item.embedUrl ? { embed: item.embedUrl } : {}),
    url: item.canonicalUrl,
    ...(isMusicVideo(item) ? { music: true as const } : {}),
  };
}

export function lengthWords(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
}

export function sinceWords(since: string, now: number): string | null {
  const days = Math.floor((now - Date.parse(since)) / 86400000);
  if (!Number.isFinite(days) || days < 0) return null;
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 14) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 730) return `${Math.round(days / 30.4)} months ago`;
  // (Nobody counts back a hundred years: of what is old, the year says more.)
  return days < 3650 ? `${Math.floor(days / 365)} years ago` : since.slice(0, 4);
}

/** What it is, in one plain line. `told`: with the place it comes from, where several lie in one list. */
export function factsOf(thing: Watch, now: number, told = false): string {
  const seasons = thing.seasons?.length ?? 0;
  const parts =
    thing.kind === 'video'
      ? [thing.maker, thing.minutes === undefined ? null : lengthWords(thing.minutes), thing.since === undefined ? null : sinceWords(thing.since, now)]
      : [thing.year, thing.kind === 'show' ? (seasons > 0 ? `${seasons} season${seasons === 1 ? '' : 's'}` : 'series') : thing.minutes === undefined ? null : lengthWords(thing.minutes), thing.words[0]];
  return [told ? (thing.kind === 'film' ? 'Film' : thing.kind === 'show' ? 'Series' : platformLabel(thing.platform)) : null, ...parts].filter((each) => each !== null && each !== undefined && each !== '').join(' · ');
}

/** A poster in the size it is drawn in (TMDB keeps each in several). */
export const sized = (pic: string, width: 185 | 342 | 500) => pic.replace(/(image\.tmdb\.org\/t\/p\/)w\d+\//, `$1w${width}/`);
