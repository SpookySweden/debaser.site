"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverCompanionChoices = exports.subscribeToCompanionChoices = exports.companionChoicesState = void 0;
exports.setCompanionAccount = setCompanionAccount;
exports.setCompanionChoices = setCompanionChoices;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const window_slot_1 = require("../ui/window-slot");
const choices_1 = require("./choices");
const mockAccounts = new Map();
const MOCK_STORE = {
    read: async (person) => mockAccounts.get(person) ?? null,
    save: async (person, choices) => {
        mockAccounts.set(person, choices);
    },
};
const SUPABASE_STORE = {
    read: async (person) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { data, error } = await client.from('user_companion').select('on_computer, on_phone').eq('person', person).maybeSingle();
        if (error)
            throw new Error('Your companion could not be read.');
        if (data === null)
            return null;
        const row = data;
        return (0, choices_1.parseCompanionChoices)({ computer: row.on_computer, phone: row.on_phone });
    },
    save: async (person, choices) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { error } = await client.from('user_companion').upsert({ person, on_computer: choices.computer, on_phone: choices.phone });
        if (error)
            throw new Error('Your companion could not be saved.');
    },
};
const store = () => (auth_repository_1.USING_MOCK_AUTH ? MOCK_STORE : SUPABASE_STORE);
const STORAGE_KEY = 'debaser-companion';
function readBrowser() {
    if (typeof window === 'undefined')
        return choices_1.DEFAULT_COMPANION;
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        return stored === null ? choices_1.DEFAULT_COMPANION : (0, choices_1.parseCompanionChoices)(JSON.parse(stored));
    }
    catch {
        return choices_1.DEFAULT_COMPANION;
    }
}
function writeBrowser(choices) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
    }
    catch {
        // Private windows and full storage: the switch still holds for this visit.
    }
}
const choicesSlot = (0, window_slot_1.createWindowSlot)(readBrowser());
exports.companionChoicesState = choicesSlot.state;
exports.subscribeToCompanionChoices = choicesSlot.subscribe;
/** What a page is drawn with before the browser's copy can be read, so the server and the first draw agree. */
const serverCompanionChoices = () => choices_1.DEFAULT_COMPANION;
exports.serverCompanionChoices = serverCompanionChoices;
let account = null;
/** Bumped by every change, so an answer already on its way can't overwrite what somebody has just pressed. */
let changes = 0;
/** Who is signed in. Their account's choices replace the browser's; an account with none takes the browser's. */
async function setCompanionAccount(person) {
    if (person === account)
        return;
    account = person;
    const accountStore = store();
    if (person === null || accountStore === null)
        return;
    const before = changes;
    try {
        const saved = await accountStore.read(person);
        if (account !== person || changes !== before)
            return;
        if (saved !== null) {
            choicesSlot.set(saved);
            writeBrowser(saved);
            return;
        }
        const held = (0, exports.companionChoicesState)();
        if (held !== choices_1.DEFAULT_COMPANION)
            await accountStore.save(person, held);
    }
    catch {
        // The browser's copy stands (and, until `user_companion` exists, is the only copy).
    }
}
function setCompanionChoices(choices) {
    changes += 1;
    choicesSlot.set(choices);
    writeBrowser(choices);
    const accountStore = store();
    if (account === null || accountStore === null)
        return;
    void accountStore.save(account, choices).catch(() => undefined);
}
