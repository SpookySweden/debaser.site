"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MODERATION_USES_MOCK = void 0;
exports.getModerationStore = getModerationStore;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const mock_moderation_repository_1 = require("./mock-moderation-repository");
const supabase_moderation_repository_1 = require("./supabase-moderation-repository");
/**
 * Moderation follows the accounts: the mock accounts get the mock store (this browser's storage), real accounts the database.
 * Blocks, reports and moderators are about accounts, so a mock account against the real tables would be nobody.
 */
exports.MODERATION_USES_MOCK = auth_repository_1.USING_MOCK_AUTH || !client_1.isSupabaseConfigured;
function getModerationStore() {
    return exports.MODERATION_USES_MOCK ? (0, mock_moderation_repository_1.getMockModerationStore)() : (0, supabase_moderation_repository_1.getSupabaseModerationStore)();
}
