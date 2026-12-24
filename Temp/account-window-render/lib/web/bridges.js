"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WATCH_KIND_BY_PLATFORM = exports.ITEM_GONE_NOTE = exports.WEB_ANCHOR_LABEL_MAX = exports.WEB_HREF = exports.WEB_EMBED_SANDBOX = exports.officialEmbedUrl = void 0;
exports.webAnchor = webAnchor;
exports.webAnchorItemId = webAnchorItemId;
exports.webItemStatus = webItemStatus;
exports.isMediaServerEmbed = isMediaServerEmbed;
exports.serverWatchLink = serverWatchLink;
exports.isQueueableWebLink = isQueueableWebLink;
exports.watchLinkForItem = watchLinkForItem;
const links_1 = require("../watch/links");
const media_servers_1 = require("./media-servers");
const media_titles_1 = require("./media-titles");
const official_embed_1 = require("./official-embed");
const row_addresses_1 = require("./row-addresses");
var official_embed_2 = require("./official-embed");
Object.defineProperty(exports, "officialEmbedUrl", { enumerable: true, get: function () { return official_embed_2.officialEmbedUrl; } });
Object.defineProperty(exports, "WEB_EMBED_SANDBOX", { enumerable: true, get: function () { return official_embed_2.WEB_EMBED_SANDBOX; } });
const types_1 = require("./types");
/**
 * WEB's two bridges (SPEC-web.md, Phase 5): an item's forum thread and an item in a stream room.
 *
 * Pure and client-safe, so `scripts/check-web-bridges.cjs` holds every rule here against hostile items.
 * Nothing here fetches: the forum files a thread by anchor as it does for a track, and the room plays the
 * platform's own official player, never the media itself.
 */
/* --- the forum ------------------------------------------------------------------------------------ */
/** Where a WEB item's thread links back to: the stream it is listed on, the MEDIA page (at /web, then /archive, until 2026-11-04). */
exports.WEB_HREF = '/media';
/** `web_items.id`: `${platform}:${externalId}`, the same shape the table CHECKs. */
const WEB_ITEM_ID = /^[a-z][a-z0-9_]{0,40}:[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;
/** The longest label a WEB thread is filed under; a title is third-party text of any length. */
exports.WEB_ANCHOR_LABEL_MAX = 200;
/**
 * The anchor an item's thread is filed under: keyed by `web_items.id`, labelled with the item's title.
 *
 * The label is written into the thread when it is first filed, so the thread still reads after the item
 * is hidden or gone from the stream (`webItemStatus`). The partial unique index on (anchor_kind,
 * anchor_id) keeps it to one thread per item, exactly as for a track.
 */
function webAnchor(item) {
    const title = item.title.replace(/\s+/g, ' ').trim().slice(0, exports.WEB_ANCHOR_LABEL_MAX).trim();
    return {
        kind: 'web',
        id: item.id,
        label: title.length === 0 ? item.id : title,
        href: exports.WEB_HREF,
    };
}
/** The `web_items.id` a thread is filed under, or null for any other anchor or a malformed id. */
function webAnchorItemId(anchor) {
    return anchor.kind === 'web' && WEB_ITEM_ID.test(anchor.id) ? anchor.id : null;
}
/**
 * What a WEB thread says about its item, from one read of the stream.
 *
 *   item       found: live
 *   null       the read worked and found nothing: hidden (a takedown) or deleted, so gone
 *   undefined  still reading, or the read failed: say nothing rather than call it gone
 *
 * A malformed id can never be read, so it is gone without a read.
 */
function webItemStatus(anchor, read) {
    const itemId = webAnchorItemId(anchor);
    if (itemId === null)
        return 'gone';
    if (read === undefined)
        return 'checking';
    return read !== null && read.id === itemId ? 'live' : 'gone';
}
/** The plain note a WEB thread shows once its item has left the stream. */
exports.ITEM_GONE_NOTE = 'ITEM GONE: NO LONGER IN MEDIA';
/* --- the stream room ------------------------------------------------------------------------------ */
/**
 * Which player a platform's items get in a stream room.
 *
 * A site the room already drives (`youtube`, `vimeo`, `twitch`) only where that really is the platform;
 * everything else is `embed`: the platform's own official player in a sandboxed frame, on its allow-listed
 * embed address (app/lib/web/hosts.ts). Never `file`, `hls` or `dash`: WEB never plays a media file itself.
 * null means the platform's items cannot be queued. A new platform must say which (TypeScript asks).
 */
exports.WATCH_KIND_BY_PLATFORM = {
    internet_archive: 'embed',
    peertube: 'embed',
    // The room already drives YouTube with its own player, from the canonical watch address.
    youtube: 'youtube',
    // Link only on /web (no official player), so nothing to put in a room.
    openverse: null,
    podcast: null,
    // Commons' player is a page asked for by query (`?embedplayer=yes`), which a room's `embed` link may not
    // carry (official-embed.ts): link and PLAY on /web only.
    wikimedia_commons: null,
    // The room already drives Vimeo with its own player.
    vimeo: 'vimeo',
    // A Twitch channel, live (SPEC-live-streams.md): the room drives Twitch's own player, from the channel's page address.
    twitch: 'twitch',
    // KINO rows have no player at all (kino.ts).
    kino: null,
    // Books open in the site's reader or link out; audiobooks play in the music bar (SPEC-books.md): nothing for a room.
    books: null,
    audiobooks: null,
    // Books on IPFS open in the site's reader too (lib/books/ipfs.ts): nothing for a room.
    ipfs: null,
    // And Standard Ebooks' books (R1130-01), the same.
    standard_ebooks: null,
    // Media-server titles play on /web only, from the server's own player (SPEC-media-servers.md).
    ...Object.fromEntries(media_servers_1.MEDIA_SERVER_IDS.map((id) => [id, null])),
};
/**
 * Whether an embed address is one of the configured media servers' own player pages (SPEC-media-servers.md). A room
 * may play these — the server's own player in a sandboxed frame, the same one /media uses — even though they are not
 * official allow-listed embeds (Luke, 2026-11-07: "pick a server... watch in the room"). Limited to the exact hosts in
 * media-servers.ts, https, no port or credentials, so no other address the database holds can reach a room this way.
 */
function isMediaServerEmbed(url, servers = media_servers_1.MEDIA_SERVERS) {
    return (0, media_servers_1.mediaServerForUrl)(url, servers) !== undefined;
}
/**
 * The room link for a TMDB title held on a media server: the server's own player page (SPEC-media-servers.md), as a
 * sandboxed embed, so it can be queued and watched in a room (Luke, 2026-11-07). null when that server can't play the
 * chosen title or episode. The url is built by `mediaPlayUrl` (https, the server's own host, checked there), so
 * `isMediaServerEmbed` accepts it only while the server stays configured.
 */
function serverWatchLink(server, media, title, choice = {}) {
    const url = (0, media_titles_1.mediaPlayUrl)(server, media, choice);
    if (url === null)
        return null;
    const clean = title.replace(/\s+/g, ' ').trim().slice(0, links_1.LINK_TITLE_MAX).trim() || server.label;
    return { url, kind: 'embed', title: clean };
}
/** Whether a link may go in a room's queue from WEB: https, a fitting kind, and an allow-listed address. */
function isQueueableWebLink(link, servers = media_servers_1.MEDIA_SERVERS) {
    if (typeof link.url !== 'string' || !link.url.startsWith('https://') || link.url.length > links_1.LINK_URL_MAX)
        return false;
    if (link.title.length === 0 || link.title.length > links_1.LINK_TITLE_MAX)
        return false;
    if (link.kind === 'embed')
        return (0, official_embed_1.officialEmbedUrl)(link.url) !== null || isMediaServerEmbed(link.url, servers);
    // A site the room already drives: only its own canonical address, exactly as a pasted link is kept.
    if (link.kind === 'youtube' || link.kind === 'vimeo' || link.kind === 'twitch') {
        const verdict = (0, links_1.recognizeLink)(link.url);
        return verdict.ok && verdict.link.kind === link.kind && verdict.link.url === link.url;
    }
    return false;
}
/**
 * The link a stream room queues for a WEB item, or null when it cannot be watched there.
 *
 * Only video and audio. Every address is the row's own, re-checked against the platform's allow-list
 * (`rowAddresses`), so nothing the database holds can smuggle another address into a room.
 */
function watchLinkForItem(item) {
    if (item.kind !== 'video' && item.kind !== 'audio')
        return null;
    const kind = exports.WATCH_KIND_BY_PLATFORM[item.platform];
    if (kind === undefined || kind === null)
        return null;
    const addresses = (0, row_addresses_1.rowAddresses)(item);
    const title = item.title.replace(/\s+/g, ' ').trim().slice(0, links_1.LINK_TITLE_MAX).trim() || types_1.PLATFORM_LABELS[item.platform];
    if (kind === 'embed') {
        const url = (0, official_embed_1.officialEmbedUrl)(addresses.embed);
        return url === null ? null : { url, kind, title };
    }
    // A site the room drives with its own player: read the video from the row's page or player address.
    for (const address of [addresses.link, addresses.embed]) {
        if (address === null)
            continue;
        const parsed = new URL(address);
        if (kind === 'youtube') {
            const id = (0, links_1.youtubeId)(parsed);
            if (id !== null)
                return { url: (0, links_1.youtubeWatchUrl)(id), kind, title };
        }
        else if (kind === 'vimeo') {
            const video = (0, links_1.vimeoVideo)(parsed);
            if (video !== null)
                return { url: (0, links_1.vimeoUrl)(video), kind, title };
        }
        else {
            const target = (0, links_1.twitchTarget)(parsed);
            if (target !== null)
                return { url: (0, links_1.twitchUrl)(target), kind, title };
        }
    }
    return null;
}
