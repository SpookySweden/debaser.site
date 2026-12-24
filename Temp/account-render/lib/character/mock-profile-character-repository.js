"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMockProfileCharacterRepository = createMockProfileCharacterRepository;
const sheet_1 = require("./sheet");
/** The mock accounts' shown characters: one browser's storage, the strip kept as a data address. */
const STORAGE_KEY = 'debaser.profile-character.v1';
function isDataAddress(value) {
    try {
        return new URL(value).protocol === 'data:';
    }
    catch {
        return false;
    }
}
function readAll() {
    if (typeof window === 'undefined')
        return {};
    try {
        const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
        if (typeof parsed !== 'object' || parsed === null)
            return {};
        const clean = {};
        for (const [person, entry] of Object.entries(parsed)) {
            const row = entry;
            const read = (0, sheet_1.readSheetAndAge)(row?.sheet);
            if (row === null || read === null || typeof row.characterId !== 'string' || !(0, sheet_1.isMood)(row.mood))
                continue;
            // A data address this browser made from the baked strip, never an address somebody typed in.
            if (typeof row.stripUrl !== 'string' || !isDataAddress(row.stripUrl))
                continue;
            clean[person] = {
                person,
                characterId: row.characterId,
                mood: row.mood,
                stripUrl: row.stripUrl,
                sheet: read.sheet,
                stale: read.stale,
                bakedAt: typeof row.bakedAt === 'string' ? row.bakedAt : new Date(0).toISOString(),
            };
        }
        return clean;
    }
    catch {
        return {};
    }
}
function writeAll(all) {
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    }
    catch {
        // Full or switched off: it lasts this visit only.
    }
}
const asDataUrl = (blob) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
});
function createMockProfileCharacterRepository() {
    return {
        async getShown(person) {
            return readAll()[person] ?? null;
        },
        async getShownMany(persons) {
            const all = readAll();
            return new Map(persons.map((person) => [person, all[person] ?? null]));
        },
        async show(person, input) {
            const shown = {
                person,
                characterId: input.characterId,
                mood: input.mood,
                stripUrl: await asDataUrl(input.strip),
                sheet: input.sheet,
                stale: false,
                bakedAt: new Date().toISOString(),
            };
            writeAll({ ...readAll(), [person]: shown });
            return shown;
        },
        async setMood(person, mood) {
            const all = readAll();
            if (all[person] === undefined)
                return;
            writeAll({ ...all, [person]: { ...all[person], mood } });
        },
        async hide(person) {
            const all = readAll();
            delete all[person];
            writeAll(all);
        },
    };
}
