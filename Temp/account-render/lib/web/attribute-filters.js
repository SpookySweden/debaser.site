"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MORE_TO_READ = exports.READING_ON = exports.SKIP_PAGES = exports.LIC_LABELS = exports.DUR_SAYS = exports.DUR_LABELS = exports.LIC_PICKS = exports.DUR_PICKS = void 0;
exports.readDur = readDur;
exports.readLic = readLic;
exports.readDay = readDay;
exports.firstDay = firstDay;
exports.lastDay = lastDay;
exports.hasAttributes = hasAttributes;
exports.attributesOf = attributesOf;
exports.lengthOf = lengthOf;
exports.licencesOf = licencesOf;
exports.daysOf = daysOf;
exports.unknownFacts = unknownFacts;
exports.matchesAttributes = matchesAttributes;
exports.impossibleWords = impossibleWords;
exports.emptiedByFilters = emptiedByFilters;
exports.attributeWords = attributeWords;
exports.countAttributes = countAttributes;
exports.DUR_PICKS = ['short', 'medium', 'long'];
exports.LIC_PICKS = ['pd', 'cc', 'open'];
exports.DUR_LABELS = { short: 'SHORT', medium: 'MEDIUM', long: 'LONG' };
exports.DUR_SAYS = { short: 'UNDER 4 MIN', medium: '4 TO 20 MIN', long: 'OVER 20 MIN' };
exports.LIC_LABELS = { pd: 'PUBLIC DOMAIN', cc: 'CREATIVE COMMONS', open: 'OPEN' };
/** YouTube's own buckets: under 4 minutes, 4 to 20, over 20. */
const SHORT_UNDER = 4 * 60;
const LONG_OVER = 20 * 60;
const CLEARS = new Set(['any', 'all', 'off']);
function readDur(word) {
    if (typeof word !== 'string')
        return null;
    const wanted = word.trim().toLowerCase();
    return CLEARS.has(wanted) ? 'any' : (exports.DUR_PICKS.find((value) => value === wanted) ?? null);
}
function readLic(word) {
    if (typeof word !== 'string')
        return null;
    const wanted = word.trim().toLowerCase();
    return CLEARS.has(wanted) ? 'any' : (exports.LIC_PICKS.find((value) => value === wanted) ?? null);
}
function readDay(word) {
    if (typeof word !== 'string')
        return null;
    const wanted = word.trim().toLowerCase();
    if (CLEARS.has(wanted))
        return 'any';
    const parts = /^([0-9]{4})(?:-([0-9]{2})(?:-([0-9]{2}))?)?$/.exec(wanted);
    if (parts === null || Number(parts[1]) < 1000)
        return null;
    const month = Number(parts[2] ?? '01');
    const day = Number(parts[3] ?? '01');
    const date = new Date(Date.UTC(Number(parts[1]), month - 1, day));
    return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? wanted : null;
}
/** The first day a typed date covers, `YYYY-MM-DD`. */
function firstDay(value) {
    return value.length === 4 ? `${value}-01-01` : value.length === 7 ? `${value}-01` : value;
}
/** The last day a typed date covers. */
function lastDay(value) {
    if (value.length === 4)
        return `${value}-12-31`;
    if (value.length === 7)
        return new Date(Date.UTC(Number(value.slice(0, 4)), Number(value.slice(5, 7)), 0)).toISOString().slice(0, 10);
    return value;
}
function hasAttributes(wanted) {
    return wanted.dur !== undefined || wanted.since !== undefined || wanted.until !== undefined || wanted.lic !== undefined;
}
/** Only the four, for handing on. */
function attributesOf(search) {
    return {
        ...(search.dur ? { dur: search.dur } : {}),
        ...(search.since ? { since: search.since } : {}),
        ...(search.until ? { until: search.until } : {}),
        ...(search.lic ? { lic: search.lic } : {}),
    };
}
/** Null: it does not say (no length, a length of zero, or a live stream, which has none yet). */
function lengthOf(item) {
    const seconds = item.durationSeconds;
    if (item.live === true || seconds === undefined || !Number.isFinite(seconds) || seconds <= 0)
        return null;
    return seconds < SHORT_UNDER ? 'short' : seconds > LONG_OVER ? 'long' : 'medium';
}
/** Null: no licence, or an address this does not recognise. */
function licencesOf(url) {
    if (url === undefined)
        return null;
    const path = /^https?:\/\/(?:www\.)?creativecommons\.org\/([^?#]*)/i.exec(url)?.[1]?.toLowerCase();
    if (path === undefined)
        return null;
    if (path.startsWith('publicdomain/zero/'))
        return ['pd', 'cc', 'open'];
    if (path.startsWith('publicdomain/mark/') || path.startsWith('licenses/publicdomain'))
        return ['pd', 'open'];
    const code = /^licenses\/(by(?:-nc)?(?:-sa|-nd)?|nc(?:-sa)?|nd|sa|sampling\+?|nc-sampling\+)\//.exec(path)?.[1];
    if (code === undefined)
        return null;
    return code === 'by' || code === 'by-sa' ? ['cc', 'open'] : ['cc'];
}
const YEAR_ONLY = new Set(['books', 'audiobooks', 'ipfs', 'anna', 'kino']);
const MAY_BE_DATELESS = new Set(['kino', 'vimeo', 'anna']);
/** The first and last day the row's date can mean, or null when it does not say. */
function daysOf(item) {
    const stamp = item.publishedAt;
    if (stamp === undefined || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}/.test(stamp))
        return null;
    const platform = item.platform ?? '';
    if (MAY_BE_DATELESS.has(platform) && stamp === item.fetchedAt)
        return null;
    const day = stamp.slice(0, 10);
    if (YEAR_ONLY.has(platform) && day.endsWith('-01-01') && /T00:00:00(\.000)?Z$/.test(stamp))
        return { from: day, to: `${day.slice(0, 4)}-12-31` };
    return { from: day, to: day };
}
/** What an active filter asks about and the row does not say. */
function unknownFacts(item, wanted) {
    return [
        ...(wanted.dur !== undefined && lengthOf(item) === null ? ['LENGTH'] : []),
        ...((wanted.since !== undefined || wanted.until !== undefined) && daysOf(item) === null ? ['DATE'] : []),
        ...(wanted.lic !== undefined && licencesOf(item.licenseUrl) === null ? ['LICENCE'] : []),
    ];
}
function matchesAttributes(item, wanted) {
    if (wanted.dur !== undefined) {
        const length = lengthOf(item);
        if (length !== null && length !== wanted.dur)
            return false;
    }
    if (wanted.since !== undefined || wanted.until !== undefined) {
        const days = daysOf(item);
        if (days !== null) {
            if (wanted.since !== undefined && days.to < firstDay(wanted.since))
                return false;
            if (wanted.until !== undefined && days.from > lastDay(wanted.until))
                return false;
        }
        // Dates that contradict each other can match nothing, a row with no date included.
        if (impossibleRange(wanted))
            return false;
    }
    if (wanted.lic !== undefined) {
        const licences = licencesOf(item.licenseUrl);
        if (licences !== null && !licences.includes(wanted.lic))
            return false;
    }
    return true;
}
function impossibleRange(wanted) {
    return wanted.since !== undefined && wanted.until !== undefined && firstDay(wanted.since) > lastDay(wanted.until);
}
/** Why the dates asked for can match nothing, or null. */
function impossibleWords(wanted, now = new Date()) {
    if (impossibleRange(wanted))
        return 'NOTHING CAN MATCH: SINCE IS AFTER UNTIL.';
    if (wanted.since !== undefined && firstDay(wanted.since) > now.toISOString().slice(0, 10))
        return 'NOTHING CAN MATCH: SINCE IS LATER THAN TODAY.';
    return null;
}
/** How many further pages a screen reads by itself when these filters have emptied every page so far. */
exports.SKIP_PAGES = 2;
exports.READING_ON = 'NONE SO FAR FITS THOSE FILTERS. READING FURTHER...';
exports.MORE_TO_READ = 'NONE ON THE PAGES READ SO FAR FITS THOSE FILTERS. THERE ARE MORE: PRESS LOAD MORE.';
/**
 * These filters have left the list with nothing although a source has more: the screen reads on (`SKIP_PAGES` pages at
 * most), then says so and offers LOAD MORE. It never says nothing matches, and never seeds a word meanwhile.
 */
function emptiedByFilters(wanted, rows, sourcesWithMore) {
    return hasAttributes(wanted) && impossibleWords(wanted) === null && rows === 0 && sourcesWithMore > 0;
}
/** The filters in plain words, for READ AS and the SHOWING line. */
function attributeWords(wanted) {
    return [
        ...(wanted.dur ? [`${exports.DUR_LABELS[wanted.dur]} (${exports.DUR_SAYS[wanted.dur]})`] : []),
        ...(wanted.since ? [`SINCE ${wanted.since}`] : []),
        ...(wanted.until ? [`UNTIL ${wanted.until}`] : []),
        ...(wanted.lic ? [exports.LIC_LABELS[wanted.lic]] : []),
    ];
}
/** How many of the rows each LENGTH and LICENCE key would keep, counting only rows that say. */
function countAttributes(rows) {
    const dur = {};
    const lic = {};
    for (const row of rows) {
        const length = lengthOf(row);
        if (length !== null)
            dur[length] = (dur[length] ?? 0) + 1;
        for (const licence of licencesOf(row.licenseUrl) ?? [])
            lic[licence] = (lic[licence] ?? 0) + 1;
    }
    return { dur, lic };
}
