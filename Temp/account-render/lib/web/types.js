"use strict";
/**
 * WEB: one chronological stream of media collected from other platforms (SPEC-web.md).
 *
 * **Metadata only.** These types are the whole of what WEB keeps about a remote item, and they have
 * no room for likes, views, downloads, ratings, follower counts or comments: the forum owns those, and
 * `scripts/check-web-types.cjs` fails if a field with one of those names appears here. Nothing in this
 * folder downloads, copies or re-hosts media either - an item is a link, a hotlinked thumbnail and,
 * where the platform offers one, its own official embed.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLATFORM_LABELS = exports.ARCHIVE_MUSIC_COLLECTIONS = exports.ARCHIVE_AUDIOBOOK_COLLECTIONS = exports.STREAM_PLATFORMS = void 0;
exports.archiveFormatCollections = archiveFormatCollections;
const media_servers_1 = require("./media-servers");
/** The same list at run time, for the page (the adapters themselves are server-only). */
exports.STREAM_PLATFORMS = ['internet_archive', 'peertube', 'openverse', 'podcast', 'youtube'];
// Fails to compile when a stream platform is added to the type but not to the list above.
const STREAM_PLATFORMS_COMPLETE = Object.fromEntries(exports.STREAM_PLATFORMS.map((platform) => [platform, true]));
void STREAM_PLATFORMS_COMPLETE;
/** The Internet Archive collections that tell an audiobook from music (SPEC-up-next.md "Which format"). */
exports.ARCHIVE_AUDIOBOOK_COLLECTIONS = ['librivoxaudio', 'audio_bookspoetry'];
exports.ARCHIVE_MUSIC_COLLECTIONS = ['etree', 'netlabels'];
/** Of an item's collections (the Archive gives a string or a list), the ones above; undefined when none. */
function archiveFormatCollections(value) {
    const wanted = [...exports.ARCHIVE_AUDIOBOOK_COLLECTIONS, ...exports.ARCHIVE_MUSIC_COLLECTIONS];
    const named = (Array.isArray(value) ? value : [value]).filter((name) => typeof name === 'string').map((name) => name.toLowerCase());
    const kept = wanted.filter((name) => named.includes(name));
    return kept.length > 0 ? kept : undefined;
}
/** The name shown next to every item's link. One stream, so the source is always visible. */
exports.PLATFORM_LABELS = {
    internet_archive: 'INTERNET ARCHIVE',
    peertube: 'PEERTUBE',
    openverse: 'OPENVERSE',
    podcast: 'PODCAST',
    youtube: 'YOUTUBE',
    wikimedia_commons: 'WIKIMEDIA COMMONS',
    vimeo: 'VIMEO',
    // TMDB's films and shows, asked only when KINO is the SOURCE (search/providers/kino.ts).
    kino: 'KINO',
    // Open Library's catalogue, its works with a Project Gutenberg copy only, each read in the site's reader (SPEC-books.md, SPEC-reader.md).
    books: 'BOOKS',
    // LibriVox's catalogue; chapters play in the music bar from archive.org (SPEC-books.md).
    audiobooks: 'AUDIOBOOKS',
    // Books on IPFS named in `app/lib/books/ipfs-catalogue.ts`, listed by BOOKS and read in the site's reader (Luke, 2026-11-11).
    ipfs: 'IPFS',
    // Standard Ebooks' editions (R1130-01, Luke 2026-11-30), from the list in `app/lib/books/standard-ebooks-data.ts`, listed by
    // BOOKS and read in the site's reader (`lib/books/standard-ebooks.ts`).
    standard_ebooks: 'STANDARD EBOOKS',
    // Anna's Archive (Luke, 2026-11-13: "annahs archive as a specific search option under where from"). Server-side
    // reach is blocked by Vercel's DNS for the real mirrors; this label is the option the reader picks when the Vercel
    // block is worked around (an outside proxy, or client-side fetching).
    anna: "ANNA'S ARCHIVE",
    // Twitch's channels that are live now (SPEC-live-streams.md, Luke 2026-11-17): read live, never saved into the stream.
    twitch: 'TWITCH',
    // The reading in MEDIA's default feed (SPEC-media-feed.md): each row shows its kind here and its outlet beside it.
    paper: 'PAPER',
    news: 'NEWS',
    longread: 'LONG READ',
    tech: 'TECH',
    ...Object.fromEntries(media_servers_1.MEDIA_SERVERS.map((server) => [server.id, server.label])),
};
