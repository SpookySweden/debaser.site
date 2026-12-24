"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PROFILE_CHARACTER_DATA_SOURCE = void 0;
exports.getProfileCharacterRepository = getProfileCharacterRepository;
exports.subscribeToShownCharacters = subscribeToShownCharacters;
exports.shownCharacterChanged = shownCharacterChanged;
const client_1 = require("../supabase/client");
const mock_profile_character_repository_1 = require("./mock-profile-character-repository");
const supabase_profile_character_repository_1 = require("./supabase-profile-character-repository");
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
/** The table when profiles are on Supabase (or `NEXT_PUBLIC_PROFILE_CHARACTER_DATA_SOURCE=supabase`). */
const REQUESTED = readSource(process.env.NEXT_PUBLIC_PROFILE_CHARACTER_DATA_SOURCE) ?? readSource(process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE);
exports.PROFILE_CHARACTER_DATA_SOURCE = REQUESTED === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
let repository = null;
function getProfileCharacterRepository() {
    if (repository)
        return repository;
    const client = exports.PROFILE_CHARACTER_DATA_SOURCE === 'supabase' ? (0, client_1.getSupabaseBrowserClient)() : null;
    repository = client ? (0, supabase_profile_character_repository_1.createSupabaseProfileCharacterRepository)(client) : (0, mock_profile_character_repository_1.createMockProfileCharacterRepository)();
    return repository;
}
/** Told when a person's shown character changes in this browser, so a profile behind the customiser redraws at once. */
const listeners = new Set();
function subscribeToShownCharacters(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
function shownCharacterChanged(person) {
    listeners.forEach((listener) => listener(person));
}
