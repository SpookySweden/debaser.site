"use strict";
/**
 * Credential rules, shared by the forms and both auth backends so a field can
 * never be accepted by one and rejected by the other.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_DISPLAY_NAME_LENGTH = exports.MIN_PASSWORD_LENGTH = void 0;
exports.normaliseEmail = normaliseEmail;
exports.validateEmail = validateEmail;
exports.validatePassword = validatePassword;
exports.validateDisplayName = validateDisplayName;
exports.validateSignUp = validateSignUp;
exports.validateSignInIdentifier = validateSignInIdentifier;
exports.validateSignIn = validateSignIn;
exports.hasErrors = hasErrors;
exports.validateEmailChange = validateEmailChange;
exports.validatePasswordChange = validatePasswordChange;
exports.MIN_PASSWORD_LENGTH = 8;
exports.MAX_DISPLAY_NAME_LENGTH = 24;
/** Deliberately permissive: the backend is the real authority on addresses. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function normaliseEmail(email) {
    return email.trim().toLowerCase();
}
function validateEmail(email) {
    const value = email.trim();
    if (value.length === 0)
        return 'ENTER AN EMAIL ADDRESS.';
    if (!EMAIL_PATTERN.test(value))
        return 'CHECK THE EMAIL ADDRESS.';
    if (value.length > 254)
        return 'THAT EMAIL ADDRESS IS TOO LONG.';
    return undefined;
}
function validatePassword(password) {
    if (password.length === 0)
        return 'ENTER A PASSWORD.';
    if (password.length < exports.MIN_PASSWORD_LENGTH) {
        return `PASSWORD MUST BE AT LEAST ${exports.MIN_PASSWORD_LENGTH} CHARACTERS.`;
    }
    if (password.length > 200)
        return 'THAT PASSWORD IS TOO LONG.';
    return undefined;
}
function validateDisplayName(displayName) {
    const value = displayName.trim();
    if (value.length === 0)
        return 'ENTER A DISPLAY NAME.';
    if (value.length < 2)
        return 'DISPLAY NAME MUST BE AT LEAST 2 CHARACTERS.';
    if (value.length > exports.MAX_DISPLAY_NAME_LENGTH) {
        return `DISPLAY NAME MUST BE ${exports.MAX_DISPLAY_NAME_LENGTH} CHARACTERS OR FEWER.`;
    }
    return undefined;
}
function validateSignUp(input) {
    const errors = {};
    const email = validateEmail(input.email);
    if (email !== undefined)
        errors.email = email;
    const displayName = validateDisplayName(input.displayName);
    if (displayName !== undefined)
        errors.displayName = displayName;
    const password = validatePassword(input.password);
    if (password !== undefined)
        errors.password = password;
    else if (input.confirmPassword !== input.password)
        errors.confirmPassword = 'PASSWORDS DO NOT MATCH.';
    return errors;
}
/**
 * What a sign-in identifier may be.
 *
 * Signing up still wants a real address, but signing in only has to name an
 * account that already exists - the house account debaser.site signs in with
 * `ADMIN1212`, which is deliberately not an address. So: no spaces, sane length.
 */
function validateSignInIdentifier(identifier) {
    const value = identifier.trim();
    if (value.length === 0)
        return 'ENTER YOUR EMAIL OR NAME.';
    if (/\s/.test(value))
        return 'NO SPACES, PLEASE.';
    if (value.length > 254)
        return 'THAT IS TOO LONG.';
    return undefined;
}
function validateSignIn(input) {
    const errors = {};
    const identifier = validateSignInIdentifier(input.email);
    if (identifier !== undefined)
        errors.email = identifier;
    if (input.password.length === 0)
        errors.password = 'ENTER YOUR PASSWORD.';
    return errors;
}
function hasErrors(errors) {
    return Object.values(errors).some((message) => message !== undefined);
}
/** Changing the address the account signs in with. */
function validateEmailChange(input) {
    const errors = {};
    const email = validateEmail(input.email);
    if (email !== undefined)
        errors.email = email;
    if (input.currentPassword.length === 0)
        errors.currentPassword = 'ENTER YOUR CURRENT PASSWORD.';
    return errors;
}
/** Changing the password: the new one has to be confirmed and actually new. */
function validatePasswordChange(input) {
    const errors = {};
    if (input.currentPassword.length === 0)
        errors.currentPassword = 'ENTER YOUR CURRENT PASSWORD.';
    const password = validatePassword(input.password);
    if (password !== undefined)
        errors.password = password;
    else if (input.confirmPassword !== input.password)
        errors.confirmPassword = 'NEW PASSWORDS DO NOT MATCH.';
    else if (input.password === input.currentPassword) {
        errors.password = 'THAT IS YOUR CURRENT PASSWORD.';
    }
    return errors;
}
