"use strict";
/**
 * VISITOR / OPERATOR modes (SPEC-visitor-operator.md; Luke, 2026-12-05): a newcomer gets the same desktop pared down to
 * four places, everyone else keeps today's site, which is OPERATOR. This file is the rule alone: who sees which, the four
 * places, and when the one-time offer of the full desktop is owed. Kept free of React, the database and the browser, so
 * `Temp/check-visitor-mode.cjs` compiles it on its own and asks it the same questions the site does.
 *
 * In order:
 *   1. a mode somebody chose (a key or the MODE row) always wins; it follows the account (`settings-bus.ts`, `mode`);
 *   2. a browser that refuses storage gets what a regular sees;
 *   3. signed in, an account made since the pared-down desktop shipped is a newcomer, and any older one is not;
 *   4. signed out, what this browser was on its first arrival: empty of anything of the site's, a newcomer.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OFFER_STANDS_MS = exports.OFFER_VISIT_DAYS = exports.VISITOR_PLACES = exports.VISITOR_SINCE = void 0;
exports.parseMode = parseMode;
exports.startFor = startFor;
exports.accountIsNew = accountIsNew;
exports.startAfterSignIn = startAfterSignIn;
exports.siteMode = siteMode;
exports.visitorShowsModule = visitorShowsModule;
exports.withVisitDay = withVisitDay;
exports.offerOwed = offerOwed;
/**
 * Accounts made from this instant are newcomers: the moment the pared-down desktop went live (2026-12-22), set a little after
 * the push so an account made while the site was still rebuilding, which saw the full desktop, keeps it. Never move it
 * earlier; nobody made before it is ever treated as new.
 */
exports.VISITOR_SINCE = '2026-12-22T12:00:00Z';
/** Anything else stored (an old value, junk) means nobody chose. */
function parseMode(raw) {
    return raw === 'visitor' || raw === 'operator' ? raw : null;
}
/**
 * The signed-out answer on a first arrival, from the keys the browser's storage holds before the site has written any. A
 * newcomer is an empty one: anything at all means somebody has been here (the site's names begin `debaser.`, `debaser-`,
 * `sb-` and more, and a doubt goes to OPERATOR). A key ending `.drive` is a test's switch, never a person's.
 */
function startFor(keys) {
    return keys.some((key) => !key.endsWith('.drive')) ? 'operator' : 'visitor';
}
/** A date that can't be read is an old account: nobody is moved on a guess. */
function accountIsNew(createdAt, since = exports.VISITOR_SINCE) {
    if (since === null)
        return false;
    const made = Date.parse(createdAt);
    const from = Date.parse(since);
    return Number.isFinite(made) && Number.isFinite(from) && made >= from;
}
/**
 * The signed-out answer after an account has signed in here: an older account makes this a regular's browser, so signing
 * out does not shrink it. A newcomer's account changes nothing, and nothing ever turns a regular's browser into a newcomer's.
 */
function startAfterSignIn(start, createdAt, since = exports.VISITOR_SINCE) {
    return accountIsNew(createdAt, since) ? start : 'operator';
}
function siteMode(facts, since = exports.VISITOR_SINCE) {
    if (facts.chosen !== null)
        return facts.chosen;
    if (!facts.storage)
        return 'operator';
    if (facts.account !== null)
        return accountIsNew(facts.account.createdAt, since) ? 'visitor' : 'operator';
    return facts.start;
}
/** The only places VISITOR shows (Luke: "COMIC, BOARD, ROOMS, YOU"), in order. Anything not here is hidden, never removed. */
exports.VISITOR_PLACES = [
    { id: 'comic', label: 'COMIC', module: 'comic', href: '/comic' },
    { id: 'board', label: 'BOARD', module: 'forum', href: '/forum' },
    { id: 'rooms', label: 'ROOMS', module: 'cytube', href: '/stream' },
    { id: 'you', label: 'YOU', module: null, href: null },
];
/** Whether VISITOR keeps this module's key. A new module is hidden unless it is added to the places above. */
function visitorShowsModule(key) {
    return exports.VISITOR_PLACES.some((place) => place.module === key);
}
/** The one-time offer comes on a newcomer's fifth day here, or after their first post. */
exports.OFFER_VISIT_DAYS = 5;
/** How long the offer stands before it ends by itself. */
exports.OFFER_STANDS_MS = 20000;
/** The days this browser has visited, a day counted once. Only as many as the offer needs are kept. */
function withVisitDay(days, today) {
    if (days.includes(today) || days.length >= exports.OFFER_VISIT_DAYS)
        return [...days];
    return [...days, today];
}
function offerOwed(facts) {
    if (facts.mode !== 'visitor' || facts.chosen !== null || facts.ended)
        return false;
    return (facts.signedIn && facts.posted) || facts.visitDays >= exports.OFFER_VISIT_DAYS;
}
