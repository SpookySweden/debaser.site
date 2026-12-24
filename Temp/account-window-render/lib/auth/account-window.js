"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCOUNT_PAGE_ONLY = exports.ACCOUNT_TIER_BIG = exports.ACCOUNT_TIER_WIDER = exports.ACCOUNT_WINDOW = exports.ACCOUNT_WINDOW_PARAM = exports.subscribeToAccountWindow = exports.accountWindowServerState = exports.accountWindowState = void 0;
exports.openAccountWindow = openAccountWindow;
exports.closeAccountWindow = closeAccountWindow;
exports.toggleAccountWindow = toggleAccountWindow;
exports.accountWindowRequested = accountWindowRequested;
exports.withoutAccountWindow = withoutAccountWindow;
exports.accountTier = accountTier;
const window_slot_1 = require("../ui/window-slot");
const SHUT = { open: false };
const slot = (0, window_slot_1.createWindowSlot)(SHUT);
exports.accountWindowState = slot.state;
const accountWindowServerState = () => SHUT;
exports.accountWindowServerState = accountWindowServerState;
exports.subscribeToAccountWindow = slot.subscribe;
function openAccountWindow() {
    if (!slot.state().open)
        slot.set({ open: true });
}
function closeAccountWindow() {
    if (slot.state().open)
        slot.set(SHUT);
}
function toggleAccountWindow() {
    if (slot.state().open)
        closeAccountWindow();
    else
        openAccountWindow();
}
exports.ACCOUNT_WINDOW_PARAM = 'accountwin';
function accountWindowRequested(search) {
    return new URLSearchParams(search).get(exports.ACCOUNT_WINDOW_PARAM) !== null;
}
/** The address left once the window's word is taken out of it: the page's own part, as it was. */
function withoutAccountWindow(search) {
    const rest = new URLSearchParams(search.replace(/^\?/, ''));
    rest.delete(exports.ACCOUNT_WINDOW_PARAM);
    return rest.toString();
}
/** The window's box: small on its first opening, a column beside the page; it grows by hand or by FILL. */
exports.ACCOUNT_WINDOW = { size: { w: 360, h: 520 }, min: { w: 300, h: 280 } };
exports.ACCOUNT_TIER_WIDER = 560;
exports.ACCOUNT_TIER_BIG = 900;
function accountTier(width) {
    if (width >= exports.ACCOUNT_TIER_BIG)
        return 'big';
    if (width >= exports.ACCOUNT_TIER_WIDER)
        return 'wider';
    return 'small';
}
/**
 * What stays on the account page and is never drawn in the window, at any size (the coordinator, 2026-12-04: "password,
 * the Google link, delete account and the lost-account window stay on /account, reached by OPEN IN OS, never in the
 * floating window"): a window that floats over any page is the wrong place for the keys that change how you get in or
 * end the account. Each is named by the mark its part wears on the page and the words on its keys, so a check and a drive
 * can look for it in what the window draws.
 */
exports.ACCOUNT_PAGE_ONLY = [
    { part: 'password', selector: 'input[type="password"]', words: /PASSWORD/, what: 'CHANGE PASSWORD, CHANGE EMAIL and the LOG IN form' },
    { part: 'google link', selector: '[data-account-google]', words: /GOOGLE/, what: 'LINK / UNLINK GOOGLE (AccountGoogleLink)' },
    { part: 'delete account', selector: '#danger-zone', words: /DELETE ACCOUNT|CLEAR LOCAL ACCOUNTS|DANGER ZONE/, what: 'the DANGER ZONE' },
    { part: 'lost account', selector: '[data-lost-account]', words: /GET IT BACK|OLD ACCOUNT/, what: 'the lost-account window (LostAccountWindow)' },
];
