"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createMockLettersRepository = createMockLettersRepository;
const mock_wait_1 = require("../mock-wait");
const types_1 = require("./types");
/** Letters in memory for the page load, for the mock accounts: no database, so they go when the page reloads. */
function createMockLettersRepository() {
    const letters = new Map();
    const items = new Map();
    let next = 1;
    const id = () => `mock-${next++}`;
    const now = () => new Date().toISOString();
    return {
        async listOf(owner) {
            await (0, mock_wait_1.mockWait)();
            return [...letters.values()].filter((letter) => letter.owner === owner);
        },
        async get(letterId) {
            return letters.get(letterId) ?? null;
        },
        async items(letterId) {
            await (0, mock_wait_1.mockWait)();
            return [...items.values()].filter((item) => item.letterId === letterId);
        },
        async create(owner, name) {
            if ([...letters.values()].filter((letter) => letter.owner === owner).length >= types_1.LETTERS_PER_PERSON_MAX)
                throw new Error(types_1.TOO_MANY_LETTERS);
            const letter = {
                id: id(),
                owner,
                name,
                description: '',
                stampOpacity: types_1.STAMP_OPACITY_START,
                stampDensity: types_1.STAMP_DENSITY_START,
                isPublic: false,
                createdAt: now(),
                updatedAt: now(),
            };
            letters.set(letter.id, letter);
            return letter;
        },
        async update(letterId, patch) {
            const letter = letters.get(letterId);
            if (!letter)
                throw new Error('The letter could not be saved.');
            const changed = { ...letter, ...patch, updatedAt: now() };
            letters.set(letterId, changed);
            return changed;
        },
        async remove(letterId) {
            letters.delete(letterId);
            for (const [itemId, item] of items)
                if (item.letterId === letterId)
                    items.delete(itemId);
        },
        async addItem(letterId, thing, at) {
            const held = [...items.values()].filter((item) => item.letterId === letterId);
            if (held.some((item) => item.kind === thing.kind && item.ref === thing.ref))
                return 'already';
            if (held.length >= types_1.ITEMS_PER_LETTER_MAX)
                throw new Error(types_1.TOO_MANY_ITEMS);
            const item = { ...thing, ...at, id: id(), letterId, addedAt: now() };
            items.set(item.id, item);
            return item;
        },
        async placeItems(places) {
            for (const place of places) {
                const item = items.get(place.id);
                if (item)
                    items.set(place.id, { ...item, x: place.x, y: place.y, turn: place.turn });
            }
        },
        async removeItem(itemId) {
            items.delete(itemId);
        },
    };
}
