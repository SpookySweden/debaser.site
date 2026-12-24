'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AccountSettingsKeeper;
const react_1 = require("react");
const account_settings_1 = require("../lib/settings/account-settings");
const AuthProvider_1 = require("./AuthProvider");
/**
 * Tells the settings that follow the account (SPEC-forum-v3.md, F1B and F2A) who is signed in. Drawn once in `layout.tsx`,
 * like `SiteHistoryKeeper`; it draws nothing.
 */
function AccountSettingsKeeper() {
    const { user, status } = (0, AuthProvider_1.useAuth)();
    const person = status === 'signed-in' && user !== null ? user.id : null;
    (0, react_1.useEffect)(() => {
        if (status !== 'loading')
            void (0, account_settings_1.setSettingsAccount)(person);
    }, [person, status]);
    return null;
}
