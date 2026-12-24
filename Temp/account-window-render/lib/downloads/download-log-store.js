"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.downloadLogServerState = exports.downloadLogState = void 0;
exports.subscribeToDownloadLog = subscribeToDownloadLog;
exports.loadDownloadLog = loadDownloadLog;
exports.logDownload = logDownload;
exports.updateLine = updateLine;
exports.forgetDownload = forgetDownload;
exports.clearDownloads = clearDownloads;
const kept_1 = require("../kept/kept");
const download_log_1 = require("./download-log");
const EMPTY = { account: null, lines: [] };
let snapshot = EMPTY;
const listeners = new Set();
let loading = null;
function emit(next) {
    snapshot = next;
    for (const listener of listeners)
        listener();
}
const downloadLogState = () => snapshot;
exports.downloadLogState = downloadLogState;
const downloadLogServerState = () => EMPTY;
exports.downloadLogServerState = downloadLogServerState;
function subscribeToDownloadLog(listener) {
    listeners.add(listener);
    void loadDownloadLog((0, kept_1.keptSessionAccount)());
    return () => {
        listeners.delete(listener);
    };
}
/** Reads that account's list (once), or empties the store for nobody (`null`, `guest`). */
function loadDownloadLog(account) {
    if (account === null || account === 'guest') {
        loading = null;
        if (snapshot !== EMPTY)
            emit(EMPTY);
        return Promise.resolve();
    }
    if (snapshot.account === account)
        return Promise.resolve();
    if (loading?.account === account)
        return loading.done;
    const done = (async () => {
        const kept = await (0, kept_1.readKept)(account, download_log_1.DOWNLOAD_LOG_NAME, download_log_1.DOWNLOAD_LOG_VERSION);
        if (loading?.account !== account)
            return;
        loading = null;
        emit({ account, lines: (0, download_log_1.cleanList)(kept?.data) });
    })();
    loading = { account, done };
    return done;
}
async function change(edit) {
    const account = (0, kept_1.keptSessionAccount)();
    if (account === null || account === 'guest')
        return;
    await loadDownloadLog(account);
    if (snapshot.account !== account)
        return;
    const lines = edit(snapshot.lines);
    emit({ account, lines });
    await (0, kept_1.writeKept)(account, download_log_1.DOWNLOAD_LOG_NAME, download_log_1.DOWNLOAD_LOG_VERSION, lines);
}
/** Puts a line on top; `replaces` is the line a FETCH AGAIN came from, which it takes the place of. */
function logDownload(line, replaces) {
    return change((lines) => (0, download_log_1.addLine)(replaces === undefined ? lines : (0, download_log_1.removeLine)(lines, replaces), line));
}
/**
 * Changes one line where it stands (a job moving on, or ending). `keep` writes the list to this browser too: a job's
 * start and end are kept, its every step only shown, so storage isn't written once a second.
 */
async function updateLine(id, edit, keep) {
    const swap = (lines) => lines.map((line) => (line.id === id ? edit(line) : line));
    if (keep)
        return change(swap);
    const account = (0, kept_1.keptSessionAccount)();
    if (account === null || account === 'guest' || snapshot.account !== account || !snapshot.lines.some((line) => line.id === id))
        return;
    emit({ account, lines: swap(snapshot.lines) });
}
/** Clears one line from the list (never the file on the computer). */
function forgetDownload(id) {
    return change((lines) => (0, download_log_1.removeLine)(lines, id));
}
/** Clears the whole list (never a file on the computer). */
function clearDownloads() {
    return change(() => []);
}
