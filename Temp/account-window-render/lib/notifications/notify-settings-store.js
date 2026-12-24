'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotifySettingsRepository = getNotifySettingsRepository;
exports.loadNotifySettings = loadNotifySettings;
exports.setNotifySwitch = setNotifySwitch;
exports.setLiveWatch = setLiveWatch;
exports.useNotifySettings = useNotifySettings;
const react_1 = require("react");
const mock_notify_settings_repository_1 = require("./mock-notify-settings-repository");
const prefs_1 = require("./prefs");
const repository_1 = require("./repository");
const supabase_notify_settings_repository_1 = require("./supabase-notify-settings-repository");
/**
 * One account's notification switches and TELL ME WHEN LIVE picks, read once per sign-in and shared by every screen
 * that shows them (PREFERENCES, a profile's key, the balloon). A change shows at once and is saved behind it; a save that
 * fails puts the old value back and says so.
 */
function getNotifySettingsRepository() {
    return repository_1.NOTIFICATIONS_DATA_SOURCE === 'supabase' ? (0, supabase_notify_settings_repository_1.getSupabaseNotifySettingsRepository)() : (0, mock_notify_settings_repository_1.getMockNotifySettingsRepository)();
}
const EMPTY = { person: null, ready: false, prefs: prefs_1.DEFAULT_NOTIFICATION_PREFS, watches: [], error: null };
let state = EMPTY;
const listeners = new Set();
function set(next) {
    state = next;
    for (const listener of listeners)
        listener();
}
function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
const snapshot = () => state;
const serverSnapshot = () => EMPTY;
let loading = null;
/** Reads the account's row (once per person); signed out, the defaults and no picks. */
function loadNotifySettings(person) {
    if (person === null) {
        loading = null;
        if (state.person !== null)
            set(EMPTY);
        return;
    }
    if (state.person === person || loading === person)
        return;
    loading = person;
    const repository = getNotifySettingsRepository();
    void Promise.all([repository.readPrefs(person), repository.listWatches(person)])
        .then(([prefs, watches]) => {
        if (loading !== person)
            return;
        set({ person, ready: true, prefs, watches, error: null });
    })
        .catch((caught) => {
        if (loading !== person)
            return;
        set({ ...EMPTY, person, ready: true, error: caught instanceof Error ? caught.message : 'YOUR NOTIFICATION SETTINGS DID NOT LOAD.' });
    })
        .finally(() => {
        if (loading === person)
            loading = null;
    });
}
/** Flips one switch (a kind, BALLOONS or WEEKLY EMAIL). */
async function setNotifySwitch(key, on) {
    const { person, prefs } = state;
    if (person === null)
        return;
    const next = { ...prefs, [key]: on };
    set({ ...state, prefs: next, error: null });
    try {
        await getNotifySettingsRepository().savePrefs(person, next);
    }
    catch (caught) {
        if (state.person === person)
            set({ ...state, prefs, error: caught instanceof Error ? caught.message : 'THAT SWITCH DID NOT SAVE.' });
    }
}
/** TELL ME WHEN LIVE: picks or unpicks a person. */
async function setLiveWatch(host, on) {
    const { person, watches } = state;
    if (person === null || host === person)
        return;
    const next = on ? [host, ...watches.filter((id) => id !== host)] : watches.filter((id) => id !== host);
    set({ ...state, watches: next, error: null });
    try {
        const repository = getNotifySettingsRepository();
        await (on ? repository.addWatch(person, host) : repository.removeWatch(person, host));
    }
    catch (caught) {
        if (state.person === person)
            set({ ...state, watches, error: caught instanceof Error ? caught.message : 'THAT DID NOT SAVE.' });
    }
}
/** The signed-in account's settings, loading them the first time any screen asks. */
function useNotifySettings(person) {
    (0, react_1.useEffect)(() => {
        loadNotifySettings(person);
    }, [person]);
    const current = (0, react_1.useSyncExternalStore)(subscribe, snapshot, serverSnapshot);
    return current.person === person ? current : { ...EMPTY, person };
}
