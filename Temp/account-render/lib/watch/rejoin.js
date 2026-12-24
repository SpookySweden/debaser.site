"use strict";
/**
 * A room's live lines come back by themselves after the database has been away (R1201-29; Luke, 2026-12-01, after it was down 15:27 to
 * 15:41Z: "autoplay has not appeared after a youtube video finished and on the pc im getting a "the stream could not be updated error"",
 * then "Works now" only after a reload). A line the database dropped (refused, timed out or closed) was the end of it, and the tab heard
 * nothing more until reloaded. The room's presence line already came back this way (Luke, 2026-11-13); these are its steps, shared.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDropped = isDropped;
exports.againAfter = againAfter;
exports.freshSignIn = freshSignIn;
exports.keepJoined = keepJoined;
/** What a line says when it has been dropped, rather than left on purpose. */
function isDropped(status) {
    return status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED';
}
/** Waits 2 s, 4 s, 8 s ..., at most 30 s apart. */
function againAfter(tries) {
    return Math.min(30000, 2000 * 2 ** tries);
}
/**
 * A fresh sign-in first: the usual cause of a refused join is a sign-in that went stale while the database (or the tab) was away.
 * Never fails: a join with the old one is still worth trying.
 */
function freshSignIn(client) {
    return Promise.resolve()
        .then(() => client.auth.getSession())
        .then(() => client.realtime.setAuth())
        .then(() => undefined, () => undefined);
}
/**
 * Joins the line `make` makes, and joins a new one each time it is dropped, for as long as it is wanted (until the returned stop).
 * `heard` hears every status of the line that is current, so SUBSCRIBED on a rejoin can read again what was missed while away.
 */
function keepJoined(client, make, heard) {
    let left = false;
    let tries = 0;
    let retry = null;
    let current = null;
    const join = () => {
        if (left)
            return;
        const channel = make();
        current = channel;
        channel.subscribe((status) => {
            // A line already let go (its own leave says CLOSED too) says nothing any more.
            if (left || channel !== current)
                return;
            heard(status);
            if (status === 'SUBSCRIBED') {
                tries = 0;
                return;
            }
            if (!isDropped(status) || retry !== null)
                return;
            const wait = againAfter(tries);
            tries += 1;
            retry = setTimeout(() => {
                retry = null;
                if (left || channel !== current)
                    return;
                void freshSignIn(client).then(() => {
                    if (left || channel !== current)
                        return;
                    current = null;
                    void Promise.resolve()
                        .then(() => client.removeChannel(channel))
                        .catch(() => undefined)
                        .then(join);
                });
            }, wait);
        });
    };
    join();
    return () => {
        left = true;
        if (retry !== null)
            clearTimeout(retry);
        retry = null;
        const channel = current;
        current = null;
        if (channel !== null)
            void Promise.resolve().then(() => client.removeChannel(channel)).catch(() => undefined);
    };
}
