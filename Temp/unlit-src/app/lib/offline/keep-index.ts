/**
 * KEEP OFFLINE's index (SPEC-listen-offline.md push 1, card R1205-23; Luke, 2026-12-06: "1a, but it can also be kept on
 * their pc in their file system if they want to prevent wiping"; "A1: share the 2 GB"). Pure: no browser, no storage.
 *
 * What a person kept in this browser, one entry per thing and form (a song, or a video's sound or picture), per
 * account: another account on the same computer reads none of it. The room is 2 GB for everything kept (songs and
 * videos share it, Luke's A1); past it, the things played longest ago make room first, and the words say which.
 * `app/lib/offline/keep-store.ts` holds the files (OPFS) and this index (IndexedDB) in the browser.
 */

/** The room in this browser for everything kept, songs and videos together (Luke's 1a and A1). */
export const KEEP_ROOM_BYTES = 2 * 1024 ** 3;

/** A playlist longer than this asks before its newly added songs are kept on a visit (the SPEC: asked, not by itself). */
export const FOLLOW_ASK_OVER = 50;

/** The two forms a thing is kept in: the sound only (a song, or a video's sound), or the whole video. */
export type KeepForm = 'audio' | 'video';

export type KeptThing = {
  /** `keepKey(accountId, thingId, form)`: the account is part of it, so two accounts never share an entry. */
  key: string;
  accountId: string;
  /** The thing's own id where the site has one (a playlist item's trackId), else its address. */
  thingId: string;
  form: KeepForm;
  title: string;
  /** The address it plays from online (what the players are asked for), kept to match a kept copy to a play. */
  url: string;
  bytes: number;
  /** ISO times. */
  keptAt: string;
  playedAt: string;
  /** The playlists that keep it (by id); empty for a thing kept only on its own. */
  lists: string[];
  /** Kept on its own too (its own key was pressed): letting its playlists go leaves it kept. */
  own: boolean;
  /** Its file's name in this account's folder of the keep. */
  file: string;
  /** KEEP ON THIS PC (push 3): its file's name in the folder the person picked, when it is there too. */
  pc?: string;
  /** Only in that folder: no copy in the browser (it made room, FREE SPACE, or bigger than the room). Never without `pc`. */
  pcOnly?: true;
};

/** The words when the browser would not promise to keep the space (navigator.storage.persist() said no). */
export const PERSIST_REFUSED = 'THE BROWSER MAY CLEAR THESE WHEN THE DISK IS FULL: KEEP ON THIS PC TO BE SURE';

export function keepKey(accountId: string, thingId: string, form: KeepForm): string {
  return `${accountId}|${form}|${thingId}`;
}

const isText = (value: unknown, most = 2000): value is string => typeof value === 'string' && value !== '' && value.length <= most;
/** A file's name in the person's folder that the site itself would have written: one name, no path, nothing hidden. */
const isPcName = (value: unknown): value is string => isText(value, 200) && !/[\\/:*?"<>|\u0000-\u001f]/.test(value) && !value.startsWith('.');
/** No thing is bigger than this, in the browser or a folder (DOWNLOAD's own limit is 4 GB). */
const MOST_BYTES = 1024 ** 4;
const isTime = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value));

/**
 * This account's entries from whatever the store held: anything malformed, another account's, a repeat, a size that
 * is not a whole number of bytes or is bigger than the room (one only in the person's own folder may be), or a file
 * name that could leave the folder, is dropped.
 */
export function readKeepIndex(raw: unknown, accountId: string): KeptThing[] {
  if (!Array.isArray(raw) || accountId === '') return [];
  const seen = new Set<string>();
  const out: KeptThing[] = [];
  for (const entry of raw) {
    if (entry === null || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    if (e.accountId !== accountId) continue;
    if (!isText(e.thingId) || (e.form !== 'audio' && e.form !== 'video') || !isText(e.url) || !isTime(e.keptAt) || !isTime(e.playedAt)) continue;
    const pc = isPcName(e.pc) ? e.pc : undefined;
    const pcOnly = e.pcOnly === true;
    if (pcOnly && pc === undefined) continue;
    if (typeof e.bytes !== 'number' || !Number.isInteger(e.bytes) || e.bytes < 0 || e.bytes > (pcOnly ? MOST_BYTES : KEEP_ROOM_BYTES)) continue;
    if (!isText(e.file, 200) || !/^[A-Za-z0-9._-]+$/.test(e.file) || e.file.startsWith('.')) continue;
    const key = keepKey(accountId, e.thingId, e.form);
    if (e.key !== key || seen.has(key)) continue;
    seen.add(key);
    const lists = Array.isArray(e.lists) ? [...new Set(e.lists.filter((id): id is string => isText(id, 300)))] : [];
    out.push({ key, accountId, thingId: e.thingId, form: e.form, title: typeof e.title === 'string' ? e.title.slice(0, 300) : '', url: e.url, bytes: e.bytes, keptAt: e.keptAt, playedAt: e.playedAt, lists, own: e.own === true || lists.length === 0, file: e.file, ...(pc === undefined ? {} : { pc }), ...(pcOnly ? { pcOnly: true as const } : {}) });
  }
  return out;
}

export function keptBytes(kept: readonly KeptThing[]): number {
  return kept.reduce((sum, one) => sum + one.bytes, 0);
}

/** What the kept things take in the browser's own room: one only in the person's folder takes none of it. */
export function browserBytes(kept: readonly KeptThing[]): number {
  return keptBytes(kept.filter((one) => one.pcOnly !== true));
}

/** Taken out of the browser to make room: one that is in the person's folder too stays kept, from there; the rest go. */
export function outOfBrowser(kept: readonly KeptThing[], going: readonly KeptThing[]): { kept: KeptThing[]; gone: KeptThing[] } {
  const keys = new Set(going.map((one) => one.key));
  return {
    kept: kept.flatMap((one) => (!keys.has(one.key) ? [one] : one.pc === undefined ? [] : [{ ...one, pcOnly: true as const }])),
    gone: going.filter((one) => one.pc === undefined),
  };
}

/**
 * Making room for `incoming` bytes: the things played longest ago go first (kept longest ago breaks a tie), never one
 * in `protect` (what this same keep is adding). `fits` is false when even letting every other thing go would not do.
 */
export function makeRoom(kept: readonly KeptThing[], incoming: number, protect: ReadonlySet<string> = new Set(), room: number = KEEP_ROOM_BYTES): { fits: boolean; letGo: KeptThing[] } {
  let used = browserBytes(kept);
  if (used + incoming <= room) return { fits: true, letGo: [] };
  const order = kept.filter((one) => one.pcOnly !== true && !protect.has(one.key)).sort((a, b) => Date.parse(a.playedAt) - Date.parse(b.playedAt) || Date.parse(a.keptAt) - Date.parse(b.keptAt));
  const letGo: KeptThing[] = [];
  for (const one of order) {
    if (used + incoming <= room) break;
    letGo.push(one);
    used -= one.bytes;
  }
  return used + incoming <= room ? { fits: true, letGo } : { fits: false, letGo: [] };
}

/** "3 SONGS MADE ROOM: PIER SONG, LONG WALK, NIGHT DRIVE" (at most three named, then "AND 4 MORE"). */
export function madeRoomWords(letGo: readonly KeptThing[]): string {
  if (letGo.length === 0) return '';
  const names = letGo.slice(0, 3).map((one) => (one.title || 'UNTITLED').toUpperCase());
  const more = letGo.length > 3 ? ` AND ${letGo.length - 3} MORE` : '';
  const what = letGo.every((one) => one.form === 'audio') ? (letGo.length === 1 ? 'SONG' : 'SONGS') : letGo.length === 1 ? 'THING' : 'THINGS';
  return `${letGo.length} ${what} MADE ROOM: ${names.join(', ')}${more}`;
}

/** A size for people: "640 KB", "40 MB", "1.2 GB". */
export function sizeWords(bytes: number): string {
  if (!(bytes > 0)) return '0 KB';
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1).replace(/\.0$/, '')} GB`;
  if (bytes >= 1024 ** 2) return `${Math.round(bytes / 1024 ** 2)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** "1.2 GB OF 2 GB". */
export function roomWords(used: number, room: number = KEEP_ROOM_BYTES): string {
  return `${sizeWords(used)} OF ${sizeWords(room)}`;
}

/** Bytes a minute, roughly: the sound as SERVER fetches it (about 1 MB a minute), a video (about 10 MB a minute). */
const PER_MINUTE: Record<KeepForm, number> = { audio: 1024 ** 2, video: 10 * 1024 ** 2 };

/** The size before keeping, from the length (no server job is spent asking): null when the length is not known. */
export function estimateBytes(seconds: number | null | undefined, form: KeepForm): number | null {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return null;
  return Math.round((seconds / 60) * PER_MINUTE[form]);
}

/** "ABOUT 40 MB", or "SIZE NOT KNOWN YET". */
export function estimateWords(seconds: number | null | undefined, form: KeepForm): string {
  const bytes = estimateBytes(seconds, form);
  return bytes === null ? 'SIZE NOT KNOWN YET' : `ABOUT ${sizeWords(bytes)}`;
}

/** What to show for the browser's answer to keeping the space: nothing when it promised, the warning when it refused
 *  (without KEEP ON THIS PC where the browser has none). */
export function persistWords(granted: boolean | null, folders = true): string {
  if (granted !== false) return '';
  return folders ? PERSIST_REFUSED : PERSIST_REFUSED.split(':')[0];
}

/**
 * A kept playlist on a visit: the songs added since are kept (asked first when the playlist is over 50 songs), the
 * ones taken out are let go (unless another playlist or a keep of its own still holds them; those only lose this list).
 * `allFound` false (a song of the list not found yet): nothing follows, or the songs not found would look taken out.
 * `seen`: the list's songs when it was last kept or followed; one of those not kept (it failed, or it made room) is not
 * fetched again on a visit, only by pressing KEEP OFFLINE again.
 */
export function followPlaylist(
  kept: readonly KeptThing[],
  listId: string,
  songIds: readonly string[],
  { allFound = true, seen = null, form = 'audio' }: { allFound?: boolean; seen?: readonly string[] | null; form?: KeepForm } = {},
): { add: string[]; letGo: KeptThing[]; loosen: KeptThing[]; ask: boolean } {
  const inList = kept.filter((one) => one.lists.includes(listId));
  if (inList.length === 0 || !allFound) return { add: [], letGo: [], loosen: [], ask: false };
  const now = new Set(songIds);
  const had = new Set(inList.filter((one) => one.form === form).map((one) => one.thingId));
  const before = new Set(seen ?? []);
  const add = [...now].filter((id) => !had.has(id) && !before.has(id));
  const gone = inList.filter((one) => !now.has(one.thingId));
  const letGo = gone.filter((one) => one.lists.length === 1 && !one.own);
  const loosen = gone.filter((one) => one.lists.length > 1 || one.own);
  return { add, letGo, loosen, ask: add.length > 0 && songIds.length > FOLLOW_ASK_OVER };
}

/** The lists that keep something, then the things kept on their own: how KEPT OFFLINE sorts its part. */
export function keptGroups(kept: readonly KeptThing[]): { listId: string | null; things: KeptThing[] }[] {
  const groups = new Map<string | null, KeptThing[]>();
  for (const one of kept) {
    const keys = one.lists.length === 0 ? [null] : one.own ? [...one.lists, null] : one.lists;
    for (const listId of keys) groups.set(listId, [...(groups.get(listId) ?? []), one]);
  }
  const lists = [...groups.entries()].filter(([listId]) => listId !== null).map(([listId, things]) => ({ listId, things }));
  const single = groups.get(null);
  return single === undefined ? lists : [...lists, { listId: null, things: single }];
}

// Push 2 (PLAYS EVERYWHERE): the players ask the keep first.

/** What a player asks the keep for: the address it would play, and the thing's own id where it knows one. */
export type PlayAsk = { url?: string | null; thingId?: string | null };

/**
 * The kept copy a player plays instead, or undefined. Found by the thing's id first (a YouTube video is one id wherever
 * it was kept), else by the address it plays from. The music bar (`audio`) takes SONG ONLY first, then a kept VIDEO (its
 * sound plays the same); the floating player (`video`) takes only a kept VIDEO: SONG ONLY has no picture. A thing only
 * in the person's folder counts when the site may read that folder now (`pcReady`).
 */
export function keptFor(all: readonly KeptThing[], ask: PlayAsk, want: KeepForm, pcReady = false): KeptThing | undefined {
  const kept = pcReady ? all : all.filter((one) => one.pcOnly !== true);
  const forms: KeepForm[] = want === 'audio' ? ['audio', 'video'] : ['video'];
  const id = ask.thingId ?? null;
  const url = ask.url ?? null;
  for (const form of forms) {
    const byId = id === null || id === '' ? undefined : kept.find((one) => one.form === form && one.thingId === id);
    if (byId !== undefined) return byId;
    const byUrl = url === null || url === '' ? undefined : kept.find((one) => one.form === form && one.url === url);
    if (byUrl !== undefined) return byUrl;
  }
  return undefined;
}

/** A play from the keep: that thing is the one played most lately (what makes room goes by this). */
export function markPlayed(kept: readonly KeptThing[], key: string, at: string): KeptThing[] {
  return kept.map((one) => (one.key === key ? { ...one, playedAt: at } : one));
}

/**
 * With no connection, the place in the queue to play next: the next kept one after `at`, going round once (so the last
 * kept song leads back to the first); -1 when nothing in the queue is kept.
 */
export function nextKept(count: number, at: number, isKept: (index: number) => boolean): number {
  for (let step = 1; step <= count; step += 1) {
    const index = (((at + step) % count) + count) % count;
    if (isKept(index)) return index;
  }
  return -1;
}

/** The bar's line with no connection: "OFFLINE: PLAYING WHAT IS KEPT (12 OF 30)". */
export function offlineWords(kept: number, total: number): string {
  return kept === 0 ? 'OFFLINE: NOTHING IN THIS QUEUE IS KEPT' : `OFFLINE: PLAYING WHAT IS KEPT (${kept} OF ${total})`;
}
