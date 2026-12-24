"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ANONYMOUS_AUTHOR = void 0;
exports.authorFromAccount = authorFromAccount;
exports.authorLabel = authorLabel;
exports.authorTag = authorTag;
/**
 * The author a post is filed under.
 *
 * Signed out, everything is filed as "Anonymous" with `id: null`. Signed in,
 * the account's id is used - which is `auth.users.id` once the Supabase backend
 * is on - so `author_id` on threads and comments lines up with RLS policies
 * without a schema change.
 *
 * The session itself comes from `AuthProvider` (app/components/AuthProvider.tsx).
 */
exports.ANONYMOUS_AUTHOR = {
    id: null,
    displayName: 'Anonymous',
};
function authorFromAccount(user) {
    if (user === null)
        return exports.ANONYMOUS_AUTHOR;
    return { id: user.id, displayName: user.displayName };
}
/**
 * What to call an author.
 *
 * A row read back from a store can arrive with no name at all - a hand-made row, a column
 * that was added after the fact, a select that skipped it - and `displayName` is typed as a
 * string that such a row does not have. Anything that is not a name reads as the anonymous
 * default rather than taking the page down with it.
 */
function authorLabel(author) {
    const name = author.displayName;
    return typeof name === 'string' && name.trim().length > 0 ? name : exports.ANONYMOUS_AUTHOR.displayName;
}
/** Compact "who wrote this" line for thread chrome, e.g. `Anonymous (guest)`. */
function authorTag(author) {
    return author.id === null ? `${authorLabel(author)} (guest)` : authorLabel(author);
}
