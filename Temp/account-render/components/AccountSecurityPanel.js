"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountSecurityPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const validation_1 = require("../lib/auth/validation");
const repository_1 = require("../lib/profile/repository");
const controls_1 = require("../lib/ui/controls");
const AccountGoogleLink_1 = __importDefault(require("./AccountGoogleLink"));
const AuthProvider_1 = require("./AuthProvider");
const explain_1 = require("../lib/ui/explain");
const NOTE = 'text-label font-bold text-ink';
const EMPTY_BLOCK = { busy: false, message: null, errors: {} };
function Field({ id, label, type, value, onChange, placeholder, autoComplete, error }) {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("label", { htmlFor: id, className: `${NOTE} block`, children: label }), (0, jsx_runtime_1.jsx)("input", { id: id, type: type, value: value, onChange: (event) => onChange(event.target.value), placeholder: placeholder, autoComplete: autoComplete, className: controls_1.FIELD }), error === undefined ? null : (0, jsx_runtime_1.jsx)("p", { className: "mt-1 w-fit bg-bubble-pale px-1 text-label font-bold text-ink-bar", children: error })] }));
}
/**
 * EDIT ACCOUNT: the account itself, as opposed to the public profile.
 *
 * Display name (which also signs your posts and your profile page), the address
 * the account signs in with, and the password. Each block saves on its own and
 * reports its own result, so a failed password change never looks like a failed
 * name change. The write itself goes through the AuthRepository, so the same
 * form drives the mock store today and Supabase Auth when it is switched on.
 */
function AccountSecurityPanel() {
    const { user, updateDisplayName, updateEmail, updatePassword, } = (0, AuthProvider_1.useAuth)();
    const [name, setName] = (0, react_1.useState)(() => user?.displayName ?? '');
    const [nameState, setNameState] = (0, react_1.useState)(EMPTY_BLOCK);
    const [email, setEmail] = (0, react_1.useState)(() => user?.email ?? '');
    const [emailPassword, setEmailPassword] = (0, react_1.useState)('');
    const [emailState, setEmailState] = (0, react_1.useState)(EMPTY_BLOCK);
    const [currentPassword, setCurrentPassword] = (0, react_1.useState)('');
    const [newPassword, setNewPassword] = (0, react_1.useState)('');
    const [confirmPassword, setConfirmPassword] = (0, react_1.useState)('');
    const [passwordState, setPasswordState] = (0, react_1.useState)(EMPTY_BLOCK);
    if (user === null)
        return null;
    // Captured after the guard so the helpers below keep a non-null id.
    const accountId = user.id;
    async function handleName() {
        setNameState({ busy: true, message: null, errors: {} });
        const result = await updateDisplayName(name);
        if (result.ok) {
            // The profile page shows this name too, so keep the two in step.
            await (0, repository_1.getProfileRepository)().saveProfile(accountId, { displayName: name });
        }
        setNameState({
            busy: false,
            message: result.ok ? 'SAVED.' : result.error,
            errors: {},
        });
    }
    async function handleEmail() {
        const errors = (0, validation_1.validateEmailChange)({ email, currentPassword: emailPassword });
        setEmailState({ busy: false, message: null, errors });
        if ((0, validation_1.hasErrors)(errors))
            return;
        setEmailState({ busy: true, message: null, errors: {} });
        const result = await updateEmail({ email, currentPassword: emailPassword });
        setEmailState({
            busy: false,
            errors: {},
            message: result.ok
                ? result.confirmationRequired === true
                    ? 'CHECK THE NEW ADDRESS TO CONFIRM.'
                    : 'EMAIL CHANGED.'
                : result.error,
        });
        if (result.ok)
            setEmailPassword('');
    }
    async function handlePassword() {
        const errors = (0, validation_1.validatePasswordChange)({ currentPassword, password: newPassword, confirmPassword });
        setPasswordState({ busy: false, message: null, errors });
        if ((0, validation_1.hasErrors)(errors))
            return;
        setPasswordState({ busy: true, message: null, errors: {} });
        const result = await updatePassword({ currentPassword, password: newPassword, confirmPassword });
        setPasswordState({
            busy: false,
            errors: {},
            message: result.ok ? 'PASSWORD CHANGED.' : result.error,
        });
        if (result.ok) {
            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
        }
    }
    return ((0, jsx_runtime_1.jsxs)("section", { id: "edit-account", children: [(0, jsx_runtime_1.jsx)("div", { className: "title-line text-accent-ink", children: (0, jsx_runtime_1.jsx)("span", { children: "EDIT ACCOUNT" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "p-3", children: [(0, jsx_runtime_1.jsxs)("div", { className: "p-2", children: [(0, jsx_runtime_1.jsx)(Field, { id: "edit-account-name", label: "DISPLAY NAME", type: "text", value: name, onChange: setName, placeholder: "", autoComplete: "nickname", error: nameState.errors.displayName }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleName(), disabled: nameState.busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Saves the display name typed above as your name on the site, and on your profile too.', 'The name shown on your posts, comments and profile.', explain_1.NOTE.others), children: nameState.busy ? '[ WORKING... ]' : '[ SAVE NAME ]' }), nameState.message === null ? null : (0, jsx_runtime_1.jsx)("p", { className: NOTE, children: nameState.message })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 p-2", children: [(0, jsx_runtime_1.jsx)("p", { className: NOTE, children: "SIGN-IN EMAIL" }), (0, jsx_runtime_1.jsx)(Field, { id: "edit-account-email", label: "EMAIL:", type: "email", value: email, onChange: setEmail, placeholder: "you@example.com", autoComplete: "email", error: emailState.errors.email }), (0, jsx_runtime_1.jsx)(Field, { id: "edit-account-email-password", label: "CURRENT PASSWORD:", type: "password", value: emailPassword, onChange: setEmailPassword, placeholder: "current password", autoComplete: "current-password", error: emailState.errors.currentPassword }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handleEmail(), disabled: emailState.busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Changes the email you sign in with to the one typed above; needs your current password.', 'The site may send a link to the new address first: it changes once you open it.'), children: emailState.busy ? '[ WORKING... ]' : '[ CHANGE EMAIL ]' }), emailState.message === null ? null : (0, jsx_runtime_1.jsx)("p", { className: NOTE, children: emailState.message })] })] }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-3 p-2", children: [(0, jsx_runtime_1.jsx)("p", { className: NOTE, children: "PASSWORD" }), (0, jsx_runtime_1.jsx)(Field, { id: "edit-account-current-password", label: "CURRENT PASSWORD:", type: "password", value: currentPassword, onChange: setCurrentPassword, placeholder: "current password", autoComplete: "current-password", error: passwordState.errors.currentPassword }), (0, jsx_runtime_1.jsx)(Field, { id: "edit-account-new-password", label: "NEW PASSWORD:", type: "password", value: newPassword, onChange: setNewPassword, placeholder: "new password", autoComplete: "new-password", error: passwordState.errors.password }), (0, jsx_runtime_1.jsx)(Field, { id: "edit-account-confirm-password", label: "CONFIRM NEW PASSWORD:", type: "password", value: confirmPassword, onChange: setConfirmPassword, placeholder: "repeat new password", autoComplete: "new-password", error: passwordState.errors.confirmPassword }), (0, jsx_runtime_1.jsxs)("div", { className: "mt-2 flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void handlePassword(), disabled: passwordState.busy, className: controls_1.PLATE_LARGE, ...(0, explain_1.explain)('Changes your password to the new one typed twice above; needs your current password.', 'Use the new password the next time you sign in.'), children: passwordState.busy ? '[ WORKING... ]' : '[ CHANGE PASSWORD ]' }), passwordState.message === null ? null : (0, jsx_runtime_1.jsx)("p", { className: NOTE, children: passwordState.message })] })] }), (0, jsx_runtime_1.jsx)(AccountGoogleLink_1.default, {})] })] }));
}
