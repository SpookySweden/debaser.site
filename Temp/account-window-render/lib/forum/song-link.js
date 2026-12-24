"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SONG_POST_WORDS = void 0;
exports.songHrefIn = songHrefIn;
exports.bodyWords = bodyWords;
const post_format_1 = require("./post-format");
/**
 * A post that is nothing but a link to a beat box song (`ShareSongToForum`). The song is BeepBox's own text
 * after the #, so a post can hold it with no table of its own. The board shows a key rather than the long
 * text, and the key goes to this site's own page, whatever site the link was typed on.
 */
const SONG_LINK = /^https?:\/\/[^/\s]+\/beatbox(#[A-Za-z0-9_-]+)$/;
/** Where the post's song opens, or null if the post isn't a song link. */
function songHrefIn(body) {
    const match = SONG_LINK.exec(body.trim());
    return match === null ? null : `/beatbox${match[1]}`;
}
/** What the board says in place of the long link. */
exports.SONG_POST_WORDS = 'A SONG FROM THE BEAT BOX';
/** A post's words as a list or preview should show them: the formatting stars taken out (post-format.ts). */
function bodyWords(body) {
    return songHrefIn(body) === null ? (0, post_format_1.postWords)(body) : exports.SONG_POST_WORDS;
}
