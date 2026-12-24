"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOCK_PUSH_KEY = void 0;
exports.getPushRepository = getPushRepository;
const repository_1 = require("../notifications/repository");
const client_1 = require("../supabase/client");
/** The mock's phones, in this browser (the drive reads them to see what the switch sent). */
exports.MOCK_PUSH_KEY = 'debaser:mock-push-subscriptions';
function mockRead() {
    try {
        const parsed = JSON.parse(window.localStorage.getItem(exports.MOCK_PUSH_KEY) ?? '[]');
        return Array.isArray(parsed) ? parsed : [];
    }
    catch {
        return [];
    }
}
const mock = {
    source: 'mock',
    async add(phone) {
        window.localStorage.setItem(exports.MOCK_PUSH_KEY, JSON.stringify([...mockRead().filter((p) => p.endpoint !== phone.endpoint), phone]));
    },
    async remove(endpoint) {
        window.localStorage.setItem(exports.MOCK_PUSH_KEY, JSON.stringify(mockRead().filter((p) => p.endpoint !== endpoint)));
    },
    async has(endpoint) {
        return mockRead().some((p) => p.endpoint === endpoint);
    },
};
function client() {
    const db = (0, client_1.getSupabaseBrowserClient)();
    if (db === null)
        throw new Error('PINGS NEED SUPABASE.');
    return db;
}
const supabase = {
    source: 'supabase',
    async add(phone) {
        const { error } = await client().rpc('push_subscribe', { p_endpoint: phone.endpoint, p_p256dh: phone.p256dh, p_auth: phone.auth, p_label: phone.label });
        if (error !== null)
            throw new Error('THIS PHONE COULD NOT BE ADDED.');
    },
    async remove(endpoint) {
        const { error } = await client().from('push_subscriptions').delete().eq('endpoint', endpoint);
        if (error !== null)
            throw new Error('THIS PHONE COULD NOT BE TAKEN OFF.');
    },
    async has(endpoint) {
        // Without a signed-in session (a token refresh that failed) the row rules answer an empty list, which is not a no.
        const { data: signedIn } = await client().auth.getSession();
        if (signedIn.session === null)
            throw new Error('THIS PHONE COULD NOT BE LOOKED UP.');
        const { data, error } = await client().from('push_subscriptions').select('id').eq('endpoint', endpoint).limit(1);
        // Not asked is not "no": the switch drops this browser's subscription only on a definite no (client.ts).
        if (error !== null)
            throw new Error('THIS PHONE COULD NOT BE LOOKED UP.');
        return Array.isArray(data) && data.length > 0;
    },
};
function getPushRepository() {
    return repository_1.NOTIFICATIONS_DATA_SOURCE === 'supabase' ? supabase : mock;
}
