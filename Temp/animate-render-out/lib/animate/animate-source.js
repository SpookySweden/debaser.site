"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ANIMATE_DATA_SOURCE = void 0;
exports.serverDoorKind = serverDoorKind;
exports.animateServerFor = animateServerFor;
exports.shareVisitorFor = shareVisitorFor;
/**
 * ANIMATE's server switch (SPEC-pixel-mode.md "The server plan", push 5): `NEXT_PUBLIC_ANIMATE_DATA_SOURCE=supabase|mock`.
 * - The mock accounts (the mock sign-in) always get the mock door: their server copy lives in this browser, for local dev and the checks.
 * - A real account gets the Supabase door only when the switch says `supabase` in so many words. Unset, it does NOT follow the profiles
 *   switch: server keeping stays off, so the live site never says KEPT ON THE SERVER for work that is only in the browser.
 * - A SHARE LINK's visitor follows the same switch.
 */
const mock_server_repository_1 = require("./mock-server-repository");
const client_1 = require("../supabase/client");
const supabase_server_repository_1 = require("./supabase-server-repository");
const supabase_share_visitor_1 = require("./supabase-share-visitor");
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
exports.ANIMATE_DATA_SOURCE = (() => {
    const asked = readSource(process.env.NEXT_PUBLIC_ANIMATE_DATA_SOURCE);
    return asked === 'supabase' || asked === 'mock' ? asked : 'off';
})();
/** Which door a signed-in person gets: null when server keeping is off for them. */
function serverDoorKind(mockAccount) {
    if (mockAccount || exports.ANIMATE_DATA_SOURCE === 'mock')
        return 'mock';
    return exports.ANIMATE_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : null;
}
const doors = new Map();
function animateServerFor(userId, mockAccount) {
    const kind = serverDoorKind(mockAccount);
    if (kind === null)
        return null;
    const key = `${kind}:${userId}`;
    let door = doors.get(key);
    if (!door) {
        const client = kind === 'supabase' ? (0, client_1.getSupabaseBrowserClient)() : null;
        if (kind === 'supabase' && client === null)
            return null;
        door = client === null ? (0, mock_server_repository_1.createMockServerRepository)(userId) : (0, supabase_server_repository_1.createSupabaseServerRepository)(userId, client);
        doors.set(key, door);
    }
    return door;
}
/**
 * The door a visitor on a SHARE LINK page uses: no account, no session. The mock accounts' links live in this browser, so with the mock
 * sign-in (or the switch on mock) the page reads them here. Null (the switch unset): the page says share links aren't on yet.
 */
let visitor = null;
function shareVisitorFor(mockAccount) {
    const kind = serverDoorKind(mockAccount);
    if (kind === null)
        return null;
    if (kind === 'mock')
        return (0, mock_server_repository_1.createMockShareVisitor)();
    return (visitor ?? (visitor = (0, supabase_share_visitor_1.createSupabaseShareVisitor)((0, supabase_share_visitor_1.signedOutClient)(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''))));
}
