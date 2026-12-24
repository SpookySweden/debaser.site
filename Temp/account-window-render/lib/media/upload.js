"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fingerprintFile = fingerprintFile;
exports.findOriginal = findOriginal;
exports.recordMedia = recordMedia;
exports.uploadMedia = uploadMedia;
exports.findLookalike = findLookalike;
const tags_1 = require("../audio/tags");
const catalogue_1 = require("./catalogue");
const fingerprint_1 = require("./fingerprint");
const repository_1 = require("./repository");
const rules_1 = require("./rules");
async function fingerprintFile(kind, file) {
    const sha256 = await (0, fingerprint_1.sha256Hex)(file);
    if (kind === 'image') {
        const [phash, size] = await Promise.all([(0, fingerprint_1.imageLooksHash)(file), (0, fingerprint_1.imageSize)(file)]);
        return { sha256, ...(phash === undefined ? {} : { phash }), ...(size ?? {}) };
    }
    const length = await (0, fingerprint_1.mediaLength)(file, kind);
    return { sha256, ...(length === undefined ? {} : { length }) };
}
/**
 * The catalogued original of a file, if its bytes are already there - asked before an upload that
 * goes somewhere else (a profile picture, a track on the shelf), so the upload can be skipped and
 * the original's address used instead.
 *
 * Only an original whose file still answers is reused (2026-11-18, SPEC-self-hosting.md): after the move to Luke's PC some
 * files stayed locked in the old cloud project until Stage 6, and reusing one of those pointed a re-upload back at the
 * missing file ("ALREADY ON THE SITE ... NOT FILED YET", Luke: "it wont allow since its already technically filed"). Then
 * the new file is uploaded as if the original weren't there.
 */
async function findOriginal(kind, file) {
    const fingerprint = await fingerprintFile(kind, file);
    const found = await (0, repository_1.getMediaRepository)().findBySha(fingerprint.sha256).catch(() => null);
    const original = found !== null && (await fileAnswers(found.src)) ? found : null;
    return { fingerprint, original };
}
/** Whether a file's address answers with the file: its first byte asked for, nothing more. Any failure is "no". */
async function fileAnswers(src) {
    try {
        const base = typeof window === 'undefined' ? undefined : window.location.origin;
        const response = await fetch(new URL(src, base), { headers: { Range: 'bytes=0-0' }, cache: 'no-store' });
        void response.body?.cancel();
        return response.ok;
    }
    catch {
        return false;
    }
}
/**
 * Records a file another screen has just stored (the avatars bucket, the mp3 bucket), so it is in
 * the catalogue like anything uploaded through the catalogue itself. Never throws: a record that
 * fails is reported, because the file itself is safely where its screen put it.
 */
async function recordMedia(input) {
    try {
        const item = await (0, repository_1.getMediaRepository)().recordItem({
            kind: input.kind,
            ...input.fingerprint,
            bucket: input.bucket,
            path: input.path,
            src: input.src,
            bytes: input.file.size,
            mime: input.file.type,
            title: input.title.trim(),
            credit: (input.credit ?? '').trim(),
            tags: (0, tags_1.normaliseAudioTags)(input.tags ?? []),
            folderPath: input.folderPath ?? null,
            uploaderId: input.uploader.id,
            uploaderName: input.uploader.displayName,
        });
        await (0, catalogue_1.refreshCatalogue)();
        return item;
    }
    catch (caught) {
        console.warn(`media not recorded: ${caught instanceof Error ? caught.message : String(caught)}`);
        return null;
    }
}
async function uploadMedia(input) {
    const problem = (0, rules_1.validateMediaFile)(input.kind, input.file);
    if (problem !== undefined)
        return { ok: false, error: problem };
    const title = input.title.trim();
    if (title.length === 0)
        return { ok: false, error: 'THE FILE NEEDS A TITLE.' };
    try {
        const repository = (0, repository_1.getMediaRepository)();
        const fingerprint = await fingerprintFile(input.kind, input.file);
        const original = await repository.findBySha(fingerprint.sha256);
        if (original !== null) {
            return {
                ok: true,
                item: original,
                reused: true,
                note: `ALREADY FILED AS "${original.title}" - USING THE ORIGINAL.`,
            };
        }
        const item = await repository.uploadItem({
            kind: input.kind,
            file: input.file,
            ...fingerprint,
            title,
            credit: (input.credit ?? '').trim(),
            tags: (0, tags_1.normaliseAudioTags)(input.tags ?? []),
            folderPath: input.folderPath ?? null,
            uploaderId: input.uploader.id,
            uploaderName: input.uploader.displayName,
        });
        // The shared list is read again before the item is handed back, so a composer that picks it
        // by id finds it there (the live store has no event to push it; the mock writes one itself).
        await (0, catalogue_1.refreshCatalogue)();
        return { ok: true, item, reused: false, note: 'FILED.' };
    }
    catch (caught) {
        return { ok: false, error: caught instanceof Error ? caught.message : 'THE UPLOAD WAS REFUSED.' };
    }
}
/**
 * The catalogued picture that looks most like this one, if any does.
 *
 * Asked by a composer before it uploads, so the person can cite the original instead. `items` is the
 * catalogue as the caller already has it (the page and the pickers hold it), so this reads nothing.
 */
function findLookalike(phash, items) {
    if (phash === undefined)
        return null;
    let best = null;
    for (const item of items) {
        if (item.kind !== 'image' || item.phash === undefined)
            continue;
        const distance = (0, fingerprint_1.hashDistance)(phash, item.phash);
        if (distance <= fingerprint_1.LOOKS_ALIKE_DISTANCE && (best === null || distance < best.distance)) {
            best = { item, distance };
        }
    }
    return best;
}
