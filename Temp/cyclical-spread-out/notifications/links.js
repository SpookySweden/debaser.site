"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isSiteAddress = isSiteAddress;
exports.notificationHref = notificationHref;
const anchors_1 = require("../forum/anchors");
const arcade_window_1 = require("../games/arcade-window");
const address_1 = require("../recommendations/address");
const watch_window_1 = require("../watch/watch-window");
/**
 * Where a notification opens, in one place (the bell's menu, DESK and the balloon all ask here).
 *
 * An address the database filed (a live room, a comic page) wins, but only a site address: never another site, so a
 * row can't send anybody away from DEBASER_OS. A game invitation is the arcade's own address; a letter or a
 * recommendation opens on RECOMMENDED (a letter shows its canvas there); a tag or a reply is its post.
 */
function isSiteAddress(href) {
    return typeof href === 'string' && href.length <= 300 && href.startsWith('/') && !href.startsWith('//') && !href.startsWith('/\\');
}
function notificationHref(item) {
    if (isSiteAddress(item.href))
        return item.href;
    if (item.kind === 'invite' && item.inviteId)
        return (0, arcade_window_1.arcadeHref)({ kind: 'invite', inviteId: item.inviteId });
    if ((item.kind === 'recommend' || item.kind === 'letter') && item.recommendationId)
        return (0, address_1.recommendationHref)(item.recommendationId);
    if (item.kind === 'live' && item.roomId)
        return (0, watch_window_1.watchHref)({ kind: 'room', roomId: item.roomId });
    if (item.threadId !== null)
        return `/forum#${(0, anchors_1.threadDomId)(item.threadId)}`;
    return null;
}
