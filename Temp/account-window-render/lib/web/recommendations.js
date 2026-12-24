'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ANON_PERSON = exports.RECOMMEND_NOTE = void 0;
exports.canRecommend = canRecommend;
exports.getRecommendationStore = getRecommendationStore;
exports.useMyRecommendations = useMyRecommendations;
exports.toggleRecommendation = toggleRecommendation;
const react_1 = require("react");
const repository_1 = require("../recommendations/repository");
const client_1 = require("../supabase/client");
const repository_2 = require("./repository");
/**
 * Recommending (Luke, 2026-11-05; SPEC-discover.md): one press of `[ RECOMMEND ]` on a MEDIA row, pressed again to take it back, with no note.
 * Only names travel: a platform and an id, through the database function `web_recommend_set`, so a browser can't put text anywhere. The same
 * press asks for the item to be saved into the stream, so a recommended row can still be played later.
 *
 * Mock and Supabase stores behind one switch (`NEXT_PUBLIC_WEB_DATA_SOURCE`). The mock keeps them for the page load: it has no database.
 */
/**
 * Said on the PRIVACY tab and beside the list. Since 2026-11-10 (SPEC-recommendations.md) people's picks are the MEDIA things in
 * public recommendations: posting one publicly is the choice, so there's no switch to turn off.
 */
exports.RECOMMEND_NOTE = "PEOPLE'S PICKS HERE ARE MEDIA THINGS IN PUBLIC RECOMMENDATIONS (THE RECOMMENDATIONS PAGE). WHEN YOU POST ONE PUBLICLY, SIGNED-IN PEOPLE SEE YOUR NAME, PICTURE AND STATUS NEXT TO IT. DELETE IT THERE TO TAKE IT BACK.";
/** Rows that can't be recommended: KINO's and media servers' carry TMDB's words, and have no id the stream can save. */
const RECOMMENDABLE = ['internet_archive', 'youtube', 'peertube', 'wikimedia_commons', 'openverse', 'vimeo'];
function canRecommend(item) {
    return item.media === undefined && RECOMMENDABLE.includes(item.platform);
}
/** The start of a `person` that stands for nobody known: a recommendation a visitor sees without its name. */
exports.ANON_PERSON = 'anon:';
const mockMine = new Set();
/**
 * The mock's public picks: an invented person recommending three of the mock catalogue's own rows
 * (tag-station/mock-tag-repository.ts), which the mock stream doesn't hold, so FOR YOU never shows them first.
 */
// ANON, so no invented name ever shows, signed in or out.
const MOCK_PEOPLE_PICKS = ['24', '31', '38'].map((n) => ({ person: `${exports.ANON_PERSON}mock-${n}`, displayName: 'ANON', itemId: `internet_archive:mock-station-${n}`, at: '2026-11-15T00:00:00.000Z' }));
const MOCK_STORE = {
    mine: async () => [...mockMine],
    set: async (item, on) => {
        if (on)
            mockMine.add(item.id);
        else
            mockMine.delete(item.id);
    },
    // As the database's web_recommendations_feed (since 2026-11-10): the MEDIA things in public recommendations, here the mock
    // RECOMMENDATIONS page's own (kept for the page load), after the old key's, plus three invented picks so the mock site has a
    // person's pick at all. People's picks show only once the catalogue is ready (picks.ts poolReady), which the mock
    // catalogue never is by itself: a local drive raises it (scripts/drive-media-feed.cjs --pool-ready).
    feed: async (limit) => {
        const own = [...mockMine].map((itemId) => ({ person: 'mock-reader', displayName: 'YOU', itemId, at: '2026-11-05T00:00:00.000Z' }));
        const repository = (0, repository_1.getRecommendationsRepository)();
        const posted = [];
        for (const rec of await repository.list('public').catch(() => [])) {
            for (const thing of await repository.items(rec.id).catch(() => [])) {
                if (thing.kind === 'web')
                    posted.push({ person: rec.sender ?? `${exports.ANON_PERSON}${posted.length}`, displayName: rec.senderName ?? 'ANON', itemId: thing.ref, at: rec.createdAt });
            }
        }
        return [...own, ...posted, ...MOCK_PEOPLE_PICKS].slice(0, limit);
    },
};
const SUPABASE_STORE = {
    mine: async () => {
        const db = (0, client_1.getSupabaseBrowserClient)();
        if (db === null)
            return [];
        const { data, error } = await db.from('web_recommendations').select('platform, external_id').limit(1000);
        if (error)
            throw new Error('Your recommendations could not be read.');
        return (data ?? []).map((row) => `${row.platform}:${row.external_id}`);
    },
    set: async (item, on) => {
        const db = (0, client_1.getSupabaseBrowserClient)();
        if (db === null)
            throw new Error('Sign in to recommend.');
        const { error } = await db.rpc('web_recommend_set', { p_platform: item.platform, p_external_id: item.externalId, p_on: on });
        if (error)
            throw new Error('That could not be saved. Try again.');
    },
    feed: async (limit) => {
        const db = (0, client_1.getSupabaseBrowserClient)();
        if (db === null)
            return [];
        const { data, error } = await db.rpc('web_recommendations_feed', { p_limit: limit });
        if (error)
            throw new Error('The recommendations could not be read.');
        // A visitor gets no person or name (the board's ANON rule; supabase/migrations/*_media_open_to_visitors.sql): each such
        // recommendation is its own ANON.
        return (data ?? []).map((row, at) => ({
            person: row.person ?? `${exports.ANON_PERSON}${at}`,
            displayName: row.person === null ? 'ANON' : (row.display_name ?? 'ANON'),
            itemId: row.item_id,
            at: row.created_at,
        }));
    },
};
function getRecommendationStore() {
    return repository_2.WEB_DATA_SOURCE === 'supabase' ? SUPABASE_STORE : MOCK_STORE;
}
/** The reader's own, shared by every row on the page, read once per account, because signing out and in doesn't reload the page. */
let mineNow = new Set();
let loadedFor = null;
const listeners = new Set();
const publish = (next) => {
    mineNow = next;
    listeners.forEach((listener) => listener());
};
const NOTHING = new Set();
function useMyRecommendations(userId) {
    (0, react_1.useEffect)(() => {
        if (userId === loadedFor)
            return;
        loadedFor = userId;
        publish(NOTHING);
        if (userId === null)
            return;
        void getRecommendationStore()
            .mine()
            .then((ids) => {
            // Only if it's still this person: they may have signed out while it was asked.
            if (loadedFor === userId)
                publish(new Set(ids));
        })
            .catch(() => {
            // Keys just start off; pressing one still works, and says so if it can't. The next row to appear asks again.
            if (loadedFor === userId)
                loadedFor = null;
        });
    }, [userId]);
    return (0, react_1.useSyncExternalStore)((listener) => {
        listeners.add(listener);
        return () => {
            listeners.delete(listener);
        };
    }, () => mineNow, () => NOTHING);
}
/** One press. The key changes at once and goes back if the save fails. */
async function toggleRecommendation(item) {
    const on = !mineNow.has(item.id);
    const next = new Set(mineNow);
    if (on)
        next.add(item.id);
    else
        next.delete(item.id);
    publish(next);
    try {
        await getRecommendationStore().set(item, on);
        return on;
    }
    catch (problem) {
        publish(new Set([...mineNow].filter((id) => id !== item.id).concat(on ? [] : [item.id])));
        throw problem;
    }
}
