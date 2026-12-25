"use strict";
/**
 * Notifications: who was tagged, who was answered, and who wants a game.
 *
 * A notification is written by the account that did the tagging or the replying, and read by
 * exactly one account - the one it names. Everything the menu shows is a column here: who did
 * it, what kind it was, which post it happened on, a snippet of the words, and when. Whatever
 * the screen needs to say, it reads rather than re-derives, so the menu cannot drift from what
 * happened.
 *
 * Like the board, the profiles and comms, this is storage agnostic: the mock repository in this
 * folder works today and the Supabase one drops in behind the same interface.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NOTIFICATIONS_POLL_MS = exports.MAX_NOTIFICATION_SNIPPET = exports.NOTIFICATION_KINDS = void 0;
exports.isNotificationKind = isNotificationKind;
exports.NOTIFICATION_KINDS = [
    'tag',
    'reply',
    'invite',
    'recommend',
    'letter',
    'live',
    'comic',
    'comic_reply',
    'report',
];
function isNotificationKind(value) {
    return typeof value === 'string' && exports.NOTIFICATION_KINDS.includes(value);
}
/** How much of the post a notification carries into the menu. */
exports.MAX_NOTIFICATION_SNIPPET = 120;
/** How often the feed is re-read when realtime says nothing; see ./feed.ts and the provider. */
exports.NOTIFICATIONS_POLL_MS = 30000;
