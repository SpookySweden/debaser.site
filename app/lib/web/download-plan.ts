import { isMediaServerId, mediaServer } from './media-servers';
import type { WebItem, WebItemKind, WebPlatform } from './types';

/**
 * What a MEDIA item can be downloaded as, and why not when it can't (SPEC-downloads-playlists.md part 2, card R1201-41;
 * Luke, 2026-12-01: "the ability to download any media visible through the site, in the media tab this will be under
 * the expandable options under any content served"). Pure: the one place that says so, read by the key (what to offer)
 * and by the route (what it will fetch), so the two can never disagree.
 *
 * - `none`: no key at all (the reading rows: papers, news, long reads and tech links are not media).
 * - `refused`: the key shows, and a press says why in one plain line, asking nothing of the server.
 * - `file`: the key fetches the platform's own file, as one of `choices` (more than one unfolds a choice).
 * - `job`: the server makes the file first with yt-dlp (and FFmpeg), showing how far it has got, then hands it over.
 *
 * Push 2 (no install) covers the platforms whose own files the site already finds. YouTube, Vimeo and Twitch's past
 * broadcasts go through yt-dlp and FFmpeg on SERVER (decision 2, "Both (Recommended)"; installed 2026-12-04 on Luke's
 * "Yes, install both (Recommended)"): push 3. Where the tools are missing, the server answers `toolsRefusal`. A media
 * server needs its owner's setting first (decision 3, "Jellyfin" in the SPEC).
 */
export type DownloadChoice = 'video' | 'audio' | 'mp3' | 'image' | 'book' | 'file';

export type DownloadPlan =
  | { kind: 'none' }
  | { kind: 'refused'; why: string }
  | { kind: 'file'; choices: DownloadChoice[] }
  | { kind: 'job'; choices: DownloadChoice[] };

/** The platforms whose own files are fetched in push 2. */
export const FILE_PLATFORMS = ['internet_archive', 'podcast', 'openverse', 'audiobooks', 'peertube', 'wikimedia_commons', 'books', 'standard_ebooks'] as const;
export type FilePlatform = (typeof FILE_PLATFORMS)[number];

export function isFilePlatform(value: unknown): value is FilePlatform {
  return typeof value === 'string' && (FILE_PLATFORMS as readonly string[]).includes(value);
}

const READING: readonly WebPlatform[] = ['paper', 'news', 'longread', 'tech'];
/** Made by yt-dlp on the server (push 3); the name a refusal gives when the tools are missing. */
export const TOOL_PLATFORMS: Readonly<Record<string, string>> = { youtube: 'YOUTUBE', vimeo: 'VIMEO', twitch: 'TWITCH' };
export type ToolPlatform = 'youtube' | 'vimeo' | 'twitch';
export function isToolPlatform(value: unknown): value is ToolPlatform {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(TOOL_PLATFORMS, value);
}
/** What a tool platform's video comes down as: the video (up to 1080p, MP4), its sound as it is, or its sound as MP3. */
export const JOB_CHOICES: readonly DownloadChoice[] = ['video', 'audio', 'mp3'];

export const LIVE_REFUSAL = "THIS ONE CAN'T BE DOWNLOADED: IT'S LIVE.";
export const NOT_YET_REFUSAL = "THIS ONE CAN'T BE DOWNLOADED THROUGH THE SITE YET.";
export const toolsRefusal = (name: string) => `DOWNLOADS FROM ${name} AREN'T SET UP ON THIS SERVER YET.`;
export const serverRefusal = (label: string) => `DOWNLOADS FROM ${label} AREN'T SWITCHED ON YET.`;

/** What one kind of item comes down as on a platform that keeps every kind (the Internet Archive, Commons, Openverse). */
function choiceOfKind(kind: WebItemKind): DownloadChoice {
  if (kind === 'video') return 'video';
  if (kind === 'audio') return 'audio';
  if (kind === 'image') return 'image';
  if (kind === 'text') return 'book';
  return 'file';
}

export function downloadPlan(item: Pick<WebItem, 'platform' | 'kind'> & { live?: true }): DownloadPlan {
  const { platform, kind } = item;
  if (READING.includes(platform)) return { kind: 'none' };
  if (item.live === true) return { kind: 'refused', why: LIVE_REFUSAL };
  if (isToolPlatform(platform)) return { kind: 'job', choices: [...JOB_CHOICES] };
  // KINO is a film's card, not a file: its WATCH key lists the ways to watch it.
  if (platform === 'kino') return { kind: 'none' };
  switch (platform) {
    case 'internet_archive':
    case 'wikimedia_commons':
      return { kind: 'file', choices: [choiceOfKind(kind)] };
    case 'openverse':
      return { kind: 'file', choices: [kind === 'image' ? 'image' : 'audio'] };
    case 'podcast':
    case 'audiobooks':
      return { kind: 'file', choices: ['audio'] };
    case 'peertube':
      return { kind: 'file', choices: ['video'] };
    case 'books':
    case 'standard_ebooks':
      return { kind: 'file', choices: ['book'] };
    default:
      break;
  }
  if (isMediaServerId(platform)) {
    const server = mediaServer(platform);
    if (server) return { kind: 'refused', why: serverRefusal(server.label) };
  }
  // IPFS copies and shadow-library books (their own pass-throughs), and anything new: said plainly, never a broken key.
  return { kind: 'refused', why: NOT_YET_REFUSAL };
}

/** The words on a choice's key. */
export const CHOICE_WORDS: Readonly<Record<DownloadChoice, string>> = { video: 'VIDEO', audio: 'AUDIO', mp3: 'MP3', image: 'PICTURE', book: 'BOOK', file: 'FILE' };

/**
 * A file name a computer will take: the title's letters, numbers, spaces and a few marks, at most 120 characters, then the
 * extension. Nothing that could make a path (`/`, `\`, `..`), a device name or a hidden file.
 */
export function safeFileName(title: string, extension: string): string {
  const ext = /^[a-z0-9]{1,5}$/i.test(extension) ? extension.toLowerCase() : 'bin';
  const base = title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ,'()&!_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\s-]+/, '')
    .slice(0, 120)
    .trim();
  const safe = base === '' || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base) ? 'download' : base;
  return `${safe}.${ext}`;
}
