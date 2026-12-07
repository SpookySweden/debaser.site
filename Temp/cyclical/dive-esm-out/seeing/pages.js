/**
 * Kept pages, or captures (SPEC-seeing-machine.md, "Captures"): the card, the quotes and the copy. Pure; every stored one is read back
 * through one door.
 */
import { readAddress, shortName } from './address';
import { isOutside } from './history';
import { cleanTitle } from './tabs';
export const QUOTES_MOST = 20;
export const QUOTE_LENGTH = 300;
export const TAGS_MOST = 8;
export const TAG_LENGTH = 40;
export const NOTE_LENGTH = 1000;
/** A copy's most, pictures and all. */
export const KEPT_BYTES = 10 * 1024 * 1024;
const PICTURE_BYTES = 60000;
const line = (value, most) => (typeof value === 'string' ? value.replace(/[\s\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, most) : '');
export const cleanQuote = (value) => line(value, QUOTE_LENGTH);
/** As the forum writes a tag: its own words, in capitals, once each. */
export function cleanTags(value) {
    const all = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : [];
    const tags = [];
    for (const each of all) {
        const tag = line(each, TAG_LENGTH).replace(/^#+/, '').toUpperCase();
        if (tag !== '' && !tags.includes(tag) && tags.length < TAGS_MOST)
            tags.push(tag);
    }
    return tags;
}
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const isPageId = (value) => typeof value === 'string' && ID.test(value);
const KEPT = /^see:kept\/([0-9a-f]{32})$/;
/** A copy's own address in the machine. */
export const keptAddress = (id) => `see:kept/${id.replace(/-/g, '')}`;
export function keptId(address) {
    const found = KEPT.exec(address)?.[1];
    return found === undefined ? null : `${found.slice(0, 8)}-${found.slice(8, 12)}-${found.slice(12, 16)}-${found.slice(16, 20)}-${found.slice(20)}`;
}
export function pageFrom(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const row = value;
    const read = typeof row.address === 'string' ? readAddress(row.address) : null;
    if (!isPageId(row.id) || read === null || !read.ok || !isOutside(read.address) || typeof row.at !== 'number' || !Number.isFinite(row.at))
        return null;
    return {
        id: row.id,
        ownerId: line(row.ownerId, 64),
        ownerLabel: line(row.ownerLabel, 80),
        address: read.address,
        title: cleanTitle(typeof row.title === 'string' ? row.title : '') ?? read.address,
        description: line(row.description, QUOTE_LENGTH),
        site: shortName(read.address),
        picture: typeof row.picture === 'string' && row.picture.length <= PICTURE_BYTES && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(row.picture) ? row.picture : null,
        language: line(row.language, 20),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(row.date)) ? String(row.date) : '',
        at: row.at,
        tags: cleanTags(row.tags),
        note: typeof row.note === 'string' ? row.note.slice(0, NOTE_LENGTH) : '',
        quotes: Array.isArray(row.quotes) ? row.quotes.slice(0, QUOTES_MOST).map(cleanQuote).filter((each) => each !== '') : [],
        hasCopy: row.hasCopy === true,
        private: row.private !== false,
    };
}
export function copyFrom(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const { html, reading, title } = value;
    if (typeof html !== 'string')
        return null;
    const words = typeof reading === 'string' ? reading : null;
    if (html.length + (words?.length ?? 0) > KEPT_BYTES * 2)
        return null;
    return { html, reading: words, title: line(title, 200) };
}
/** Its card's words, for a search. */
export const pageWords = (page) => [page.title, page.description, page.site, page.note, ...page.tags, ...page.quotes];
