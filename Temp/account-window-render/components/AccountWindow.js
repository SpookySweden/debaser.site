'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ACCOUNT_GIVES = void 0;
exports.default = AccountWindow;
exports.AccountWindowBody = AccountWindowBody;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const account_window_1 = require("../lib/auth/account-window");
const author_1 = require("../lib/auth/author");
const avatar_crop_1 = require("../lib/profile/avatar-crop");
const name_colours_1 = require("../lib/profile/name-colours");
const presence_1 = require("../lib/profile/presence");
const use_public_profile_1 = require("../lib/profile/use-public-profile");
const visibility_1 = require("../lib/profile/visibility");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const site_hidden_1 = require("../lib/ui/site-hidden");
const window_layout_1 = require("../lib/ui/window-layout");
const AuthProvider_1 = require("./AuthProvider");
const DockWindow_1 = __importDefault(require("./DockWindow"));
const ForumProvider_1 = require("./ForumProvider");
const NotificationMenu_1 = __importDefault(require("./NotificationMenu"));
const PreferencesWindow_1 = require("./PreferencesWindow");
const PresenceProvider_1 = require("./PresenceProvider");
const PrivacySwitches_1 = __importDefault(require("./PrivacySwitches"));
const ProfileAvatar_1 = __importDefault(require("./ProfileAvatar"));
const ProfileBoardActivity_1 = __importDefault(require("./ProfileBoardActivity"));
const ProfileCustomiserWindow_1 = __importDefault(require("./ProfileCustomiserWindow"));
const ProfileName_1 = __importDefault(require("./ProfileName"));
const TimeStamp_1 = __importDefault(require("./TimeStamp"));
const theme_slot_1 = require("../lib/ui/theme-slot");
/** Set by OPEN IN OS (and the guest's LOG IN) as its link moves the page, so the window shutting under it leaves the address to that move. */
let leavingForOs = false;
/** No-op: a notification row or the menu's BOARD key moves the page and leaves the window as it is. */
const stay = () => undefined;
/**
 * THE ACCOUNT window (R1202-12 THE DOCK step 6; `app/lib/auth/account-window.ts` says what each size shows). Reads what the
 * account page and PREFERENCES already read: the session (`useAuth`), your profile (`usePublicProfile`), your lamp
 * (`usePresence`), the bell (`NotificationMenu`), the board (`useForum`), and the theme and constitution slots. Nothing new is
 * fetched or stored: the window writes only through keys the site already has (mark read, a theme, a constitution, the
 * windows' reset, a privacy switch, SIGN OUT). The keys that change how you get in or end the account are never drawn in it
 * (`ACCOUNT_PAGE_ONLY`): OPEN IN OS goes to the page that holds them.
 */
function AccountWindow() {
    const state = (0, react_1.useSyncExternalStore)(account_window_1.subscribeToAccountWindow, account_window_1.accountWindowState, account_window_1.accountWindowServerState);
    const search = (0, navigation_1.useSearchParams)();
    const pathname = (0, navigation_1.usePathname)();
    const router = (0, navigation_1.useRouter)();
    const asked = search.toString();
    (0, react_1.useEffect)(() => {
        if ((0, account_window_1.accountWindowRequested)(asked))
            (0, account_window_1.openAccountWindow)();
    }, [asked]);
    // However it was shut, `?accountwin=1` is spent with it (the FORUM window's way); the page's own address stays.
    const wasOpen = (0, react_1.useRef)(false);
    (0, react_1.useEffect)(() => {
        if (state.open) {
            wasOpen.current = true;
            return;
        }
        if (!wasOpen.current)
            return;
        wasOpen.current = false;
        // OPEN IN OS is already moving to an address without `?accountwin=1`: a replace now would land after it and undo it.
        if (leavingForOs) {
            leavingForOs = false;
            return;
        }
        if (!(0, account_window_1.accountWindowRequested)(asked))
            return;
        const left = (0, account_window_1.withoutAccountWindow)(asked);
        router.replace(left.length === 0 ? pathname : `${pathname}?${left}`);
    }, [state.open, asked, pathname, router]);
    if (!state.open)
        return null;
    return ((0, jsx_runtime_1.jsx)(DockWindow_1.default, { title: "ACCOUNT", id: "account-window", onClose: account_window_1.closeAccountWindow, defaultSize: account_window_1.ACCOUNT_WINDOW.size, minSize: account_window_1.ACCOUNT_WINDOW.min, maximisable: true, aboveBottomBar: true, status: "Your card, notifications and settings, more as it grows", children: (0, jsx_runtime_1.jsx)(AccountWindowBody, {}) }));
}
/** OPEN IN OS and the guest's LOG IN: the account page in the site window; the window shuts. */
function useOpenInOs() {
    return (0, react_1.useCallback)((event) => {
        // A press that opens a new tab (Ctrl, Cmd, Shift, the middle button) leaves this page and the window as they are.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
            return;
        (0, site_hidden_1.setSiteHidden)(false);
        leavingForOs = true;
        (0, account_window_1.closeAccountWindow)();
    }, []);
}
/** The window's inside. `width`: what to draw before the body is first measured (a server render, `check-account-window-render`). */
function AccountWindowBody({ width: before = 0 }) {
    const { user, status } = (0, AuthProvider_1.useAuth)();
    const openInOs = useOpenInOs();
    const root = (0, react_1.useRef)(null);
    const [width, setWidth] = (0, react_1.useState)(before);
    (0, react_1.useLayoutEffect)(() => {
        const element = root.current;
        if (element === null)
            return;
        const observer = new ResizeObserver(() => setWidth(element.clientWidth));
        observer.observe(element);
        return () => observer.disconnect();
    }, []);
    const tier = (0, account_window_1.accountTier)(width);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: root, className: "flex h-full min-h-0 flex-col gap-2", "data-account-window-tier": tier, "data-account-window-who": user === null ? 'guest' : 'account', children: [(0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-1", children: (0, jsx_runtime_1.jsx)(link_1.default, { href: "/account", onClick: openInOs, className: `${controls_1.PLATE} ml-auto`, "data-account-window-open-in-os": true, ...(0, explain_1.explain)('Opens the account page in the site window, and shuts this window.', 'For the rest: your password, email, the Google link and the danger zone live there.'), children: "OPEN IN OS" }) }), status === 'loading' ? ((0, jsx_runtime_1.jsx)("p", { className: "px-1 text-label", children: "READING YOUR ACCOUNT..." })) : user === null ? ((0, jsx_runtime_1.jsx)(GuestCard, { tier: tier, onLogIn: openInOs })) : (
            // Keyed by the account, so nothing one account opened or typed here is still there for the next (SIGN OUT, a new LOG IN).
            (0, jsx_runtime_1.jsx)(SignedIn, { user: user, tier: tier }, user.id))] }));
}
/**
 * What an account gives, each a part of the guest's card (R1205-17, Luke, 2026-12-05: "Yes, draft words for me"). DRAFT
 * WORDS until Luke has OK'd them. No word here may name a page-only part (`ACCOUNT_PAGE_ONLY`: no PASSWORD, no GOOGLE).
 */
exports.ACCOUNT_GIVES = [
    { mark: 'music', title: 'YOUR MUSIC', words: 'YOUR SHELF, YOUR PLAYLISTS AND THE SONGS YOU SAVE STAY WITH YOU, ON ANY DEVICE YOU LOG IN ON.' },
    { mark: 'post', title: 'POST', words: 'START THREADS AND REPLY ON THE FORUM. THE BELL TELLS YOU WHEN SOMEONE ANSWERS.' },
    { mark: 'messages', title: 'MESSAGES', words: 'WRITE TO PEOPLE AND MAKE GROUPS IN COMMS.' },
    { mark: 'room', title: 'YOUR ROOM', words: 'A CHARACTER OF YOUR OWN AND A ROOM FOR IT, WHERE OTHER PEOPLE CAN DROP IN.' },
    { mark: 'profile', title: 'A PROFILE', words: "A PAGE THAT'S YOURS: ARRANGE ITS BLOCKS, GIVE IT YOUR LOOK AND A SONG. VISITORS SEE IT YOUR WAY." },
];
/**
 * A guest's card: what an account gives, filling the window the way the signed-in window does (one column when small, two
 * when wider, three when big), and the LOG IN key. The account page holds the forms (and their password fields), so the
 * window only points there.
 */
function GuestCard({ tier, onLogIn }) {
    // Filled, the parts share the height in equal rows; smaller, each takes its own height and the list scrolls.
    const columns = tier === 'big' ? 'grid-cols-3 auto-rows-fr' : tier === 'wider' ? 'grid-cols-2 content-start' : 'grid-cols-1 content-start';
    return ((0, jsx_runtime_1.jsxs)("section", { className: "flex min-h-0 flex-1 flex-col", "data-account-window-part": "NOT LOGGED IN", "data-account-window-mark": "guest", children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "NOT LOGGED IN" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-1 flex flex-wrap items-center gap-x-3 gap-y-2 px-1", children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: "/account", onClick: onLogIn, className: controls_1.PLATE_MAIN, "data-account-window-log-in": true, ...(0, explain_1.explain)('Goes to the account page to log in or make an account, and shuts this window.', 'The forms live on the page, not in a window over another one.'), children: "[ LOG IN ]" }), (0, jsx_runtime_1.jsx)("p", { className: "min-w-0 grow basis-64 text-label", children: "YOU'RE LOOKING AROUND AS A VISITOR: READING, LISTENING AND WATCHING ARE OPEN TO EVERYONE. AN ACCOUNT LETS YOU KEEP THINGS AND JOIN IN." })] }), (0, jsx_runtime_1.jsx)("div", { className: `mt-3 grid min-h-0 flex-1 gap-3 overflow-y-auto ${columns}`, "data-account-window-gives": true, children: exports.ACCOUNT_GIVES.map((part) => ((0, jsx_runtime_1.jsxs)("section", { className: "flex flex-col", "data-account-window-give": part.mark, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: part.title }) }), (0, jsx_runtime_1.jsx)("p", { className: "p-2 text-label", children: part.words })] }, part.mark))) })] }));
}
function SignedIn({ user, tier }) {
    const { signOut } = (0, AuthProvider_1.useAuth)();
    const [leaving, setLeaving] = (0, react_1.useState)(false);
    // Here, not in the big column, so the editor (and what is typed in it) stays open if the window changes size under it.
    const [customising, setCustomising] = (0, react_1.useState)(false);
    const wider = tier !== 'small';
    const big = tier === 'big';
    const card = ((0, jsx_runtime_1.jsxs)("div", { className: `dock-gap-foot min-h-0 overflow-y-auto ${wider ? 'w-72 shrink-0' : 'flex-1'}`, "data-account-window-column": "you", children: [(0, jsx_runtime_1.jsx)(Card, { user: user }), (0, jsx_runtime_1.jsx)(Part, { title: "NOTIFICATIONS", mark: "notifications", children: (0, jsx_runtime_1.jsx)(NotificationMenu_1.default, { chrome: false, onClose: stay }) }), (0, jsx_runtime_1.jsx)("p", { className: "mt-2 px-1", children: (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: leaving, onClick: () => {
                        setLeaving(true);
                        void signOut().finally(() => setLeaving(false));
                    }, className: controls_1.PLATE, "data-account-window-sign-out": true, ...(0, explain_1.explain)('Signs you out of DEBASER_OS in this browser.', 'Your account and everything in it stay as they are; log in again to come back.'), children: leaving ? '[ SIGNING OUT... ]' : '[ SIGN OUT ]' }) })] }));
    const editor = customising ? (0, jsx_runtime_1.jsx)(ProfileCustomiserWindow_1.default, { userId: user.id, onClose: () => setCustomising(false) }) : null;
    // One shape at every size, the editor always in the same place beside the columns, so a size change never remounts it.
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsxs)("div", { className: `flex min-h-0 flex-1 ${wider ? 'gap-3' : ''}`, children: [card, wider ? ((0, jsx_runtime_1.jsx)("div", { className: `dock-gap-foot min-h-0 overflow-y-auto ${big ? 'w-80 shrink-0' : 'min-w-0 flex-1'}`, "data-account-window-column": "settings", children: (0, jsx_runtime_1.jsx)(Settings, {}) })) : null, big ? ((0, jsx_runtime_1.jsx)("div", { className: "dock-gap-foot min-h-0 min-w-0 flex-1 overflow-y-auto", "data-account-window-column": "page", children: (0, jsx_runtime_1.jsx)(AccountPage, { user: user, onCustomise: () => setCustomising(true) }) })) : null] }), editor] }));
}
/** Your card: the picture, the name with its lamp, the line you wrote, and whether the site has you as here. */
function Card({ user }) {
    const { profile } = (0, use_public_profile_1.usePublicProfile)(user.id);
    const presence = (0, PresenceProvider_1.usePresence)(user.id);
    return ((0, jsx_runtime_1.jsxs)("section", { className: "flex items-start gap-2 p-1", "data-account-window-card": user.id, children: [(0, jsx_runtime_1.jsx)(ProfileAvatar_1.default, { version: (0, visibility_1.currentAvatarVersion)(profile), displayName: user.displayName, size: 64, crop: (0, avatar_crop_1.displayCrop)(profile), hideVersionLabel: true }), (0, jsx_runtime_1.jsxs)("div", { className: "min-w-0 flex-1 space-y-1 text-label", children: [(0, jsx_runtime_1.jsx)("p", { className: "truncate text-prose font-strong", children: (0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: (0, author_1.authorFromAccount)(user), colour: (0, name_colours_1.profileNameColour)(profile) }) }), (0, jsx_runtime_1.jsx)("p", { className: "wrap-anywhere", "data-account-window-status": true, children: profile.status.length > 0 ? profile.status : 'NO STATUS YET.' }), presence.status === undefined ? null : (0, jsx_runtime_1.jsx)("p", { className: "text-ink-quiet", children: (0, presence_1.presenceLabel)(presence.status) })] })] }));
}
/** The wider window's switches: what the surfaces are made of, the colours, and the windows' reset (PREFERENCES' own). */
function Settings() {
    const { id } = (0, react_1.useSyncExternalStore)(theme_slot_1.subscribeToTheme, theme_slot_1.themeState, theme_slot_1.themeState);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("div", { "data-account-window-part": "CONSTITUTION", children: (0, jsx_runtime_1.jsx)(PreferencesWindow_1.ConstitutionChoice, {}) }), (0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-account-window-part": "THEME", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "THEME" }) }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-1 p-2", children: (0, jsx_runtime_1.jsx)(PreferencesWindow_1.ThemeList, { id: id }) })] }), (0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-account-window-part": "WINDOWS", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "WINDOWS" }) }), (0, jsx_runtime_1.jsx)("p", { className: "p-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: window_layout_1.resetLayout, className: controls_1.PLATE, "data-account-window-reset": true, ...(0, explain_1.explain)('Puts every window back where it starts: its corner and its size.', 'For when windows have been dragged off somewhere awkward, made too small, or stacked on top of each other. The windows stay open; only where they sit changes.', 'WHERE YOU HAD MOVED THEM IS FORGOTTEN.'), children: "[ RESET LAYOUT ]" }) })] })] }));
}
/**
 * The big window: nearly the whole account page. Your profile's two keys, the account's details, your board activity and
 * the PRIVACY switches. Left on the page (OPEN IN OS): EDIT ACCOUNT's name, email and password, the Google link, the danger
 * zone, and the PRIVACY tab's history, thumbs and tab lists.
 */
function AccountPage({ user, onCustomise }) {
    const forum = (0, ForumProvider_1.useForum)();
    const { profile } = (0, use_public_profile_1.usePublicProfile)(user.id);
    return ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)(Part, { title: "PUBLIC PROFILE", mark: "profile", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 px-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onCustomise, "aria-haspopup": "dialog", className: controls_1.PLATE_MAIN, "data-account-window-edit-profile": true, ...(0, explain_1.explain)('Opens the profile editor: your picture, track, name, bio, name colour, tags, character and privacy.', 'Changes are kept when you press SAVE or file a version; it asks before closing on unsaved work.'), children: "[ EDIT PROFILE ]" }), (0, jsx_runtime_1.jsx)(link_1.default, { href: `/profile/${encodeURIComponent(user.id)}`, onClick: () => (0, site_hidden_1.setSiteHidden)(false), className: controls_1.PLATE_LINK, ...(0, explain_1.explain)('Goes to your profile page, as other people see it.', 'To check how your picture, track and words look to visitors.'), children: "[ VIEW PROFILE ]" })] }) }), (0, jsx_runtime_1.jsx)(Part, { title: "ACCOUNT DETAILS", mark: "details", children: (0, jsx_runtime_1.jsxs)("div", { className: "space-y-1 px-1 text-label", children: [(0, jsx_runtime_1.jsxs)("p", { children: ["NAME: ", (0, jsx_runtime_1.jsx)(ProfileName_1.default, { author: (0, author_1.authorFromAccount)(user), colour: (0, name_colours_1.profileNameColour)(profile), lamp: false })] }), (0, jsx_runtime_1.jsxs)("p", { children: ["EMAIL: ", user.email.length === 0 ? 'NONE' : user.email] }), (0, jsx_runtime_1.jsxs)("p", { children: ["CREATED: ", (0, jsx_runtime_1.jsx)(TimeStamp_1.default, { at: user.createdAt })] })] }) }), (0, jsx_runtime_1.jsx)("div", { "data-account-window-part": "ACTIVITY", children: (0, jsx_runtime_1.jsx)(ProfileBoardActivity_1.default, { userId: user.id, threads: forum.threads, ready: forum.ready }) }), (0, jsx_runtime_1.jsx)(Part, { title: "PRIVACY", mark: "privacy", children: (0, jsx_runtime_1.jsx)("div", { className: "px-1", children: (0, jsx_runtime_1.jsx)(PrivacySwitches_1.default, { userId: user.id }) }) })] }));
}
/** A part of the window: its name between two rules, as the FORUM window's are. */
function Part({ title, mark, children }) {
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mb-3 last:mb-0", "data-account-window-part": title, "data-account-window-mark": mark, children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-ink", children: (0, jsx_runtime_1.jsx)("span", { children: title }) }), (0, jsx_runtime_1.jsx)("div", { className: "mt-1", children: children })] }));
}
