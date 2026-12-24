"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOO_BIG_FOR_ROOM = void 0;
exports.accountFolder = accountFolder;
exports.readIndex = readIndex;
exports.writeIndex = writeIndex;
exports.readListNames = readListNames;
exports.writeListNames = writeListNames;
exports.readSeen = readSeen;
exports.writeSeen = writeSeen;
exports.readPcFolder = readPcFolder;
exports.writePcFolder = writePcFolder;
exports.readPcLetGo = readPcLetGo;
exports.writePcLetGo = writePcLetGo;
exports.writeStream = writeStream;
exports.readKeptFile = readKeptFile;
exports.removeKeptFile = removeKeptFile;
exports.listKeptFiles = listKeptFiles;
exports.removeAllKept = removeAllKept;
exports.askToKeepSpace = askToKeepSpace;
exports.spaceKept = spaceKept;
/**
 * KEEP OFFLINE's store in the browser (SPEC-listen-offline.md push 1, card R1205-23): the kept files in the Origin
 * Private File System (OPFS: a folder only this site can see, `keep/<account>/`), the index (`keep-index.ts`) in
 * IndexedDB `debaser.keep.v1`, one entry list per account. The pattern is the animator's (`app/lib/animate/storage.ts`),
 * with one difference: a kept file is streamed straight from the answer into its file (`pipeTo(createWritable())`), so
 * a 1 GB video never sits whole in memory. Where a browser can't write a file that way (Safari before createWritable),
 * the file is kept as one blob in IndexedDB `debaser.keep.v1.files` instead.
 *
 * The SPEC's "written to OPFS by a worker": not needed for a stream (`pipeTo` already runs off the page's main work;
 * a worker would only add a copy of every chunk): the coordinator's OK, 2026-12-06, "No worker: fine".
 *
 * Kept apart from KEPT (`app/lib/kept/`, the screens' quick copies), which a sign-out forgets: a sign-out hides this
 * account's keep (nothing reads another account's index) but keeps the files; FREE SPACE deletes them.
 * Where IndexedDB or OPFS is refused (a private window), every read answers "nothing kept" and nothing throws.
 */
const idb_keyval_1 = require("idb-keyval");
const keep_index_1 = require("./keep-index");
const ROOT = 'keep';
let indexStore;
let fileStore;
function indexDb() {
    if (indexStore === undefined)
        indexStore = typeof indexedDB === 'undefined' ? null : (0, idb_keyval_1.createStore)('debaser.keep.v1', 'index');
    return indexStore;
}
function filesDb() {
    if (fileStore === undefined)
        fileStore = typeof indexedDB === 'undefined' ? null : (0, idb_keyval_1.createStore)('debaser.keep.v1.files', 'files');
    return fileStore;
}
/** An account id as a folder name: only letters, digits, `-` and `_` (a user id already is). */
function accountFolder(accountId) {
    return accountId.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 120) || '_';
}
async function readIndex(accountId) {
    const db = indexDb();
    if (db === null || accountId === '')
        return [];
    try {
        return (0, keep_index_1.readKeepIndex)(await (0, idb_keyval_1.get)(accountId, db), accountId);
    }
    catch {
        return [];
    }
}
async function writeIndex(accountId, kept) {
    const db = indexDb();
    if (db === null || accountId === '')
        return;
    await (0, idb_keyval_1.set)(accountId, (0, keep_index_1.readKeepIndex)(kept, accountId), db);
}
/** The kept playlists' names (by id), so KEPT OFFLINE can head each group even for a playlist of someone else's. */
async function readListNames(accountId) {
    const db = indexDb();
    if (db === null || accountId === '')
        return {};
    try {
        const raw = await (0, idb_keyval_1.get)(`${accountId}|lists`, db);
        if (raw === null || typeof raw !== 'object' || Array.isArray(raw))
            return {};
        return Object.fromEntries(Object.entries(raw).filter((pair) => typeof pair[1] === 'string').map(([id, name]) => [id.slice(0, 300), name.slice(0, 200)]));
    }
    catch {
        return {};
    }
}
async function writeListNames(accountId, names) {
    const db = indexDb();
    if (db === null || accountId === '')
        return;
    await (0, idb_keyval_1.set)(`${accountId}|lists`, names, db);
}
/** The kept playlists' songs when each was last kept or followed (what a visit counts as added since), by list id. */
async function readSeen(accountId) {
    const db = indexDb();
    if (db === null || accountId === '')
        return {};
    try {
        const raw = await (0, idb_keyval_1.get)(`${accountId}|seen`, db);
        if (raw === null || typeof raw !== 'object' || Array.isArray(raw))
            return {};
        const out = {};
        for (const [id, songs] of Object.entries(raw)) {
            if (Array.isArray(songs))
                out[id.slice(0, 300)] = songs.filter((song) => typeof song === 'string' && song.length <= 2000).slice(0, 5000);
        }
        return out;
    }
    catch {
        return {};
    }
}
async function writeSeen(accountId, seen) {
    const db = indexDb();
    if (db === null || accountId === '')
        return;
    await (0, idb_keyval_1.set)(`${accountId}|seen`, seen, db);
}
async function readPcFolder(accountId) {
    const db = indexDb();
    if (db === null || accountId === '')
        return null;
    try {
        const raw = await (0, idb_keyval_1.get)(`${accountId}|pc`, db);
        return raw !== null && typeof raw === 'object' && typeof raw.getFileHandle === 'function' ? raw : null;
    }
    catch {
        return null;
    }
}
async function writePcFolder(accountId, picked) {
    const db = indexDb();
    if (db === null || accountId === '')
        return;
    if (picked === null)
        await (0, idb_keyval_1.del)(`${accountId}|pc`, db);
    else
        await (0, idb_keyval_1.set)(`${accountId}|pc`, picked, db);
}
/** The keys of what the person removed: never read back from their folder, whichever folder it is, until kept again. */
async function readPcLetGo(accountId) {
    const db = indexDb();
    if (db === null || accountId === '')
        return [];
    try {
        const raw = await (0, idb_keyval_1.get)(`${accountId}|pc-let-go`, db);
        return Array.isArray(raw) ? raw.filter((key) => typeof key === 'string') : [];
    }
    catch {
        return [];
    }
}
async function writePcLetGo(accountId, keysGone) {
    const db = indexDb();
    if (db === null || accountId === '')
        return;
    await (0, idb_keyval_1.set)(`${accountId}|pc-let-go`, [...new Set(keysGone)].slice(-5000), db);
}
async function folder(accountId, create) {
    try {
        if (typeof navigator === 'undefined' || typeof navigator.storage?.getDirectory !== 'function')
            return null;
        const root = await navigator.storage.getDirectory();
        const keep = await root.getDirectoryHandle(ROOT, { create });
        return await keep.getDirectoryHandle(accountFolder(accountId), { create });
    }
    catch {
        return null;
    }
}
exports.TOO_BIG_FOR_ROOM = 'IT IS BIGGER THAN THE ROOM FOR KEPT THINGS (2 GB).';
/** Counts the bytes going through, and stops the stream once they pass `limit`. */
function counter(limit, onBytes) {
    let total = 0;
    return new TransformStream({
        transform(chunk, controller) {
            total += chunk.byteLength;
            if (total > limit) {
                controller.error(new Error(exports.TOO_BIG_FOR_ROOM));
                return;
            }
            onBytes(total);
            controller.enqueue(chunk);
        },
    });
}
/**
 * Writes one answer's body into this account's folder as `file`, streamed; the bytes written. Over `limit` it stops and
 * leaves nothing behind (throws TOO_BIG_FOR_ROOM). Where OPFS can't stream (no createWritable), the body goes to
 * IndexedDB as one blob. Which of the two is decided before a byte is read, so a body is never read twice.
 */
async function writeStream(accountId, file, body, limit, onBytes = () => undefined) {
    let bytes = 0;
    const counted = body.pipeThrough(counter(limit, (now) => {
        bytes = now;
        onBytes(now);
    }));
    const dir = await folder(accountId, true);
    const handle = dir === null ? null : (await dir.getFileHandle(file, { create: true }).catch(() => null));
    if (dir !== null && handle !== null && typeof handle.createWritable === 'function') {
        try {
            await counted.pipeTo(await handle.createWritable());
            return bytes;
        }
        catch (failure) {
            await dir.removeEntry(file).catch(() => undefined);
            throw failure;
        }
    }
    if (dir !== null && handle !== null)
        await dir.removeEntry(file).catch(() => undefined);
    const db = filesDb();
    if (db === null)
        throw new Error('NOTHING CAN BE KEPT IN THIS BROWSER WINDOW.');
    const blob = await new Response(counted).blob();
    await (0, idb_keyval_1.set)(`${accountFolder(accountId)}/${file}`, blob, db);
    return blob.size;
}
/** A kept file as a Blob (push 2 plays it; the drive reads it back), or null. */
async function readKeptFile(accountId, file) {
    const dir = await folder(accountId, false);
    if (dir !== null) {
        try {
            return await (await dir.getFileHandle(file)).getFile();
        }
        catch {
            // Not there: it may be in IndexedDB.
        }
    }
    const db = filesDb();
    if (db === null)
        return null;
    try {
        return (await (0, idb_keyval_1.get)(`${accountFolder(accountId)}/${file}`, db)) ?? null;
    }
    catch {
        return null;
    }
}
async function removeKeptFile(accountId, file) {
    const dir = await folder(accountId, false);
    if (dir !== null)
        await dir.removeEntry(file).catch(() => undefined);
    const db = filesDb();
    if (db !== null)
        await (0, idb_keyval_1.del)(`${accountFolder(accountId)}/${file}`, db).catch(() => undefined);
}
/** Every file this account has kept, by name, from both places (what FREE SPACE must leave empty). */
async function listKeptFiles(accountId) {
    const names = [];
    const dir = await folder(accountId, false);
    if (dir !== null) {
        try {
            for await (const name of dir.keys())
                names.push(name);
        }
        catch {
            // Nothing listed.
        }
    }
    const db = filesDb();
    if (db !== null) {
        const prefix = `${accountFolder(accountId)}/`;
        for (const key of await (0, idb_keyval_1.keys)(db).catch(() => []))
            if (typeof key === 'string' && key.startsWith(prefix))
                names.push(key.slice(prefix.length));
    }
    return names;
}
/** FREE SPACE: this account's folder, its blobs and its index, all gone. */
async function removeAllKept(accountId) {
    try {
        if (typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function') {
            const root = await navigator.storage.getDirectory();
            const keep = await root.getDirectoryHandle(ROOT);
            await keep.removeEntry(accountFolder(accountId), { recursive: true });
        }
    }
    catch {
        // No folder: nothing kept there.
    }
    const db = filesDb();
    if (db !== null) {
        const prefix = `${accountFolder(accountId)}/`;
        for (const key of await (0, idb_keyval_1.keys)(db).catch(() => []))
            if (typeof key === 'string' && key.startsWith(prefix))
                await (0, idb_keyval_1.del)(key, db).catch(() => undefined);
    }
    await writeIndex(accountId, []);
    await writeListNames(accountId, {});
    await writeSeen(accountId, {});
}
/**
 * Asks the browser to keep this site's space (it may clear it when the disk is full otherwise): true when it promised,
 * false when it refused, null when it can't be asked. Asking again after a yes changes nothing.
 */
async function askToKeepSpace() {
    try {
        if (typeof navigator === 'undefined' || typeof navigator.storage?.persist !== 'function')
            return null;
        if (await navigator.storage.persisted())
            return true;
        return await navigator.storage.persist();
    }
    catch {
        return null;
    }
}
/** The browser's answer so far, without asking (the window shows it). */
async function spaceKept() {
    try {
        if (typeof navigator === 'undefined' || typeof navigator.storage?.persisted !== 'function')
            return null;
        return await navigator.storage.persisted();
    }
    catch {
        return null;
    }
}
