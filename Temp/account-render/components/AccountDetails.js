"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountDetails;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const author_1 = require("../lib/auth/author");
const mock_auth_1 = require("../lib/auth/mock-auth");
const builtin_account_1 = require("../lib/auth/builtin-account");
const export_press_1 = require("../lib/export/export-press");
const name_colours_1 = require("../lib/profile/name-colours");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const controls_1 = require("../lib/ui/controls");
const AccountProfilePanel_1 = __importDefault(require("./AccountProfilePanel"));
const AccountSecurityPanel_1 = __importDefault(require("./AccountSecurityPanel"));
const AuthProvider_1 = require("./AuthProvider");
const ForumProvider_1 = require("./ForumProvider");
const ProfileBoardActivity_1 = __importDefault(require("./ProfileBoardActivity"));
const ProfileName_1 = __importDefault(require("./ProfileName"));
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const explain_1 = require("../lib/ui/explain");
/**
 * DOWNLOAD MY THINGS (SPEC-download-my-things.md push 4): one press starts the zip on SERVER, the DOWNLOADS window and the
 * side panel's key show how far it is (it is a line in that list), and the browser saves the file. Its own words here are
 * the job's, or why not (once a day, short of room).
 */
function MyThingsKey({ userId }) {
    const [working, setWorking] = (0, react_1.useState)(false);
    const [words, setWords] = (0, react_1.useState)(null);
    async function press() {
        setWorking(true);
        setWords('STARTING');
        const outcome = await (0, export_press_1.pressMyThings)(userId, undefined, (said, percent) => setWords(percent === null ? said : `${said} ${Math.round(percent)}%`));
        setWorking(false);
        setWords(outcome.state === 'sent' ? 'SENT TO YOUR BROWSER ✓' : outcome.words);
    }
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void press(), disabled: working, className: controls_1.PLATE_LARGE, "data-download-my-things": true, ...(0, explain_1.explain)('Makes one zip of everything you made here and what the site keeps about you, and your browser saves it.', 'It is made on the site\'s computer and takes a little while; once a day.'), children: "[ DOWNLOAD MY THINGS ]" }), words === null ? null : ((0, jsx_runtime_1.jsx)("p", { className: "w-full text-label font-bold text-ink", role: "status", "data-my-things-said": true, children: words }))] }));
}
/**
 * The signed-in half of the account page.
 *
 * Section order: the public profile (what visitors see), the account itself
 * (EDIT ACCOUNT: name, sign-in email, password), the board activity that carries
 * this account's id, and the session controls in the danger zone.
 */
function AccountDetails() {
    const { user, usingMockAuth, signOut, deleteAccount } = (0, AuthProvider_1.useAuth)();
    const forum = (0, ForumProvider_1.useForum)();
    // The account's own swatch, so its name reads here exactly as it does on the board.
    const { profile } = (0, use_public_profile_1.usePublicProfile)(user?.id ?? null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    const [message, setMessage] = (0, react_1.useState)(null);
    const [confirmDelete, setConfirmDelete] = (0, react_1.useState)(false);
    if (user === null)
        return null;
    // Captured after the guard so the handlers below keep a non-null id.
    const accountId = user.id;
    const keepsThings = (0, export_press_1.canKeepMyThings)(user);
    async function handleDelete() {
        if (!confirmDelete) {
            // The key itself turns to [ CONFIRM DELETE ], so no message.
            setConfirmDelete(true);
            return;
        }
        setBusy(true);
        const result = await deleteAccount();
        setBusy(false);
        // A success signs out, and this panel unmounts with it: only a failure has anyone to read it.
        if (!result.ok)
            setMessage(result.error);
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: "space-y-3", children: [(0, jsx_runtime_1.jsx)("div", { id: "public-profile", children: (0, jsx_runtime_1.jsx)(AccountProfilePanel_1.default, { userId: accountId }) }), (0, jsx_runtime_1.jsx)(AccountSecurityPanel_1.default, {}), (0, jsx_runtime_1.jsxs)("section", { id: "account-summary", children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "ACCOUNT DETAILS" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-2 p-3 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsxs)("p", { children: ["NAME:", ' ', (0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: (0, author_1.authorFromAccount)(user), colour: (0, name_colours_1.profileNameColour)(profile), lamp: false })] }), (0, jsx_runtime_1.jsxs)("p", { children: ["EMAIL: ", user.email.length === 0 ? 'NONE' : user.email] }), (0, jsx_runtime_1.jsxs)("p", { children: ["CREATED: ", (0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: user.createdAt })] }), (0, builtin_account_1.isSiteAccount)(accountId) ? ((0, jsx_runtime_1.jsx)("p", { className: "text-accent-ink", children: "HOUSE ACCOUNT" })) : null, (0, jsx_runtime_1.jsx)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void signOut(), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Signs you out of DEBASER_OS in this browser.', 'Your account and everything in it stay as they are; log in again to come back.'), children: "[ SIGN OUT ]" }) }), message === null ? null : (0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: message })] })] }), (0, jsx_runtime_1.jsx)("div", { id: "activity", children: (0, jsx_runtime_1.jsx)(ProfileBoardActivity_1.default, { userId: accountId, threads: forum.threads, ready: forum.ready }) }), keepsThings ? ((0, jsx_runtime_1.jsxs)("section", { id: "your-things", children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "YOUR THINGS" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2 p-3 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsx)("p", { className: "w-full", children: "EVERYTHING YOU MADE HERE, AND WHAT THE SITE KEEPS ABOUT YOU, IN ONE ZIP." }), (0, jsx_runtime_1.jsx)(MyThingsKey, { userId: accountId })] })] })) : null, usingMockAuth ? ((0, jsx_runtime_1.jsxs)("section", { id: "danger-zone", children: [(0, jsx_runtime_1.jsx)("div", { className: "flex items-center justify-between bg-bubble-pale px-2 py-1 text-key font-bold text-ink-bar", children: (0, jsx_runtime_1.jsx)("span", { children: "DANGER ZONE" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2 p-3 text-label font-bold text-ink", children: [confirmDelete && keepsThings ? ((0, jsx_runtime_1.jsxs)("div", { className: "flex w-full flex-wrap items-center gap-2", "data-delete-offer": true, children: [(0, jsx_runtime_1.jsx)("span", { children: "DOWNLOAD YOUR THINGS FIRST?" }), (0, jsx_runtime_1.jsx)(MyThingsKey, { userId: accountId })] })) : null, (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleDelete(), disabled: busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)(confirmDelete ? 'Deletes this account now, and signs you out.' : 'Asks to delete this account: the key turns into CONFIRM DELETE, and a second press deletes it.', 'Only on a copy of the site running with local test accounts; the real site has no such key here.', explain_1.NOTE.undo), children: confirmDelete ? '[ CONFIRM DELETE ]' : '[ DELETE ACCOUNT ]' }), confirmDelete ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setConfirmDelete(false), disabled: busy, className: controls_1.PLATE_LARGE, "data-keep-account": true, ...(0, explain_1.explain)('Calls the delete off: the key goes back to DELETE ACCOUNT.', 'Nothing was deleted.'), children: "[ KEEP MY ACCOUNT ]" })) : null, (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => {
                                    (0, mock_auth_1.resetMockAuth)();
                                    setMessage('LOCAL ACCOUNTS CLEARED.');
                                }, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)("Wipes every local test account kept in this browser, and signs you out; the site's house account is made again.", 'For trying the site afresh on a copy that runs with local test accounts.', explain_1.NOTE.undo), children: "[ CLEAR LOCAL ACCOUNTS ]" })] })] })) : null] }));
}
