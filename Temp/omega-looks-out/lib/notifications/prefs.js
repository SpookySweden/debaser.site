"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LIVE_WATCHES_MAX = exports.KIND_SWITCHES = exports.DEFAULT_NOTIFICATION_PREFS = void 0;
exports.switchFor = switchFor;
exports.kindAllowed = kindAllowed;
exports.parseNotificationPrefs = parseNotificationPrefs;
/** No row yet: everything on except COMIC NEW PAGES (following the comic turns it on) and the weekly email. */
exports.DEFAULT_NOTIFICATION_PREFS = {
    replies: true,
    letters: true,
    live: true,
    comic: false,
    invites: true,
    balloons: true,
    weeklyEmail: false,
};
/** Which switch a kind answers to. */
function switchFor(kind) {
    if (kind === 'tag' || kind === 'reply')
        return 'replies';
    if (kind === 'recommend' || kind === 'letter')
        return 'letters';
    if (kind === 'live')
        return 'live';
    if (kind === 'comic' || kind === 'comic_reply')
        return 'comic';
    return 'invites';
}
/** Is a notification of this kind filed for somebody with these switches. */
function kindAllowed(prefs, kind) {
    // A moderator's report alerts have no switch: what people report is the job (SPEC-moderation.md).
    if (kind === 'report')
        return true;
    return prefs[switchFor(kind)];
}
/** The PREFERENCES rows, in order, with their labels. WEEKLY EMAIL and BALLOONS are drawn after them. */
exports.KIND_SWITCHES = [
    { key: 'replies', label: 'REPLIES AND TAGS' },
    { key: 'letters', label: 'LETTERS' },
    { key: 'live', label: 'ROOMS GOING LIVE' },
    { key: 'comic', label: 'COMIC NEW PAGES' },
    { key: 'invites', label: 'GAME INVITES' },
];
/** A stored row read defensively: a missing or odd field takes its default. */
function parseNotificationPrefs(value) {
    const row = typeof value === 'object' && value !== null ? value : {};
    const pick = (key, column) => typeof row[column] === 'boolean' ? row[column] : exports.DEFAULT_NOTIFICATION_PREFS[key];
    return {
        replies: pick('replies', 'replies'),
        letters: pick('letters', 'letters'),
        live: pick('live', 'live'),
        comic: pick('comic', 'comic'),
        invites: pick('invites', 'invites'),
        balloons: pick('balloons', 'balloons'),
        weeklyEmail: typeof row.weeklyEmail === 'boolean' ? row.weeklyEmail : pick('weeklyEmail', 'weekly_email'),
    };
}
/** At most this many picks a person (the database holds the same cap). */
exports.LIVE_WATCHES_MAX = 200;
