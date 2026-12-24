"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverModulesSaveFailed = exports.subscribeToModulesSaveFailed = exports.modulesSaveFailed = exports.closeModulesWindow = exports.toggleModulesWindow = exports.serverModulesWindowOpen = exports.subscribeToModulesWindow = exports.modulesWindowOpen = exports.serverModules = exports.subscribeToModules = exports.modulesState = void 0;
exports.setModulesAccount = setModulesAccount;
exports.setModuleChoices = setModuleChoices;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const modules_1 = require("./modules");
const window_slot_1 = require("./window-slot");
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
        const { data, error } = await client.from('user_modules').select('choices').eq('person', person).maybeSingle();
        if (error)
            throw new Error('Your modules could not be read.');
        return data === null ? null : (0, modules_1.parseModuleChoices)(data.choices);
    },
    save: async (person, choices) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { error } = await client.from('user_modules').upsert({ person, choices });
        if (error)
            throw new Error('Your modules could not be saved.');
    },
};
const store = () => (auth_repository_1.USING_MOCK_AUTH ? MOCK_STORE : SUPABASE_STORE);
/**
 * `-v2` (2026-11-16, Luke: "reset everyone, including people who chose something else"): the old `debaser-modules` copy is left behind on purpose,
 * so every browser lands on the new starting bar (FORUM, MEDIA, STREAM and the three default hover colours, `modules.ts`) once. An account's saved
 * choices (`user_modules`) replace the browser's on sign-in, so those are reset by a database update that waits for Luke's typed OK
 * (`defaults-reset-draft.sql` in the notes folder).
 */
const STORAGE_KEY = 'debaser-modules-v2';
function readBrowser() {
    if (typeof window === 'undefined')
        return modules_1.NO_CHOICES;
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        return stored === null ? modules_1.NO_CHOICES : (0, modules_1.parseModuleChoices)(JSON.parse(stored));
    }
    catch {
        return modules_1.NO_CHOICES;
    }
}
function writeBrowser(choices) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
    }
    catch {
        // Private windows and full storage: the bar still follows for this visit.
    }
}
const choicesSlot = (0, window_slot_1.createWindowSlot)(readBrowser());
const openSlot = (0, window_slot_1.createWindowSlot)(false);
const failedSlot = (0, window_slot_1.createWindowSlot)(false);
exports.modulesState = choicesSlot.state;
exports.subscribeToModules = choicesSlot.subscribe;
/** What a page is drawn with before the browser's copy can be read, so the server and the first draw agree. */
const serverModules = () => modules_1.NO_CHOICES;
exports.serverModules = serverModules;
exports.modulesWindowOpen = openSlot.state;
exports.subscribeToModulesWindow = openSlot.subscribe;
const serverModulesWindowOpen = () => false;
exports.serverModulesWindowOpen = serverModulesWindowOpen;
const toggleModulesWindow = () => openSlot.set(!openSlot.state());
exports.toggleModulesWindow = toggleModulesWindow;
const closeModulesWindow = () => openSlot.set(false);
exports.closeModulesWindow = closeModulesWindow;
exports.modulesSaveFailed = failedSlot.state;
exports.subscribeToModulesSaveFailed = failedSlot.subscribe;
const serverModulesSaveFailed = () => false;
exports.serverModulesSaveFailed = serverModulesSaveFailed;
let account = null;
/** Bumped by every change, so an answer that was already on its way can't overwrite what somebody has just pressed. */
let changes = 0;
/** Who is signed in, from the MODULOS window. Their account's choices replace the browser's; an account with none takes the browser's. */
async function setModulesAccount(person) {
    if (person === account)
        return;
    account = person;
    failedSlot.set(false);
    if (person === null)
        return;
    const before = changes;
    try {
        const saved = await store().read(person);
        if (account !== person || changes !== before)
            return;
        if (saved !== null) {
            choicesSlot.set(saved);
            writeBrowser(saved);
            return;
        }
        const held = choicesSlot.state();
        if (Object.keys(held.on).length > 0 || Object.keys(held.colours).length > 0 || Object.keys(held.dock ?? {}).length > 0 || Object.keys(held.bars ?? {}).length > 0)
            await store().save(person, held);
    }
    catch {
        // The bar keeps the browser's copy; pressing something tries the account again and says if it fails.
    }
}
function setModuleChoices(choices) {
    changes += 1;
    choicesSlot.set(choices);
    writeBrowser(choices);
    if (account === null)
        return;
    const person = account;
    store()
        .save(person, choices)
        .then(() => failedSlot.set(false))
        .catch(() => failedSlot.set(true));
}
