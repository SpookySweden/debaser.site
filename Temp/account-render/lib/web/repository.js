"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WEB_DATA_SOURCE = void 0;
exports.getWebRepository = getWebRepository;
const client_1 = require("../supabase/client");
const mock_web_repository_1 = require("./mock-web-repository");
const supabase_web_repository_1 = require("./supabase-web-repository");
const shorts_client_1 = require("./shorts-client");
exports.WEB_DATA_SOURCE = process.env.NEXT_PUBLIC_WEB_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
function getWebRepository() {
    return withoutShortsRepository(exports.WEB_DATA_SOURCE === 'supabase' ? (0, supabase_web_repository_1.getSupabaseWebRepository)() : (0, mock_web_repository_1.getMockWebRepository)());
}
/**
 * The stream as read, without YouTube Shorts (shorts-client.ts; Luke, 2026-11-14: "excluded from the results entirely"):
 * rows saved before Shorts were left out are dropped as they are read, so nothing in the database changes. A page may come
 * back shorter than asked; its cursor is the same.
 */
const cleaned = new WeakMap();
function withoutShortsRepository(inner) {
    const known = cleaned.get(inner);
    if (known)
        return known;
    const outer = {
        ...inner,
        listItems: async (input) => {
            const page = await inner.listItems(input);
            return { ...page, items: await (0, shorts_client_1.withoutShorts)(page.items) };
        },
        listPool: async (max) => (0, shorts_client_1.withoutShorts)(await inner.listPool(max)),
        searchItems: async (input) => {
            const page = await inner.searchItems(input);
            return { ...page, items: await (0, shorts_client_1.withoutShorts)(page.items) };
        },
        // `getItem` is left as it is: the music bar and a room's queue read a saved item back by it, and what is already playing
        // or queued is never taken away (Luke: "make sure the shorts thing doesnt affect any music on youtube at all").
    };
    cleaned.set(inner, outer);
    return outer;
}
