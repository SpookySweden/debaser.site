"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roleKnown = roleKnown;
/**
 * Whether the reader's own moderation role has been read (ASK 5, 2026-12-04). Nobody signed in has nothing to wait for; a
 * signed-in reader's role is known once an answer read for that same reader has landed (a read for somebody else, after a
 * switch of account, does not count). Until then a screen that depends on the role (the phone's REPORTS) says READING...
 * rather than telling a moderator it is not for them. The same for both data sources: each store's `myRole` answers later.
 */
function roleKnown(me, read) {
    return me === null || (read !== null && read.me === me);
}
