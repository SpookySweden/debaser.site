"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLATFORM_HOSTS = exports.PODCAST_FEEDS = exports.PEERTUBE_INSTANCES = exports.COMMONS_FILE = exports.TWITCH_LOGIN = void 0;
const media_servers_1 = require("./media-servers");
const kino_1 = require("./kino");
const media_titles_1 = require("./media-titles");
/** A media title's picture: TMDB's poster at the stream's size, or a plain path on the server (no `..`). */
const MEDIA_PICTURE_PATH = /^(?:\/t\/p\/w342\/[A-Za-z0-9]{8,64}\.(?:jpg|jpeg|png|webp)|\/(?!.*\.\.)[A-Za-z0-9._~/-]{1,300})$/;
/** One identifier as a path segment: the same rule as `isSafeIdentifier`. */
const ID = '[A-Za-z0-9][A-Za-z0-9._-]*';
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
/** Matches no path: for a platform with no embeddable player. */
const NEVER = /(?!)/;
/** A YouTube video id as WEB accepts it: 11 characters, alphanumeric first (see adapters/youtube.ts). */
const YT_VIDEO = '[A-Za-z0-9][A-Za-z0-9_-]{10}';
/** A Twitch channel's login as WEB accepts it: lower-case letters, digits and `_`, a letter or digit first, 2 to 25 long. */
exports.TWITCH_LOGIN = '[a-z0-9][a-z0-9_]{1,24}';
/**
 * A Wikimedia Commons file name as one path segment: what `encodeURIComponent` leaves of it (spaces already
 * underscores), so anything outside these characters is percent-encoded and nothing can end the segment.
 * An encoded slash, dot or backslash is refused: our names never carry one (`fileSegment` refuses `/`), and a
 * row that did could point the player at another page of Commons.
 */
exports.COMMONS_FILE = "(?:[A-Za-z0-9_.!~*'()-]|%(?!2[Ff]|2[Ee]|5[Cc])[0-9A-Fa-f]{2}){1,600}";
/**
 * The PeerTube instances a source may name (`{instance}/{channel}`). Chosen by hand and live-checked
 * (2026-10-31: API, thumbnails and player all 200, player framable). Adding one is a code change, never data.
 */
exports.PEERTUBE_INSTANCES = ['video.blender.org', 'framatube.org', 'tilvids.com'];
exports.PODCAST_FEEDS = [
    {
        // Hacker Public Radio: a community podcast, CC BY-SA 4.0. Live-checked 2026-10-31: feed, artwork, pages 200.
        key: 'hpr',
        feedUrl: 'https://hackerpublicradio.org/hpr_ogg_rss.php',
        showUrl: 'https://hackerpublicradio.org/about.html',
        episodeHost: 'hackerpublicradio.org',
        episodePath: '/eps/hpr[0-9]{1,6}/index\\.html',
        artworkUrl: 'https://hackerpublicradio.org/images/hpr_feed_small.png',
        licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    },
];
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unique = (values) => [...new Set(values)];
const pathOf = (url) => new URL(url).pathname;
const hostOf = (url) => new URL(url).hostname;
/**
 * Each platform's allow-lists, in a file the page may import (no fetching here).
 *
 * The adapter builds every URL on these hosts and paths; the page checks each one again before it draws
 * a link, an image or a player (`rowAddresses`), so a bad row in the database later still cannot point
 * anywhere else - or frame some other page of the same site with scripts allowed.
 */
exports.PLATFORM_HOSTS = {
    internet_archive: {
        hosts: ['archive.org'],
        linkHosts: ['creativecommons.org', 'www.creativecommons.org'],
        pagePath: new RegExp(`^/details/${ID}$`),
        thumbPath: new RegExp(`^/services/img/${ID}$`),
        embedPath: new RegExp(`^/embed/${ID}$`),
    },
    peertube: {
        hosts: exports.PEERTUBE_INSTANCES,
        linkHosts: ['creativecommons.org'],
        pagePath: new RegExp(`^/videos/watch/${UUID}$`),
        // A newer server may give Sepia Search no thumbnail path of its own; Sepia then offers its own copy of the picture
        // (`/images-proxy/{signature}/{host}/{address}`, base64url parts), accepted from sepiasearch.org only (THUMBNAILS part 1).
        thumbHosts: [...exports.PEERTUBE_INSTANCES, 'sepiasearch.org'],
        thumbPath: new RegExp(`^(?:/(lazy-static|static)/thumbnails/${UUID}\\.(jpg|jpeg|png|webp)|/images-proxy/[A-Za-z0-9_-]{16,32}/[A-Za-z0-9_-]{4,200}/[A-Za-z0-9_-]{8,700})$`),
        embedPath: new RegExp(`^/videos/embed/${UUID}$`),
    },
    openverse: {
        hosts: ['api.openverse.org', 'openverse.org'],
        linkHosts: ['creativecommons.org'],
        pagePath: new RegExp(`^/(image|audio)/${UUID}$`),
        thumbPath: new RegExp(`^/v1/(images|audio)/${UUID}/thumb/$`),
        // Openverse has no player of its own (its pages refuse framing): never an embed.
        embedPath: NEVER,
    },
    podcast: {
        hosts: unique(exports.PODCAST_FEEDS.flatMap((feed) => [hostOf(feed.feedUrl), hostOf(feed.showUrl), feed.episodeHost, ...(feed.artworkUrl ? [hostOf(feed.artworkUrl)] : [])])),
        linkHosts: ['creativecommons.org'],
        pagePath: new RegExp(`^(?:${exports.PODCAST_FEEDS.flatMap((feed) => [feed.episodePath, escapeRegExp(pathOf(feed.showUrl))]).join('|')})$`),
        thumbPath: new RegExp(`^(?:${exports.PODCAST_FEEDS.flatMap((feed) => (feed.artworkUrl ? [escapeRegExp(pathOf(feed.artworkUrl))] : [])).join('|') || '(?!)'})$`),
        embedPath: NEVER,
    },
    youtube: {
        hosts: ['www.youtube.com', 'youtu.be', 'i.ytimg.com', 'www.youtube-nocookie.com'],
        linkHosts: [],
        pagePath: new RegExp(`^/${YT_VIDEO}$`),
        thumbPath: new RegExp(`^/vi/${YT_VIDEO}/hqdefault\\.jpg$`),
        embedPath: new RegExp(`^/embed/${YT_VIDEO}$`),
        pageHosts: ['youtu.be'],
        thumbHosts: ['i.ytimg.com'],
        // The privacy-enhanced player only: never www.youtube.com/embed.
        embedHosts: ['www.youtube-nocookie.com'],
    },
    // Live-checked 2026-10-31 (app/lib/web/search/providers/wikimedia-commons.ts): the page is reached by its
    // page id; the player is Commons' own embed page (200, no X-Frame-Options, no frame-ancestors), never the
    // raw file on upload.wikimedia.org; thumbnails come from Commons' thumbnail host.
    wikimedia_commons: {
        hosts: ['commons.wikimedia.org', 'thumb.wikimedia.org'],
        linkHosts: ['creativecommons.org'],
        pagePath: /^\/wiki\/Special:Redirect\/page\/[1-9][0-9]{0,11}$/,
        thumbPath: new RegExp(`^/wikipedia/commons/thumb/[0-9a-f]/[0-9a-f]{2}/${exports.COMMONS_FILE}/[0-9]{2,4}px-${exports.COMMONS_FILE}$`),
        embedPath: new RegExp(`^/wiki/File:${exports.COMMONS_FILE}$`),
        embedQuery: '?embedplayer=yes',
        pageHosts: ['commons.wikimedia.org'],
        thumbHosts: ['thumb.wikimedia.org'],
        embedHosts: ['commons.wikimedia.org'],
    },
    // A pasted link only (oEmbed, keyless). Live-checked 2026-10-31: player 200 with no X-Frame-Options.
    vimeo: {
        hosts: ['vimeo.com', 'player.vimeo.com', 'i.vimeocdn.com'],
        linkHosts: [],
        pagePath: /^\/[1-9][0-9]{0,11}$/,
        thumbPath: /^\/video\/[0-9]{1,15}-[0-9a-f]{16,128}-d_[0-9]{2,4}x[0-9]{2,4}$/,
        embedPath: /^\/video\/[1-9][0-9]{0,11}$/,
        pageHosts: ['vimeo.com'],
        thumbHosts: ['i.vimeocdn.com'],
        embedHosts: ['player.vimeo.com'],
    },
    // Twitch (search/providers/twitch.ts, SPEC-live-streams.md; live-checked 2026-11-17): the channel's page, the preview picture
    // Twitch's picture server keeps of a live channel (an offline one redirects to Twitch's own "offline" picture), and the
    // player page, asked for by `?channel=<login>`; the page adds `parent=<this site>` itself, as Twitch requires.
    twitch: {
        hosts: ['www.twitch.tv', 'static-cdn.jtvnw.net', 'player.twitch.tv'],
        linkHosts: [],
        pagePath: new RegExp(`^/${exports.TWITCH_LOGIN}$`),
        thumbPath: new RegExp(`^/previews-ttv/live_user_${exports.TWITCH_LOGIN}-640x360\\.jpg$`),
        embedPath: /^\/$/,
        embedQueryPattern: new RegExp(`^\\?channel=${exports.TWITCH_LOGIN}$`),
        pageHosts: ['www.twitch.tv'],
        thumbHosts: ['static-cdn.jtvnw.net'],
        embedHosts: ['player.twitch.tv'],
    },
    // KINO (kino.ts): a link out to the title's TMDB page and TMDB's poster on its image host; no player.
    kino: {
        hosts: [kino_1.KINO_PAGE_HOST, media_titles_1.TMDB_IMAGE_HOST],
        linkHosts: [],
        pagePath: kino_1.KINO_PAGE_PATH,
        thumbPath: /^\/t\/p\/w342\/[A-Za-z0-9]{8,64}\.(?:jpg|jpeg|png|webp)$/,
        embedPath: NEVER,
        pageHosts: [kino_1.KINO_PAGE_HOST],
        thumbHosts: [media_titles_1.TMDB_IMAGE_HOST],
        embedHosts: [],
    },
    // BOOKS (search/providers/books.ts, SPEC-books.md): Open Library's work page and its cover service; no player (the
    // site's own reader reads a Project Gutenberg copy's text through /api/web/book, never from these addresses).
    books: {
        hosts: ['openlibrary.org', 'covers.openlibrary.org'],
        linkHosts: [],
        pagePath: /^\/works\/OL[1-9][0-9]{0,11}W$/,
        thumbPath: /^\/b\/id\/[1-9][0-9]{0,11}-M\.jpg$/,
        embedPath: NEVER,
        pageHosts: ['openlibrary.org'],
        thumbHosts: ['covers.openlibrary.org'],
        embedHosts: [],
    },
    // AUDIOBOOKS (search/providers/audiobooks.ts, SPEC-books.md): LibriVox's book page and the archive.org picture of the
    // recording; no player (the chapters play in the music bar from archive.org, as MEDIA's audio does).
    audiobooks: {
        hosts: ['librivox.org', 'archive.org'],
        linkHosts: [],
        pagePath: /^\/[a-z0-9][a-z0-9-]{0,200}\/$/,
        thumbPath: /^\/services\/img\/[A-Za-z0-9][A-Za-z0-9._-]{0,100}$/,
        embedPath: NEVER,
        pageHosts: ['librivox.org'],
        thumbHosts: ['archive.org'],
        embedHosts: [],
    },
    // IPFS (Luke, 2026-11-11): a book named in `app/lib/books/ipfs-catalogue.ts`, its page and cover at the first gateway by
    // their CIDs. No player: the row's READ opens the book in the site's reader (`lib/books/ipfs.ts` fetches it).
    ipfs: {
        hosts: ['4everland.io'],
        linkHosts: [],
        pagePath: /^\/ipfs\/(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,120})$/,
        thumbPath: /^\/ipfs\/(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|b[a-z2-7]{50,120})$/,
        embedPath: NEVER,
        pageHosts: ['4everland.io'],
        thumbHosts: ['4everland.io'],
        embedHosts: [],
    },
    // STANDARD EBOOKS (R1130-01, Luke 2026-11-30): a book's page and its small cover on standardebooks.org, both built from
    // the committed list's checked path. No player: the row's READ opens the book in the site's reader.
    standard_ebooks: {
        hosts: ['standardebooks.org'],
        linkHosts: [],
        pagePath: /^\/ebooks\/[a-z0-9][a-z0-9_-]{0,120}(?:\/[a-z0-9][a-z0-9_-]{0,160}){1,3}$/,
        thumbPath: /^\/ebooks\/[a-z0-9][a-z0-9_-]{0,120}(?:\/[a-z0-9][a-z0-9_-]{0,160}){1,3}\/downloads\/cover-thumbnail\.jpg$/,
        embedPath: NEVER,
        pageHosts: ['standardebooks.org'],
        thumbHosts: ['standardebooks.org'],
        embedHosts: [],
    },
    // The media servers (SPEC-media-servers.md), one entry each from media-servers.ts. A title's row has no link
    // and no embed of its own here: its player is built per server by `mediaPlayUrl` (media-titles.ts), on that
    // server's host. Its picture is TMDB's poster on TMDB's image host, or a picture from the server's list on the
    // server's own host (`serverPicture`).
    ...Object.fromEntries(media_servers_1.MEDIA_SERVERS.map((server) => [
        server.id,
        {
            hosts: [(0, media_servers_1.serverHost)(server), media_titles_1.TMDB_IMAGE_HOST],
            linkHosts: [],
            pagePath: NEVER,
            thumbPath: MEDIA_PICTURE_PATH,
            embedPath: NEVER,
            pageHosts: [],
            thumbHosts: [(0, media_servers_1.serverHost)(server), media_titles_1.TMDB_IMAGE_HOST],
            embedHosts: [],
        },
    ])),
};
