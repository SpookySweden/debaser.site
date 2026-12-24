"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RECOMMENDATIONS_DATA_SOURCE = void 0;
exports.setRecommendationsViewer = setRecommendationsViewer;
exports.getRecommendationsRepository = getRecommendationsRepository;
const client_1 = require("../supabase/client");
const mock_recommendations_repository_1 = require("./mock-recommendations-repository");
const supabase_recommendations_repository_1 = require("./supabase-recommendations-repository");
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
/** The tables when `NEXT_PUBLIC_RECOMMENDATIONS_DATA_SOURCE=supabase`, or, with that unset, when profiles are on Supabase. */
const REQUESTED = readSource(process.env.NEXT_PUBLIC_RECOMMENDATIONS_DATA_SOURCE) ?? readSource(process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE);
exports.RECOMMENDATIONS_DATA_SOURCE = REQUESTED === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
/** Who the mock store is talking to: set by the page from the signed-in account (the Supabase one asks the session). */
let viewer = null;
function setRecommendationsViewer(next) {
    viewer = next;
}
let repository = null;
function getRecommendationsRepository() {
    if (repository)
        return repository;
    const client = exports.RECOMMENDATIONS_DATA_SOURCE === 'supabase' ? (0, client_1.getSupabaseBrowserClient)() : null;
    repository = client ? (0, supabase_recommendations_repository_1.createSupabaseRecommendationsRepository)(client) : (0, mock_recommendations_repository_1.createMockRecommendationsRepository)(() => viewer);
    return repository;
}
