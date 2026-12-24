"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLACES_LISTED_MAX = exports.PLACE_TITLE_MAX = exports.CFI_MAX = exports.BOOKMARKS_PER_BOOK_MAX = exports.HIGHLIGHTS_PER_BOOK_MAX = exports.BOOKMARK_LABEL_MAX = exports.COMMENT_MAX = exports.QUOTE_MAX = exports.HIGHLIGHT_COLOURS = void 0;
exports.isHighlightColour = isHighlightColour;
exports.isCfi = isCfi;
exports.ownRef = ownRef;
exports.ownHash = ownHash;
exports.cleanPlace = cleanPlace;
exports.bookThreadAnchor = bookThreadAnchor;
exports.bookThreadTitle = bookThreadTitle;
exports.isReadable = isReadable;
exports.archiveBookId = archiveBookId;
exports.archiveViewerUrl = archiveViewerUrl;
exports.cfiParam = cfiParam;
exports.readHref = readHref;
exports.highlightPost = highlightPost;
exports.highlightRef = highlightRef;
exports.highlightHref = highlightHref;
const ipfs_1 = require("./ipfs");
const standard_ebooks_1 = require("./standard-ebooks");
/**
 * Book highlights, bookmarks and reading places (SPEC-books.md, Luke 2026-11-10; SPEC-reader.md, 2026-11-11). A book is
 * named by its MEDIA ref (`books:OL85892W-pg345`). A spot in it is an EPUB CFI (`epubcfi(/6/14!/4/2/10,/1:0,/1:45)`), the
 * standard address of a place in an e-book, since the reader shows Project Gutenberg's EPUB. Highlights made in the old
 * plain-text reader kept a paragraph number instead (`place`, `startAt`, `endAt`); those fields stay, at 0 for a CFI one.
 */
/** The five highlight colours, picked when highlighting (SPEC-reader.md). Each is a token in `app/lib/ui/themes.ts`. */
exports.HIGHLIGHT_COLOURS = ['yellow', 'pink', 'green', 'blue', 'red'];
function isHighlightColour(value) {
    return typeof value === 'string' && exports.HIGHLIGHT_COLOURS.includes(value);
}
exports.QUOTE_MAX = 300;
exports.COMMENT_MAX = 1000;
exports.BOOKMARK_LABEL_MAX = 120;
exports.HIGHLIGHTS_PER_BOOK_MAX = 500;
exports.BOOKMARKS_PER_BOOK_MAX = 200;
exports.CFI_MAX = 600;
/** A CFI the tables take: `epubcfi(...)`, 10 to 600 characters (the database's own check says the same). */
function isCfi(value) {
    return typeof value === 'string' && value.length >= 10 && value.length <= exports.CFI_MAX && value.startsWith('epubcfi(') && value.endsWith(')');
}
exports.PLACE_TITLE_MAX = 300;
exports.PLACES_LISTED_MAX = 200;
/** A reader's own file as a book ref: `own:` and the 64 hex characters of its SHA-256. */
function ownRef(hash) {
    return /^[0-9a-f]{64}$/.test(hash) ? `own:${hash}` : null;
}
/** The fingerprint in an own-file ref, or null for any other ref. */
function ownHash(bookRef) {
    return /^own:([0-9a-f]{64})$/.exec(bookRef)?.[1] ?? null;
}
/** A place as the tables take it: the CFI checked, the page a whole number, the title cut to 300, the percent 0 to 100. */
function cleanPlace(place) {
    const page = Number.isFinite(place.page) ? Math.min(1000000, Math.max(0, Math.floor(place.page))) : 0;
    const progress = Number.isFinite(place.progress) ? Math.min(100, Math.max(0, Math.floor(place.progress))) : 0;
    return {
        cfi: isCfi(place.cfi) ? place.cfi : null,
        page,
        title: place.title.replace(/\s+/g, ' ').trim().slice(0, exports.PLACE_TITLE_MAX),
        progress,
        finishedAt: place.finishedAt && !Number.isNaN(Date.parse(place.finishedAt)) ? place.finishedAt : null,
        // A work, `none` (your own file, NOT LISTED), or left out (the saved one stays).
        ...(typeof place.workRef === 'string' && /^(books:OL[1-9][0-9]{0,11}W|none)$/.test(place.workRef) ? { workRef: place.workRef } : {}),
    };
}
/** A book's forum thread for one person: one per person and book, found by its anchor (as a stream's is). */
function bookThreadAnchor(person, bookRef, label) {
    return { kind: 'board', id: `book:${person}:${bookRef}`, label: label.slice(0, 200) };
}
/** "[NAME] READING [BOOK]": the thread's title (SPEC-books.md). */
function bookThreadTitle(name, bookTitle) {
    return `${name.toUpperCase()} READING ${bookTitle.toUpperCase()}`.slice(0, 200);
}
const BOOK_ITEM = /^(books:OL[1-9][0-9]{0,11}W(?:-pg[1-9][0-9]{0,6})?|internet_archive:[A-Za-z0-9][A-Za-z0-9._-]{0,100})$/;
const ARCHIVE_BOOK = /^internet_archive:([A-Za-z0-9][A-Za-z0-9._-]{0,100})$/;
/**
 * A book the reader can open (Luke, 2026-11-13: "any book can be read in the ereader"): an Open Library work by its key
 * (`books:OL85892W`, resolved server-side to a Gutenberg copy, a free Archive scan, a lending-library scan opened in the
 * Archive's viewer, or a "no free copy" page with a link to Open Library); a Gutenberg copy named directly (its ref
 * carries a Gutenberg number); an Internet Archive book, read in the site's reader when it has its own EPUB and in the
 * Archive's viewer when it hasn't or is a lending-library copy; a book on IPFS by its CID (`ipfs:<CID>`), fetched by the
 * reader's own browser from a gateway (`ipfs.ts`).
 */
function isReadable(bookRef) {
    return (/^books:OL[1-9][0-9]{0,11}W(?:-pg[1-9][0-9]{0,6})?$/.test(bookRef)
        || ARCHIVE_BOOK.test(bookRef)
        || /^shadow:[0-9a-f]{32}$/.test(bookRef)
        || (0, ipfs_1.ipfsCid)(bookRef) !== null
        // A Standard Ebooks book (R1130-01), fetched by the reader's own browser from standardebooks.org (`standard-ebooks.ts`).
        || (0, standard_ebooks_1.standardEbookId)(bookRef) !== null);
}
/** An Internet Archive book's identifier, or null for any other ref. */
function archiveBookId(bookRef) {
    return ARCHIVE_BOOK.exec(bookRef)?.[1] ?? null;
}
/** The Archive's own viewer for one of its books, for one with no EPUB: played from archive.org, nothing passes through us. */
function archiveViewerUrl(bookRef) {
    const id = archiveBookId(bookRef);
    return id === null ? null : `https://archive.org/embed/${id}`;
}
/** A CFI as an address's `at=`: the characters a query keeps as they are (`/`, `:`, `,`, `!`) left readable. */
function cfiParam(cfi) {
    return encodeURIComponent(cfi).replace(/%2F/g, '/').replace(/%3A/g, ':').replace(/%2C/g, ',');
}
/** The reader's address for a book, at a spot (a CFI) or a highlight (its id, looked up when the page opens). */
function readHref(bookRef, spot = {}) {
    const base = `/read/${bookRef}`;
    if (spot.highlight)
        return `${base}?h=${encodeURIComponent(spot.highlight)}`;
    if (spot.cfi)
        return `${base}?at=${cfiParam(spot.cfi)}`;
    return base;
}
/** A highlight's post in that thread: the quote, the comment, and the way back to that spot. Plain text. */
function highlightPost(highlight, backLink) {
    // A reader's own file has no address anyone else can open: its post points at the book's page instead (copies.ts).
    const back = backLink ?? readHref(highlight.bookRef, { cfi: highlight.cfi });
    return [`"${highlight.quote}"`, highlight.comment.trim(), `READ IT THERE: ${back}`].filter(Boolean).join('\n\n');
}
/** A highlight as a letter's or a recommendation's item: `<book>|<paragraph>|<highlight id>`, so its card knows where to go. */
function highlightRef(highlight) {
    return `${highlight.bookRef}|${highlight.place}|${highlight.id}`;
}
/** Where a highlight item goes: the reader at that highlight (or the book, for an old item without an id), or null. */
function highlightHref(ref) {
    const [bookRef, place, id] = ref.split('|');
    if (!BOOK_ITEM.test(bookRef ?? '') || !/^[0-9]{1,7}$/.test(place ?? ''))
        return null;
    return /^[A-Za-z0-9-]{1,64}$/.test(id ?? '') ? readHref(bookRef, { highlight: id }) : readHref(bookRef);
}
