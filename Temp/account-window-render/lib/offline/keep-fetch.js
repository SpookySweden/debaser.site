"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pcCanBePicked = exports.TEST_ROOM_KEY = exports.COULD_NOT_KEEP = exports.NOT_FETCHABLE = void 0;
exports.keepRoom = keepRoom;
exports.subscribeKeep = subscribeKeep;
exports.keepStatus = keepStatus;
exports.emptyKeepStatus = emptyKeepStatus;
exports.showKeepOf = showKeepOf;
exports.keepAskOfLink = keepAskOfLink;
exports.playlistKeepAsks = playlistKeepAsks;
exports.everySongFound = everySongFound;
exports.keptFileName = keptFileName;
exports.keepThings = keepThings;
exports.letGoKept = letGoKept;
exports.letGoList = letGoList;
exports.notePlayed = notePlayed;
exports.freeAllSpace = freeAllSpace;
exports.followKeptList = followKeptList;
exports.keptCopy = keptCopy;
exports.pickPc = pickPc;
exports.openPc = openPc;
exports.stopPc = stopPc;
/**
 * KEEP OFFLINE's fetching (SPEC-listen-offline.md push 1, card R1205-23): one thing at a time, only through the paths
 * the site already has, into the browser's keep (`keep-store.ts`), with the 2 GB room kept (`keep-index.ts`).
 *
 * - A MEDIA row, a YouTube song: DOWNLOAD's own ask and job (`askForTicket` in download-press.ts), the same limits (2 a
 *   member, 6 on the server); the one-use ticket is then fetched by this page (same site, its claim cookie goes along)
 *   and streamed into the keep. YouTube is fetched like any source (Luke, 2026-12-06).
 * - A WEB song in a playlist (an Archive track, a podcast episode): its play address (`/api/web/audio/...`), the same
 *   file the music bar plays, read by the page; a host that won't let a page read it falls back to DOWNLOAD's ask
 *   when that item has one file. A song of the site's own: its own address.
 * - A failure says NOT KEPT with the reason (yt-dlp's words, the route's refusal), as the zip's MISSING.txt does.
 *
 * The state (what is kept, what is being fetched, the last NOT KEPT and MADE ROOM words) is one small store the keys
 * and the DOWNLOADS window read with `useSyncExternalStore`. Every change re-reads the index first (another tab may
 * have written it) and writes it before any file is let go, so a failed write never leaves an entry without its file.
 */
const auth_repository_1 = require("../auth/auth-repository");
const download_press_1 = require("../downloads/download-press");
const music_rooms_1 = require("../watch/music-rooms");
const export_1 = require("../playlists/export");
const keep_folder_1 = require("./keep-folder");
const keep_index_1 = require("./keep-index");
const keep_store_1 = require("./keep-store");
exports.NOT_FETCHABLE = "THIS ONE CAN'T BE FETCHED BY THE SITE: IT'S A LINK TO ANOTHER SITE'S PAGE.";
exports.COULD_NOT_KEEP = "IT COULDN'T BE FETCHED JUST NOW.";
/** keepOne's answer when FREE SPACE or another account stopped it: neither kept nor NOT KEPT. */
const DROPPED = '\u0000DROPPED';
/** The test switch (mock only, never on the real site): a smaller room, so a drive can fill it with a few small files. */
exports.TEST_ROOM_KEY = 'debaser.keep.testRoom';
function keepRoom() {
    if (!auth_repository_1.USING_MOCK_AUTH || typeof window === 'undefined')
        return keep_index_1.KEEP_ROOM_BYTES;
    const asked = Number(window.localStorage.getItem(exports.TEST_ROOM_KEY));
    return Number.isInteger(asked) && asked > 0 && asked < keep_index_1.KEEP_ROOM_BYTES ? asked : keep_index_1.KEEP_ROOM_BYTES;
}
const EMPTY = { account: null, loaded: false, kept: [], working: null, notKept: [], madeRoom: '', persisted: null, listNames: {}, seen: {}, pc: { state: 'none', name: '', said: '' } };
let status = EMPTY;
const listeners = new Set();
/** Bumped by FREE SPACE and a change of account: a keep still waiting from before is dropped. */
let generation = 0;
let line = Promise.resolve();
const followed = new Set();
/** Stops the fetch running now (FREE SPACE, another account): its file is not kept. */
let stopNow = null;
function update(next) {
    status = { ...status, ...next };
    for (const listener of listeners)
        listener();
}
/** An update for this account only: after an await the page may show another account (or none) by now. */
function updateFor(account, next) {
    if (status.account !== account)
        return false;
    update(next);
    return true;
}
/** The index, the names and the seen songs as stored now (another tab may have changed them); false: another account. */
async function reread(account) {
    const [kept, listNames, seen] = await Promise.all([(0, keep_store_1.readIndex)(account), (0, keep_store_1.readListNames)(account), (0, keep_store_1.readSeen)(account)]);
    return updateFor(account, { kept, listNames, seen, loaded: true });
}
function subscribeKeep(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
function keepStatus() {
    return status;
}
function emptyKeepStatus() {
    return EMPTY;
}
/** Runs one change of the keep after the one before, so two never write the index at once. */
function inTurn(work) {
    const run = line.then(work, work);
    line = run.catch(() => undefined);
    return run;
}
/**
 * Shows this account's keep (null: signed out, nothing shown, nothing deleted). Called by every key and the window
 * with the signed-in account; the same account again changes nothing.
 */
function showKeepOf(account) {
    if (account === status.account && (status.loaded || account === null))
        return;
    generation += 1;
    stopNow?.abort();
    update({ ...EMPTY, account, loaded: account === null });
    if (account === null)
        return;
    void inTurn(async () => {
        const [persisted] = await Promise.all([(0, keep_store_1.spaceKept)(), loadPc(account).then(() => reread(account))]);
        updateFor(account, { persisted });
        await syncPc(account);
    });
}
/**
 * What a playlist song or a bar song (a link the players play) is kept from: SONG ONLY unless VIDEO is asked. A
 * YouTube one is known by its video id wherever it is kept (`youtube:<id>`, as a MEDIA row's key), so one video kept
 * from a playlist and from MEDIA is one file.
 */
function keepAskOfLink(thingId, title, link, form = 'audio', seconds = null) {
    const source = (0, export_1.sourceOf)(link);
    const choice = form === 'video' ? 'video' : 'audio';
    if (source.kind === 'youtube') {
        return { thingId: `youtube:${source.id}`, title, form, url: link.url, seconds, source: { kind: 'download', again: { platform: 'youtube', externalId: source.id, kind: 'video', title, choice } } };
    }
    if (source.kind === 'web') {
        const fallback = source.index === 0 ? { platform: source.platform, externalId: source.externalId, kind: 'audio', title, choice: 'audio' } : undefined;
        return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: link.url, fallback } };
    }
    if (source.kind === 'site')
        return { thingId, title, form: 'audio', url: link.url, seconds, source: { kind: 'address', url: source.url } };
    return { thingId, title, form, url: link.url, seconds, source: { kind: 'none', words: exports.NOT_FETCHABLE } };
}
/**
 * A playlist's songs as things to keep, in order: each by its item's id, SONG ONLY. A song only on the shelf (a list
 * made by hand) is found by `trackById`, as DOWNLOAD's playlist file finds it; a FILES item is left out.
 */
function playlistKeepAsks(list, trackById) {
    return list.items.flatMap((item) => {
        if (item.link !== undefined)
            return [keepAskOfLink(item.trackId, (0, export_1.songTitle)(item, item.link), item.link)];
        if (item.trackId.startsWith(music_rooms_1.FILE_ITEM))
            return [];
        const track = trackById(item.trackId);
        if (track === undefined)
            return [];
        const link = { url: track.src, kind: 'audio', title: track.credit ? `${track.credit} - ${track.title}` : track.title };
        return [keepAskOfLink(item.trackId, (0, export_1.songTitle)(item, link), link)];
    });
}
/** True when every song of the list is known (none waiting for the shelf to load): only then may a visit follow it. */
function everySongFound(list, trackById) {
    return list.items.every((item) => item.link !== undefined || item.trackId.startsWith(music_rooms_1.FILE_ITEM) || trackById(item.trackId) !== undefined);
}
const EXTENSIONS = { 'audio/mpeg': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/ogg': 'ogg', 'audio/opus': 'opus', 'audio/webm': 'webm', 'audio/flac': 'flac', 'audio/wav': 'wav', 'video/mp4': 'mp4', 'video/webm': 'webm' };
/** A file name for the keep: a fresh id and the file's own kind (from the name the server gave, else its type). */
function keptFileName(name, type, form) {
    const fromName = /\.([A-Za-z0-9]{1,5})$/.exec(name)?.[1]?.toLowerCase();
    const extension = fromName ?? EXTENSIONS[(type ?? '').split(';')[0].trim().toLowerCase()] ?? (form === 'video' ? 'mp4' : 'm4a');
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    return `${id}.${extension}`;
}
async function refusalWords(response) {
    const text = (await response.text().catch(() => '')).trim();
    try {
        const parsed = JSON.parse(text);
        if (typeof parsed.error === 'string')
            return parsed.error;
    }
    catch {
        // Plain words.
    }
    return text !== '' && text.length <= 200 && text === text.toUpperCase() ? text : exports.COULD_NOT_KEEP;
}
async function fetchByTicket(again, account, onWords, signal) {
    const ticket = await (0, download_press_1.askForTicket)(again, account, onWords);
    if (ticket.state === 'refused')
        return { words: ticket.words };
    if (signal.aborted)
        return { words: DROPPED };
    const response = await fetch(`/api/web/download?ticket=${encodeURIComponent(ticket.ticket)}`, { cache: 'no-store', signal }).catch(() => null);
    if (response === null)
        return { words: exports.COULD_NOT_KEEP };
    if (!response.ok || response.body === null)
        return { words: await refusalWords(response) };
    return { response, name: ticket.name };
}
async function fetchOne(ask, account, onWords, signal) {
    const source = ask.source;
    if (source.kind === 'none')
        return { words: source.words };
    if (source.kind === 'download')
        return fetchByTicket(source.again, account, onWords, signal);
    const response = await fetch(source.url, { cache: 'no-store', signal }).catch(() => null);
    if (response !== null && response.ok && response.body !== null)
        return { response, name: '' };
    if (signal.aborted)
        return { words: DROPPED };
    if (source.fallback)
        return fetchByTicket(source.fallback, account, onWords, signal);
    return { words: response === null ? exports.COULD_NOT_KEEP : await refusalWords(response) };
}
/** Keeps one thing (in its turn); adds `listId` to a thing already kept. Its NOT KEPT words, DROPPED, or null when kept. */
async function keepOne(ask, account, listId, protect, waiting, letGoAll, asOf) {
    const stopped = () => asOf !== generation || status.account !== account;
    if (!(await reread(account)))
        return DROPPED;
    const key = (0, keep_index_1.keepKey)(account, ask.thingId, ask.form);
    const already = status.kept.find((one) => one.key === key);
    if (already) {
        protect.add(key);
        const addList = listId !== null && !already.lists.includes(listId);
        const addOwn = listId === null && !already.own;
        if (addList || addOwn) {
            const kept = status.kept.map((one) => (one.key === key ? { ...one, lists: addList && listId !== null ? [...one.lists, listId] : one.lists, own: one.own || addOwn } : one));
            await (0, keep_store_1.writeIndex)(account, kept);
            updateFor(account, { kept });
        }
        return null;
    }
    updateFor(account, { working: { title: ask.title, words: 'STARTING', percent: null, waiting } });
    const control = new AbortController();
    stopNow = control;
    try {
        const fetched = await fetchOne(ask, account, (words, percent) => updateFor(account, { working: { title: ask.title, words, percent, waiting } }), control.signal);
        if ('words' in fetched)
            return stopped() ? DROPPED : fetched.words;
        const room = keepRoom();
        const length = Number(fetched.response.headers.get('Content-Length'));
        const tooBig = Number.isFinite(length) && length > room;
        const pcDir = pcFolder(account);
        if (tooBig && pcDir === null) {
            await fetched.response.body?.cancel().catch(() => undefined);
            return keep_store_1.TOO_BIG_FOR_ROOM;
        }
        const file = keptFileName(fetched.name, fetched.response.headers.get('Content-Type'), ask.form);
        let bytes;
        let onPc = {};
        try {
            if (tooBig && pcDir !== null) {
                // Bigger than the browser's room: into the person's folder only (Luke's A1: there only their disk limits it).
                updateFor(account, { working: { title: ask.title, words: TO_FOLDER, percent: null, waiting } });
                const written = await (0, keep_folder_1.writeBody)(pcDir, ask.title, (0, keep_folder_1.pcExtension)(file, ask.form), fetched.response.body, control.signal);
                bytes = written.bytes;
                onPc = { pc: written.pc, pcOnly: true };
            }
            else {
                bytes = await (0, keep_store_1.writeStream)(account, file, fetched.response.body, room, (now) => {
                    if (Number.isFinite(length) && length > 0)
                        updateFor(account, { working: { title: ask.title, words: 'KEEPING', percent: Math.min(100, Math.round((now / length) * 100)), waiting } });
                });
            }
        }
        catch (failure) {
            if (stopped())
                return DROPPED;
            return failure instanceof Error && failure.message === keep_store_1.TOO_BIG_FOR_ROOM ? keep_store_1.TOO_BIG_FOR_ROOM : failure instanceof Error && /^[^a-z]+$/.test(failure.message) ? failure.message : exports.COULD_NOT_KEEP;
        }
        // FREE SPACE, or another account, while it was fetched: nothing of it stays.
        if (stopped() || !(await reread(account))) {
            await (0, keep_store_1.removeKeptFile)(account, file);
            return DROPPED;
        }
        const plan = (0, keep_index_1.makeRoom)(status.kept, onPc.pcOnly ? 0 : bytes, protect, room);
        if (!plan.fits) {
            await (0, keep_store_1.removeKeptFile)(account, file);
            return keep_store_1.TOO_BIG_FOR_ROOM;
        }
        const at = new Date().toISOString();
        const thing = { key, accountId: account, thingId: ask.thingId, form: ask.form, title: ask.title.slice(0, 300), url: ask.url, bytes, keptAt: at, playedAt: at, lists: listId === null ? [] : [listId], own: listId === null, file, ...onPc };
        const out = (0, keep_index_1.outOfBrowser)(status.kept, plan.letGo);
        const kept = [...out.kept, thing];
        // The index first: if it can't be written, the new file goes and the songs that would have made room stay.
        try {
            await (0, keep_store_1.writeIndex)(account, kept);
        }
        catch (failure) {
            await (0, keep_store_1.removeKeptFile)(account, file);
            throw failure;
        }
        for (const one of plan.letGo)
            await (0, keep_store_1.removeKeptFile)(account, one.file);
        await keptAgain(account, key);
        protect.add(key);
        letGoAll.push(...out.gone);
        updateFor(account, { kept });
        return null;
    }
    finally {
        if (stopNow === control)
            stopNow = null;
    }
}
/**
 * Keeps these things for `account`, one at a time, after any keep already running. `list`: they are a playlist's
 * songs, kept as that playlist (KEPT OFFLINE groups them; the playlist is followed on later visits). Asks the browser
 * to keep the space first. Ends with what was kept and what was not, and why.
 */
function keepThings(account, asks, list = null) {
    const asOf = generation;
    return inTurn(async () => {
        if (asOf !== generation || !(await reread(account)))
            return { kept: 0, notKept: [], madeRoom: '' };
        const persisted = await (0, keep_store_1.askToKeepSpace)();
        updateFor(account, { persisted, notKept: [], madeRoom: '' });
        const listId = list === null ? null : list.id;
        if (list !== null) {
            const listNames = { ...status.listNames, [list.id]: list.name.slice(0, 200) };
            const seen = { ...status.seen, [list.id]: [...new Set(list.songs ?? asks.map((ask) => ask.thingId))] };
            await (0, keep_store_1.writeListNames)(account, listNames);
            await (0, keep_store_1.writeSeen)(account, seen);
            updateFor(account, { listNames, seen });
        }
        const protect = new Set();
        const letGo = [];
        const notKept = [];
        let kept = 0;
        for (const [at, ask] of asks.entries()) {
            if (asOf !== generation || status.account !== account)
                break;
            const words = await keepOne(ask, account, listId, protect, asks.length - at - 1, letGo, asOf).catch(() => exports.COULD_NOT_KEEP);
            if (words === DROPPED)
                break;
            if (words === null) {
                kept += 1;
                await syncPc(account);
            }
            else
                notKept.push({ title: ask.title, words });
            updateFor(account, { notKept: [...notKept], madeRoom: (0, keep_index_1.madeRoomWords)(letGo) });
        }
        updateFor(account, { working: null });
        return { kept, notKept, madeRoom: (0, keep_index_1.madeRoomWords)(letGo) };
    });
}
/** [ × ] on one kept thing: its file and its entry go (from every playlist that kept it). */
function letGoKept(account, key) {
    return inTurn(async () => {
        if (!(await reread(account)))
            return;
        const one = status.kept.find((each) => each.key === key);
        if (one === undefined)
            return;
        const kept = status.kept.filter((each) => each.key !== key);
        await noteLetGo(account, [one]);
        await (0, keep_store_1.writeIndex)(account, kept);
        await (0, keep_store_1.removeKeptFile)(account, one.file);
        updateFor(account, { kept });
        await syncPc(account);
    });
}
/** A whole kept playlist let go: the songs only it kept go; a song another playlist or its own key keeps only loses it. */
function letGoList(account, listId) {
    return inTurn(async () => {
        if (!(await reread(account)))
            return;
        const kept = [];
        const going = [];
        for (const one of status.kept) {
            if (!one.lists.includes(listId))
                kept.push(one);
            else if (one.lists.length > 1 || one.own)
                kept.push({ ...one, lists: one.lists.filter((id) => id !== listId) });
            else
                going.push(one);
        }
        await noteLetGo(account, going);
        await (0, keep_store_1.writeIndex)(account, kept);
        for (const one of going)
            await (0, keep_store_1.removeKeptFile)(account, one.file);
        const listNames = { ...status.listNames };
        delete listNames[listId];
        const seen = { ...status.seen };
        delete seen[listId];
        await (0, keep_store_1.writeListNames)(account, listNames);
        await (0, keep_store_1.writeSeen)(account, seen);
        updateFor(account, { kept, listNames, seen });
        await syncPc(account);
    });
}
/** A play from the keep (push 2): that thing is marked played now, so what makes room goes by real plays. */
function notePlayed(account, key) {
    return inTurn(async () => {
        if (!(await reread(account)) || !status.kept.some((one) => one.key === key))
            return;
        const kept = (0, keep_index_1.markPlayed)(status.kept, key, new Date().toISOString());
        await (0, keep_store_1.writeIndex)(account, kept);
        updateFor(account, { kept });
    });
}
/**
 * FREE SPACE (after the window asked): every kept file of this account in the browser and its index, gone; the fetch now
 * stopped. What is in the person's own folder too stays kept, from there: their folder is never emptied.
 */
function freeAllSpace(account) {
    generation += 1;
    stopNow?.abort();
    if (status.working !== null)
        updateFor(account, { working: { ...status.working, words: 'FREEING SPACE', percent: null } });
    return inTurn(async () => {
        const [before, names, songs] = await Promise.all([(0, keep_store_1.readIndex)(account), (0, keep_store_1.readListNames)(account), (0, keep_store_1.readSeen)(account)]);
        const { kept } = (0, keep_index_1.outOfBrowser)(before, before);
        const lists = new Set(kept.flatMap((one) => one.lists));
        const stay = (from) => Object.fromEntries(Object.entries(from).filter(([id]) => lists.has(id)));
        const listNames = stay(names);
        const seen = stay(songs);
        await (0, keep_store_1.removeAllKept)(account);
        if (kept.length > 0) {
            await (0, keep_store_1.writeIndex)(account, kept);
            await (0, keep_store_1.writeListNames)(account, listNames);
            await (0, keep_store_1.writeSeen)(account, seen);
        }
        updateFor(account, { kept, notKept: [], madeRoom: '', working: null, listNames, seen });
    });
}
/**
 * A kept playlist on a visit (the SPEC: "A kept playlist follows its playlist"): songs taken out are let go at once (or
 * lose this playlist, if another keeps them); songs added since are kept, after `confirm` when the playlist is over 50
 * songs. A playlist not kept: nothing happens. `allFound` false (a song not found yet): nothing yet, and the next call
 * with the whole list still follows.
 */
async function followKeptList(account, list, asks, confirm, allFound = true) {
    const listId = list.id;
    if (!allFound || status.account !== account || !status.loaded)
        return;
    // Once a page load: the same playlist shown in two places is followed once.
    const visit = `${account}|${listId}`;
    if (followed.has(visit))
        return;
    followed.add(visit);
    const songs = [...new Set(asks.map((ask) => ask.thingId))];
    const plan = await inTurn(async () => {
        if (!(await reread(account)) || !status.kept.some((one) => one.lists.includes(listId)))
            return null;
        const plan = (0, keep_index_1.followPlaylist)(status.kept, listId, songs, { seen: status.seen[listId] ?? null });
        if (plan.letGo.length > 0 || plan.loosen.length > 0) {
            const gone = new Set(plan.letGo.map((one) => one.key));
            const loosen = new Set(plan.loosen.map((one) => one.key));
            const kept = status.kept.filter((one) => !gone.has(one.key)).map((one) => (loosen.has(one.key) ? { ...one, lists: one.lists.filter((id) => id !== listId) } : one));
            await noteLetGo(account, plan.letGo);
            await (0, keep_store_1.writeIndex)(account, kept);
            for (const one of plan.letGo)
                await (0, keep_store_1.removeKeptFile)(account, one.file);
            updateFor(account, { kept });
            await syncPc(account);
        }
        if (plan.add.length === 0) {
            const seen = { ...status.seen, [listId]: songs };
            await (0, keep_store_1.writeSeen)(account, seen);
            updateFor(account, { seen });
        }
        return plan;
    });
    if (plan === null || plan.add.length === 0)
        return;
    if (plan.ask && !(await confirm(plan.add.length)))
        return;
    const adding = new Set(plan.add);
    await keepThings(account, asks.filter((ask) => adding.has(ask.thingId)), { ...list, songs });
}
// KEEP ON THIS PC (push 3): the person's own folder beside the browser's keep (`keep-folder.ts` writes and reads it).
const TO_FOLDER = 'INTO YOUR FOLDER';
const NO_FOLDER = { state: 'none', name: '', said: '' };
/** The shown account's folder, as the browser handed it over. */
let picked = null;
const pcCanBePicked = () => typeof window !== 'undefined' && 'showDirectoryPicker' in window;
exports.pcCanBePicked = pcCanBePicked;
/** The folder when the site may read and write it now, for this account; else null. */
function pcFolder(account) {
    return picked !== null && picked.account === account && status.account === account && status.pc.state === 'on' ? picked.folder : null;
}
/** Whether the site may use the folder now. `press`: from a press, so the browser may ask the person. */
async function mayUse(folder, press) {
    let permission = await folder.queryPermission?.({ mode: 'readwrite' }).catch(() => null);
    if (permission === undefined)
        return true;
    if (permission !== 'granted' && press)
        permission = await folder.requestPermission?.({ mode: 'readwrite' }).catch(() => null);
    return permission === 'granted';
}
async function loadPc(account) {
    if (!(0, exports.pcCanBePicked)()) {
        updateFor(account, { pc: { ...NO_FOLDER, state: 'unable' } });
        return;
    }
    const folder = await (0, keep_store_1.readPcFolder)(account);
    picked = folder === null ? null : { account, folder };
    const pc = folder === null ? NO_FOLDER : { state: (await mayUse(folder, false)) ? 'on' : 'ask', name: folder.name, said: '' };
    updateFor(account, { pc });
}
/**
 * What the person removed, noted before anything goes (their file stays in the folder, so this is what keeps it from being
 * read back). Noted whether or not the folder is in use now, and for good: until that thing is kept again.
 */
async function noteLetGo(account, going) {
    if (going.length > 0)
        await (0, keep_store_1.writePcLetGo)(account, [...(await (0, keep_store_1.readPcLetGo)(account)), ...going.map((one) => one.key)]);
}
/** Kept again: it may be read back from the folder as before. */
async function keptAgain(account, key) {
    const keys = await (0, keep_store_1.readPcLetGo)(account);
    if (keys.includes(key))
        await (0, keep_store_1.writePcLetGo)(account, keys.filter((one) => one !== key));
}
/** Brings the folder and the keep together (inside the keep's turn). Another tab already doing it: left to that tab. */
async function syncPc(account) {
    if (pcFolder(account) === null)
        return;
    const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
    if (locks === undefined)
        return syncPcNow(account);
    await locks.request('debaser.keep.folder', { ifAvailable: true }, async (lock) => {
        if (lock !== null)
            await syncPcNow(account);
    });
}
async function syncPcNow(account) {
    const dir = pcFolder(account);
    if (dir === null || !(await reread(account)))
        return;
    const asOf = generation;
    const stopped = () => asOf !== generation || status.account !== account;
    const say = (next) => {
        if (status.account === account)
            update({ pc: { ...status.pc, ...next } });
    };
    // A file the browser has cleared while its index stayed: in the folder it is only there now, until copied back.
    const inBrowser = new Set(await (0, keep_store_1.listKeptFiles)(account));
    const cleared = new Set(status.kept.filter((one) => one.pc !== undefined && one.pcOnly !== true && !inBrowser.has(one.file)).map((one) => one.key));
    const letGo = await (0, keep_store_1.readPcLetGo)(account);
    const control = new AbortController();
    stopNow = control;
    let done;
    const outer = status.working;
    try {
        done = await (0, keep_folder_1.syncFolder)({
            accountId: account,
            dir,
            kept: status.kept.map((one) => (cleared.has(one.key) ? { ...one, pcOnly: true } : one)),
            listNames: status.listNames,
            seen: status.seen,
            letGo,
            copyOf: (one) => (0, keep_store_1.readKeptFile)(account, one.file),
            signal: control.signal,
            onFile: (one, left) => updateFor(account, { working: { title: one.title, words: TO_FOLDER, percent: null, waiting: Math.max(left, outer?.waiting ?? 0) } }),
        });
    }
    catch (failure) {
        const name = failure instanceof Error || failure instanceof DOMException ? failure.name : '';
        if (name === 'NotFoundError')
            say({ state: 'lost', said: '' });
        else if (name === 'NotAllowedError' || name === 'SecurityError')
            say({ state: 'ask', said: '' });
        else if (!(0, keep_folder_1.endsIt)(failure))
            say({ said: "THE FOLDER COULDN'T BE WRITTEN JUST NOW." });
        return;
    }
    finally {
        if (stopNow === control)
            stopNow = null;
        updateFor(account, { working: outer });
    }
    // The index, as it is now: each file's name in the folder, and what came back from it.
    const drop = new Set(done.drop);
    const patch = (now) => {
        const keys = new Set(now.map((one) => one.key));
        return [
            ...now
                .filter((one) => !(drop.has(one.key) && one.pcOnly === true))
                .map((one) => (done.pc[one.key] === undefined ? one : { ...one, pc: done.pc[one.key], ...(cleared.has(one.key) ? { pcOnly: true } : {}) })),
            ...done.add.filter((one) => !keys.has(one.key)),
        ];
    };
    const kept = patch(await (0, keep_store_1.readIndex)(account));
    await (0, keep_store_1.writeIndex)(account, kept);
    if (Object.keys(done.lists).length > 0) {
        await (0, keep_store_1.writeListNames)(account, { ...Object.fromEntries(Object.entries(done.lists).map(([id, list]) => [id, list.name])), ...(await (0, keep_store_1.readListNames)(account)) });
        await (0, keep_store_1.writeSeen)(account, { ...Object.fromEntries(Object.entries(done.lists).map(([id, list]) => [id, list.songs])), ...(await (0, keep_store_1.readSeen)(account)) });
    }
    if (!(await reread(account)))
        return;
    // Copied back into the browser, what was played last first, as far as its room goes.
    const back = new Set([...done.add.map((one) => one.key), ...cleared]);
    let copied = 0;
    for (const one of status.kept.filter((each) => back.has(each.key)).sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt))) {
        if (stopped())
            return;
        if ((0, keep_index_1.browserBytes)(status.kept) + one.bytes > keepRoom())
            continue;
        updateFor(account, { working: { title: one.title, words: 'READING IT BACK FROM YOUR FOLDER', percent: null, waiting: back.size - copied - 1 } });
        const blob = await pcCopy(dir, one);
        const bytes = blob === null ? null : await (0, keep_store_1.writeStream)(account, one.file, blob.stream(), keepRoom()).catch(() => null);
        if (bytes === null)
            continue;
        copied += 1;
        const next = (await (0, keep_store_1.readIndex)(account)).map((each) => (each.key === one.key ? { ...each, pcOnly: undefined, bytes } : each));
        await (0, keep_store_1.writeIndex)(account, next);
        updateFor(account, { kept: next });
    }
    updateFor(account, { working: outer });
    const said = [
        done.add.length > 0 ? `${done.add.length} READ BACK FROM YOUR FOLDER.` : '',
        done.full ? "YOUR DISK IS FULL: NOT EVERYTHING COULD BE PUT IN YOUR FOLDER." : done.failed > 0 ? `${done.failed} COULDN'T BE PUT IN YOUR FOLDER.` : '',
    ].filter((words) => words !== '').join(' ');
    if (said !== '' || done.wrote > 0)
        say({ said });
}
async function pcCopy(dir, one) {
    try {
        return one.pc === undefined ? null : await (await dir.getFileHandle(one.pc)).getFile();
    }
    catch {
        return null;
    }
}
/** A kept thing's file, from the browser, or from the person's folder when it is only there (the players' reading). */
async function keptCopy(account, one) {
    const here = one.pcOnly === true ? null : await (0, keep_store_1.readKeptFile)(account, one.file);
    if (here !== null)
        return here;
    const dir = pcFolder(account);
    return dir === null ? null : pcCopy(dir, one);
}
/** [ KEEP ON THIS PC ]: the browser's own picker (a press only); what is kept is written there, what is there read back. */
async function pickPc(account) {
    const pick = window.showDirectoryPicker;
    if (pick === undefined)
        return;
    let folder;
    try {
        folder = await pick.call(window, { id: 'debaser-keep', mode: 'readwrite', startIn: 'music' });
    }
    catch {
        // Closed without picking, or a folder the browser keeps sites out of (it said so itself).
        return;
    }
    await inTurn(async () => {
        if (status.account !== account)
            return;
        await (0, keep_store_1.writePcFolder)(account, folder);
        picked = { account, folder };
        updateFor(account, { pc: { state: 'on', name: folder.name, said: '' } });
        await syncPc(account);
    });
}
/** [ OPEN IT AGAIN ]: the browser asks the person once more (a press only), then the folder is in use. */
async function openPc(account) {
    const held = picked;
    if (held === null || held.account !== account || !(await mayUse(held.folder, true)))
        return;
    await inTurn(async () => {
        if (status.account !== account)
            return;
        updateFor(account, { pc: { state: 'on', name: held.folder.name, said: '' } });
        await syncPc(account);
    });
}
/** [ STOP ]: the folder is forgotten; every file in it stays. What was only there leaves the list. */
function stopPc(account) {
    return inTurn(async () => {
        const kept = (await (0, keep_store_1.readIndex)(account)).filter((one) => one.pcOnly !== true).map((one) => ({ ...one, pc: undefined }));
        await (0, keep_store_1.writePcFolder)(account, null);
        await (0, keep_store_1.writeIndex)(account, kept);
        if (picked?.account === account)
            picked = null;
        updateFor(account, { kept, pc: NO_FOLDER });
    });
}
