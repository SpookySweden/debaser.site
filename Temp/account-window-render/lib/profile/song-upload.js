"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.songStoragePath = songStoragePath;
exports.uploadSongFile = uploadSongFile;
const catalogue_1 = require("../audio/catalogue");
const client_1 = require("../supabase/client");
const repository_1 = require("./repository");
/** `<user id>/song-v<version>-<stamp>.<ext>`, which is what the policies read. */
function songStoragePath(userId, version, extension) {
    const safeUserId = userId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'local';
    const stamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
    return `${safeUserId}/song-v${version}-${stamp}${extension}`;
}
async function uploadSongFile(input) {
    const problem = (0, catalogue_1.validateTrackFile)(input.file);
    if (problem !== undefined)
        return { ok: false, error: problem };
    const extension = (0, catalogue_1.extensionForTrack)(input.file);
    if (extension === undefined)
        return { ok: false, error: 'MP3, M4A, OGG, WAV OR FLAC ONLY.' };
    if (repository_1.PROFILE_DATA_SOURCE === 'supabase') {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            return { ok: false, error: 'THE TRACK UPLOAD IS NOT AVAILABLE.' };
        const path = songStoragePath(input.userId, input.version, extension);
        const { error } = await client.storage.from(catalogue_1.MUSIC_BUCKET).upload(path, input.file, {
            cacheControl: '3600',
            upsert: false,
            contentType: input.file.type.length === 0 ? 'audio/mpeg' : input.file.type,
        });
        if (error !== null) {
            return {
                ok: false,
                error: `${error.message.toUpperCase()} - THE TRACK COULD NOT BE SAVED.`,
            };
        }
        const { data } = client.storage.from(catalogue_1.MUSIC_BUCKET).getPublicUrl(path);
        return { ok: true, src: data.publicUrl, note: 'UPLOADED.' };
    }
    try {
        const form = new FormData();
        form.append('file', input.file);
        const response = await fetch('/api/music/upload', { method: 'POST', body: form });
        const payload = (await response.json());
        if (payload.ok !== true || payload.src === undefined) {
            return { ok: false, error: payload.error ?? 'THE UPLOAD WAS REFUSED.' };
        }
        return { ok: true, src: payload.src, note: 'UPLOADED.' };
    }
    catch {
        return { ok: false, error: 'UPLOAD FAILED.' };
    }
}
