"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationLabel = notificationLabel;
exports.notificationVerb = notificationVerb;
exports.notificationPlaceWord = notificationPlaceWord;
exports.notificationLine = notificationLine;
exports.snippet = snippet;
exports.dedupeTargets = dedupeTargets;
exports.sortNotificationsNewestFirst = sortNotificationsNewestFirst;
exports.isUnread = isUnread;
exports.unreadNotifications = unreadNotifications;
exports.unreadNotificationCount = unreadNotificationCount;
exports.notificationSummary = notificationSummary;
exports.splitNotifications = splitNotifications;
exports.notificationKindCounts = notificationKindCounts;
exports.notificationBreakdown = notificationBreakdown;
const types_1 = require("./types");
/**
 * The notification feed's rules, as plain functions.
 *
 * Nothing here touches storage or React, so both stores and every screen share one answer to
 * "what does unread mean", "which end is the newest" and "who gets told" - the mock and the
 * database cannot come out different.
 */
/** Window chrome and menu wording for each kind. */
function notificationLabel(kind) {
    if (kind === 'tag')
        return 'TAGGED YOU';
    if (kind === 'reply')
        return 'REPLIED TO YOU';
    if (kind === 'recommend')
        return 'RECOMMENDED YOU SOMETHING';
    if (kind === 'letter')
        return 'SENT YOU A LETTER';
    if (kind === 'live')
        return 'WENT LIVE';
    if (kind === 'comic')
        return 'NEW COMIC PAGES';
    if (kind === 'comic_reply')
        return 'REPLIED ON THE COMIC';
    if (kind === 'report')
        return 'NEW REPORT';
    return 'INVITED YOU TO A GAME';
}
/** Shorter verb for a cramped row. */
function notificationVerb(kind) {
    if (kind === 'tag')
        return 'TAGGED';
    if (kind === 'reply' || kind === 'comic_reply')
        return 'REPLIED';
    if (kind === 'recommend')
        return 'RECOMMENDED';
    if (kind === 'letter')
        return 'SENT A LETTER';
    if (kind === 'live')
        return 'WENT LIVE';
    if (kind === 'comic')
        return 'NEW PAGES';
    if (kind === 'report')
        return 'REPORTED';
    return 'INVITED';
}
/**
 * The menu row's second line starts with what the title names: the post, the game, the letter, the room, the comic.
 */
function notificationPlaceWord(kind) {
    if (kind === 'invite')
        return 'GAME';
    if (kind === 'letter')
        return 'LETTER';
    if (kind === 'live')
        return 'ROOM';
    if (kind === 'comic' || kind === 'comic_reply')
        return 'COMIC';
    if (kind === 'report')
        return 'REPORTS';
    return 'ON';
}
/**
 * The one line a balloon and DESK say (SPEC-notifications.md): who and what, then the title in quotes.
 * A comic alert has no person behind it, so its title (`5 NEW PAGES IN CHAPTER 3`) is the whole line. A live room is
 * IS LIVE while it is on and WAS LIVE after (`liveNow`: is that room on now, or unknown).
 */
function notificationLine(item, liveNow) {
    if (item.kind === 'comic')
        return item.threadTitle.length > 0 ? item.threadTitle : 'NEW COMIC PAGES';
    // A report alert names nobody behind it (SPEC-moderation.md): its title, `NEW REPORT: <name> · SPAM`, is the whole line.
    if (item.kind === 'report')
        return item.threadTitle.length > 0 ? item.threadTitle : 'NEW REPORT';
    const verb = item.kind === 'live'
        ? liveNow === false
            ? 'WAS LIVE'
            : liveNow === true
                ? 'IS LIVE'
                : 'WENT LIVE'
        : notificationLabel(item.kind);
    const title = item.threadTitle.trim();
    return title.length > 0 ? `${item.actorName} ${verb} "${title}"` : `${item.actorName} ${verb}`;
}
/** One line of the post, as much as fits, with the line breaks taken out of it. */
function snippet(body, limit = types_1.MAX_NOTIFICATION_SNIPPET) {
    const flattened = body.replace(/\s+/g, ' ').trim();
    if (flattened.length <= limit)
        return flattened;
    return `${flattened.slice(0, Math.max(0, limit - 3)).trimEnd()}...`;
}
/**
 * One row per account, however many times they are named in the same post.
 *
 * Being answered is the stronger signal of the two, so it is the one kept when somebody is both
 * tagged by name and replied to in the same breath: one notification, the one that says a reply
 * is waiting.
 */
function dedupeTargets(targets, actorId) {
    const byUser = new Map();
    for (const target of targets) {
        if (target.userId.length === 0)
            continue;
        if (actorId !== null && target.userId === actorId)
            continue;
        const existing = byUser.get(target.userId);
        if (existing === undefined || target.kind === 'reply')
            byUser.set(target.userId, target);
    }
    return [...byUser.values()];
}
/** Newest first: the order the feed is read in, and written in. */
function sortNotificationsNewestFirst(items) {
    return [...items].sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}
function isUnread(item) {
    return item.readAt === null;
}
function unreadNotifications(items) {
    return items.filter(isUnread);
}
function unreadNotificationCount(items) {
    return unreadNotifications(items).length;
}
/** What the bell says out loud, so the count is not just a colour. */
function notificationSummary(items) {
    const unread = unreadNotificationCount(items);
    if (unread === 0)
        return items.length === 0 ? 'NO NOTIFICATIONS' : 'NOTHING NEW';
    if (unread === 1)
        return '1 NEW';
    return `${unread} NEW`;
}
/**
 * The feed split into what is waiting and what has been seen.
 *
 * The menu draws these as two groups, the way a mail client does, because the question a feed
 * answers is "what do I owe somebody" and an unread row that is three days old is more urgent than
 * a seen one from this morning. Recency still rules *inside* each group - both halves are taken off
 * the same newest-first list, in order.
 */
function splitNotifications(items) {
    return { fresh: unreadNotifications(items), earlier: items.filter((item) => !isUnread(item)) };
}
/** How many of each kind are in the list, for the menu's own status line. */
function notificationKindCounts(items) {
    const tag = items.filter((item) => item.kind === 'tag').length;
    const invite = items.filter((item) => item.kind === 'invite').length;
    return { tag, reply: items.filter((item) => item.kind === 'reply').length, invite };
}
/** The same counts as words: `2 TAGS :: 1 REPLY`, or nothing at all when the feed is empty. */
function notificationBreakdown(items) {
    if (items.length === 0)
        return '';
    const { tag, reply, invite } = notificationKindCounts(items);
    // Two forms per word rather than an `S` on the end: a reply's plural is not a reply with an S.
    const word = (count, one, many) => `${count} ${count === 1 ? one : many}`;
    const parts = [word(tag, 'TAG', 'TAGS'), word(reply, 'REPLY', 'REPLIES')];
    // An invitation is only worth a word when there is one: the line stays about the board otherwise.
    if (invite > 0)
        parts.push(word(invite, 'INVITE', 'INVITES'));
    return parts.join(' :: ');
}
