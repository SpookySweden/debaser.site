"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mentionToken = mentionToken;
exports.mentionTokens = mentionTokens;
exports.mentionsIn = mentionsIn;
exports.answeredAuthor = answeredAuthor;
exports.insertMention = insertMention;
exports.removeMention = removeMention;
/** What an account's mention looks like in a body. */
function mentionToken(displayName) {
    return `@${displayName.trim().replace(/\s+/g, '_')}`;
}
/** Longest token worth reading as a mention, and the characters a name may be written with. */
const MENTION = /@([A-Za-z0-9._-]{2,32})/g;
/** Every mention token in a body, in the order they are written, deduplicated. */
function mentionTokens(body) {
    return [...new Set([...body.matchAll(MENTION)].map((match) => match[1]))];
}
/**
 * The accounts a body tags.
 *
 * The token is only a name: it becomes an account by matching one, case-insensitively, with the
 * underscore folded back to the space a display name may contain. A token nobody answers to is
 * just words - which is why this can be run over any body, including one written before tags
 * existed, and will simply find nothing.
 */
function mentionsIn(body, accounts) {
    const tokens = mentionTokens(body).map((token) => token.toLowerCase());
    return accounts.filter((account) => tokens.includes(account.displayName.trim().replace(/\s+/g, '_').toLowerCase()));
}
/**
 * The author a reply is answering.
 *
 * Answering somebody is a tag: a reply under a post is addressed to whoever wrote the post, and a
 * reply to a reply is addressed to whoever wrote that one. The writer is never told about their
 * own words - `dedupeTargets` drops them when the notification is filed
 * (see app/lib/notifications/feed.ts).
 *
 * It only reads the thread that is already on screen, so "who is being answered" is one rule in
 * one place rather than a slightly different `parentId` lookup in each reply box.
 */
function answeredAuthor(thread, parentId) {
    if (parentId === undefined)
        return thread.author;
    return thread.comments.find((comment) => comment.id === parentId)?.author ?? thread.author;
}
/**
 * Puts a tag into a body, at the end, on the line it belongs to.
 *
 * The picker and the picker's keyboard shortcut do the same thing to the same words, so a tag
 * chosen from a list and a tag typed by hand are indistinguishable afterwards. Tagging somebody
 * twice is a no-op.
 */
function insertMention(body, displayName) {
    const token = mentionToken(displayName);
    const bare = token.slice(1).toLowerCase();
    if (mentionTokens(body).some((found) => found.toLowerCase() === bare))
        return body;
    const trimmed = body.replace(/\s+$/, '');
    return `${trimmed}${trimmed.length === 0 ? '' : ' '}${token} `;
}
/** Takes a tag back out of a body, with the space that separated it from the words. */
function removeMention(body, displayName) {
    const token = mentionToken(displayName);
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return body
        .replace(new RegExp(`\\s*${escaped}\\s*`, 'g'), ' ')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/[ \t]+$/gm, '');
}
