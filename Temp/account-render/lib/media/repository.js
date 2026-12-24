"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MEDIA_DATA_SOURCE = void 0;
exports.getMediaRepository = getMediaRepository;
const client_1 = require("../supabase/client");
const mock_media_repository_1 = require("./mock-media-repository");
const supabase_media_repository_1 = require("./supabase-media-repository");
exports.MEDIA_DATA_SOURCE = process.env.NEXT_PUBLIC_MEDIA_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
let repository = null;
function getMediaRepository() {
    if (repository === null) {
        repository = exports.MEDIA_DATA_SOURCE === 'supabase' ? (0, supabase_media_repository_1.getSupabaseMediaRepository)() : (0, mock_media_repository_1.getMockMediaRepository)();
    }
    return repository;
}
