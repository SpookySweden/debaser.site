import type { Playlist, PlaylistItem } from '../audio/library';
import { youtubeIdOf, youtubeWatchUrl } from '../watch/links';
import { FILE_ITEM } from '../watch/music-rooms';
import type { WatchLink } from '../watch/types';
import { parseWebAudioSrc, webAudioFilePath, type BarAudioPlatform } from '../web/web-audio';

/**
 * DOWNLOAD on a playlist (SPEC-downloads-playlists.md decision 7, "A choice of both (Recommended)", build 7), the part the
 * browser and the server share. Pure: no browser, no server, so a check runs every rule in Node.
 *
 * - The playlist file: an `.m3u8` (UTF-8 M3U) naming each song and its address, which a player such as VLC opens as a
 *   list; and the same as a plain `.txt` list a person reads.
 * - The zip: the songs the server can fetch (`ZipSong`), sent with the press. The server checks every one again
 *   (`zip-job.ts`), so nothing here is trusted there. A zip takes at most `ZIP_MAX_SONGS`; a longer list is offered in
 *   parts (SONGS 1-50, 51-100...).
 */

/** Where a song's sound comes from, as far as a download goes. */
export type SongSource =
  | { kind: 'youtube'; id: string }
  /** A MEDIA item's file (an Internet Archive recording, a podcast episode...): file `index` of that item. */
  | { kind: 'web'; platform: BarAudioPlatform; externalId: string; index: number }
  /** One of the site's own songs (or any other sound file's address). */
  | { kind: 'site'; url: string }
  /** A video link that isn't YouTube: named in the playlist file; the zip lists it as missing. */
  | { kind: 'link'; url: string };

export type ExportSong = { title: string; source: SongSource };

/**
 * 50 songs a zip: fetched one at a time on SERVER, a song is about 5 to 15 seconds and 3 to 10 MB as it comes (M4A, no
 * re-encoding), so a full zip is about 5 to 12 minutes and well under 1 GB: inside the server's 30-minute job limit and
 * its 20 GB folder, and one press can't hold the downloader for an hour. A longer list is zipped in parts.
 */
export const ZIP_MAX_SONGS = 50;
export const SONG_TITLE_MAX = 200;

const tidy = (text: string) => text.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();

/** A song's title as the file and the list show it: "Artist - Title", the original's when it was imported. */
export function songTitle(item: PlaylistItem, link: WatchLink | undefined): string {
  const from = item.from;
  const said = from ? (tidy(from.artist) ? `${tidy(from.artist)} - ${tidy(from.title)}` : tidy(from.title)) : tidy(link?.title ?? '');
  return (said || 'UNTITLED').slice(0, SONG_TITLE_MAX);
}

/** Where a stored link's sound comes from. */
export function sourceOf(link: WatchLink): SongSource {
  const id = youtubeIdOf(link);
  if (id !== null) return { kind: 'youtube', id };
  if (link.kind === 'audio') {
    const web = parseWebAudioSrc(link.url);
    if (web !== null) return { kind: 'web', platform: web.platform, externalId: web.externalId, index: web.index };
    return { kind: 'site', url: link.url };
  }
  return { kind: 'link', url: link.url };
}

/**
 * The playlist's songs in order. A song only on the shelf (a list made by hand) is found by `trackById`, as the queue's
 * playlists find it; a FILES item or a song the shelf no longer holds is left out.
 */
export function exportSongs(list: Pick<Playlist, 'items'>, trackById: (id: string) => { src: string; title: string; credit?: string } | undefined): ExportSong[] {
  return list.items.flatMap((item): ExportSong[] => {
    if (item.link !== undefined) return [{ title: songTitle(item, item.link), source: sourceOf(item.link) }];
    if (item.trackId.startsWith(FILE_ITEM)) return [];
    const track = trackById(item.trackId);
    if (track === undefined) return [];
    const title = track.credit && tidy(track.credit) ? `${tidy(track.credit)} - ${tidy(track.title)}` : tidy(track.title);
    const link: WatchLink = { url: track.src, kind: 'audio', title };
    return [{ title: songTitle(item, link), source: sourceOf(link) }];
  });
}

/** A song's address for a player: the platform's own page, or the site's own address for a MEDIA file. */
export function songAddress(source: SongSource, origin: string): string {
  if (source.kind === 'youtube') return youtubeWatchUrl(source.id);
  if (source.kind === 'web') return `${origin}${webAudioFilePath(source.platform, source.externalId, source.index)}`;
  return source.url.startsWith('/') ? `${origin}${source.url}` : source.url;
}

/** The `.m3u8`: the list's name, then each song's title and address. Lengths aren't kept, so each says -1 (unknown). */
export function playlistFile(name: string, songs: readonly ExportSong[], origin: string): string {
  const lines = ['#EXTM3U', `#PLAYLIST:${tidy(name)}`];
  for (const song of songs) lines.push(`#EXTINF:-1,${tidy(song.title)}`, songAddress(song.source, origin));
  return `${lines.join('\n')}\n`;
}

/** The same as a list a person reads. */
export function plainList(name: string, songs: readonly ExportSong[], origin: string): string {
  const lines = [tidy(name), ''];
  songs.forEach((song, at) => lines.push(`${at + 1}. ${tidy(song.title)}`, `   ${songAddress(song.source, origin)}`));
  return `${lines.join('\n')}\n`;
}

/** What the zip asks the server for: the songs a server can try (a video link that isn't YouTube can't be). */
export type ZipSong = { title: string; source: Exclude<SongSource, { kind: 'link' }> };

/** The zip's parts: songs 1-50, 51-100... (`from` counts from 1). */
export function zipParts(count: number): { from: number; to: number }[] {
  const parts: { from: number; to: number }[] = [];
  for (let from = 1; from <= count; from += ZIP_MAX_SONGS) parts.push({ from, to: Math.min(count, from + ZIP_MAX_SONGS - 1) });
  return parts;
}

/**
 * One part's songs as the zip asks for them, with the songs no server can fetch named as missing already (their place in
 * the list kept, so MISSING.txt counts from the list's own numbers).
 */
export function zipAsk(songs: readonly ExportSong[], part: { from: number; to: number }): { songs: (ZipSong & { n: number })[]; missing: { n: number; title: string; why: string }[] } {
  const asked: (ZipSong & { n: number })[] = [];
  const missing: { n: number; title: string; why: string }[] = [];
  songs.slice(part.from - 1, part.to).forEach((song, at) => {
    const n = part.from + at;
    if (song.source.kind === 'link') missing.push({ n, title: song.title, why: 'A VIDEO LINK THE SERVER CAN ONLY FETCH FROM YOUTUBE: IT IS IN THE PLAYLIST FILE.' });
    else asked.push({ n, title: song.title, source: song.source });
  });
  return { songs: asked, missing };
}

/** A song's name inside the zip: its number in the list, then its title: `07 Artist - Title.m4a`. */
export function songFileName(n: number, width: number, title: string, extension: string): string {
  const ext = /^[a-z0-9]{1,5}$/i.test(extension) ? extension.toLowerCase() : 'bin';
  const base = title
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 ,'()&!_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[.\s-]+/, '')
    .slice(0, 100)
    .trim();
  return `${String(n).padStart(width, '0')} ${base || 'song'}.${ext}`;
}

/** The `.m3u8` inside the zip: the songs it holds, by their names beside it, so a player opens the folder as the list. */
export function zipPlaylistFile(name: string, files: readonly { title: string; file: string }[]): string {
  const lines = ['#EXTM3U', `#PLAYLIST:${tidy(name)}`];
  for (const each of files) lines.push(`#EXTINF:-1,${tidy(each.title)}`, each.file);
  return `${lines.join('\n')}\n`;
}

/** MISSING.txt: each song that isn't in the zip, by its number in the list, and why, in one plain line. */
export function missingText(name: string, missing: readonly { n: number; title: string; why: string }[]): string {
  const lines = [`${tidy(name)}: ${missing.length} ${missing.length === 1 ? 'SONG' : 'SONGS'} NOT IN THIS ZIP`, ''];
  for (const each of [...missing].sort((a, b) => a.n - b.n)) lines.push(`${each.n}. ${tidy(each.title)}`, `   ${each.why}`);
  return `${lines.join('\n')}\n`;
}
