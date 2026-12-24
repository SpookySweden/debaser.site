"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FORUM_DATA_SOURCE = void 0;
exports.getForumRepository = getForumRepository;
const client_1 = require("../supabase/client");
const mock_repository_1 = require("./mock-repository");
const supabase_repository_1 = require("./supabase-repository");
/**
 * The single switch that decides where the board reads and writes.
 *
 * Default is the mock repository, because the Supabase tables and RLS policies
 * do not exist yet. Once they do, add this to `.env.local` and restart:
 *
 *   NEXT_PUBLIC_FORUM_DATA_SOURCE=supabase
 *
 * No component changes are needed: every screen talks to the ForumRepository
 * interface. Realtime comes with it - `subscribe` switches from the mock
 * listener bus to `postgres_changes`.
 */
exports.FORUM_DATA_SOURCE = process.env.NEXT_PUBLIC_FORUM_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
function getForumRepository() {
    return exports.FORUM_DATA_SOURCE === 'supabase' ? (0, supabase_repository_1.getSupabaseForumRepository)() : (0, mock_repository_1.getMockForumRepository)();
}
