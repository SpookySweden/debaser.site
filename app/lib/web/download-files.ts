import { lookup } from 'node:dns/promises';
import type { LookupFunction } from 'node:net';
import { Agent, buildConnector, fetch as undiciFetch } from 'undici';
import { IA_ALLOWED_HOSTS } from './adapters/internet-archive';
import { OV_ALLOWED_HOSTS, OV_FETCH_TIMEOUT_MS } from './adapters/openverse';
import { resolveWebAudio } from './audio-files';
import { BOOK_REF, openBookEpub } from './books';
import { type DownloadChoice, type FilePlatform } from './download-plan';
import { PODCAST_FEEDS } from './hosts';
import { ipv4Number, isPublicAddress, isPublicName } from './public-address';
import { SafeFetchError, safeFetchJson, safeFetchStream, type FetchLike } from './safe-fetch';
import { peertubeSearch } from './search/providers/peertube';
import { buildUrl, isSafeIdentifier } from './urls';

/**
 * Where a MEDIA item's own file is, for DOWNLOAD (SPEC-downloads-playlists.md part 2, push 2). Server-only. Every address is
 * rebuilt here from a validated id, never taken from the browser, and every fetch goes through `safe-fetch.ts`, held to
 * the hosts each platform keeps its files on:
 * - the Internet Archive and LibriVox: archive.org and its numbered file servers;
 * - Wikimedia Commons: upload.wikimedia.org;
 * - PeerTube: the instance the video lives on (one Sepia Search names, from the instances the site allows);
 * - podcasts and Openverse: their file, when it is on one of those hosts or the podcast's own; a file anywhere else is
 *   said plainly (an any-host stream is the BROWSER lane's guarded fetch, not taken here);
 * - books: the reader's own EPUB pass-through (`books.ts`), whole, as a file.
 * Nothing is kept: the file passes through as it streams.
 */
export type DownloadSource =
  | { kind: 'url'; url: string; hosts: readonly string[]; redirect?: RegExp; extension: string; type: string }
  | { kind: 'book'; ref: string };

export type Located = { source: DownloadSource } | { refused: string };

/** The largest file passed through (films excepted at push 3): 4 GB. */
export const MAX_DOWNLOAD_BYTES = 4 * 1024 * 1024 * 1024;
/** How long one transfer may take, end to end. */
export const DOWNLOAD_TIMEOUT_MS = 60 * 60_000;

export const IA_FILE_SERVER = /^(?:ia|dn)\d{1,8}\.(?:[a-z]{2}\.)?archive\.org$/;
const COMMONS_API = 'commons.wikimedia.org';
const COMMONS_FILES = 'upload.wikimedia.org';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const UNREACHABLE = "THIS ONE'S FILE IS ON A SITE THE SERVER DOESN'T FETCH FROM YET.";
export const NO_FILE = 'THIS ONE HAS NO FILE TO DOWNLOAD.';
export const LENDING_ONLY = 'THIS ONE IS LENDING-ONLY ON THE ARCHIVE.';
export const PEERTUBE_REFUSED = 'ITS PEERTUBE INSTANCE DOES NOT ALLOW DOWNLOADS.';
export const NO_BOOK_COPY = 'NO COPY OF THIS BOOK CAN BE DOWNLOADED HERE YET.';
export const WHOLE_BOOK_MISSING = 'THIS AUDIOBOOK HAS NO WHOLE-BOOK FILE TO DOWNLOAD YET: PLAY IT HERE CHAPTER BY CHAPTER.';

type ArchiveFile = { name: string; format: string; source: string; size: number };

/** Which formats of an Archive item suit each choice, best first (Archive's own format names). */
const ARCHIVE_FORMATS: Readonly<Record<DownloadChoice, readonly string[]>> = {
  video: ['h.264', 'h.264 IA', 'MPEG4', 'HiRes MPEG4', '512Kb MPEG4', 'WebM', 'Ogg Video', 'Matroska'],
  audio: ['VBR MP3', 'MP3', '128Kbps MP3', '64Kbps MP3', 'Flac', '24bit Flac', 'Ogg Vorbis', 'WAVE', 'Apple Lossless Audio'],
  // Offered only for the platforms the server makes MP3s for (push 3); an Archive item's own MP3s, should it ever be asked.
  mp3: ['VBR MP3', 'MP3', '128Kbps MP3', '64Kbps MP3'],
  image: ['JPEG', 'PNG', 'TIFF', 'GIF', 'JPEG 2000'],
  book: ['EPUB', 'Text PDF', 'Additional Text PDF', 'Image Container PDF', 'PDF'],
  file: [],
};
const EXTENSION = /\.([A-Za-z0-9]{1,5})$/;

function extensionOf(name: string, fallback: string): string {
  return (name.match(EXTENSION)?.[1] ?? fallback).toLowerCase();
}

const TYPES: Readonly<Record<string, string>> = {
  mp4: 'video/mp4', webm: 'video/webm', ogv: 'video/ogg', mkv: 'video/x-matroska',
  mp3: 'audio/mpeg', flac: 'audio/flac', ogg: 'audio/ogg', oga: 'audio/ogg', opus: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', tif: 'image/tiff', tiff: 'image/tiff', jp2: 'image/jp2', svg: 'application/octet-stream',
  epub: 'application/epub+zip', pdf: 'application/pdf',
};
export function typeOf(extension: string): string {
  return TYPES[extension] ?? 'application/octet-stream';
}

/** The file of an Archive item's metadata that suits a choice, or null. Never a private file, never a lending copy. */
export function pickArchiveFile(body: unknown, choice: DownloadChoice): ArchiveFile | 'lending' | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as { metadata?: Record<string, unknown>; files?: unknown; is_dark?: unknown };
  if (record.is_dark === true) return null;
  const restricted = record.metadata?.['access-restricted-item'];
  if (restricted === true || restricted === 'true') return 'lending';
  const files: ArchiveFile[] = (Array.isArray(record.files) ? record.files : [])
    .map((file) => file as Record<string, unknown>)
    .filter((file) => typeof file.name === 'string' && file.private !== 'true' && file.private !== true)
    .map((file) => ({ name: file.name as string, format: String(file.format ?? ''), source: String(file.source ?? ''), size: Number(file.size ?? 0) || 0 }))
    .filter((file) => !/_lcp\.|_meta\.|_files\.xml$|__ia_thumb|\.torrent$|_archive\.torrent$/i.test(file.name) && !file.name.includes('..'));
  const wanted = ARCHIVE_FORMATS[choice];
  for (const format of wanted) {
    const found = files.find((file) => file.format === format);
    if (found) return found;
  }
  if (choice !== 'file') return null;
  // Anything else: the item's largest original file.
  const originals = files.filter((file) => file.source === 'original').sort((a, b) => b.size - a.size);
  return originals[0] ?? null;
}

/** A file address from a finder, kept only when its host is one of these. */
function onHosts(url: string, hosts: readonly string[], redirect?: RegExp): boolean {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    return parsed.protocol === 'https:' && parsed.port === '' && parsed.username === '' && (hosts.includes(host) || (redirect?.test(host) ?? false));
  } catch {
    return false;
  }
}

const AUDIO_FILE_HOSTS = [...IA_ALLOWED_HOSTS, COMMONS_FILES, ...PODCAST_FEEDS.flatMap((feed) => [new URL(feed.feedUrl).hostname, feed.episodeHost])];

function fromUrl(given: string, fallbackExtension: string, hosts: readonly string[], redirect?: RegExp): Located {
  // LibriVox's feeds name www.archive.org; the Archive serves the same path on archive.org, the host its files are fetched from.
  const url = given.replace(/^https:\/\/www\.archive\.org\//i, 'https://archive.org/');
  if (!onHosts(url, hosts, redirect)) return { refused: UNREACHABLE };
  const extension = extensionOf(new URL(url).pathname, fallbackExtension);
  return { source: { kind: 'url', url, hosts: [new URL(url).hostname.toLowerCase()], redirect: redirect ?? IA_FILE_SERVER, extension, type: typeOf(extension) } };
}

/** One MEDIA sound file's address (from `resolveWebAudio`) as a download, held to the hosts the bar's audio may come from. */
export function audioFileSource(url: string): Located {
  return fromUrl(url, 'mp3', AUDIO_FILE_HOSTS, IA_FILE_SERVER);
}

/**
 * A LibriVox book in several chapters, whole: the Archive item its chapters live in keeps one zip of them all
 * (`<item>_64kb_mp3.zip`), so the whole book is one download, never chapter 1 alone. No such zip: said plainly.
 */
async function wholeAudiobook(chapterUrl: string, fetchImpl?: FetchLike): Promise<Located> {
  const itemId = new URL(chapterUrl).pathname.split('/')[2] ?? '';
  if (!isSafeIdentifier(itemId)) return { refused: WHOLE_BOOK_MISSING };
  const body = (await safeFetchJson(buildUrl('archive.org', ['metadata', itemId]), { allowedHosts: IA_ALLOWED_HOSTS, fetchImpl, maxBytes: 8 * 1024 * 1024 })) as { files?: unknown } | null;
  const files = Array.isArray(body?.files) ? (body.files as Record<string, unknown>[]) : [];
  const zip = files.find((file) => file.name === `${itemId}_64kb_mp3.zip` && file.private !== 'true' && file.private !== true);
  if (!zip) return { refused: WHOLE_BOOK_MISSING };
  const url = buildUrl('archive.org', ['download', itemId, `${itemId}_64kb_mp3.zip`]);
  return { source: { kind: 'url', url, hosts: IA_ALLOWED_HOSTS, redirect: IA_FILE_SERVER, extension: 'zip', type: 'application/zip' } };
}

/**
 * Finds the file, or says plainly why there is none. Throws `SafeFetchError` when the platform can't be read just now.
 */
export async function locateDownload(platform: FilePlatform, externalId: string, choice: DownloadChoice, deps: { fetch?: FetchLike } = {}): Promise<Located> {
  const fetchImpl = deps.fetch;
  switch (platform) {
    case 'internet_archive': {
      if (!isSafeIdentifier(externalId)) return { refused: NO_FILE };
      const body = await safeFetchJson(buildUrl('archive.org', ['metadata', externalId]), { allowedHosts: IA_ALLOWED_HOSTS, fetchImpl, maxBytes: 8 * 1024 * 1024 });
      const file = pickArchiveFile(body, choice);
      if (file === 'lending') return { refused: LENDING_ONLY };
      if (file === null) return { refused: NO_FILE };
      const url = buildUrl('archive.org', ['download', externalId, ...file.name.split('/')]);
      const extension = extensionOf(file.name, 'bin');
      return { source: { kind: 'url', url, hosts: IA_ALLOWED_HOSTS, redirect: IA_FILE_SERVER, extension, type: typeOf(extension) } };
    }
    case 'podcast':
    case 'audiobooks':
    case 'openverse': {
      if (platform === 'openverse' && choice === 'image') {
        if (!UUID.test(externalId)) return { refused: NO_FILE };
        const body = (await safeFetchJson(buildUrl('api.openverse.org', ['v1', 'images', externalId, '']), { allowedHosts: OV_ALLOWED_HOSTS, fetchImpl, timeoutMs: OV_FETCH_TIMEOUT_MS })) as Record<string, unknown> | null;
        const url = typeof body?.url === 'string' ? body.url : '';
        return url === '' ? { refused: NO_FILE } : fromUrl(url, typeof body?.filetype === 'string' ? body.filetype : 'jpg', AUDIO_FILE_HOSTS, IA_FILE_SERVER);
      }
      const item = await resolveWebAudio(platform, externalId, { fetch: fetchImpl });
      const first = item?.files[0];
      if (!first) return { refused: NO_FILE };
      if (platform === 'audiobooks' && (item?.files.length ?? 0) > 1) return wholeAudiobook(first.url, fetchImpl);
      return fromUrl(first.url, 'mp3', AUDIO_FILE_HOSTS, IA_FILE_SERVER);
    }
    case 'wikimedia_commons': {
      if (!/^[1-9][0-9]{0,11}$/.test(externalId)) return { refused: NO_FILE };
      const body = (await safeFetchJson(
        buildUrl(COMMONS_API, ['w', 'api.php'], [['action', 'query'], ['pageids', externalId], ['prop', 'imageinfo'], ['iiprop', 'url'], ['format', 'json']]),
        { allowedHosts: [COMMONS_API], fetchImpl },
      )) as { query?: { pages?: Record<string, { imageinfo?: { url?: unknown }[] }> } } | null;
      const url = body?.query?.pages?.[externalId]?.imageinfo?.[0]?.url;
      return typeof url === 'string' ? fromUrl(url, 'bin', [COMMONS_FILES]) : { refused: NO_FILE };
    }
    case 'peertube': {
      if (!UUID.test(externalId)) return { refused: NO_FILE };
      const item = await peertubeSearch.fetchOne?.(externalId, { fetch: fetchImpl });
      if (!item) return { refused: NO_FILE };
      const instance = new URL(item.url).hostname.toLowerCase();
      const video = (await safeFetchJson(buildUrl(instance, ['api', 'v1', 'videos', externalId]), { allowedHosts: [instance], fetchImpl })) as Record<string, unknown> | null;
      if (!video || video.downloadEnabled === false) return { refused: PEERTUBE_REFUSED };
      const playlists = Array.isArray(video.streamingPlaylists) ? (video.streamingPlaylists as { files?: unknown }[]) : [];
      const files = [...(Array.isArray(video.files) ? video.files : []), ...playlists.flatMap((list) => (Array.isArray(list.files) ? list.files : []))]
        .map((file) => file as { fileDownloadUrl?: unknown; resolution?: { id?: unknown } })
        .filter((file) => typeof file.fileDownloadUrl === 'string')
        .map((file) => ({ url: file.fileDownloadUrl as string, height: Number(file.resolution?.id ?? 0) || 0 }));
      // The best up to 1080 lines, else the smallest there is.
      const fits = files.filter((file) => file.height <= 1080).sort((a, b) => b.height - a.height);
      const best = fits[0] ?? [...files].sort((a, b) => a.height - b.height)[0];
      return best ? fromUrl(best.url, 'mp4', [instance]) : { refused: NO_FILE };
    }
    case 'books':
    case 'standard_ebooks': {
      const ref = `${platform}:${externalId}`;
      if (!BOOK_REF.test(ref)) return { refused: NO_BOOK_COPY };
      return { source: { kind: 'book', ref } };
    }
    default:
      return { refused: NO_FILE };
  }
}

export type OpenedDownload = { body: ReadableStream<Uint8Array>; length: number | null; extension: string; type: string };

/** The site's ordinary fetch, never kept. */
/** Every address a name has, as the system looks it up. */
export type AddressLookup = (hostname: string) => Promise<string[]>;
const systemLookup: AddressLookup = async (hostname) => (await lookup(hostname, { all: true, verbatim: true })).map((each) => each.address);

/**
 * Node's lookup for the download's sockets: a name is looked up again as its socket is dialled and every address judged
 * then, so a name can't answer public to `publicOnly` and private to the socket (DNS rebinding).
 */
export function publicLookup(resolveImpl: AddressLookup = systemLookup): LookupFunction {
  return (hostname, options, callback) => {
    resolveImpl(hostname).then(
      (addresses) => {
        if (addresses.length === 0 || !addresses.every(isPublicIp)) return callback(new SafeFetchError('address not public'), '', 4);
        const all = addresses.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }));
        if (options.all === true) callback(null, all);
        else callback(null, all[0].address, all[0].family);
      },
      (error: Error) => callback(error, '', 4),
    );
  };
}

/**
 * The download's own fetch: its sockets dial only public addresses (`publicLookup`), and the address a socket actually
 * reached is judged again before a byte is sent, which also covers an address written in the URL itself. Asked unshared
 * and uncached (undici's own fetch, not the page cache's).
 */
export function guardedFetch(resolveImpl: AddressLookup = systemLookup): FetchLike {
  const connector = buildConnector({ lookup: publicLookup(resolveImpl), allowH2: false });
  const agent = new Agent({
    connect: (options, callback) =>
      connector(options, (error, socket) => {
        if (error !== null) return callback(error, null);
        if (!isPublicIp(socket.remoteAddress ?? '')) {
          socket.destroy();
          return callback(new SafeFetchError('address not public'), null);
        }
        return callback(null, socket);
      }),
  });
  return (input, init) => {
    const rest: RequestInit = { ...(init ?? {}) };
    delete rest.cache;
    return undiciFetch(input, { ...rest, dispatcher: agent } as Parameters<typeof undiciFetch>[1]) as unknown as Promise<Response>;
  };
}

let shared: FetchLike | null = null;
/** The guarded fetch every download uses, one agent for the server. */
export const downloadFetch: FetchLike = (input, init) => (shared ??= guardedFetch())(input, init);

/**
 * A public address: an IPv4 one by the house's list (`public-address.ts`, never this machine, the house's network, Docker or
 * Tailscale), or an IPv6 one only in the global block (2000::/3), never documentation, 6to4 or Teredo, which can carry a
 * private IPv4 inside; an IPv4 written as IPv6 (`::ffff:…`) is judged as the IPv4.
 */
export function isPublicIp(address: string): boolean {
  const text = address.toLowerCase().replace(/^[|]$/g, '');
  if (!text.includes(':')) return isPublicAddress(text);
  const mapped = /^::ffff:(d{1,3}.d{1,3}.d{1,3}.d{1,3})$/.exec(text);
  if (mapped) return isPublicAddress(mapped[1]);
  if (!/^[0-9a-f:]+$/.test(text)) return false;
  const first = parseInt(text.split(':')[0] || '0', 16);
  if (first < 0x2000 || first > 0x3fff) return false;
  if (first === 0x2002 || /^2001:0?db8:/.test(text) || /^2001:(?:0{1,4})?:/.test(text)) return false;
  return true;
}

/**
 * A fetch that goes only to public addresses (the coordinator's condition, 2026-12-02: "private, loopback and LAN addresses
 * are refused (no SSRF into SERVER, Supabase or Jellyfin)"). safe-fetch calls it for every hop, redirects included, after
 * its own host allow-list. A name with no address, or any address that isn't public, is refused before anything is sent.
 * The system looks the name up again to connect: a platform's own name answering otherwise in that instant is the one gap.
 */
export function publicOnly(inner: FetchLike, lookupImpl: AddressLookup = systemLookup): FetchLike {
  return async (input, init) => {
    const host = new URL(input).hostname.replace(/^[|]$/g, '');
    const literal = ipv4Number(host) !== null || host.includes(':');
    const addresses = literal ? [host] : isPublicName(host) ? await lookupImpl(host).catch(() => [] as string[]) : [];
    if (addresses.length === 0 || !addresses.every(isPublicIp)) throw new SafeFetchError('address not public');
    return inner(input, init);
  };
}

/** Opens a located file as a stream, unread. Throws `SafeFetchError` when the platform won't hand it over just now. */
export async function openDownload(source: DownloadSource, deps: { fetch?: FetchLike } = {}): Promise<OpenedDownload | { refused: string }> {
  if (source.kind === 'book') {
    // Every hop of a book goes through the guarded fetch, a shadow copy's too: it is handed to the shadow-library reader in
    // place of that reader's own agent (`openBookEpub`'s third argument), so a mirror at a private address is refused. A
    // mirror that only answers that agent (its loose TLS, its DoH names) is then no copy here, said plainly.
    const fetchImpl = deps.fetch ?? downloadFetch;
    let opened = await openBookEpub(source.ref, fetchImpl, fetchImpl);
    // A work's free copy (Gutenberg, a free Archive scan) is another book ref: followed once, held to the same pattern.
    if (opened !== null && typeof opened === 'object' && 'redirect' in opened && BOOK_REF.test(opened.redirect)) opened = await openBookEpub(opened.redirect, fetchImpl, fetchImpl);
    // Only a file to hand over: an Archive scan read a page at a time, its viewer or no free copy can't be saved here.
    if (opened === null || typeof opened !== 'object' || !('body' in opened)) return { refused: NO_BOOK_COPY };
    const extension = opened.shadow?.extension ?? 'epub';
    return { body: opened.body, length: opened.length, extension, type: typeOf(extension) };
  }
  const opened = await safeFetchStream(source.url, {
    allowedHosts: source.hosts,
    redirectHosts: source.redirect,
    fetchImpl: deps.fetch ?? downloadFetch,
    maxBytes: MAX_DOWNLOAD_BYTES,
    timeoutMs: DOWNLOAD_TIMEOUT_MS,
    accept: '*/*',
    // The file as it is: a compressed answer would arrive unpacked, longer than the length passed on to the browser.
    headers: { 'Accept-Encoding': 'identity' },
  });
  return { body: opened.body, length: opened.length, extension: source.extension, type: source.type };
}

export { SafeFetchError };
