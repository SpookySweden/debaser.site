"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LibraryWriteError = exports.MUSIC_DATA_SOURCE = void 0;
exports.getMusicRepository = getMusicRepository;
const client_1 = require("../supabase/client");
const mock_music_repository_1 = require("./mock-music-repository");
const supabase_music_repository_1 = require("./supabase-music-repository");
exports.MUSIC_DATA_SOURCE = process.env.NEXT_PUBLIC_MUSIC_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
/** Thrown by writes, which *do* throw: a press that failed must be told, not shown as done. */
class LibraryWriteError extends Error {
}
exports.LibraryWriteError = LibraryWriteError;
let mockRepository = null;
let supabaseRepository = null;
function getMusicRepository() {
    if (exports.MUSIC_DATA_SOURCE === 'supabase') {
        if (supabaseRepository === null)
            supabaseRepository = (0, supabase_music_repository_1.getSupabaseMusicRepository)();
        return supabaseRepository;
    }
    if (mockRepository === null)
        mockRepository = (0, mock_music_repository_1.getMockMusicRepository)();
    return mockRepository;
}
