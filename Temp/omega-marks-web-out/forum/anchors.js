"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEGACY_AUTO_FILED_BODY = exports.AUTO_FILED_BODY = exports.POST_TARGETS = exports.PAGE_TARGETS = exports.BOARD_TARGET = exports.FORUM_ANCHORS = void 0;
exports.postTargetGroups = postTargetGroups;
exports.postTargetTree = postTargetTree;
exports.threadDomId = threadDomId;
exports.profileAnchorId = profileAnchorId;
exports.profileAnchorLabel = profileAnchorLabel;
exports.profileAnchor = profileAnchor;
exports.profileAnchorTarget = profileAnchorTarget;
exports.commentDomId = commentDomId;
exports.boardThreadHref = boardThreadHref;
exports.boardCommentHref = boardCommentHref;
exports.readBoardAddress = readBoardAddress;
exports.findBoardPost = findBoardPost;
exports.autoThreadTitle = autoThreadTitle;
exports.isAutoFiledBody = isAutoFiledBody;
exports.allKnownAnchors = allKnownAnchors;
exports.resolveAnchorTarget = resolveAnchorTarget;
const music_window_1 = require("../audio/music-window");
const address_1 = require("../seeing/address");
const pages_1 = require("../seeing/pages");
const sheets_1 = require("../concepts/sheets");
/**
 * Single source of truth for the items that can generate a forum thread.
 *
 * Every asset / text box in the site renders a `<CommentPopout anchor={...} />`
 * with one of these anchors (or one of the per-sheet anchors in
 * app/lib/concepts/sheets.ts), so a comment always files into the same thread
 * instead of spawning duplicates.
 */
exports.FORUM_ANCHORS = {
    board: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' },
    homeSummary: { kind: 'text-box', id: 'home-portal-summary', label: 'HOME // PORTAL ARCHIVE SUMMARY', href: '/' },
    homeQuickNav: { kind: 'text-box', id: 'home-quick-nav', label: 'HOME // QUICK NAVIGATION', href: '/' },
    conceptsSheetIndex: { kind: 'text-box', id: 'concepts-sheet-index', label: 'CONCEPT SHEET INDEX', href: '/concepts' },
    loreReader: { kind: 'asset', id: 'lore-reader', label: 'LORE READER', href: '/' },
};
/** The default filing target: an ordinary post on the board itself. */
exports.BOARD_TARGET = {
    key: 'board',
    group: 'FORUM BOARD',
    anchor: exports.FORUM_ANCHORS.board,
};
/** Every item that lives on a page, in page order. */
exports.PAGE_TARGETS = [
    { key: 'homeSummary', group: 'HOME PAGE', anchor: exports.FORUM_ANCHORS.homeSummary },
    { key: 'homeQuickNav', group: 'HOME PAGE', anchor: exports.FORUM_ANCHORS.homeQuickNav },
    { key: 'conceptsSheetIndex', group: 'CONCEPT ARCHIVE', anchor: exports.FORUM_ANCHORS.conceptsSheetIndex },
    ...sheets_1.CONCEPT_SHEETS.map((sheet) => ({
        key: sheet.id,
        group: 'CONCEPT ARCHIVE',
        anchor: sheet.anchor,
    })),
    { key: 'loreReader', group: 'LORE READER', anchor: exports.FORUM_ANCHORS.loreReader },
];
/** Board first, then every page item. */
exports.POST_TARGETS = [exports.BOARD_TARGET, ...exports.PAGE_TARGETS];
/** PAGE_TARGETS folded into ordered sub-menus for the drop-down. */
function postTargetGroups() {
    const groups = [];
    for (const target of exports.PAGE_TARGETS) {
        const existing = groups.find((entry) => entry.group === target.group);
        if (existing === undefined)
            groups.push({ group: target.group, targets: [target] });
        else
            existing.targets.push(target);
    }
    return groups;
}
/**
 * The same destinations, folded into folders for the composer's file tree.
 *
 * A page is a folder and an item is a file in it, which is the shape a Windows file dialog has
 * and the reason the composer can offer forty destinations without a forty-line drop-down: the
 * board leads as its own folder, and everything else is one click open. `note` is the small grey
 * [ BOARD ] / [ ASSET ] / [ TEXT BOX ] tag beside a leaf, so the page an item lives on is not the
 * only thing that tells them apart.
 */
function postTargetTree() {
    const folder = (label, targets) => ({
        label,
        items: targets.map((target) => ({
            key: target.key,
            label: target.anchor.label,
            note: target.anchor.kind,
        })),
    });
    return [folder(exports.BOARD_TARGET.group, [exports.BOARD_TARGET]), ...postTargetGroups().map((entry) => folder(entry.group, entry.targets))];
}
function threadDomId(threadId) {
    return `thread-${threadId}`;
}
/** The stable id of the thread for that subject: `profile:<user>[:<aspect>[:<version>]]`. */
function profileAnchorId(target) {
    if (target.kind === 'profile')
        return `profile:${target.userId}`;
    const aspect = target.kind === 'avatar' ? 'picture' : 'track';
    // A comment from before pictures carried versions still belongs to the picture, not to the page:
    // it files under `profile:<user>:<aspect>`, which is a thread of its own.
    return target.versionId === undefined
        ? `profile:${target.userId}:${aspect}`
        : `profile:${target.userId}:${aspect}:${target.versionId}`;
}
/** What the thread is called on the board: the subject first, then whose page it is. */
function profileAnchorLabel(target) {
    const name = target.displayName.trim().length === 0 ? 'AN ACCOUNT' : target.displayName.toUpperCase();
    if (target.kind === 'profile')
        return `PROFILE // ${name}`;
    const aspect = target.kind === 'avatar' ? 'PICTURE' : 'TRACK';
    const version = target.versionNumber === undefined ? '' : ` v${target.versionNumber}`;
    return `${aspect}${version} // ${name}`;
}
/** The anchor the board files that subject under. */
function profileAnchor(target) {
    return {
        kind: 'profile',
        id: profileAnchorId(target),
        label: profileAnchorLabel(target),
        href: `/profile/${encodeURIComponent(target.userId)}`,
    };
}
/**
 * The subject an anchor was built from, so a reply knows what to write and where.
 *
 * Null for anything that is not a profile anchor, which is what every caller asks first: an answer
 * on a profile thread is filed as a profile comment (in the profile store), and an answer anywhere
 * else is a board comment.
 */
function profileAnchorTarget(anchor) {
    if (anchor.kind !== 'profile')
        return null;
    const parts = anchor.id.split(':');
    const userId = parts[1];
    if (userId === undefined || userId.length === 0)
        return null;
    const aspect = parts[2];
    const versionId = parts.slice(3).join(':');
    if (aspect === 'picture')
        return { userId, kind: 'avatar', ...(versionId.length === 0 ? {} : { versionId }) };
    if (aspect === 'track')
        return { userId, kind: 'song', ...(versionId.length === 0 ? {} : { versionId }) };
    return { userId, kind: 'profile' };
}
/**
 * DOM id of one reply, so a post can be opened straight onto the reply somebody came for.
 *
 * That is what the board does when a tag filter matched a reply rather than the post itself: a
 * marker on a folded post with the reply three folds further in is not much of an answer.
 */
function commentDomId(commentId) {
    return `comment-${commentId}`;
}
/** The board's address for one post: the board opens it, on whatever page it is, in view and marked. */
function boardThreadHref(threadId) {
    return `/forum#${threadDomId(threadId)}`;
}
/** The board's address for one reply: the board finds the post that holds it and opens it at that reply. */
function boardCommentHref(commentId) {
    return `/forum#${commentDomId(commentId)}`;
}
/** Reads `#tag-<key>`, `#thread-<id>` or `#comment-<id>`; null for anything else, an empty id included. */
function readBoardAddress(hash) {
    const read = (prefix) => {
        if (!hash.startsWith(prefix))
            return null;
        const raw = hash.slice(prefix.length);
        if (raw.length === 0)
            return null;
        try {
            return decodeURIComponent(raw);
        }
        catch {
            // A percent sign that is not an escape: the id as written is the only reading there is.
            return raw;
        }
    };
    const tag = read('#tag-');
    if (tag !== null)
        return { kind: 'tag', key: tag };
    const thread = read('#thread-');
    if (thread !== null)
        return { kind: 'thread', id: thread };
    const comment = read('#comment-');
    if (comment !== null)
        return { kind: 'comment', id: comment };
    return null;
}
/**
 * The post an address names, on the board as it stands: the post itself, or the one holding the reply.
 *
 * Null while the board does not have it (not arrived yet, or gone, or not this reader's to see), which is
 * what tells the board to wait rather than to guess.
 */
function findBoardPost(threads, address) {
    if (address.kind === 'tag')
        return null;
    if (address.kind === 'thread') {
        const thread = threads.find((one) => one.id === address.id);
        return thread === undefined ? null : { thread };
    }
    const thread = threads.find((one) => one.comments.some((comment) => comment.id === address.id));
    return thread === undefined ? null : { thread, commentId: address.id };
}
/**
 * Title of the thread an item collects its comments in: `COMMENTS ON SHEET 01 // FIGURE STUDY`.
 *
 * It says what the thread is - the item's comments, not a post somebody wrote - which `RE:` did
 * not: a reader took `RE: PROFILE // DEMZOU`, credited to the site with an empty body, for an
 * empty post the site had made and somebody had answered (Luke, 2026-10-24). Rows written under
 * the old title are shown under this one by the layout (app/lib/forum/post-layout.ts), so the two
 * builds read alike.
 */
function autoThreadTitle(anchor) {
    return `COMMENTS ON ${anchor.label}`;
}
/**
 * Auto-filed threads carry no body text: instead of a filler line the UI links
 * straight back to the item that was commented on.
 */
exports.AUTO_FILED_BODY = '';
/** Body written by an earlier build; still recognised so old posts link back too. */
exports.LEGACY_AUTO_FILED_BODY = 'Auto-filed from a site comment box.';
function isAutoFiledBody(body) {
    const trimmed = body.trim();
    return trimmed.length === 0 || trimmed === exports.LEGACY_AUTO_FILED_BODY;
}
/** Fallback destinations when an anchor row predates the link fields. */
const KIND_DEFAULT_HREF = {
    board: '/forum',
    asset: '/concepts',
    'text-box': '/',
    // A profile anchor always carries its own href (`profileAnchor` builds it); this is the fallback
    // for a row written by hand, and the directory is where an account is looked up.
    profile: '/users',
    // A track lives in the music window, which opens off the board (app/lib/audio/music-window.ts).
    track: music_window_1.MUSIC_HREF,
    // An item from another platform is listed on the archive (app/lib/web/bridges.ts, `webAnchor`); the
    // database keeps no address for these, so every thread follows the page to its new address.
    web: '/media',
    // A document's thread carries its own address (`docAnchor`); the file browser is the fallback.
    doc: '/docs',
    // A comic panel's thread (SPEC-comic.md): the database keeps no address, so `resolveAnchorTarget` sends it through /comic?panel=<id>,
    // which finds the panel's page.
    comic: '/comic',
    // A page kept in BROWSER (SPEC-seeing-machine.md): the same, by the kept page's own id.
    page: '/browser',
};
function allKnownAnchors() {
    return [...Object.values(exports.FORUM_ANCHORS), ...sheets_1.CONCEPT_SHEETS.map((sheet) => sheet.anchor)];
}
/**
 * Resolves where a thread's item lives and what it looks like.
 *
 * Anchors are stored with each post, so this also fills in the link and preview
 * for rows that came back from storage without them.
 */
function resolveAnchorTarget(anchor) {
    const known = allKnownAnchors().find((candidate) => candidate.kind === anchor.kind && candidate.id === anchor.id);
    return {
        href: anchor.href ??
            known?.href ??
            (anchor.kind === 'comic' ? `/comic?panel=${encodeURIComponent(anchor.id)}` : anchor.kind === 'page' && (0, pages_1.isPageId)(anchor.id) ? (0, address_1.browserHref)((0, pages_1.keptAddress)(anchor.id)) : KIND_DEFAULT_HREF[anchor.kind]),
        preview: anchor.preview ?? known?.preview,
    };
}
