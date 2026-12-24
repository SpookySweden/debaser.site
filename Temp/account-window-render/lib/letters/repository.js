"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LETTERS_DATA_SOURCE = void 0;
exports.getLettersRepository = getLettersRepository;
exports.uploadStamp = uploadStamp;
const rules_1 = require("../media/rules");
const client_1 = require("../supabase/client");
const mock_letters_repository_1 = require("./mock-letters-repository");
const supabase_letters_repository_1 = require("./supabase-letters-repository");
function readSource(value) {
    return value === undefined || value.trim().length === 0 ? undefined : value.trim();
}
/**
 * Where letters live: the tables when `NEXT_PUBLIC_LETTERS_DATA_SOURCE=supabase`, or, with that unset, when profiles are on
 * Supabase (letters live on a profile, so they follow it, as window layouts do); otherwise in memory.
 */
const REQUESTED = readSource(process.env.NEXT_PUBLIC_LETTERS_DATA_SOURCE) ?? readSource(process.env.NEXT_PUBLIC_PROFILE_DATA_SOURCE);
exports.LETTERS_DATA_SOURCE = REQUESTED === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
let repository = null;
function getLettersRepository() {
    if (repository)
        return repository;
    const client = exports.LETTERS_DATA_SOURCE === 'supabase' ? (0, client_1.getSupabaseBrowserClient)() : null;
    repository = client ? (0, supabase_letters_repository_1.createSupabaseLettersRepository)(client) : (0, mock_letters_repository_1.createMockLettersRepository)();
    return repository;
}
const STAMP_BUCKET = 'images';
const UPLOADS_PER_WINDOW = 5;
const WINDOW_MS = 10 * 60 * 1000;
const recentUploads = [];
/**
 * Uploads a stamp picture and gives back its address. The `images` bucket holds it under the owner's own folder (its rules:
 * picture types only, 2 MB at most, only into your own folder); the type and size are checked here first too, and a
 * browser may send five in ten minutes. On the mock, the picture is shown from the browser's own memory for the page load.
 */
async function uploadStamp(owner, file) {
    const refusal = (0, rules_1.validateMediaFile)('image', file);
    if (refusal !== undefined)
        throw new Error(refusal);
    const now = Date.now();
    while (recentUploads.length > 0 && now - recentUploads[0] > WINDOW_MS)
        recentUploads.shift();
    if (recentUploads.length >= UPLOADS_PER_WINDOW)
        throw new Error('THAT IS FIVE PICTURES IN TEN MINUTES. TRY AGAIN IN A FEW MINUTES.');
    recentUploads.push(now);
    const client = exports.LETTERS_DATA_SOURCE === 'supabase' ? (0, client_1.getSupabaseBrowserClient)() : null;
    if (!client)
        return URL.createObjectURL(file);
    const stamp = new Date(now).toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    const path = `${owner}/letter-stamp-${stamp}${(0, rules_1.mediaExtension)('image', file) ?? '.png'}`;
    const { error } = await client.storage.from(STAMP_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
    if (error !== null)
        throw new Error('THE PICTURE COULD NOT BE SAVED.');
    return client.storage.from(STAMP_BUCKET).getPublicUrl(path).data.publicUrl;
}
