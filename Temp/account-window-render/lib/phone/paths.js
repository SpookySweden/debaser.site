"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PHONE_ROOT = void 0;
exports.isPhonePath = isPhonePath;
/** Where the phone layout lives (SPEC-android-app.md, THE SHAPE): every phone screen is under `/m`. */
exports.PHONE_ROOT = '/m';
/** True for `/m` and anything under it (`/m/media`), never for a desktop address that merely starts with m (`/media`). */
function isPhonePath(pathname) {
    if (!pathname)
        return false;
    return pathname === exports.PHONE_ROOT || pathname.startsWith(`${exports.PHONE_ROOT}/`);
}
