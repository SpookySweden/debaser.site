"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.namedIn = exports.takenFrom = exports.notDoneIn = exports.doneIn = exports.WATCHED_FRACTION = exports.watched = exports.toWatch = exports.DONE_KEPT_DAYS = exports.isForgotten = exports.newestFirst = exports.MOST_LATER = void 0;
exports.laterAddress = laterAddress;
exports.thingOfItem = thingOfItem;
exports.fit = fit;
exports.youtubeOf = youtubeOf;
exports.nameOf = nameOf;
exports.itemOfThing = itemOfThing;
exports.roomLinkOf = roomLinkOf;
exports.thingsOf = thingsOf;
exports.isWatched = isWatched;
exports.savedInto = savedInto;
const ipfs_1 = require("../books/ipfs");
const standard_ebooks_1 = require("../books/standard-ebooks");
const visit_address_1 = require("../history/visits/visit-address");
const links_1 = require("../watch/links");
const urls_1 = require("../web/urls");
/** The database's own cap (`watch_later_cap`), markers included. */
exports.MOST_LATER = 10000;
const KINDS = ['video', 'music', 'book', 'article', 'podcast', 'other'];
const squash = (text, max) => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, max).trim() : '');
/** The address a thing is kept under, or null when it may not be kept (nothing to open, a sign-in or bank page, not https). */
function laterAddress(link) {
    if (!link)
        return null;
    const known = (0, links_1.recognizeLink)(link);
    const address = (0, visit_address_1.visitAddress)(known.ok && known.link.kind === 'youtube' ? known.link.url : link);
    return address !== null && address.startsWith('https://') && !(0, visit_address_1.neverBroughtIn)(address) ? address : null;
}
const BOOKS = ['books', 'ipfs', 'standard_ebooks', 'anna'];
function kindOf(item) {
    if (item.kind === 'video')
        return 'video';
    if (item.kind === 'audio')
        return item.platform === 'podcast' ? 'podcast' : 'music';
    if (item.kind === 'text')
        return BOOKS.includes(item.platform) || item.platform === 'internet_archive' ? 'book' : 'article';
    return 'other';
}
/** A MEDIA card as the line that is kept: `link` and `picture` are the card's own checked addresses (`rowAddresses`). */
function thingOfItem(item, link, picture, now) {
    const address = laterAddress(link);
    if (address === null)
        return null;
    return fit({ address, source: item.platform, kind: kindOf(item), title: item.title, maker: item.creator ?? '', picture: picture ?? null, seconds: item.durationSeconds ?? null, addedAt: now, gone: false, doneAt: null });
}
/** Cut to what the table takes (migration 20261217161318), so a long title is shortened and never refused. */
function fit(thing) {
    const seconds = thing.seconds === null ? null : Math.round(thing.seconds);
    return {
        ...thing,
        source: squash(thing.source, 40) || 'other',
        kind: KINDS.includes(thing.kind) ? thing.kind : 'other',
        title: squash(thing.title, 300),
        maker: squash(thing.maker, 100),
        picture: thing.picture !== null && thing.picture.startsWith('https://') && thing.picture.length <= 600 ? thing.picture : null,
        seconds: seconds !== null && seconds >= 1 && seconds <= 360000 ? seconds : null,
    };
}
/** The YouTube video a line is, or null. */
function youtubeOf(address) {
    try {
        return (0, links_1.youtubeId)(new URL(address));
    }
    catch {
        return null;
    }
}
/** What a line is called until its real name is known. */
function nameOf(thing) {
    if (thing.title !== '')
        return thing.title;
    const video = youtubeOf(thing.address);
    if (thing.gone)
        return 'A VIDEO YOUTUBE NO LONGER SHOWS';
    return video !== null ? `YOUTUBE ${video}` : (0, visit_address_1.siteOfAddress)(thing.address).toUpperCase();
}
/** Which MEDIA thing an address is, for the sources whose id stands in their address. Every address is made again from the id, never reused. */
function madeFrom(thing) {
    let url;
    try {
        url = new URL(thing.address);
    }
    catch {
        return null;
    }
    const video = (0, links_1.youtubeId)(url);
    if (video !== null) {
        // MEDIA's own rows take no id that starts with - or _ (hosts.ts): such a video is the list's plain card instead.
        if (!/^[A-Za-z0-9]/.test(video))
            return null;
        return { platform: 'youtube', externalId: video, kind: 'video', url: (0, urls_1.buildUrl)('youtu.be', [video]), embedUrl: (0, urls_1.buildUrl)('www.youtube-nocookie.com', ['embed', video]), picture: (0, urls_1.buildUrl)('i.ytimg.com', ['vi', video, 'hqdefault.jpg']) };
    }
    const parts = url.pathname.split('/').filter((part) => part !== '');
    const last = parts[parts.length - 1] ?? '';
    if (url.hostname === 'vimeo.com' && parts.length === 1 && /^[1-9][0-9]{0,11}$/.test(last)) {
        return { platform: 'vimeo', externalId: last, kind: 'video', url: thing.address, embedUrl: (0, urls_1.buildUrl)('player.vimeo.com', ['video', last]) };
    }
    if (url.hostname === 'archive.org' && parts.length === 2 && parts[0] === 'details' && (0, urls_1.isSafeIdentifier)(last)) {
        const kind = thing.kind === 'video' ? 'video' : thing.kind === 'music' || thing.kind === 'podcast' ? 'audio' : thing.kind === 'book' ? 'text' : null;
        return kind === null ? null : { platform: 'internet_archive', externalId: last, kind, url: thing.address, embedUrl: (0, urls_1.buildUrl)('archive.org', ['embed', last]), picture: (0, urls_1.buildUrl)('archive.org', ['services', 'img', last]) };
    }
    if (thing.source === 'peertube' && parts.length === 3 && parts[0] === 'videos' && parts[1] === 'watch' && (0, urls_1.isSafeIdentifier)(last)) {
        return { platform: 'peertube', externalId: last, kind: 'video', url: thing.address, embedUrl: (0, urls_1.buildUrl)(url.hostname, ['videos', 'embed', last]) };
    }
    if (url.hostname === 'openverse.org' && parts.length === 2 && parts[0] === 'audio' && (0, urls_1.isSafeIdentifier)(last)) {
        return { platform: 'openverse', externalId: last, kind: 'audio', url: thing.address };
    }
    if (url.hostname === 'openlibrary.org' && parts.length === 2 && parts[0] === 'works' && /^OL[1-9][0-9]{0,11}W$/.test(last)) {
        return { platform: 'books', externalId: last, kind: 'text', url: thing.address };
    }
    if (thing.source === 'ipfs' && parts.length === 2 && parts[0] === 'ipfs' && (0, ipfs_1.isCid)(last)) {
        return { platform: 'ipfs', externalId: last, kind: 'text', url: thing.address };
    }
    const ebook = url.hostname === 'standardebooks.org' && parts[0] === 'ebooks' ? parts.slice(1).join('/') : '';
    if (standard_ebooks_1.STANDARD_EBOOKS_PATH.test(ebook))
        return { platform: 'standard_ebooks', externalId: ebook.replace(/\//g, '_'), kind: 'text', url: thing.address };
    return null;
}
/**
 * A line as the MEDIA card it was, or null when MEDIA has no card for it (the list then draws its own plain card, with PLAY where
 * your room can play it and OPEN where it can't). It carries no date: when a thing was made is not kept, and nothing is made up.
 */
function itemOfThing(thing) {
    if (thing.gone)
        return null;
    const made = madeFrom(thing);
    if (made === null)
        return null;
    const picture = thing.picture ?? made.picture;
    return {
        id: `${made.platform}:${made.externalId}`,
        platform: made.platform,
        externalId: made.externalId,
        kind: made.kind,
        url: made.url,
        canonicalUrl: made.url,
        title: nameOf(thing),
        ...(thing.maker === '' ? {} : { creator: thing.maker }),
        ...(picture === undefined ? {} : { thumbnailUrl: picture }),
        ...(made.embedUrl === undefined ? {} : { embedUrl: made.embedUrl }),
        ...(thing.seconds === null ? {} : { durationSeconds: thing.seconds }),
        publishedAt: '',
        fetchedAt: '',
        alsoOn: [],
    };
}
/** What your room can play of an address: a video or a channel, its saved name on it. Null for a gone line, a picture or a page. */
function roomLinkOf(thing) {
    if (thing.gone)
        return null;
    const verdict = (0, links_1.recognizeLink)(thing.address);
    return verdict.ok && verdict.link.kind !== 'picture' ? { ...verdict.link, title: nameOf(thing) } : null;
}
/** Newest saved first; two at the same moment keep one order. */
const newestFirst = (a, b) => b.addedAt - a.addedAt || (a.address < b.address ? -1 : 1);
exports.newestFirst = newestFirst;
/** Whether HISTORY was told to FORGET this address's site: then nothing of it is taken, by hand either. */
const isForgotten = (address, rules) => rules.some((rule) => rule.rule === 'forget' && (0, visit_address_1.siteUnder)((0, visit_address_1.siteOfAddress)(address), rule.site));
exports.isForgotten = isForgotten;
/* --- the mock site's copy, kept by the same rules as the table ------------------------------------ */
/** How long a DONE line stays on the list (the database's nightly job takes it out then: migration 20261217161318). */
exports.DONE_KEPT_DAYS = 30;
const DAY_MS = 86400000;
/** The lines that show: a line taken out is only a marker, and a DONE line shows for its 30 days. */
function thingsOf(rows, now = Date.now()) {
    return rows
        .filter((row) => !row.removed && !(typeof row.doneAt === 'number' && now - row.doneAt > exports.DONE_KEPT_DAYS * DAY_MS))
        .map((row) => fit({ address: row.address, source: row.source ?? 'youtube', kind: (row.kind ?? 'video'), title: row.title ?? '', maker: row.maker ?? '', picture: row.picture ?? null, seconds: row.seconds ?? null, addedAt: row.addedAt, gone: row.gone === true, doneAt: typeof row.doneAt === 'number' ? row.doneAt : null }))
        .sort(exports.newestFirst);
}
/** Still to watch: the list's top part. */
const toWatch = (things) => things.filter((thing) => thing.doneAt === null);
exports.toWatch = toWatch;
/** Watched: the DONE part, the one finished last first. */
const watched = (things) => things.filter((thing) => thing.doneAt !== null).sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0) || (a.address < b.address ? -1 : 1));
exports.watched = watched;
/** The whole of a video, or nine tenths of it: that is watched. A player that never says how long it is cannot say it, and says nothing. */
exports.WATCHED_FRACTION = 0.9;
function isWatched(seconds, duration) {
    return Number.isFinite(seconds) && Number.isFinite(duration) && duration > 0 && seconds >= duration * exports.WATCHED_FRACTION;
}
/** DONE, kept (an empty marker or a line already done stays as it is: the first time it was watched is the date). */
const doneIn = (rows, address, at) => rows.map((row) => (row.address === address && !row.removed && typeof row.doneAt !== 'number' ? { ...row, doneAt: at } : row));
exports.doneIn = doneIn;
/** Back on the list: it was marked DONE by mistake, or is to be watched again. */
const notDoneIn = (rows, address) => rows.map((row) => (row.address === address && !row.removed ? { ...row, doneAt: null } : row));
exports.notDoneIn = notDoneIn;
/**
 * A save by hand. It brings back a line once taken out (only the import may not), and it asks nothing about PAUSE: PAUSE stops
 * HISTORY writing things down by itself, and this is a press.
 */
function savedInto(rows, thing, rules) {
    if ((0, exports.isForgotten)(thing.address, rules))
        return { rows: [...rows], as: 'forgotten' };
    const others = rows.filter((row) => row.address !== thing.address);
    if (others.length >= exports.MOST_LATER)
        return { rows: [...rows], as: 'full' };
    return { rows: [...others, { ...fit(thing), gone: false, doneAt: null, removed: false }], as: 'saved' };
}
/** Taken out: an empty marker stays, so reading YouTube's list again never brings it back. */
const takenFrom = (rows, address) => rows.map((row) => (row.address === address ? { address: row.address, addedAt: row.addedAt, source: row.source, kind: row.kind, removed: true } : row));
exports.takenFrom = takenFrom;
const namedIn = (rows, address, words) => rows.map((row) => (row.address !== address || row.removed ? row : words === 'gone' ? { ...row, gone: true } : { ...row, title: squash(words.title, 300), maker: squash(words.maker, 100) }));
exports.namedIn = namedIn;
