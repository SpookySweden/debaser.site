"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.endsIt = exports.DISK_FULL = exports.MANIFEST = void 0;
exports.pcBase = pcBase;
exports.pcExtension = pcExtension;
exports.readManifest = readManifest;
exports.mineIn = mineIn;
exports.writeBody = writeBody;
exports.syncFolder = syncFolder;
/**
 * KEEP ON THIS PC (SPEC-listen-offline.md push 3, card R1205-23; Luke, 2026-12-06: "it can also be kept on their pc in
 * their file system if they want to prevent wiping"): the writer and reader of the folder the person picked. No browser
 * storage here and nothing of React: the folder is handed in, so a check hands in a made-up one.
 *
 * - Every kept thing is a plain file there (`Artist - Title.m4a`, a video `.mp4`), each kept playlist an `.m3u8` beside
 *   them, so any player opens them without the site.
 * - `debaser-kept.json` says which file is which thing, per account: that is what is read back when a browser has
 *   cleared its own space.
 * - A file of the person's own is never written over, and nothing in the folder is ever deleted: a name already taken
 *   gets a "(2)", and a song let go stays there as a file.
 */
const export_1 = require("../playlists/export");
const keep_index_1 = require("./keep-index");
/** The folder's own list of what is in it. */
exports.MANIFEST = 'debaser-kept.json';
const ABOUT = 'debaser.site wrote this: it says which song each file here is, so the site can read this folder back. Please leave it here.';
/** Characters nobody sees: control codes, zero-width marks, the ones that turn the reading direction round, line breaks. */
const UNSEEN = [
    [0x00, 0x1f],
    [0x7f, 0x9f],
    [0x200b, 0x200f],
    [0x2028, 0x202e],
    [0x2060, 0x2069],
    [0xfeff, 0xfeff],
];
const seenOnly = (text) => [...text].filter((letter) => !UNSEEN.some(([first, last]) => (letter.codePointAt(0) ?? 0) >= first && (letter.codePointAt(0) ?? 0) <= last)).join('');
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d|conin\$|conout\$)(\.|$)/i;
/** A title as a file's name on any computer, without its extension: any alphabet kept, nothing a disk refuses. */
function pcBase(title) {
    const plain = seenOnly(title.normalize('NFC'))
        .replace(/[\\/:*?"<>|]+/g, ' ')
        .replace(/\s+/g, ' ')
        // A dot in front hides a file; a # in front is a remark in an .m3u8.
        .replace(/^[.\s~#]+/, '');
    const base = [...plain].slice(0, 90).join('').replace(/[.\s]+$/, '');
    if (base === '')
        return 'Untitled';
    return RESERVED.test(base) ? `_${base}` : base;
}
const PLAYED = /^(mp3|m4a|m4b|aac|ogg|oga|opus|weba|webm|flac|wav|aif|aiff|mp4|m4v|mkv|mov|ogv)$/;
/** The extension of its file: the kept file's own when it is a sound or a picture, else the form's usual one. */
function pcExtension(file, form) {
    const own = /\.([A-Za-z0-9]{1,5})$/.exec(file)?.[1]?.toLowerCase() ?? '';
    return PLAYED.test(own) ? own : form === 'video' ? 'mp4' : 'm4a';
}
/** The first of "Name.ext", "Name (2).ext", "Name (3).ext"... that `may` takes. */
async function nameFor(base, extension, may) {
    for (let n = 1; n < 1000; n += 1) {
        const name = n === 1 ? `${base}.${extension}` : `${base} (${n}).${extension}`;
        if (await may(name))
            return name;
    }
    throw new Error('NO NAME FREE');
}
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/** The folder's list as written, or an empty one for anything else (nothing there, or a file that isn't one). */
function readManifest(text) {
    try {
        const raw = JSON.parse(text);
        if (isRecord(raw) && isRecord(raw.accounts))
            return { accounts: raw.accounts };
    }
    catch {
        // Not one of ours.
    }
    return { accounts: {} };
}
/** This account's part of it: entries that are not well-formed kept things are dropped, as the browser's index drops them. */
function mineIn(manifest, accountId) {
    const raw = Object.prototype.hasOwnProperty.call(manifest.accounts, accountId) ? manifest.accounts[accountId] : null;
    if (!isRecord(raw))
        return { things: [], gone: {}, lists: {} };
    const things = (0, keep_index_1.readKeepIndex)(Array.isArray(raw.things) ? raw.things.map((one) => (isRecord(one) ? { ...one, pcOnly: true } : one)) : [], accountId);
    const gone = isRecord(raw.gone) ? Object.fromEntries(Object.entries(raw.gone).filter((pair) => typeof pair[1] === 'string')) : {};
    const lists = {};
    for (const [id, list] of Object.entries(isRecord(raw.lists) ? raw.lists : {})) {
        if (!isRecord(list) || typeof list.name !== 'string' || typeof list.file !== 'string')
            continue;
        lists[id] = { name: list.name.slice(0, 200), songs: Array.isArray(list.songs) ? list.songs.filter((song) => typeof song === 'string').slice(0, 5000) : [], file: list.file };
    }
    return { things, gone, lists };
}
/** Thrown by a write the disk has no room for. */
exports.DISK_FULL = 'THE DISK IS FULL';
const nameOf = (failure) => (isRecord(failure) || failure instanceof Error ? String(failure.name ?? '') : '');
/** A failure that ends the whole turn: the folder is gone, the browser no longer allows it, or it was stopped. */
const endsIt = (failure) => ['NotFoundError', 'NotAllowedError', 'SecurityError', 'AbortError'].includes(nameOf(failure));
exports.endsIt = endsIt;
/** Writes one file; a new one that could not be finished is taken away again, so nothing half-written is left. */
async function put(dir, name, body, isNew, signal) {
    const file = await dir.getFileHandle(name, { create: true });
    try {
        if (typeof file.createWritable !== 'function')
            throw new Error('THIS BROWSER CANNOT WRITE THERE');
        await body.pipeTo(await file.createWritable(), { signal });
        return (await file.getFile()).size;
    }
    catch (failure) {
        if (isNew)
            await dir.removeEntry(name).catch(() => undefined);
        throw nameOf(failure) === 'QuotaExceededError' ? new Error(exports.DISK_FULL) : failure;
    }
}
async function textOf(dir, name) {
    try {
        return await (await (await dir.getFileHandle(name)).getFile()).text();
    }
    catch {
        return '';
    }
}
async function sizeOf(dir, name) {
    try {
        return (await (await dir.getFileHandle(name)).getFile()).size;
    }
    catch {
        return -1;
    }
}
/** Every name in the folder, as a disk compares them (Windows takes Song.m4a and song.M4A for one file). */
async function namesIn(dir) {
    const names = new Map();
    for await (const name of dir.keys())
        names.set(name.toLowerCase(), name);
    return names;
}
/** A thing too big for the browser's room, straight into the folder: its name there and its size. */
async function writeBody(dir, title, extension, body, signal) {
    const names = await namesIn(dir);
    const pc = await nameFor(pcBase(title), extension, async (name) => !names.has(name.toLowerCase()));
    return { pc, bytes: await put(dir, pc, body, true, signal) };
}
/**
 * Brings the folder and the keep together, both ways: what the folder holds and the browser has lost is read back, and
 * what the browser holds and the folder lacks is written. Throws when the folder itself can't be used (moved, no longer
 * allowed) or it was stopped.
 */
async function syncFolder(ask) {
    const { dir, accountId } = ask;
    const names = await namesIn(dir);
    const there = (name) => (name === undefined ? undefined : names.get(name.toLowerCase()));
    const before = names.has(exports.MANIFEST) ? await textOf(dir, exports.MANIFEST) : '';
    const manifest = readManifest(before);
    const mine = mineIn(manifest, accountId);
    const known = new Map(mine.things.map((one) => [one.key, one]));
    const keptKeys = new Set(ask.kept.map((one) => one.key));
    // Read back: in the folder's list, its file there, and neither kept by the browser nor let go since.
    const letGo = new Set(ask.letGo);
    const add = mine.things.flatMap((one) => {
        const file = there(one.pc);
        return keptKeys.has(one.key) || letGo.has(one.key) || file === undefined ? [] : [{ ...one, pc: file, pcOnly: true }];
    });
    // Written: each kept thing under the name it has, or had, or a free one.
    const done = { pc: {}, add, drop: [], lists: {}, wrote: 0, failed: 0, full: false };
    for (const one of add)
        done.pc[one.key] = one.pc;
    const has = [];
    const needs = [];
    for (const one of ask.kept) {
        const file = there(one.pc) ?? there(known.get(one.key)?.pc) ?? there(mine.gone[one.key]);
        if (file !== undefined) {
            done.pc[one.key] = file;
            has.push({ ...one, pc: file });
        }
        else if (one.pcOnly === true)
            done.drop.push(one.key);
        else
            needs.push(one);
    }
    const taken = new Set(Object.values(done.pc).map((name) => name.toLowerCase()));
    for (const [at, one] of needs.entries()) {
        if (ask.signal?.aborted)
            break;
        ask.onFile?.(one, needs.length - at - 1);
        try {
            const copy = await ask.copyOf(one);
            if (copy === null) {
                done.failed += 1;
                continue;
            }
            // A file of that very name and size is this one, written before the list was (the tab was closed midway).
            let found = -1;
            const pc = await nameFor(pcBase(one.title), pcExtension(one.file, one.form), async (name) => {
                const held = there(name);
                if (held === undefined)
                    return true;
                if (taken.has(held.toLowerCase()))
                    return false;
                const size = await sizeOf(dir, held);
                if (size !== copy.size && size !== 0)
                    return false;
                found = size;
                return true;
            });
            if (found <= 0 || found !== copy.size) {
                const bytes = await put(dir, pc, copy.stream(), found === -1, ask.signal);
                if (bytes !== copy.size)
                    throw new Error('WRITTEN SHORT');
                done.wrote += 1;
            }
            names.set(pc.toLowerCase(), pc);
            taken.add(pc.toLowerCase());
            done.pc[one.key] = pc;
            has.push({ ...one, pc });
        }
        catch (failure) {
            if ((0, exports.endsIt)(failure))
                throw failure;
            done.failed += 1;
            if (failure instanceof Error && failure.message === exports.DISK_FULL) {
                done.full = true;
                break;
            }
        }
    }
    /** The site's own small files (a playlist's, the folder's list): a full disk is said, not thrown. */
    const note = async (name, text, isNew) => {
        try {
            await put(dir, name, new Blob([text]).stream(), isNew);
        }
        catch (failure) {
            if (!(failure instanceof Error) || failure.message !== exports.DISK_FULL)
                throw failure;
            done.full = true;
        }
    };
    // The playlists: those kept now, and those that come back with what was read back.
    const all = [...has, ...add];
    const lists = {};
    for (const id of new Set(all.flatMap((one) => one.lists))) {
        const name = ask.listNames[id] ?? mine.lists[id]?.name;
        if (name === undefined)
            continue;
        const songs = [...(ask.seen[id] ?? mine.lists[id]?.songs ?? [])];
        if (ask.listNames[id] === undefined)
            done.lists[id] = { name, songs };
        const order = new Map(songs.map((song, at) => [song, at]));
        const files = all.filter((one) => one.lists.includes(id)).sort((a, b) => (order.get(a.thingId) ?? songs.length) - (order.get(b.thingId) ?? songs.length));
        const text = (0, export_1.zipPlaylistFile)(name, files.map((one) => ({ title: one.title || 'UNTITLED', file: one.pc })));
        const held = there(mine.lists[id]?.file);
        const file = held ?? (await nameFor(pcBase(name), 'm3u8', async (free) => {
            const same = there(free);
            return same === undefined || (!taken.has(free.toLowerCase()) && (await textOf(dir, same)) === text);
        }));
        if (there(file) === undefined || (await textOf(dir, file)) !== text)
            await note(file, text, there(file) === undefined);
        names.set(file.toLowerCase(), file);
        taken.add(file.toLowerCase());
        lists[id] = { name, songs, file };
    }
    // The folder's own list, last: it only ever names files that are there.
    const gone = {};
    for (const [key, file] of [...Object.entries(mine.gone), ...mine.things.map((one) => [one.key, one.pc])]) {
        if (done.pc[key] === undefined && there(file) !== undefined)
            gone[key] = file;
    }
    const things = all.map((one) => ({ ...one, pcOnly: undefined }));
    const after = `${JSON.stringify({ about: ABOUT, version: 1, accounts: { ...manifest.accounts, [accountId]: { things, gone, lists } } }, null, 1)}\n`;
    if (after !== before)
        await note(exports.MANIFEST, after, before === '');
    return done;
}
