"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pageWords = exports.keptAddress = exports.isPageId = exports.cleanQuote = exports.KEPT_BYTES = exports.NOTE_LENGTH = exports.TAG_LENGTH = exports.TAGS_MOST = exports.QUOTE_LENGTH = exports.QUOTES_MOST = void 0;
exports.cleanTags = cleanTags;
exports.keptId = keptId;
exports.pageFrom = pageFrom;
exports.copyFrom = copyFrom;
/**
 * Kept pages, or captures (SPEC-seeing-machine.md, "Captures"): the card, the quotes and the copy. Pure; every stored one is read back
 * through one door.
 */
const address_1 = require("./address");
const history_1 = require("./history");
const tabs_1 = require("./tabs");
exports.QUOTES_MOST = 20;
exports.QUOTE_LENGTH = 300;
exports.TAGS_MOST = 8;
exports.TAG_LENGTH = 40;
exports.NOTE_LENGTH = 1000;
/** A copy's most, pictures and all. */
exports.KEPT_BYTES = 10 * 1024 * 1024;
const PICTURE_BYTES = 60000;
const line = (value, most) => (typeof value === 'string' ? value.replace(/[\s\u0000-\u001f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim().slice(0, most) : '');
const cleanQuote = (value) => line(value, exports.QUOTE_LENGTH);
exports.cleanQuote = cleanQuote;
/** As the forum writes a tag: its own words, in capitals, once each. */
function cleanTags(value) {
    const all = typeof value === 'string' ? value.split(',') : Array.isArray(value) ? value : [];
    const tags = [];
    for (const each of all) {
        const tag = line(each, exports.TAG_LENGTH).replace(/^#+/, '').toUpperCase();
        if (tag !== '' && !tags.includes(tag) && tags.length < exports.TAGS_MOST)
            tags.push(tag);
    }
    return tags;
}
const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const isPageId = (value) => typeof value === 'string' && ID.test(value);
exports.isPageId = isPageId;
const KEPT = /^see:kept\/([0-9a-f]{32})$/;
/** A copy's own address in the machine. */
const keptAddress = (id) => `see:kept/${id.replace(/-/g, '')}`;
exports.keptAddress = keptAddress;
function keptId(address) {
    const found = KEPT.exec(address)?.[1];
    return found === undefined ? null : `${found.slice(0, 8)}-${found.slice(8, 12)}-${found.slice(12, 16)}-${found.slice(16, 20)}-${found.slice(20)}`;
}
function pageFrom(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const row = value;
    const read = typeof row.address === 'string' ? (0, address_1.readAddress)(row.address) : null;
    if (!(0, exports.isPageId)(row.id) || read === null || !read.ok || !(0, history_1.isOutside)(read.address) || typeof row.at !== 'number' || !Number.isFinite(row.at))
        return null;
    return {
        id: row.id,
        ownerId: line(row.ownerId, 64),
        ownerLabel: line(row.ownerLabel, 80),
        address: read.address,
        title: (0, tabs_1.cleanTitle)(typeof row.title === 'string' ? row.title : '') ?? read.address,
        description: line(row.description, exports.QUOTE_LENGTH),
        site: (0, address_1.shortName)(read.address),
        picture: typeof row.picture === 'string' && row.picture.length <= PICTURE_BYTES && /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(row.picture) ? row.picture : null,
        language: line(row.language, 20),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(row.date)) ? String(row.date) : '',
        at: row.at,
        tags: cleanTags(row.tags),
        note: typeof row.note === 'string' ? row.note.slice(0, exports.NOTE_LENGTH) : '',
        quotes: Array.isArray(row.quotes) ? row.quotes.slice(0, exports.QUOTES_MOST).map(exports.cleanQuote).filter((each) => each !== '') : [],
        hasCopy: row.hasCopy === true,
        private: row.private !== false,
    };
}
function copyFrom(value) {
    if (typeof value !== 'object' || value === null)
        return null;
    const { html, reading, title } = value;
    if (typeof html !== 'string')
        return null;
    const words = typeof reading === 'string' ? reading : null;
    if (html.length + (words?.length ?? 0) > exports.KEPT_BYTES * 2)
        return null;
    return { html, reading: words, title: line(title, 200) };
}
/** Its card's words, for a search. */
const pageWords = (page) => [page.title, page.description, page.site, page.note, ...page.tags, ...page.quotes];
exports.pageWords = pageWords;
