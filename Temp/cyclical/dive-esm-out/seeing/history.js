/**
 * BROWSER's history (SPEC-seeing-machine.md, answer 15: private to the account, one key to clear it, 90 days). Pure: every change takes the
 * rows as they are, newest first, and gives back the rows as they become.
 */
import { readAddress } from './address';
import { cleanTitle } from './tabs';
/** The rows the account may hear of: every row but an OWN EYE row from before the account kept them. */
export const forAccount = (rows) => rows.filter((row) => row.own !== true || row.told === true);
/** What the account knows of, as this browser has it: a row OWN EYE showed here keeps saying so (the account has no mark for it). */
export function asHere(kept, here) {
    const own = new Set(here.filter((row) => row.own === true).map((row) => `${row.at} ${row.address}`));
    return kept.map((row) => (own.has(`${row.at} ${row.address}`) ? { ...row, own: true, told: true } : row));
}
export const HISTORY_DAYS = 90;
export const HISTORY_MOST = 2000;
const DAY_MS = 86400000;
/** The same page seen again this soon is the same visit. */
const SAME_VISIT_MS = 60000;
export const isOutside = (address) => /^https?:/.test(address);
/** Rows still within the days, as many as are kept. */
export function keptRows(rows, now) {
    return rows.filter((row) => now - row.at < HISTORY_DAYS * DAY_MS && row.at <= now + DAY_MS).slice(0, HISTORY_MOST);
}
export function withVisit(rows, seen) {
    if (!isOutside(seen.address))
        return [...rows];
    const last = rows[0];
    if (last !== undefined && last.address === seen.address && seen.at - last.at < SAME_VISIT_MS) {
        // The same visit: OWN EYE's only while both looks were OWN EYE's (a row the account has already heard of stays an ordinary one).
        // A look that brought no title of its own (its address stands in for one) keeps the title already there.
        const title = seen.title && seen.title !== seen.address ? seen.title : last.title;
        const same = { address: last.address, title, at: last.at, from: last.from };
        return [last.own === true && seen.own === true ? { ...same, own: true, ...(last.told === true ? { told: true } : {}) } : same, ...rows.slice(1)];
    }
    return keptRows([seen, ...rows], seen.at);
}
export const without = (rows, at, address) => rows.filter((row) => row.at !== at || row.address !== address);
/** The pages seen last, each once (a page's parts are one page), newest first: a new tab's way back. */
export function recentPages(rows, most) {
    const seen = new Set();
    const out = [];
    for (const row of rows) {
        const page = row.address.split('#')[0];
        if (seen.has(page))
            continue;
        seen.add(page);
        out.push(row);
        if (out.length >= most)
            break;
    }
    return out;
}
/** Every word somewhere in a page's title or address. */
export function findIn(rows, words) {
    const wanted = words.toLowerCase().split(/\s+/).filter(Boolean);
    return wanted.length === 0 ? [...rows] : rows.filter((row) => wanted.every((word) => `${row.title} ${row.address}`.toLowerCase().includes(word)));
}
/** Read back through one door: what isn't a whole row of an outside page is dropped. */
export function rowsFrom(value, now) {
    if (!Array.isArray(value))
        return [];
    const rows = [];
    for (const each of value.slice(0, HISTORY_MOST)) {
        if (typeof each !== 'object' || each === null)
            continue;
        const { address, title, at, from, own, told } = each;
        const read = typeof address === 'string' ? readAddress(address) : null;
        if (read === null || !read.ok || !isOutside(read.address) || typeof at !== 'number' || !Number.isFinite(at))
            continue;
        const came = typeof from === 'string' ? readAddress(from) : null;
        rows.push({ address: read.address, title: (typeof title === 'string' ? cleanTitle(title) : null) ?? read.address, at, from: came !== null && came.ok && isOutside(came.address) ? came.address : null, ...(own === true ? { own: true } : {}), ...(own === true && told === true ? { told: true } : {}) });
    }
    return keptRows(rows.sort((a, b) => b.at - a.at), now);
}
