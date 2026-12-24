"use strict";
/**
 * The DOWNLOADS window's list as plain data (SPEC-downloads-playlists.md part 4, card R1201-44; Luke, 2026-12-01: "also
 * for downloads give a downloads tab accessable with ctrl j, and on the side bar"). No browser, no storage here: the
 * keeping is `download-log-store.ts`, so a check can run every rule of the list in Node.
 *
 * Newest first, at most 500 lines (the oldest dropped), each line enough to show it (title, where from, as what, when,
 * its state) and to ask for the same file again (`again`, the same body the DOWNLOAD key sent).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EXPORT_AGAIN = exports.EXPORT_TITLE = exports.exportJobId = exports.isExportJob = exports.EXPORT_JOB_MARK = exports.DOWNLOAD_LOG_NAME = exports.DOWNLOAD_LOG_VERSION = exports.DOWNLOAD_LOG_CAP = void 0;
exports.asWords = asWords;
exports.fromWords = fromWords;
exports.lineFor = lineFor;
exports.settleLine = settleLine;
exports.addLine = addLine;
exports.removeLine = removeLine;
exports.cleanList = cleanList;
exports.whenWords = whenWords;
exports.openHref = openHref;
exports.fetchAgain = fetchAgain;
const download_plan_1 = require("../web/download-plan");
const types_1 = require("../web/types");
exports.DOWNLOAD_LOG_CAP = 500;
/** The version the kept copy is stored under; a copy of another version reads as nothing. */
exports.DOWNLOAD_LOG_VERSION = 1;
/** The name the list is kept under, per account (`<account>:downloads`). */
exports.DOWNLOAD_LOG_NAME = 'downloads';
/** An export job's number is kept as `export:<id>`, so the watcher knows which desk to ask. */
exports.EXPORT_JOB_MARK = 'export:';
const isExportJob = (job) => job.startsWith(exports.EXPORT_JOB_MARK);
exports.isExportJob = isExportJob;
const exportJobId = (job) => ((0, exports.isExportJob)(job) ? job.slice(exports.EXPORT_JOB_MARK.length) : job);
exports.exportJobId = exportJobId;
exports.EXPORT_TITLE = 'DOWNLOAD MY THINGS';
/** What an export line asks for again. */
exports.EXPORT_AGAIN = { platform: 'youtube', externalId: '', kind: 'video', title: exports.EXPORT_TITLE, choice: 'video', thing: 'export' };
/** The words for a file's extension, as the window shows them. */
function asWords(name, choice) {
    const extension = (/\.([A-Za-z0-9]{1,6})$/.exec(name)?.[1] ?? '').toLowerCase();
    if (extension === 'epub')
        return 'EPUB';
    if (extension === 'pdf')
        return 'PDF';
    if (extension === 'zip')
        return 'ZIP';
    if (extension === 'mp3')
        return 'MP3';
    if (extension === 'txt')
        return 'TEXT';
    if (/^(mp4|webm|ogv|mkv|mov)$/.test(extension))
        return 'VIDEO';
    if (/^(ogg|oga|opus|m4a|flac|wav|aac)$/.test(extension))
        return 'AUDIO';
    if (/^(jpg|jpeg|png|gif|webp|svg|tif|tiff)$/.test(extension))
        return 'PICTURE';
    return download_plan_1.CHOICE_WORDS[choice] ?? 'FILE';
}
function fromWords(platform) {
    return types_1.PLATFORM_LABELS[platform] ?? String(platform).toUpperCase();
}
/** A new line for a press, sent or refused. `now` and `id` are given so a check can fix them. */
function lineFor(again, outcome, now = new Date(), id = `${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`) {
    return {
        id,
        title: again.title.trim() === '' ? 'UNTITLED' : again.title.trim(),
        from: again.thing === 'export' ? 'YOUR THINGS' : again.playlist ? again.playlist.name.toUpperCase() : fromWords(again.platform),
        as: again.thing === 'export' ? 'ZIP' : again.playlist ? (again.playlist.form === 'zip' ? 'ZIP' : 'PLAYLIST FILE') : outcome.state === 'sent' ? asWords(outcome.name, again.choice) : asWords('', again.choice),
        at: now.toISOString(),
        state: outcome.state,
        ...(outcome.state === 'refused' ? { words: outcome.words } : {}),
        ...(outcome.state === 'working' ? { words: outcome.words, job: outcome.job, percent: outcome.percent } : {}),
        again,
    };
}
/** A line's job ending (or moving on): the same line, same id and time, with its new state. */
function settleLine(line, outcome) {
    const next = lineFor(line.again, outcome, new Date(line.at), line.id);
    return { ...next, as: outcome.state === 'sent' ? next.as : line.as };
}
/** The list with `line` on top, at most `cap` long (the oldest dropped). Never changes the list given. */
function addLine(list, line, cap = exports.DOWNLOAD_LOG_CAP) {
    return [line, ...list.filter((kept) => kept.id !== line.id)].slice(0, Math.max(0, cap));
}
/** The list without that line (the file on the computer is never touched). */
function removeLine(list, id) {
    return list.filter((line) => line.id !== id);
}
/** Only well-formed lines, newest first, at most the cap: what a kept copy is read back as. */
function cleanList(value) {
    if (!Array.isArray(value))
        return [];
    const lines = value.filter((line) => line !== null &&
        typeof line === 'object' &&
        typeof line.id === 'string' &&
        typeof line.title === 'string' &&
        typeof line.at === 'string' &&
        (line.state === 'sent' || line.state === 'refused' || (line.state === 'working' && typeof line.job === 'string')) &&
        typeof line.again === 'object' &&
        line.again !== null);
    return [...lines].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, exports.DOWNLOAD_LOG_CAP);
}
/** When, as a line says it, in this browser's own time: `TODAY 14:05`, else `04.12 14:05`. */
function whenWords(iso, now = new Date()) {
    const at = new Date(iso);
    if (Number.isNaN(at.getTime()))
        return '';
    const two = (n) => String(n).padStart(2, '0');
    const clock = `${two(at.getHours())}:${two(at.getMinutes())}`;
    const sameDay = at.getFullYear() === now.getFullYear() && at.getMonth() === now.getMonth() && at.getDate() === now.getDate();
    return sameDay ? `TODAY ${clock}` : `${two(at.getDate())}.${two(at.getMonth() + 1)} ${clock}`;
}
/** Where a line opens: the item's title searched on MEDIA (a MEDIA item has no address of its own); a playlist's, nowhere. */
function openHref(line) {
    if (line.again?.thing === 'export')
        return '/account';
    if (line.again?.playlist)
        return null;
    return `/media?q=${encodeURIComponent(line.title)}`;
}
/** FETCH AGAIN's choice for a line: an export line presses DOWNLOAD MY THINGS again, never a MEDIA download. */
function fetchAgain(line, userId, presses) {
    return line.again.thing === 'export' ? presses.pressMyThings(userId, line.id) : presses.pressDownload(line.again, userId, line.id);
}
