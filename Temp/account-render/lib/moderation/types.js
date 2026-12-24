"use strict";
/**
 * Moderation (SPEC-moderation.md, Luke 2026-11-20): report, block, hide.
 *
 * The database is the lock (supabase/migrations/20261120090000_moderation.sql): who is a moderator, what a hidden row or a blocked
 * person's row lets anybody read, who may block, report, appeal, hide or ban. This store only asks; both stores answer the same
 * questions, the mock one from this browser's storage for local testing.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GOOD_STANDING = exports.NO_ROLE = exports.MODERATION_TEXT_MAX = exports.REPORT_REASONS = void 0;
exports.hiddenKey = hiddenKey;
exports.moderationError = moderationError;
exports.REPORT_REASONS = [
    { id: 'spam', label: 'SPAM' },
    { id: 'harassment', label: 'HARASSMENT' },
    { id: 'nasty', label: 'NASTY' },
    { id: 'other', label: 'OTHER' },
];
/** The longest note on a report or an appeal, and the longest reason on a hide or ban. The database holds the same caps. */
exports.MODERATION_TEXT_MAX = 500;
exports.NO_ROLE = { moderator: false, owner: false };
exports.GOOD_STANDING = { banned: false, reason: '', appealOpen: false };
function hiddenKey(kind, id) {
    return `${kind}:${id}`;
}
/** The database's refusals, in the site's own words. Never a database message. */
function moderationError(message, fallback) {
    const text = (message ?? '').toLowerCase();
    if (text.includes('too many reports'))
        return new Error('TOO MANY REPORTS. TRY AGAIN IN AN HOUR.');
    if (text.includes('already reported'))
        return new Error('YOU HAVE ALREADY REPORTED THEM.');
    if (text.includes('already appealed'))
        return new Error('YOUR APPEAL IS ALREADY WAITING.');
    if (text.includes('too many blocks'))
        return new Error('YOU HAVE BLOCKED TOO MANY PEOPLE.');
    if (text.includes("moderator can't be banned"))
        return new Error("A MODERATOR CAN'T BE BANNED.");
    if (text.includes('give a reason'))
        return new Error('GIVE A REASON.');
    if (text.includes('write a few words'))
        return new Error('WRITE A FEW WORDS.');
    if (text.includes('pick a reason'))
        return new Error('PICK A REASON.');
    if (text.includes('not found'))
        return new Error('IT IS NOT THERE ANY MORE.');
    return new Error(fallback);
}
