"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverAccountSettingsLoaded = exports.subscribeToAccountSettingsLoaded = exports.accountSettingsLoaded = exports.serverMadeSwitches = exports.subscribeToMadeSwitches = exports.madeSwitches = exports.MARKS_GATHER_MS = exports.MOCK_SETTINGS_KEY = void 0;
exports.setSettingsAccount = setSettingsAccount;
exports.setMadeSwitch = setMadeSwitch;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const window_slot_1 = require("../ui/window-slot");
const read_state_1 = require("../forum/read-state");
const settings_bus_1 = require("./settings-bus");
const settings_rules_1 = require("./settings-rules");
/** The mock's "database": this browser's storage, like every other mock repository, so a drive can seed and read it. */
exports.MOCK_SETTINGS_KEY = 'debaser.user-settings.mock.v1';
function readMockRows() {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(exports.MOCK_SETTINGS_KEY) ?? '{}');
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    }
    catch {
        return {};
    }
}
function writeMockRow(person, column, value) {
    const rows = readMockRows();
    rows[person] = { ...(rows[person] ?? {}), [column]: value };
    window.localStorage.setItem(exports.MOCK_SETTINGS_KEY, JSON.stringify(rows));
}
const MOCK_STORE = {
    read: async (person) => {
        const row = readMockRows()[person];
        return row === undefined ? null : { settings: row.settings ?? {}, readMarks: row.read_marks ?? {} };
    },
    saveSettings: async (person, settings) => writeMockRow(person, 'settings', settings),
    saveReadMarks: async (person, marks) => writeMockRow(person, 'read_marks', marks),
};
const SUPABASE_STORE = {
    read: async (person) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { data, error } = await client.from('user_settings').select('settings, read_marks').eq('person', person).maybeSingle();
        if (error)
            throw new Error('Your settings could not be read.');
        if (data === null)
            return null;
        const row = data;
        return { settings: row.settings, readMarks: row.read_marks };
    },
    // An upsert names only the column it changes, so saving settings never touches the read marks and back.
    saveSettings: async (person, settings) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { error } = await client.from('user_settings').upsert({ person, settings, updated_at: new Date().toISOString() });
        if (error)
            throw new Error('Your settings could not be saved.');
    },
    saveReadMarks: async (person, marks) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { error } = await client.from('user_settings').upsert({ person, read_marks: marks, updated_at: new Date().toISOString() });
        if (error)
            throw new Error('What you have read could not be saved.');
    },
};
const store = () => (auth_repository_1.USING_MOCK_AUTH ? MOCK_STORE : SUPABASE_STORE);
/** How long changes are gathered before one save (F2A: "gathered for a second"). */
const SETTINGS_GATHER_MS = 1000;
/**
 * Read marks are saved a few seconds after the last post opened, and when the tab is left (F1B), never one write per press,
 * so the free database is not hammered by a reader opening post after post.
 */
exports.MARKS_GATHER_MS = 4000;
function readBrowserValues() {
    const values = {};
    try {
        for (const name of settings_bus_1.SYNCED_NAMES) {
            const value = window.localStorage.getItem((0, settings_rules_1.storageKeyOf)(name));
            if (value !== null)
                values[name] = value;
        }
    }
    catch {
        // No storage: nothing to gather.
    }
    return values;
}
function writeBrowserValues(values) {
    try {
        for (const name of settings_bus_1.SYNCED_NAMES) {
            const value = values[name];
            if (value !== undefined)
                window.localStorage.setItem((0, settings_rules_1.storageKeyOf)(name), value);
        }
    }
    catch {
        // Storage blocked: the settings still apply from the account's copy where their code holds one.
    }
}
const madeSlot = (0, window_slot_1.createWindowSlot)(settings_rules_1.DEFAULT_MADE);
/** True once the signed-in account's row has been read (or found missing): until then nothing is saved over it. */
const loadedSlot = (0, window_slot_1.createWindowSlot)(false);
exports.madeSwitches = madeSlot.state;
exports.subscribeToMadeSwitches = madeSlot.subscribe;
const serverMadeSwitches = () => settings_rules_1.DEFAULT_MADE;
exports.serverMadeSwitches = serverMadeSwitches;
exports.accountSettingsLoaded = loadedSlot.state;
exports.subscribeToAccountSettingsLoaded = loadedSlot.subscribe;
const serverAccountSettingsLoaded = () => false;
exports.serverAccountSettingsLoaded = serverAccountSettingsLoaded;
let account = null;
let lastSaved = '';
let gatherTimer = null;
/** Settings the reader changed while the account was still being read: their press wins over the arriving row. */
const changedMeanwhile = new Set();
function saveNow() {
    gatherTimer = null;
    const person = account;
    if (person === null || !loadedSlot.state())
        return;
    const body = (0, settings_rules_1.settingsForSaving)({ keys: readBrowserValues(), made: madeSlot.state() });
    const text = JSON.stringify(body);
    if (text === lastSaved)
        return;
    lastSaved = text;
    store()
        .saveSettings(person, body)
        .catch(() => {
        // Kept in this browser; the next change tries the account again.
        if (lastSaved === text)
            lastSaved = '';
    });
}
function scheduleSave() {
    if (account === null || !loadedSlot.state())
        return;
    if (gatherTimer !== null)
        clearTimeout(gatherTimer);
    gatherTimer = setTimeout(saveNow, SETTINGS_GATHER_MS);
}
/** What the account last held of the read marks, so a batch that would change nothing is not sent. */
let lastSavedMarks = {};
let marksTimer = null;
function saveMarksNow() {
    if (marksTimer !== null)
        clearTimeout(marksTimer);
    marksTimer = null;
    const person = account;
    if (person === null || !loadedSlot.state())
        return;
    const marks = (0, read_state_1.loadMarks)(person);
    if ((0, settings_rules_1.sameMarks)(marks, lastSavedMarks))
        return;
    const before = lastSavedMarks;
    lastSavedMarks = marks;
    store()
        .saveReadMarks(person, marks)
        .catch(() => {
        // Kept in this browser; the next post opened tries again.
        if (lastSavedMarks === marks)
            lastSavedMarks = before;
    });
}
function scheduleMarks() {
    if (account === null || !loadedSlot.state())
        return;
    if (marksTimer !== null)
        clearTimeout(marksTimer);
    marksTimer = setTimeout(saveMarksNow, exports.MARKS_GATHER_MS);
}
if (typeof window !== 'undefined') {
    (0, settings_bus_1.onSettingChanged)((name) => {
        if (account === null)
            return;
        if (!loadedSlot.state()) {
            changedMeanwhile.add(name);
            return;
        }
        scheduleSave();
    });
    (0, settings_bus_1.onReadMarkSaved)(scheduleMarks);
    // Leaving the tab (another tab, the window minimised, closing it): whatever is waiting goes now.
    const leave = () => {
        if (marksTimer !== null)
            saveMarksNow();
        if (gatherTimer !== null) {
            clearTimeout(gatherTimer);
            saveNow();
        }
    };
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden')
                leave();
        });
    }
    if (typeof window.addEventListener === 'function')
        window.addEventListener('pagehide', leave);
}
/** Who is signed in, from `AccountSettingsKeeper` in `layout.tsx`. Null when nobody is: the browser keeps its own. */
async function setSettingsAccount(person) {
    if (person === account)
        return;
    if (gatherTimer !== null) {
        clearTimeout(gatherTimer);
        saveNow();
    }
    if (marksTimer !== null)
        saveMarksNow();
    account = person;
    lastSaved = '';
    lastSavedMarks = {};
    changedMeanwhile.clear();
    loadedSlot.set(false);
    madeSlot.set(settings_rules_1.DEFAULT_MADE);
    if (person === null)
        return;
    let row;
    try {
        row = await store().read(person);
    }
    catch {
        // The browser's choices stay, and nothing is saved over an account that could not be read this visit.
        return;
    }
    if (account !== person)
        return;
    if (row === null) {
        loadedSlot.set(true);
        saveNow();
        saveMarksNow();
        return;
    }
    const saved = (0, settings_rules_1.parseAccountSettings)(row.settings);
    writeBrowserValues((0, settings_rules_1.valuesAfterSignIn)(saved.keys, readBrowserValues(), changedMeanwhile));
    madeSlot.set(saved.made);
    lastSaved = JSON.stringify((0, settings_rules_1.settingsForSaving)(saved));
    // Both machines' reading as one (F1B): a post opened on either is read on both.
    const accountMarks = (0, settings_rules_1.parseReadMarks)(row.readMarks);
    const merged = (0, settings_rules_1.mergeReadMarks)((0, read_state_1.loadMarks)(person), accountMarks);
    (0, read_state_1.replaceAccountMarks)(person, merged);
    lastSavedMarks = accountMarks;
    loadedSlot.set(true);
    (0, settings_bus_1.announceAccountSettings)();
    // Anything changed meanwhile, or a setting the account had never saved, goes up with the next save; and this browser's
    // own reading, if the account did not have it yet, in the next batch.
    scheduleSave();
    if (!(0, settings_rules_1.sameMarks)(merged, accountMarks))
        scheduleMarks();
}
/** One POST WHAT I MAKE TO THE BOARD switch, from PRIVACY. Only once the account's row is read, so it never saves a guess. */
function setMadeSwitch(kind, on) {
    if (account === null || !loadedSlot.state())
        return;
    madeSlot.set({ ...madeSlot.state(), [kind]: on });
    scheduleSave();
}
