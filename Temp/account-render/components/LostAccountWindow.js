"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = LostAccountWindow;
exports.LostAccountLine = LostAccountLine;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const auth_repository_1 = require("../lib/auth/auth-repository");
const lost_account_1 = require("../lib/auth/lost-account");
const library_1 = require("../lib/character/library");
const client_1 = require("../lib/supabase/client");
const validation_1 = require("../lib/auth/validation");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const AuthProvider_1 = require("./AuthProvider");
const PopoutWindow_1 = __importDefault(require("./PopoutWindow"));
const onServer = () => null;
const hiddenOnServer = () => true;
const notAskedOnServer = () => false;
/**
 * The moment anybody signed out enters the site (Luke, 2026-11-06: "it needs to be urgent"): their old address, unless their browser still
 * knows it (`lost-account.ts`), then a new password, then their profile to edit. It's their own sign-up, under their old address, which brings
 * their details and old posts back, and signing in sends up the characters their browser holds. Drawn once in `layout.tsx`.
 *
 * Review fixes (2026-11-17): "it came back on Forum, Media, Stream, Read and Account, where it sits on top of the login
 * form". NOT NOW is now kept in this browser (`rememberNotNow`) until something changes (a lost address turns up),
 * and on /account the window waits to be asked: the LOG IN box carries a one-line offer instead (`LostAccountLine`).
 *
 * FIRSTVISIT (Luke, 2026-11-20: "Gentler first visits: replace the full-page 'HAD AN ACCOUNT?' pop-up with a short guided
 * tour of the desktop"): it no longer opens by itself anywhere. It waits to be asked, by the quiet line
 * (`LostAccountLine`, in the LOG IN box) or by logging in with an address that is
 * waiting to come back. A first visit gets the desktop tour instead (`FirstVisitTour.tsx`).
 *
 * Since 2026-11-30 the line is in the LOG IN box only, not the board's PROFILE panel. Luke, to "what should a stranger
 * see first on debaser.site?": "Small fixes now" (the option read "... the 6 November line shows only inside LOG IN ...
 * Changes your 2026-11-20 placing of the 6 November line.").
 */
function LostAccountWindow() {
    const raw = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.readLostAccountRaw, onServer);
    const lost = (0, lost_account_1.parseLostAccount)(raw);
    const neverHadOne = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.saidNeverHadOne, hiddenOnServer);
    const [address, setAddress] = (0, react_1.useState)('');
    const { status, signUp } = (0, AuthProvider_1.useAuth)();
    const router = (0, navigation_1.useRouter)();
    const said = raw ?? 'asking';
    const asked = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.askedForLostAccount, notAskedOnServer);
    const [password, setPassword] = (0, react_1.useState)('');
    const [confirm, setConfirm] = (0, react_1.useState)('');
    const [errors, setErrors] = (0, react_1.useState)({});
    const [message, setMessage] = (0, react_1.useState)(null);
    const [busy, setBusy] = (0, react_1.useState)(false);
    // The mock accounts have nothing to lose.
    if (auth_repository_1.USING_MOCK_AUTH || status !== 'anonymous')
        return null;
    if (lost === null && neverHadOne)
        return null;
    // Only when asked (FIRSTVISIT): never by itself, on any page.
    if (!asked)
        return null;
    const find = async () => {
        setMessage(null);
        const typed = address.trim().toLowerCase();
        if (typed.length === 0) {
            setMessage('TYPE THE ADDRESS YOU USED.');
            return;
        }
        setBusy(true);
        const answer = await (0, client_1.getSupabaseBrowserClient)()?.rpc('lost_account_name', { mail: typed });
        setBusy(false);
        if (answer === undefined || answer.error !== null) {
            setMessage('COULD NOT LOOK THAT UP. TRY AGAIN.');
            return;
        }
        if (typeof answer.data === 'string' && answer.data.length > 0)
            (0, lost_account_1.rememberLostAccount)({ email: typed, name: answer.data });
        else
            setMessage('NO LOST ACCOUNT UNDER THAT ADDRESS. IF YOURS IS ALREADY BACK, LOG IN.');
    };
    const save = async () => {
        if (lost === null)
            return;
        const input = { email: lost.email, displayName: lost.name, password, confirmPassword: confirm };
        const found = (0, validation_1.validateSignUp)(input);
        setErrors(found);
        setMessage(null);
        if ((0, validation_1.hasErrors)(found))
            return;
        setBusy(true);
        const result = await signUp(input);
        setBusy(false);
        if (!result.ok) {
            setMessage(result.error);
            return;
        }
        (0, lost_account_1.forgetLostAccount)();
        router.push('/account?edit=1');
    };
    const away = () => {
        (0, lost_account_1.rememberNotNow)(said);
        (0, lost_account_1.stopAskingForLostAccount)();
    };
    const characters = (0, library_1.readLibrary)().length;
    const holding = characters > 0 ? ` THIS BROWSER STILL HOLDS ${characters} SAVED ${characters === 1 ? 'CHARACTER' : 'CHARACTERS'}: THEY COME BACK TOO.` : '';
    if (lost === null) {
        return ((0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "HAD AN ACCOUNT?", onClose: away, dismissOnBackdrop: false, maxWidth: "max-w-md", centred: true, children: (0, jsx_runtime_1.jsxs)("form", { className: "flex flex-col gap-2 p-2", onSubmit: (event) => {
                    event.preventDefault();
                    void find();
                }, children: [(0, jsx_runtime_1.jsx)("p", { className: "text-prose text-ink", children: `WE LOST EVERY ACCOUNT BY MISTAKE ON 6 NOVEMBER. TYPE YOUR OLD ADDRESS TO GET YOURS BACK WITH YOUR POSTS.${holding}` }), (0, jsx_runtime_1.jsxs)("label", { className: "text-label font-bold text-ink", children: ["YOUR OLD ADDRESS", (0, jsx_runtime_1.jsx)("input", { type: "email", autoComplete: "email", autoFocus: true, value: address, onChange: (event) => setAddress(event.target.value), className: controls_1.FIELD })] }), message ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "text-label font-bold text-ink wrap-anywhere", children: message }) : null, (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: busy, className: `${controls_1.PLATE_MAIN} min-h-tap`, ...(0, explain_1.explain)('Looks for an old account under the address you typed.', 'Every account was lost by mistake on 6 November. If yours is found, the next step sets a new password and brings back your details and old posts.'), children: "[ FIND MY ACCOUNT ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: away, className: `${controls_1.PLATE_LARGE} min-h-tap`, ...(0, explain_1.explain)('Closes this window without getting your account back.', 'It won\'t ask again in this browser unless something changes. The GET IT BACK line under LOG IN brings it back whenever you want.'), children: "[ NOT NOW ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: lost_account_1.rememberNeverHadOne, className: `${controls_1.PLATE_LARGE} min-h-tap`, ...(0, explain_1.explain)('Says you never had an account here, so this window stops asking.', 'For people new to the site. Remembered in this browser.'), children: "[ I NEVER HAD ONE ]" })] })] }) }));
    }
    return ((0, jsx_runtime_1.jsx)(PopoutWindow_1.default, { title: "WELCOME BACK", onClose: away, dismissOnBackdrop: false, maxWidth: "max-w-md", centred: true, children: (0, jsx_runtime_1.jsxs)("form", { className: "flex flex-col gap-2 p-2", onSubmit: (event) => {
                event.preventDefault();
                void save();
            }, children: [(0, jsx_runtime_1.jsx)("p", { className: "text-prose text-ink wrap-anywhere", children: `${lost.name.toUpperCase()}, WE LOST EVERY ACCOUNT BY MISTAKE. SET A NEW PASSWORD TO GET YOURS BACK WITH YOUR POSTS.${holding}` }), (0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink wrap-anywhere", children: lost.email }), (0, jsx_runtime_1.jsxs)("label", { className: "text-label font-bold text-ink", children: ["NEW PASSWORD", (0, jsx_runtime_1.jsx)("input", { type: "password", autoComplete: "new-password", autoFocus: true, value: password, minLength: validation_1.MIN_PASSWORD_LENGTH, onChange: (event) => setPassword(event.target.value), className: controls_1.FIELD })] }), errors.password ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "text-label font-bold text-ink", children: errors.password }) : null, (0, jsx_runtime_1.jsxs)("label", { className: "text-label font-bold text-ink", children: ["AGAIN", (0, jsx_runtime_1.jsx)("input", { type: "password", autoComplete: "new-password", value: confirm, onChange: (event) => setConfirm(event.target.value), className: controls_1.FIELD })] }), errors.confirmPassword ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "text-label font-bold text-ink", children: errors.confirmPassword }) : null, message ? (0, jsx_runtime_1.jsx)("p", { role: "alert", className: "text-label font-bold text-ink wrap-anywhere", children: message }) : null, (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: busy, className: `${controls_1.PLATE_MAIN} min-h-tap`, ...(0, explain_1.explain)('Sets your new password and brings your old account back, signed in.', 'Your details and old posts come back under your old address; then your profile opens for you to check.'), children: "[ SET PASSWORD ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: away, className: `${controls_1.PLATE_LARGE} min-h-tap`, ...(0, explain_1.explain)('Closes this window without getting your account back.', 'It won\'t ask again in this browser unless something changes. The GET IT BACK line under LOG IN brings it back whenever you want.'), children: "[ NOT NOW ]" })] })] }) }));
}
/**
 * The login page's way to the window: one line in the LOG IN box. The window never opens over that form unless this
 * is pressed (or the reader logs in with an address that is waiting to come back). Drawn only while the window would
 * have something to say, and still there after NOT NOW: it is the quiet way back, not a nag.
 */
function LostAccountLine() {
    const raw = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.readLostAccountRaw, onServer);
    const lost = (0, lost_account_1.parseLostAccount)(raw);
    const neverHadOne = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.saidNeverHadOne, hiddenOnServer);
    const asked = (0, react_1.useSyncExternalStore)(lost_account_1.subscribeToLostAccount, lost_account_1.askedForLostAccount, notAskedOnServer);
    const { status } = (0, AuthProvider_1.useAuth)();
    // Says a login form is on screen for as long as this line's form is, drawn or not.
    (0, react_1.useEffect)(() => (0, lost_account_1.showingLoginForm)(), []);
    if (auth_repository_1.USING_MOCK_AUTH || status !== 'anonymous' || asked)
        return null;
    if (lost === null && neverHadOne)
        return null;
    return ((0, jsx_runtime_1.jsxs)("p", { className: "mb-3 flex flex-wrap items-center gap-2 text-label font-bold text-ink", children: [(0, jsx_runtime_1.jsx)("span", { className: "wrap-anywhere", children: lost === null ? 'HAD AN ACCOUNT BEFORE 6 NOVEMBER?' : `${lost.name.toUpperCase()}, YOUR OLD ACCOUNT IS WAITING.` }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: lost_account_1.askForLostAccount, className: controls_1.PLATE, ...(0, explain_1.explain)('Opens the window that gets a lost account back.', 'Every account was lost by mistake on 6 November. Type your old address there to get yours back with your posts.'), children: "[ GET IT BACK ]" })] }));
}
