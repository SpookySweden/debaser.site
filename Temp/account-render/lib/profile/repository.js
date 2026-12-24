"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFILE_DATA_SOURCE = void 0;
exports.getProfileRepository = getProfileRepository;
const client_1 = require("../supabase/client");
const mock_profile_repository_1 = require("./mock-profile-repository");
const supabase_profile_repository_1 = require("./supabase-profile-repository");
/**
 * The single switch that decides where profiles live.
 *
 * Default is the mock store in localStorage, because that needs no schema at all.
 * To move profiles to Supabase, run `supabase/schema.sql` against the project and
 * then add this to `.env.local` (and to the Vercel project) and restart:
 *
 *   NEXT_PUBLIC_PROFILE_DATA_SOURCE=supabase
 *
 * Nothing in the UI changes when it does: every screen talks to the
 * ProfileRepository interface, and the Supabase implementation keeps the same
 * validation, the same append-only picture history and the same presence rules.
 */
exports.PROFILE_DATA_SOURCE = process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
function getProfileRepository() {
    return exports.PROFILE_DATA_SOURCE === 'supabase' ? (0, supabase_profile_repository_1.getSupabaseProfileRepository)() : (0, mock_profile_repository_1.getMockProfileRepository)();
}
