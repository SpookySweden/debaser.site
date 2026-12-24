"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BROWSER_SEND_MAX = void 0;
exports.canKeepMyThings = canKeepMyThings;
exports.browserCopy = browserCopy;
exports.startAsk = startAsk;
exports.pressMyThings = pressMyThings;
const kept_1 = require("../kept/kept");
const reading_places_1 = require("../books/reading-places");
const download_log_1 = require("../downloads/download-log");
const download_log_store_1 = require("../downloads/download-log-store");
const download_press_1 = require("../downloads/download-press");
const contents_1 = require("./contents");
/**
 * DOWNLOAD MY THINGS, the key's side in the browser (SPEC-download-my-things.md push 4): starts the export job on SERVER,
 * sending only what the server cannot know (BROWSER_ONLY: this browser's reading pace and its DOWNLOADS list), follows the
 * job as a playlist zip is followed (`watchJob`, which knows an `export:<id>` job), hands the browser the zip, and keeps one
 * line in the DOWNLOADS list so the window and the side panel's badge show it. Runs in the browser: it imports nothing of
 * the server's (export-job, export-route, zip-stream, repository).
 */
/** The server cuts a body at 200,000 bytes (export-route.ts BROWSER_MAX); this stays under it with room for the wrapper. */
exports.BROWSER_SEND_MAX = 190000;
const COULD_NOT = "IT COULDN'T BE STARTED JUST NOW.";
const bytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
/** A guest (a stream room's guest account: signed in, no email) has no things to download. */
function canKeepMyThings(user) {
    return user !== null && user.email !== '';
}
/**
 * What this browser sends: exactly BROWSER_ONLY's two things, under its own keys, in the rows open-me.ts reads. The
 * DOWNLOADS lines go without their `again` (a playlist zip's line carries its whole song list); when the whole would pass
 * `max` bytes the oldest lines are left out until it fits (the list is newest first).
 */
function browserCopy(storage, lines, max = exports.BROWSER_SEND_MAX) {
    const [paceKey, downloadsKey] = [contents_1.BROWSER_ONLY[0].key, contents_1.BROWSER_ONLY[1].key];
    const pace = [];
    for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key === null || !key.startsWith(reading_places_1.PACE_KEY_PREFIX))
            continue;
        const { units, minutes } = (0, reading_places_1.paceFrom)(storage.getItem(key));
        pace.push({ book: key.slice(reading_places_1.PACE_KEY_PREFIX.length), units, minutes: Math.round(minutes * 10) / 10 });
    }
    const rows = lines.map((line) => ({ title: line.title, from: line.from, as: line.as, at: line.at, state: line.state, ...(line.words === undefined ? {} : { words: line.words }) }));
    const copy = { [paceKey]: pace, [downloadsKey]: rows };
    // The oldest DOWNLOADS lines go first, then (only if still over) the pace rows: never the whole press refused.
    while (bytes({ browser: copy }) > max && copy[downloadsKey].length > 0)
        copy[downloadsKey] = copy[downloadsKey].slice(0, -1);
    while (bytes({ browser: copy }) > max && copy[paceKey].length > 0)
        copy[paceKey] = copy[paceKey].slice(0, -1);
    return { browser: copy };
}
/** The server's answer to the press: a marked job number, or the words why not. */
async function startAsk(userId, body, ask = fetch) {
    try {
        const response = await ask('/api/account/export', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', ...(await (0, download_press_1.memberHeaders)(userId)) },
            body,
        });
        const answer = (await response.json().catch(() => null));
        if (response.ok && typeof answer?.job === 'string')
            return { state: 'working', job: `${download_log_1.EXPORT_JOB_MARK}${answer.job}`, words: 'STARTING', percent: null };
        return { state: 'refused', words: typeof answer?.error === 'string' ? answer.error : COULD_NOT };
    }
    catch {
        return { state: 'refused', words: COULD_NOT };
    }
}
/** One press of DOWNLOAD MY THINGS; `replaces` is the DOWNLOADS line a FETCH AGAIN came from. */
async function pressMyThings(userId, replaces, onStep) {
    await (0, download_log_store_1.loadDownloadLog)((0, kept_1.keptAccountOf)(userId)).catch(() => undefined);
    const snapshot = (0, download_log_store_1.downloadLogState)();
    const lines = snapshot.account === (0, kept_1.keptAccountOf)(userId) ? snapshot.lines.filter((line) => line.id !== replaces) : [];
    const result = await startAsk(userId, JSON.stringify(browserCopy(window.localStorage, lines)));
    const line = (0, download_log_1.lineFor)(download_log_1.EXPORT_AGAIN, result);
    await (0, download_log_store_1.logDownload)(line, replaces).catch(() => undefined);
    if (result.state !== 'working')
        return result;
    onStep?.(result.words, result.percent);
    // stopOnLeave: the page closing stops the job (the export desk stops one no page asks about, too).
    return (0, download_press_1.watchJob)({ ...line, stopOnLeave: true }, userId, onStep);
}
