"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SITE_AUTHOR_PICTURE = exports.SITE_AUTHOR = void 0;
exports.isItemOwnedThread = isItemOwnedThread;
exports.displayTitle = displayTitle;
exports.profileOwner = profileOwner;
exports.postCredit = postCredit;
const anchors_1 = require("./anchors");
const builtin_account_1 = require("../auth/builtin-account");
const avatar_catalogue_1 = require("../profile/avatar-catalogue");
const rules_1 = require("../watch/rules");
const made_1 = require("./made");
/**
 * Who a post is credited to.
 *
 * A thread opened by the [ COMMENT ] control on a concept sheet is not a post
 * somebody wrote: it is that item collecting its comments. So the board names the
 * owner of the item in the post header instead of whoever typed the first
 * comment - the comment itself already carries that account's id, and repeating
 * it above the item reads as if the commenter had drawn the sheet.
 *
 * The site's own posts are signed by a real account rather than a bare label:
 * debaser.site (see app/lib/auth/builtin-account.ts) can be signed into with the
 * credentials in that file, carries the dark blue name its profile seeds, and
 * links through to a public profile page like anybody else. An ordinary post
 * written straight onto the board keeps naming the account that filed it.
 *
 * A profile's own threads (the page, one of its pictures, the track beside it) are
 * the exception: the item *is* an account, so the credit is that account - the page's
 * owner - and never the site. A reader took `debaser.site` over a profile's comments
 * for an empty post the site had made (Luke, 2026-10-24).
 *
 * The rule itself lives in `isItemOwnedThread` / `postCredit` so the post layout,
 * the board search and the account filter all read the same answer.
 */
exports.SITE_AUTHOR = {
    id: builtin_account_1.SITE_ACCOUNT_ID,
    displayName: builtin_account_1.SITE_ACCOUNT_DISPLAY_NAME,
};
/**
 * The default pfp for site-owned posts.
 *
 * Hand-drawn and added by hand like every other drawing: until the file exists,
 * `SheetImage` shows its usual "[ ? ]" notice naming the path, so an empty slot
 * is obvious rather than a broken image.
 */
exports.SITE_AUTHOR_PICTURE = avatar_catalogue_1.DEFAULT_AVATAR_SRC;
/** True when the thread is the item's own: an item's comment box opened it. */
function isItemOwnedThread(thread) {
    // A stream's record has no body either, but it is a post somebody filed by going live: its title stays.
    // A MADE row (SPEC-forum-v3.md) is the same: filed by its maker's own tab, credited to them.
    return (0, anchors_1.isAutoFiledBody)(thread.body) && !(0, rules_1.isStreamThread)(thread) && (0, made_1.madeOf)(thread.anchor) === null;
}
/**
 * What a thread is called on screen: its own title, or `COMMENTS ON <item>` for an item's own
 * thread whatever an older build stored (`RE: ...`). The card, the tile, the newswire, the search
 * and the pin panel all read this, so an old row is called one thing everywhere.
 */
function displayTitle(thread) {
    // A MADE row is called by whose day it is (SPEC-forum-v3.md, M4A); the card adds the live count.
    const made = (0, made_1.madeOf)(thread.anchor);
    if (made !== null)
        return (0, made_1.madeHeading)(thread.author.displayName, null, made.day);
    return isItemOwnedThread(thread) ? (0, anchors_1.autoThreadTitle)(thread.anchor) : thread.title;
}
/**
 * The owner of a profile anchor, as the board names them; null for any other anchor.
 *
 * The label spells the name after the subject (`PICTURE v3 // DEMZOU`), upper-cased, so a
 * caller with the owner's profile to hand prefers the name the profile carries.
 */
function profileOwner(anchor) {
    const target = (0, anchors_1.profileAnchorTarget)(anchor);
    if (target === null)
        return null;
    const name = anchor.label.split('//').pop()?.trim() ?? '';
    return { id: target.userId, displayName: name };
}
/**
 * Who the post header credits: the poster for a post; for an item-owned thread, the
 * page's owner when the item is a profile, else the site.
 */
function postCredit(thread) {
    if (!isItemOwnedThread(thread))
        return thread.author;
    return profileOwner(thread.anchor) ?? exports.SITE_AUTHOR;
}
