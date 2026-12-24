import { safeFileName } from '../web/download-plan';
import type { ExportGathered, ExportRow } from './contents';

/**
 * Which files DOWNLOAD MY THINGS fetches into the zip (SPEC-download-my-things.md push 2; the security read's finding 4
 * and the coordinator's add 1: "Only the member's own data"). Pure: no fetching here.
 *
 * A file is fetched only from an address built HERE, from a bucket on a fixed list and a path in the member's own folder,
 * never from an address a member wrote: a row's `src` (member-written) is only read for the bucket and path inside it,
 * and only when it is exactly the site's own storage's public address shape. Then:
 *   - the bucket must be one of `EXPORT_BUCKETS` (all public: no key is ever needed or sent, see repository.ts);
 *   - the path must be plain (letters, digits, `.`, `_`, ` `, `-`, `/` between folders): no `%`, no `..`, no leading `/`;
 *   - the path's first folder must be the member's own (`<id>/...`, the shape every one of the site's uploads uses:
 *     avatar-upload.ts, song-upload.ts, audio/catalogue.ts, media/rules.ts, letters, profile characters). A row of
 *     theirs that points at someone else's file (the catalogue's "use the copy already on the site") is left out.
 * Anything else goes on the left-out list with one plain line, and is never fetched.
 */

export const EXPORT_BUCKETS: readonly string[] = ['avatars', 'mp3', 'images', 'video', 'profile-characters'];
/** At most this many files (a plain zip counts its entries in 16 bits; the rest are named as left out). */
export const MAX_EXPORT_FILES = 10_000;

export const NOT_STORAGE = "IT ISN'T IN THE SITE'S OWN STORAGE.";
export const NOT_YOURS = "IT IS KEPT IN SOMEONE ELSE'S FOLDER, SO IT ISN'T IN YOUR FILE.";
export const ODD_ADDRESS = "ITS ADDRESS ISN'T ONE THE SERVER FETCHES.";
export const TOO_MANY = 'THE ZIP HOLDS AT MOST 10000 FILES.';

export type ExportFile = { part: string; id: string; folder: string; name: string; bucket: string; path: string; url: string };
export type ExportLeftOut = { part: string; id: string; why: string };

type Source = {
  part: string;
  folder: string;
  /** A column holding a public address (src), or a path in `bucket`. */
  column: string;
  kind: 'address' | 'path' | 'bucket-path';
  bucket?: string;
  id: (row: ExportRow) => string;
  title: (row: ExportRow) => string;
};

const text = (value: unknown): string => (typeof value === 'string' ? value : '');

const SOURCES: readonly Source[] = [
  { part: 'pictures', folder: 'pictures', column: 'src', kind: 'address', id: (row) => text(row.id), title: (row) => `PICTURE v${String(row.version ?? '')}` },
  { part: 'profile-songs', folder: 'profile-songs', column: 'src', kind: 'address', id: (row) => text(row.id), title: (row) => text(row.title) || `SONG v${String(row.version ?? '')}` },
  { part: 'songs', folder: 'songs', column: 'src', kind: 'address', id: (row) => text(row.id), title: (row) => text(row.title) },
  { part: 'uploads', folder: 'uploads', column: 'path', kind: 'bucket-path', id: (row) => text(row.id), title: (row) => text(row.title) },
  { part: 'character-pictures', folder: 'characters', column: 'strip', kind: 'path', bucket: 'profile-characters', id: (row) => `${text(row.character_id)}:${text(row.mood)}`, title: (row) => `${text(row.character_id)} ${text(row.mood)}` },
  { part: 'letters', folder: 'letter-stamps', column: 'stamp_url', kind: 'address', id: (row) => text(row.id), title: (row) => text(row.name) || 'STAMP' },
];

const PLAIN_PATH = /^[A-Za-z0-9._ -]+(\/[A-Za-z0-9._ -]+)*$/;
const PUBLIC_PREFIX = '/storage/v1/object/public/';

/** The member's own folder name, as every upload writes it (`avatarStoragePath` and the others). */
export function ownFolder(member: string): string {
  return member.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'local';
}

/** The bucket and path inside one of the site's own public storage addresses, or null for anything else. */
export function storageObject(address: string, storageBase: string): { bucket: string; path: string } | null {
  try {
    const storage = new URL(storageBase);
    const url = new URL(address);
    if (url.protocol !== 'https:' || url.hostname !== storage.hostname || url.port !== storage.port) return null;
    if (url.username !== '' || url.password !== '' || url.search !== '' || url.hash !== '') return null;
    if (!url.pathname.startsWith(PUBLIC_PREFIX)) return null;
    const rest = url.pathname.slice(PUBLIC_PREFIX.length);
    const slash = rest.indexOf('/');
    if (slash <= 0) return null;
    // Left as the address carries it: an encoded `%2f` or `%2e%2e` stays a `%`, which the path test refuses.
    return { bucket: rest.slice(0, slash), path: rest.slice(slash + 1).replace(/%20/g, ' ') };
  } catch {
    return null;
  }
}

/** Why this bucket and path are not fetched for this member, or null when they are. */
export function objectProblem(bucket: string, path: string, member: string): string | null {
  if (!EXPORT_BUCKETS.includes(bucket)) return NOT_STORAGE;
  if (path.length > 400 || !PLAIN_PATH.test(path) || path.split('/').some((part) => part === '.' || part === '..')) return ODD_ADDRESS;
  if (path.split('/')[0] !== ownFolder(member)) return NOT_YOURS;
  return null;
}

/** The address the server fetches, built from its checked parts. */
export function objectAddress(storageBase: string, bucket: string, path: string): string {
  return `${new URL(storageBase).origin}${PUBLIC_PREFIX}${encodeURIComponent(bucket)}/${path.split('/').map(encodeURIComponent).join('/')}`;
}

function located(source: Source, row: ExportRow, storageBase: string): { bucket: string; path: string } | { why: string } | null {
  const value = text(row[source.column]);
  if (source.kind === 'path') return value === '' ? null : { bucket: source.bucket ?? '', path: value };
  if (source.kind === 'bucket-path') {
    const bucket = text(row.bucket);
    // A catalogue row made for a picture filed elsewhere carries its address as its path.
    if (bucket !== '' && value !== '' && !value.includes('://')) return { bucket, path: value };
    const address = text(row.src) || value;
    if (address === '') return null;
    return storageObject(address, storageBase) ?? { why: address.startsWith('/') ? NOT_STORAGE : ODD_ADDRESS };
  }
  if (value === '') return null;
  return storageObject(value, storageBase) ?? { why: value.startsWith('/') || value.startsWith('blob:') ? NOT_STORAGE : ODD_ADDRESS };
}

/** Every file the member's rows name: the ones to fetch, numbered per folder, and the ones left out with why. */
export function exportFiles(gathered: ExportGathered, storageBase: string): { files: ExportFile[]; leftOut: ExportLeftOut[] } {
  const member = gathered.member;
  const files: ExportFile[] = [];
  const leftOut: ExportLeftOut[] = [];
  const taken = new Set<string>();
  const counts = new Map<string, number>();
  for (const source of SOURCES) {
    for (const row of gathered.parts[source.part] ?? []) {
      const id = source.id(row);
      const where = located(source, row, storageBase);
      if (where === null) continue;
      if ('why' in where) {
        leftOut.push({ part: source.part, id, why: where.why });
        continue;
      }
      const problem = objectProblem(where.bucket, where.path, member);
      if (problem !== null) {
        leftOut.push({ part: source.part, id, why: problem });
        continue;
      }
      // The same file named by two rows (a picture and its catalogue row) goes in once.
      const key = `${where.bucket}/${where.path}`;
      if (taken.has(key)) continue;
      if (files.length >= MAX_EXPORT_FILES) {
        leftOut.push({ part: source.part, id, why: TOO_MANY });
        continue;
      }
      taken.add(key);
      const n = (counts.get(source.folder) ?? 0) + 1;
      counts.set(source.folder, n);
      const extension = /\.([A-Za-z0-9]{1,5})$/.exec(where.path)?.[1] ?? 'bin';
      files.push({
        part: source.part,
        id,
        folder: source.folder,
        name: `${source.folder}/${String(n).padStart(4, '0')}-${safeFileName(source.title(row) || 'FILE', extension)}`,
        bucket: where.bucket,
        path: where.path,
        url: objectAddress(storageBase, where.bucket, where.path),
      });
    }
  }
  return { files, leftOut };
}
