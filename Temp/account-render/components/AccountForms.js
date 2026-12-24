"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountForms;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const validation_1 = require("../lib/auth/validation");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const GoogleSignInButton_1 = __importDefault(require("./GoogleSignInButton"));
const LostAccountWindow_1 = require("./LostAccountWindow");
const explain_1 = require("../lib/ui/explain");
function Field({ id, label, type, value, onChange, placeholder, autoComplete, error }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: id, className: "block text-label font-bold text-ink", children: label }), (0, jsx_runtime_1.jsx)("input", { id: id, type: type, value: value, onChange: (event) => onChange(event.target.value), placeholder: placeholder, autoComplete: autoComplete, className: controls_1.FIELD }), error === undefined ? null : (0, jsx_runtime_1.jsx)("p", { className: "mt-1 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: error })] }));
}
/** The signed-out half of the account page: create an account, or log in. */
function AccountForms({ stacked = false }) {
    const { signUp, signIn } = (0, AuthProvider_1.useAuth)();
    const [signUpEmail, setSignUpEmail] = (0, react_1.useState)('');
    const [signUpName, setSignUpName] = (0, react_1.useState)('');
    const [signUpPassword, setSignUpPassword] = (0, react_1.useState)('');
    const [signUpConfirm, setSignUpConfirm] = (0, react_1.useState)('');
    const [signUpErrors, setSignUpErrors] = (0, react_1.useState)({});
    const [signUpBusy, setSignUpBusy] = (0, react_1.useState)(false);
    const [signUpMessage, setSignUpMessage] = (0, react_1.useState)(null);
    const [signInEmail, setSignInEmail] = (0, react_1.useState)('');
    const [signInPassword, setSignInPassword] = (0, react_1.useState)('');
    const [signInErrors, setSignInErrors] = (0, react_1.useState)({});
    const [signInBusy, setSignInBusy] = (0, react_1.useState)(false);
    const [signInMessage, setSignInMessage] = (0, react_1.useState)(null);
    /** A box typed in drops its own error line (R1130-44); the repeat's line goes with the password's, which it compares. */
    function typedInSignUp(field, set) {
        return (value) => {
            set(value);
            setSignUpErrors((errors) => ({ ...errors, [field]: undefined, ...(field === 'password' ? { confirmPassword: undefined } : {}) }));
        };
    }
    async function handleSignUp() {
        const input = {
            email: signUpEmail,
            displayName: signUpName,
            password: signUpPassword,
            confirmPassword: signUpConfirm,
        };
        const errors = (0, validation_1.validateSignUp)(input);
        setSignUpErrors(errors);
        setSignUpMessage(null);
        if ((0, validation_1.hasErrors)(errors))
            return;
        setSignUpBusy(true);
        const result = await signUp(input);
        setSignUpBusy(false);
        if (!result.ok) {
            setSignUpMessage(result.error);
            return;
        }
        if (result.confirmationRequired === true) {
            setSignUpMessage('CHECK YOUR EMAIL TO CONFIRM.');
            setSignUpPassword('');
            setSignUpConfirm('');
            return;
        }
        // Signed in: the forms unmount at once (AccountConsole swaps to the account), so no message.
    }
    async function handleSignIn() {
        const input = { email: signInEmail, password: signInPassword };
        const errors = (0, validation_1.validateSignIn)(input);
        setSignInErrors(errors);
        setSignInMessage(null);
        if ((0, validation_1.hasErrors)(errors))
            return;
        setSignInBusy(true);
        const result = await signIn(input);
        setSignInBusy(false);
        if (!result.ok) {
            setSignInMessage(result.error);
            return;
        }
        // Signed in: the forms unmount at once, so a message here would never be seen.
        setSignInPassword('');
    }
    return ((0, jsx_runtime_1.jsxs)("div", { className: stacked ? 'grid gap-3' : 'grid gap-3 lg:grid-cols-2', children: [(0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "CREATE ACCOUNT" }) }), (0, jsx_runtime_1.jsxs)("form", { className: "p-3", noValidate: true, onSubmit: (event) => {
                            event.preventDefault();
                            void handleSignUp();
                        }, children: [(0, jsx_runtime_1.jsx)(Field, { id: "account-signup-email", label: "EMAIL ADDRESS:", type: "email", value: signUpEmail, onChange: typedInSignUp('email', setSignUpEmail), placeholder: "you@example.com", autoComplete: "email", error: signUpErrors.email }), (0, jsx_runtime_1.jsx)(Field, { id: "account-signup-name", label: "DISPLAY NAME:", type: "text", value: signUpName, onChange: typedInSignUp('displayName', setSignUpName), placeholder: "", autoComplete: "nickname", error: signUpErrors.displayName }), (0, jsx_runtime_1.jsx)(Field, { id: "account-signup-password", label: "PASSWORD:", type: "password", value: signUpPassword, onChange: typedInSignUp('password', setSignUpPassword), placeholder: `${validation_1.MIN_PASSWORD_LENGTH}+ characters`, autoComplete: "new-password", error: signUpErrors.password }), (0, jsx_runtime_1.jsx)(Field, { id: "account-signup-confirm", label: "CONFIRM PASSWORD:", type: "password", value: signUpConfirm, onChange: typedInSignUp('confirmPassword', setSignUpConfirm), placeholder: "repeat password", autoComplete: "new-password", error: signUpErrors.confirmPassword }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: signUpBusy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Makes a new account from the email, display name and password typed above.', 'If the site asks, it sends a link to that email first: open it to finish. Otherwise you are signed in at once.'), children: signUpBusy ? '[ WORKING... ]' : '[ CREATE ACCOUNT ]' }), signUpMessage === null ? null : ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: signUpMessage }))] })] })] }), (0, jsx_runtime_1.jsxs)("section", { className: stacked ? 'order-first' : undefined, children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "LOG IN" }) }), (0, jsx_runtime_1.jsxs)("form", { className: "p-3", onSubmit: (event) => {
                            event.preventDefault();
                            void handleSignIn();
                        }, children: [(0, jsx_runtime_1.jsx)(LostAccountWindow_1.LostAccountLine, {}), (0, jsx_runtime_1.jsx)(GoogleSignInButton_1.default, { label: "[ LOG IN WITH ]", className: "mb-3" }), (0, jsx_runtime_1.jsx)("p", { className: "mb-3 border-t border-ink pt-2 text-label font-bold text-ink", children: "OR" }), (0, jsx_runtime_1.jsx)(Field, { id: "account-signin-email", label: "EMAIL OR NAME:", type: "text", value: signInEmail, onChange: setSignInEmail, placeholder: "you@example.com", autoComplete: "username", error: signInErrors.email }), (0, jsx_runtime_1.jsx)(Field, { id: "account-signin-password", label: "PASSWORD:", type: "password", value: signInPassword, onChange: setSignInPassword, placeholder: "password", autoComplete: "current-password", error: signInErrors.password }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "submit", disabled: signInBusy, className: controls_1.PLATE_MAIN, ...(0, explain_1.explain)('Signs you in with the email and password typed above.', 'For an account you already have. Signed in, you can post, keep music and set your profile.'), children: signInBusy ? '[ WORKING... ]' : '[ LOG IN ]' }), signInMessage === null ? null : ((0, jsx_runtime_1.jsx)("p", { className: "text-label font-bold text-ink", children: signInMessage }))] })] })] })] }));
}
