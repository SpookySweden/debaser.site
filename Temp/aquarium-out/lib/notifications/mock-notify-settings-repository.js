"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOCK_NOTIFY_SETTINGS_KEY = void 0;
exports.mockPrefsFor = mockPrefsFor;
exports.getMockNotifySettingsRepository = getMockNotifySettingsRepository;
const prefs_1 = require("./prefs");
/**
 * The notification switches and TELL ME WHEN LIVE picks while Supabase isn't wired up: this browser's storage, like
 * every other mock store, keyed by account, so a local drive can seed and read it. The mock feed reads the same rows
 * to drop a switched-off kind, as the database's gate does.
 */
exports.MOCK_NOTIFY_SETTINGS_KEY = 'debaser.notify-settings.mock.v1';
function readRows() {
    if (typeof window === 'undefined')
        return {};
    try {
        const parsed = JSON.parse(window.localStorage.getItem(exports.MOCK_NOTIFY_SETTINGS_KEY) ?? '{}');
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    }
    catch {
        return {};
    }
}
function writeRow(person, patch) {
    if (typeof window === 'undefined')
        return;
    const rows = readRows();
    rows[person] = { ...(rows[person] ?? {}), ...patch };
    try {
        window.localStorage.setItem(exports.MOCK_NOTIFY_SETTINGS_KEY, JSON.stringify(rows));
    }
    catch {
        // Storage off or full: the switches keep working for this page.
    }
}
/** A person's switches as the mock has them (the defaults when they have none). Read by the mock feed's gate too. */
function mockPrefsFor(person) {
    const row = readRows()[person];
    return row?.prefs === undefined ? { ...prefs_1.DEFAULT_NOTIFICATION_PREFS } : (0, prefs_1.parseNotificationPrefs)(row.prefs);
}
function watchesOf(person) {
    const value = readRows()[person]?.watches;
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
}
class MockNotifySettingsRepository {
    constructor() {
        this.source = 'mock';
    }
    async readPrefs(person) {
        return mockPrefsFor(person);
    }
    async savePrefs(person, prefs) {
        writeRow(person, { prefs });
    }
    async listWatches(person) {
        return watchesOf(person);
    }
    async addWatch(person, host) {
        if (host === person)
            return;
        const current = watchesOf(person).filter((id) => id !== host);
        if (current.length >= prefs_1.LIVE_WATCHES_MAX)
            return;
        writeRow(person, { watches: [host, ...current] });
    }
    async removeWatch(person, host) {
        writeRow(person, { watches: watchesOf(person).filter((id) => id !== host) });
    }
}
let repository = null;
function getMockNotifySettingsRepository() {
    if (repository === null)
        repository = new MockNotifySettingsRepository();
    return repository;
}
