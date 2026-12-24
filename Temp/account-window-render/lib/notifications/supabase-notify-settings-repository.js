"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSupabaseNotifySettingsRepository = getSupabaseNotifySettingsRepository;
const client_1 = require("../supabase/client");
const prefs_1 = require("./prefs");
/**
 * The notification switches (`notification_prefs`) and TELL ME WHEN LIVE picks (`live_watches`) in Supabase
 * (20261120014611_notifications_phase1.sql). Both tables are owner only, so nothing here is trusted for who may read or
 * change what: Row Level Security is the lock. The unsubscribe code and the last email time are never asked for.
 */
const PREF_COLUMNS = 'replies, letters, live, comic, invites, balloons, weekly_email';
/** The database is behind the code (the migration not run yet): the defaults stand and nothing is said. */
function isMissingSchema(error) {
    return ['PGRST205', 'PGRST204', '42P01', '42703'].includes(error.code ?? '') || /schema cache|does not exist/i.test(error.message);
}
function client() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        throw new Error('NOTIFICATION SETTINGS NEED SUPABASE.');
    return db;
}
class SupabaseNotifySettingsRepository {
    constructor() {
        this.source = 'supabase';
    }
    async readPrefs(person) {
        const { data, error } = await client().from('notification_prefs').select(PREF_COLUMNS).eq('person', person).maybeSingle();
        if (error !== null) {
            if (isMissingSchema(error))
                return { ...prefs_1.DEFAULT_NOTIFICATION_PREFS };
            throw new Error('YOUR NOTIFICATION SWITCHES DID NOT LOAD.');
        }
        return data === null ? { ...prefs_1.DEFAULT_NOTIFICATION_PREFS } : (0, prefs_1.parseNotificationPrefs)(data);
    }
    async savePrefs(person, prefs) {
        const { error } = await client()
            .from('notification_prefs')
            .upsert({
            person,
            replies: prefs.replies,
            letters: prefs.letters,
            live: prefs.live,
            comic: prefs.comic,
            invites: prefs.invites,
            balloons: prefs.balloons,
            weekly_email: prefs.weeklyEmail,
            updated_at: new Date().toISOString(),
        }, { onConflict: 'person' });
        if (error !== null)
            throw new Error('THAT SWITCH DID NOT SAVE. TRY AGAIN.');
    }
    async listWatches(person) {
        const { data, error } = await client()
            .from('live_watches')
            .select('host, created_at')
            .eq('watcher', person)
            .order('created_at', { ascending: false })
            .limit(prefs_1.LIVE_WATCHES_MAX);
        if (error !== null) {
            if (isMissingSchema(error))
                return [];
            throw new Error('YOUR PICKS DID NOT LOAD.');
        }
        return (data ?? []).map((row) => row.host);
    }
    async addWatch(person, host) {
        const { error } = await client().from('live_watches').insert({ watcher: person, host });
        // Already picked: what was asked for is true.
        if (error !== null && error.code !== '23505')
            throw new Error('COULD NOT PICK THEM. TRY AGAIN.');
    }
    async removeWatch(person, host) {
        const { error } = await client().from('live_watches').delete().eq('watcher', person).eq('host', host);
        if (error !== null)
            throw new Error('COULD NOT UNPICK THEM. TRY AGAIN.');
    }
}
let repository = null;
function getSupabaseNotifySettingsRepository() {
    if (repository === null)
        repository = new SupabaseNotifySettingsRepository();
    return repository;
}
