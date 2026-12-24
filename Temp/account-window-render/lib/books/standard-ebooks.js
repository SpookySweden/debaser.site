"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StandardEbookFetchError = exports.STANDARD_EBOOKS_MAX_BYTES = exports.STANDARD_EBOOKS_PATH = exports.STANDARD_EBOOKS_HOST = void 0;
exports.standardEbookId = standardEbookId;
exports.isStandardEbookPath = isStandardEbookPath;
exports.standardEbookPage = standardEbookPage;
exports.standardEbookCover = standardEbookCover;
exports.standardEbookEpub = standardEbookEpub;
exports.standardEbookPathFromPage = standardEbookPathFromPage;
exports.onStandardEbooks = onStandardEbooks;
exports.fetchStandardEbook = fetchStandardEbook;
exports.readStandardEbook = readStandardEbook;
const ipfs_1 = require("./ipfs");
/**
 * Standard Ebooks (board card R1130-01; Luke, 2026-11-30: "Yes, add it"), the third source of free books: carefully
 * re-edited public-domain books, CC0 in the US. A book is `standard_ebooks:<id>`, its id the name Standard Ebooks gives it
 * (`h-g-wells_the-time-machine`), which is its page's path with `/` written as `_`. The list of every book (id, path, title,
 * author, release date) is `standard-ebooks-data.ts`, made by `scripts/standard-ebooks-list.cjs` from GitHub and committed;
 * the server reads it (`standard-ebooks-list.ts`), and nothing asks Standard Ebooks while someone searches.
 *
 * Browser-safe: no server code, no keys, and not the list (the reader learns a book's path from the site's own book info).
 * The reader's own browser fetches the EPUB from standardebooks.org (it answers `Access-Control-Allow-Origin: *`), with the
 * IPFS reader's progress, stall timer and size cap (`askSource` in `ipfs.ts`); when that fails, the site's own route
 * passes it through (`/api/web/book/epub`, `openBookEpub` in `lib/web/books.ts`), as a Gutenberg book is.
 *
 * Addresses are only ever built here from a checked path on the fixed host, never taken from anything Standard Ebooks
 * sends. Their pages carry a hidden `/honeypot` link that bans an address for a day: no link of theirs is ever followed.
 */
exports.STANDARD_EBOOKS_HOST = 'standardebooks.org';
/** A book's id: lower-case letters, digits, `-` and `_`, as their repository names are. No `/`, `.` or `%`. */
const ID = /^[a-z0-9][a-z0-9_-]{0,300}$/;
/** A book page's path under /ebooks/: an author, a title, and up to two more parts (translator, illustrator). */
exports.STANDARD_EBOOKS_PATH = /^[a-z0-9][a-z0-9_-]{0,120}(?:\/[a-z0-9][a-z0-9_-]{0,160}){1,3}$/;
/** Their books are 0.5 to a few MB; the cap only stops something that isn't one. */
exports.STANDARD_EBOOKS_MAX_BYTES = 40 * 1024 * 1024;
/** A book ref's Standard Ebooks id (`standard_ebooks:<id>`), or null for any other ref. */
function standardEbookId(bookRef) {
    if (!bookRef.startsWith('standard_ebooks:'))
        return null;
    const id = bookRef.slice('standard_ebooks:'.length);
    return ID.test(id) ? id : null;
}
/** Whether a path is a book's, and the one this id names (their rule: the id is the path with `/` as `_`). */
function isStandardEbookPath(path, id) {
    return exports.STANDARD_EBOOKS_PATH.test(path) && (id === undefined || path.replace(/\//g, '_') === id);
}
/** The book's page on standardebooks.org. */
function standardEbookPage(path) {
    return `https://${exports.STANDARD_EBOOKS_HOST}/ebooks/${path}`;
}
/** Its cover as a small picture (350 by 525), hotlinked like every other cover. */
function standardEbookCover(path) {
    return `${standardEbookPage(path)}/downloads/cover-thumbnail.jpg`;
}
/** Its EPUB. `?source=download` is needed: without it the address answers a thank-you page, not the book. */
function standardEbookEpub(path) {
    return `${standardEbookPage(path)}/downloads/${path.replace(/\//g, '_')}.epub?source=download`;
}
/**
 * A book's path from its page address, as the site's own book info gives it, or null unless it is exactly
 * `https://standardebooks.org/ebooks/<path>` for this id.
 */
function standardEbookPathFromPage(page, id) {
    if (typeof page !== 'string')
        return null;
    const prefix = `https://${exports.STANDARD_EBOOKS_HOST}/ebooks/`;
    if (!page.startsWith(prefix))
        return null;
    const path = page.slice(prefix.length);
    return isStandardEbookPath(path, id) ? path : null;
}
/** Whether an answer's final address (after redirects) is still standardebooks.org itself, on https. */
function onStandardEbooks(address) {
    try {
        const url = new URL(address);
        return url.protocol === 'https:' && url.hostname === exports.STANDARD_EBOOKS_HOST && !url.port && !url.username && !url.password;
    }
    catch {
        return false;
    }
}
/** Why the browser couldn't fetch it; every one of these sends the reader to the site's own route instead. */
class StandardEbookFetchError extends Error {
    constructor(failed) {
        super(failed);
        this.failed = failed;
        this.name = 'StandardEbookFetchError';
    }
}
exports.StandardEbookFetchError = StandardEbookFetchError;
/**
 * The book, fetched by this browser from standardebooks.org into memory. Only a ZIP (an EPUB is one) is taken: their
 * thank-you page, or anything else, is refused. A book past the cap throws the IPFS reader's TOO BIG line.
 */
async function fetchStandardEbook(path, options = {}) {
    if (!isStandardEbookPath(path))
        throw new StandardEbookFetchError('not-a-book');
    const attempt = await (0, ipfs_1.askSource)(standardEbookEpub(path), onStandardEbooks, 'STANDARD EBOOKS', { maxBytes: exports.STANDARD_EBOOKS_MAX_BYTES, ...options });
    if (!('book' in attempt))
        throw new StandardEbookFetchError(attempt.failed);
    const head = new Uint8Array(await attempt.book.blob.slice(0, 2).arrayBuffer());
    if (head[0] !== 0x50 || head[1] !== 0x4b)
        throw new StandardEbookFetchError('not-a-book');
    return new Blob([attempt.book.blob], { type: 'application/epub+zip' });
}
function leftThePage() {
    const error = new Error('The reader left the page.');
    error.name = 'AbortError';
    return error;
}
/**
 * The reader's book for `standard_ebooks:<id>`: its path from the site's own book info, then this browser's fetch from
 * standardebooks.org; when either fails, the site's own route passes it through (`onThrough` says so first). Throws a
 * plain-capitals line when nothing gave it.
 */
async function readStandardEbook(id, options = {}) {
    const { signal, onProgress, onThrough, fetchImpl = fetch } = options;
    const ref = `standard_ebooks:${id}`;
    let path = null;
    try {
        const response = await fetchImpl(`/api/web/book/info?ref=${encodeURIComponent(ref)}`, { signal });
        const body = response.ok ? (await response.json()) : null;
        path = standardEbookPathFromPage(body?.item?.url, id);
    }
    catch {
        // No path: the route below is asked instead.
    }
    if (signal?.aborted)
        throw leftThePage();
    if (path !== null) {
        try {
            return await fetchStandardEbook(path, { signal, onProgress });
        }
        catch (error) {
            if (error instanceof Error && error.message === 'TOO BIG TO READ HERE')
                throw new Error(`TOO BIG TO READ HERE. THE LIMIT IS ${exports.STANDARD_EBOOKS_MAX_BYTES / (1024 * 1024)} MB.`);
        }
    }
    if (signal?.aborted)
        throw leftThePage();
    onThrough?.();
    const response = await fetchImpl(`/api/web/book/epub?ref=${encodeURIComponent(ref)}`, { cache: 'no-store', signal });
    if (!response.ok) {
        const said = (await response.json().catch(() => ({})));
        throw new Error(typeof said.error === 'string' && /^[A-Z0-9 .,'!?-]+$/.test(said.error) ? said.error : 'STANDARD EBOOKS DID NOT ANSWER.');
    }
    return response.blob();
}
