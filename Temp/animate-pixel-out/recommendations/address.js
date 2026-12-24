"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recommendationHref = recommendationHref;
exports.recommendationIdFromSearch = recommendationIdFromSearch;
exports.recommendationAnchor = recommendationAnchor;
/** The recommendations page, opened on one recommendation (a notification's link, a forum thread's link). */
function recommendationHref(id) {
    return `/recommendations?open=${encodeURIComponent(id)}`;
}
/** The recommendation an address asks for, or null. */
function recommendationIdFromSearch(search) {
    const id = new URLSearchParams(search).get('open');
    return id !== null && /^[A-Za-z0-9-]{1,64}$/.test(id) ? id : null;
}
/** A public recommendation's forum thread hangs off this anchor, one thread per recommendation (as streams do). */
function recommendationAnchor(id) {
    return { kind: 'board', id: `recommendation:${id}`, label: 'RECOMMENDATION' };
}
