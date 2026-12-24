import { createWriteStream } from 'node:fs';
import { readdir, rm, stat } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { resolveWebAudio, type ResolveDeps } from '../web/audio-files';
import { audioFileSource, downloadFetch, openDownload, publicOnly, type AddressLookup } from '../web/download-files';
import { safeFileName } from '../web/download-plan';
import type { ToolPaths } from '../web/download-tools';
import { failureWords, runYtdlp, ytdlpArgs, type RunOutcome } from '../web/download-ytdlp';
import type { FetchLike } from '../web/safe-fetch';
import { isBarAudioPlatform } from '../web/web-audio';
import { isSafeIdentifier } from '../web/urls';
import { missingText, songFileName, SONG_TITLE_MAX, ZIP_MAX_SONGS, zipPlaylistFile, type ZipSong } from './export';
import { writeZip, ZIP_MAX_BYTES, type ZipEntry } from './zip-file';

/**
 * A playlist's songs as one zip, made on SERVER (SPEC-downloads-playlists.md decision 7, build 7). Server-only.
 *
 * The press sends the songs; nothing from it is trusted: each song is checked here again and fetched only as the site's
 * own downloads are, from an address built here from its checked parts: a YouTube id through yt-dlp (its sound as it
 * comes, M4A first, no re-encoding), a MEDIA file through `resolveWebAudio` held to the bar's audio hosts, a site song
 * only from the site's own storage. One song at a time. A song that can't be had goes into MISSING.txt with one plain
 * line why, and the zip still comes. The zip holds the songs (numbered as in the list), the list as an `.m3u8` beside
 * them, and MISSING.txt when anything is missing. Every song file is deleted as soon as the zip is written, or when the
 * job stops; the job desk (`download-jobs.ts`) keeps the zip until it is fetched or 30 minutes pass.
 */

export type ZipAsk = {
  name: string;
  /** How many songs the whole list has (for the numbers' width: `07` in a list of 40). */
  total: number;
  songs: (ZipSong & { n: number })[];
  /** Songs the browser already knows no server can fetch (a video link that isn't YouTube). */
  missing: { n: number; title: string; why: string }[];
};

export type ZipStep = { song: number; of: number };

/** The largest one song may be (a long DJ set fits; a film doesn't). */
export const MAX_SONG = '300M';
const MAX_SONG_BYTES = 300 * 1024 * 1024;
export const ZIP_NAME_MAX = 80;
export const ZIP_STOPPED = 'STOPPED: THE PAGE WAS CLOSED BEFORE THE ZIP WAS DONE. FETCH AGAIN TO MAKE IT AGAIN.';
export const ZIP_NONE = 'NONE OF THE SONGS COULD BE FETCHED JUST NOW: TRY AGAIN LATER.';
export const ZIP_TOO_BIG = 'THE ZIP REACHED ITS SIZE LIMIT: THIS SONG IS IN THE PLAYLIST FILE.';
const NO_FILE = "THE SERVER COULDN'T FIND ITS FILE.";
const NOT_OURS = "IT ISN'T ONE OF THE SITE'S OWN SONGS, AND THE SERVER ONLY FETCHES THOSE.";

const tidy = (text: string, max: number) => text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const isText = (value: unknown): value is string => typeof value === 'string';

/** The site's own song files: public, in the music bucket of the site's own storage (`NEXT_PUBLIC_SUPABASE_URL`). */
export function siteSongUrl(url: string, env: Record<string, string | undefined>): URL | null {
  try {
    const storage = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? '');
    const song = new URL(url);
    if (song.protocol !== 'https:' || song.hostname !== storage.hostname || song.port !== storage.port) return null;
    if (!song.pathname.startsWith('/storage/v1/object/public/mp3/') || song.pathname.includes('..') || song.search !== '' || song.username !== '') return null;
    return song;
  } catch {
    return null;
  }
}

/** The press's body, checked whole: the ask, or null. */
export function parseZipAsk(body: unknown): ZipAsk | null {
  const given = body as Record<string, unknown> | null;
  if (given === null || typeof given !== 'object') return null;
  const name = isText(given.name) ? tidy(given.name, ZIP_NAME_MAX) : '';
  const total = typeof given.total === 'number' && Number.isInteger(given.total) && given.total >= 1 && given.total <= 10_000 ? given.total : 0;
  if (name === '' || total === 0 || !Array.isArray(given.songs) || !Array.isArray(given.missing)) return null;
  if (given.songs.length + given.missing.length > ZIP_MAX_SONGS || given.songs.length === 0) return null;
  const seen = new Set<number>();
  const numbered = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= total && !seen.has(n) && (seen.add(n), true);
  const songs: ZipAsk['songs'] = [];
  for (const raw of given.songs as unknown[]) {
    const song = raw as Record<string, unknown> | null;
    const source = song?.source as Record<string, unknown> | undefined;
    if (!song || !source || !numbered(song.n) || !isText(song.title)) return null;
    const title = tidy(song.title, SONG_TITLE_MAX) || 'UNTITLED';
    if (source.kind === 'youtube' && isText(source.id) && /^[A-Za-z0-9_-]{11}$/.test(source.id)) songs.push({ n: song.n, title, source: { kind: 'youtube', id: source.id } });
    else if (source.kind === 'web' && isBarAudioPlatform(source.platform) && isText(source.externalId) && isSafeIdentifier(source.externalId) && typeof source.index === 'number' && Number.isInteger(source.index) && source.index >= 0 && source.index < 1000)
      songs.push({ n: song.n, title, source: { kind: 'web', platform: source.platform, externalId: source.externalId, index: source.index } });
    else if (source.kind === 'site' && isText(source.url) && source.url.length <= 2000) songs.push({ n: song.n, title, source: { kind: 'site', url: source.url } });
    else return null;
  }
  const missing: ZipAsk['missing'] = [];
  for (const raw of given.missing as unknown[]) {
    const each = raw as Record<string, unknown> | null;
    if (!each || !numbered(each.n) || !isText(each.title) || !isText(each.why)) return null;
    missing.push({ n: each.n, title: tidy(each.title, SONG_TITLE_MAX) || 'UNTITLED', why: tidy(each.why, 200) });
  }
  return { name, total, songs, missing };
}

export type ZipDeps = {
  tools: ToolPaths;
  env?: Record<string, string | undefined>;
  fetch?: FetchLike;
  lookup?: AddressLookup;
  /** For a check: a stand-in for the MEDIA file lookup. */
  resolve?: (platform: Parameters<typeof resolveWebAudio>[0], externalId: string, deps: ResolveDeps) => ReturnType<typeof resolveWebAudio>;
  /** For a check: a stand-in yt-dlp. */
  ytdlp?: typeof runYtdlp;
  /** For a check: a smaller limit than 3.5 GB. */
  maxBytes?: number;
};

/** A song fetched from an address into `<outBase>.<ext>`, held to the song's size limit. */
async function fetchInto(outBase: string, located: ReturnType<typeof audioFileSource>, deps: ZipDeps, signal: AbortSignal, ownStorage = false): Promise<string> {
  if ('refused' in located) throw new SongMissing(located.refused);
  // The site's own storage (`api.debaser.site`) is one of the names `publicOnly` never fetches (the site's own), so a site
  // song, already held to that one configured host by `siteSongUrl`, skips the name check; the download's own fetch still
  // dials only public addresses.
  const fetchImpl = ownStorage ? (deps.fetch ?? downloadFetch) : publicOnly(deps.fetch ?? downloadFetch, deps.lookup);
  const opened = await openDownload(located.source, { fetch: fetchImpl });
  if ('refused' in opened) throw new SongMissing(opened.refused);
  if (opened.length !== null && opened.length > MAX_SONG_BYTES) {
    await opened.body.cancel().catch(() => undefined);
    throw new SongMissing('TOO BIG FOR A PLAYLIST ZIP.');
  }
  const out = `${outBase}.${opened.extension}`;
  let bytes = 0;
  const counted = Readable.fromWeb(opened.body as import('node:stream/web').ReadableStream<Uint8Array>).on('data', (chunk: Buffer) => {
    bytes += chunk.byteLength;
    if (bytes > MAX_SONG_BYTES) counted.destroy(new SongMissing('TOO BIG FOR A PLAYLIST ZIP.'));
  });
  await pipeline(counted, createWriteStream(/* turbopackIgnore: true */ out), { signal });
  return out;
}

class SongMissing extends Error {}

/** The one file a song left (yt-dlp names the extension itself). */
async function madeFile(outBase: string): Promise<string | null> {
  const dir = dirname(outBase);
  const start = `${basename(outBase)}.`;
  const names = (await readdir(/* turbopackIgnore: true */ dir).catch(() => [] as string[])).filter((name) => name.startsWith(start) && !/\.(part|ytdl|temp|tmp)$/i.test(name));
  return names.length === 1 ? join(/* turbopackIgnore: true */ dir, names[0]) : null;
}

/** Fetches one song; its file, or throws `SongMissing` with the plain line why. */
async function fetchSong(song: ZipAsk['songs'][number], outBase: string, deps: ZipDeps, signal: AbortSignal): Promise<string> {
  const source = song.source;
  if (source.kind === 'youtube') {
    const ran: RunOutcome = await (deps.ytdlp ?? runYtdlp)(
      deps.tools.ytdlp,
      ytdlpArgs(`https://www.youtube.com/watch?v=${source.id}`, 'audio', outBase, deps.tools.ffmpeg, process.execPath, MAX_SONG),
      () => undefined,
      { signal },
    );
    if (!ran.ok) throw new SongMissing(ran.words);
    const file = await madeFile(outBase);
    if (file === null) throw new SongMissing(failureWords(''));
    return file;
  }
  if (source.kind === 'web') {
    const fetchImpl = publicOnly(deps.fetch ?? downloadFetch, deps.lookup);
    const item = await (deps.resolve ?? resolveWebAudio)(source.platform, source.externalId, { fetch: fetchImpl });
    const file = item?.files[source.index];
    if (!file) throw new SongMissing(NO_FILE);
    return fetchInto(outBase, audioFileSource(file.url), deps, signal);
  }
  const url = siteSongUrl(source.url, deps.env ?? process.env);
  if (url === null) throw new SongMissing(NOT_OURS);
  const extension = (/\.([a-z0-9]{1,5})$/i.exec(url.pathname)?.[1] ?? 'mp3').toLowerCase();
  return fetchInto(outBase, { source: { kind: 'url', url: url.href, hosts: [url.hostname], extension, type: 'audio/mpeg' } }, deps, signal, true);
}

/**
 * Makes the zip at `<outBase>.zip`, reporting `ZIPPING SONG n OF m` as each song starts. Ends ok (the zip is there),
 * or with the plain line why not; stopped (`signal`), it ends with ZIP_STOPPED and leaves nothing behind.
 */
export async function runZip(job: { ask: ZipAsk; outBase: string }, report: (step: ZipStep) => void, signal: AbortSignal, deps: ZipDeps): Promise<RunOutcome> {
  const { ask, outBase } = job;
  const width = Math.max(2, String(ask.total).length);
  const made: { n: number; title: string; path: string; file: string }[] = [];
  const missing = [...ask.missing];
  const limit = deps.maxBytes ?? ZIP_MAX_BYTES;
  let bytes = 0;
  const cleanUp = async () => {
    for (const each of made) await rm(/* turbopackIgnore: true */ each.path, { force: true }).catch(() => undefined);
  };
  try {
    for (const [at, song] of ask.songs.entries()) {
      if (signal.aborted) break;
      report({ song: at + 1, of: ask.songs.length });
      const songBase = `${outBase}.s${String(song.n).padStart(width, '0')}`;
      try {
        const path = await fetchSong(song, songBase, deps, signal);
        const { size } = await stat(/* turbopackIgnore: true */ path);
        if (bytes + size > limit) {
          await rm(/* turbopackIgnore: true */ path, { force: true });
          missing.push({ n: song.n, title: song.title, why: ZIP_TOO_BIG });
          continue;
        }
        bytes += size;
        const extension = (/\.([a-z0-9]{1,5})$/i.exec(path)?.[1] ?? 'bin').toLowerCase();
        made.push({ n: song.n, title: song.title, path, file: songFileName(song.n, width, song.title, extension) });
      } catch (failure) {
        // Whatever it left (a half-written file, yt-dlp's .part) goes, stopped or not; the song goes into MISSING.txt.
        for (const name of await readdir(/* turbopackIgnore: true */ dirname(songBase)).catch(() => [] as string[])) if (name.startsWith(`${basename(songBase)}.`)) await rm(join(/* turbopackIgnore: true */ dirname(songBase), name), { force: true }).catch(() => undefined);
        if (signal.aborted) break;
        missing.push({ n: song.n, title: song.title, why: failure instanceof SongMissing ? failure.message : "IT COULDN'T BE FETCHED JUST NOW." });
      }
    }
    if (signal.aborted) {
      await cleanUp();
      return { ok: false, words: ZIP_STOPPED, said: `zip stopped (${String(signal.reason ?? 'stopped')})` };
    }
    if (made.length === 0) {
      return { ok: false, words: ZIP_NONE, said: `zip: none of ${ask.songs.length} fetched` };
    }
    const entries: ZipEntry[] = made.map((each) => ({ name: each.file, path: each.path }));
    entries.push({ name: safeFileName(ask.name, 'm3u8'), text: zipPlaylistFile(ask.name, made.map((each) => ({ title: each.title, file: each.file }))) });
    if (missing.length > 0) entries.push({ name: 'MISSING.txt', text: missingText(ask.name, missing) });
    await writeZip(/* turbopackIgnore: true */ `${outBase}.zip`, entries, signal);
    return { ok: true };
  } catch (failure) {
    await rm(/* turbopackIgnore: true */ `${outBase}.zip`, { force: true }).catch(() => undefined);
    if (signal.aborted) return { ok: false, words: ZIP_STOPPED, said: 'zip stopped while writing' };
    return { ok: false, words: "THE ZIP COULDN'T BE MADE JUST NOW: TRY AGAIN LATER.", said: String((failure as Error)?.message ?? failure) };
  } finally {
    await cleanUp();
  }
}
