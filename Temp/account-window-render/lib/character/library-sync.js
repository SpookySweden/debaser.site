'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serverCharactersSaveFailed = exports.charactersSaveFailed = void 0;
exports.subscribeToCharactersSaveFailed = subscribeToCharactersSaveFailed;
exports.ensureCharacterOnAccount = ensureCharacterOnAccount;
exports.accountCharacter = accountCharacter;
exports.syncCharacters = syncCharacters;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const figure_1 = require("./figure");
const library_1 = require("./library");
/**
 * Saved characters on the account as well as in the browser (`user_characters`, Luke 2026-11-06). Signing in brings the two together:
 * whatever this browser holds goes up, which is how somebody back after the accounts were lost gets theirs saved, and whatever the account
 * holds comes down, which is how they follow a person to another machine. With no database (the mock accounts) the browser is the store.
 */
let account = null;
/** Which characters the account is known to hold, so a save or a removal only sends what changed. */
let known = new Set();
let failed = false;
const failureListeners = new Set();
function setFailed(value) {
    if (failed === value)
        return;
    failed = value;
    failureListeners.forEach((listener) => listener());
}
const charactersSaveFailed = () => failed;
exports.charactersSaveFailed = charactersSaveFailed;
const serverCharactersSaveFailed = () => false;
exports.serverCharactersSaveFailed = serverCharactersSaveFailed;
function subscribeToCharactersSaveFailed(listener) {
    failureListeners.add(listener);
    return () => failureListeners.delete(listener);
}
const toRow = (person, character) => ({
    person,
    id: character.id,
    name: character.name,
    preset_id: character.presetId,
    figure: character.figure,
    saved_at: character.savedAt,
    deleted_at: null,
});
async function send(person, upload, removed) {
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (client === null)
        return;
    try {
        if (upload.length > 0) {
            const { error } = await client.from('user_characters').upsert(upload.map((character) => toRow(person, character)));
            if (error)
                throw error;
        }
        if (removed.length > 0) {
            const { error } = await client.from('user_characters').update({ deleted_at: new Date().toISOString() }).eq('person', person).in('id', [...removed]);
            if (error)
                throw error;
        }
        setFailed(false);
    }
    catch {
        // Kept in this browser. The next sign-in sends whatever the account is missing.
        setFailed(true);
    }
}
/**
 * Make sure one character is on the account now, not on the next sync: the profile can only show a character the account
 * holds (`profile_characters_guard`), and a save sends it up in the background. Nothing to do with the mock accounts.
 */
async function ensureCharacterOnAccount(person, character) {
    if (auth_repository_1.USING_MOCK_AUTH)
        return;
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (client === null)
        return;
    const { error } = await client.from('user_characters').upsert(toRow(person, character));
    if (error)
        throw new Error('COULD NOT SAVE THE CHARACTER TO YOUR ACCOUNT');
    known.add(character.id);
}
/**
 * One character as the account holds it, or null: for baking a shown character again (`rebake.ts`) in a browser whose own
 * shelf doesn't have it. One row, read once. Nothing with the mock accounts (the browser is the only store).
 */
async function accountCharacter(person, id) {
    if (auth_repository_1.USING_MOCK_AUTH)
        return null;
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (client === null)
        return null;
    const { data, error } = await client
        .from('user_characters')
        .select('id, name, preset_id, figure, saved_at, deleted_at')
        .eq('person', person)
        .eq('id', id)
        .maybeSingle();
    if (error || data === null || data.deleted_at !== null)
        return null;
    const figure = (0, figure_1.readFigure)(data.figure);
    if (figure === null)
        return null;
    return { id: data.id, name: data.name, presetId: data.preset_id, figure, savedAt: data.saved_at };
}
/** Who is signed in, from the saved-characters window. Null: nobody, or a guest. */
async function syncCharacters(person) {
    if (person === account)
        return;
    account = person;
    known = new Set();
    setFailed(false);
    (0, library_1.setLibraryViewer)(person);
    if (person === null || auth_repository_1.USING_MOCK_AUTH)
        return;
    const client = (0, client_1.getSupabaseBrowserClient)();
    if (client === null)
        return;
    try {
        const { data: session } = await client.auth.getSession();
        // A guest has no account to keep anything on.
        if (session.session?.user.is_anonymous === true) {
            account = null;
            (0, library_1.setLibraryViewer)(null);
            return;
        }
        const { data, error } = await client.from('user_characters').select('id, name, preset_id, figure, saved_at, deleted_at').eq('person', person).limit(400);
        if (error)
            throw error;
        if (account !== person)
            return;
        const rows = (data ?? []).flatMap((row) => {
            const figure = (0, figure_1.readFigure)(row.figure);
            return figure === null ? [] : [{ id: row.id, name: row.name, presetId: row.preset_id, figure, savedAt: row.saved_at, deletedAt: row.deleted_at ?? null }];
        });
        const { shelf, upload } = (0, library_1.mergeShelf)((0, library_1.readLibrary)(), rows);
        (0, library_1.writeSyncedShelf)(shelf);
        known = new Set(shelf.map((character) => character.id));
        await send(person, upload, []);
    }
    catch {
        setFailed(true);
    }
}
(0, library_1.setLibraryHook)((next) => {
    const person = account;
    if (person === null || auth_repository_1.USING_MOCK_AUTH)
        return;
    const ids = new Set(next.map((character) => character.id));
    const removed = [...known].filter((id) => !ids.has(id));
    const upload = next.filter((character) => !known.has(character.id));
    known = ids;
    void send(person, upload, removed);
});
