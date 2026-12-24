"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.forgetMadeThings = forgetMadeThings;
exports.useMadeThings = useMadeThings;
const react_1 = require("react");
const profile_character_repository_1 = require("../character/profile-character-repository");
const repository_1 = require("../letters/repository");
const repository_2 = require("../media/repository");
const canvas_repository_1 = require("../watch/canvas-repository");
const made_1 = require("./made");
/**
 * What a MADE row lists (SPEC-forum-v3.md, M2B and M4A), read live from the things themselves with the reader's own access,
 * never stored in the post: a thing deleted later drops out, and the row grows as its maker makes more.
 *
 * - DRAWINGS: stream-art pieces the person SAVED to the art shelf (`listPieces`, `savedBy`/`savedAt`).
 * - CHARACTERS: the character on their profile, when it was put there that day (`getShown`, `bakedAt`; one per person).
 * - FILES: files they added on /files (`media_items`: uploads that are not sound).
 * - TRACKS: sound files they added (`media_items`, kind `audio`: every shelf upload is recorded there with its uploader).
 * - PUBLIC LETTERS: their letters that are public (`listOf`, filtered by `isPublic`; `updatedAt` stands in for when).
 *
 * The big lists (the art shelf, the catalogue) are read once for every row on the screen and kept a minute, so a board of
 * MADE rows asks the database for each list once, not once a row.
 */
const SHARED_MS = 60000;
let pieces = null;
let catalogue = null;
function sharedPieces() {
    if (pieces === null || Date.now() - pieces.at > SHARED_MS) {
        pieces = { at: Date.now(), promise: (0, canvas_repository_1.getCanvasRepository)().listPieces({ includeHidden: false }).catch(() => []) };
    }
    return pieces.promise;
}
function sharedCatalogue() {
    if (catalogue === null || Date.now() - catalogue.at > SHARED_MS) {
        catalogue = { at: Date.now(), promise: (0, repository_2.getMediaRepository)().listItems().then((read) => read.items).catch(() => []) };
    }
    return catalogue.promise;
}
/** Everything one person made, of every kind, from the lists above. Each kind that cannot be read is left out. */
async function readThings(person) {
    const [art, items, shown, letters] = await Promise.all([
        sharedPieces(),
        sharedCatalogue(),
        (0, profile_character_repository_1.getProfileCharacterRepository)().getShown(person).catch(() => null),
        (0, repository_1.getLettersRepository)().listOf(person).catch(() => []),
    ]);
    const things = [];
    for (const piece of art) {
        if (piece.canvas.savedBy !== person || piece.canvas.savedAt === null)
            continue;
        things.push({
            kind: 'drawings',
            id: piece.canvas.id,
            title: piece.canvas.title || 'A DRAWING',
            at: piece.canvas.savedAt,
            href: '/media?art=1',
            ...(piece.latest?.imageUrl ? { picture: piece.latest.imageUrl } : {}),
        });
    }
    for (const item of items) {
        if (item.uploadedBy !== person || item.source !== 'upload')
            continue;
        if (item.kind === 'audio') {
            things.push({ kind: 'tracks', id: item.id, title: item.title || 'A TRACK', at: item.createdAt, href: '/files?kind=audio', track: item });
        }
        else {
            things.push({
                kind: 'files',
                id: item.id,
                title: item.title || 'A FILE',
                at: item.createdAt,
                href: `/files?kind=${item.kind}`,
                ...(item.kind === 'image' ? { picture: item.src } : {}),
            });
        }
    }
    if (shown !== null && shown.bakedAt) {
        things.push({ kind: 'characters', id: `${person}:${shown.characterId}`, title: 'A CHARACTER', at: shown.bakedAt, href: `/profile/${encodeURIComponent(person)}` });
    }
    for (const letter of letters) {
        if (!letter.isPublic || letter.owner !== person)
            continue;
        things.push({ kind: 'letters', id: letter.id, title: letter.name || 'A LETTER', at: letter.updatedAt, href: `/forum?letter=${encodeURIComponent(letter.id)}` });
    }
    return things;
}
const days = new Map();
const asked = new Set();
const listeners = new Set();
const keyOf = (person, day) => `${person}|${day}`;
function notify() {
    for (const listener of listeners)
        listener();
}
function ask(person, day) {
    const key = keyOf(person, day);
    if (asked.has(key))
        return;
    asked.add(key);
    void readThings(person).then((things) => {
        days.set(key, (0, made_1.thingsOfDay)(things, day));
        notify();
    });
}
/** After the maker made something: their rows read again, so the row grows at once on their own screen. */
function forgetMadeThings() {
    pieces = null;
    catalogue = null;
    asked.clear();
    for (const key of [...days.keys()]) {
        const [person, day] = key.split('|');
        ask(person, day);
    }
}
function subscribe(listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
}
/** The things of one person's day, for a MADE row: undefined while they are read. */
function useMadeThings(person, day) {
    const key = keyOf(person, day);
    const read = (0, react_1.useSyncExternalStore)(subscribe, () => days.get(key), () => undefined);
    (0, react_1.useEffect)(() => {
        ask(person, day);
    }, [person, day]);
    return read;
}
