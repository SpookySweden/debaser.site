'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KIND_LABELS = exports.MEDIA_KINDS = void 0;
exports.refreshCatalogue = refreshCatalogue;
exports.sheetItems = sheetItems;
exports.useCatalogue = useCatalogue;
exports.catalogueTrack = catalogueTrack;
const react_1 = require("react");
const sheets_1 = require("../concepts/sheets");
const repository_1 = require("./repository");
const EMPTY = { filed: [], uses: [], answered: true, loading: true };
let snapshot = EMPTY;
let reading = null;
let subscribed = false;
const listeners = new Set();
function emit() {
    for (const listener of listeners)
        listener();
}
function read() {
    if (reading !== null)
        return reading;
    const repository = (0, repository_1.getMediaRepository)();
    reading = Promise.all([repository.listItems(), repository.listUses()])
        .then(([items, uses]) => {
        snapshot = { filed: items.items, uses, answered: items.answered, loading: false };
    })
        .catch(() => {
        snapshot = { ...snapshot, answered: false, loading: false };
    })
        .finally(() => {
        reading = null;
        emit();
    });
    return reading;
}
/**
 * Reads the catalogue again, after something outside this module changed it.
 *
 * A read already in flight may have started before the change, so it is waited for and *then* a
 * fresh one is started: an upload that handed back an id must be able to find it on return.
 */
function refreshCatalogue() {
    return (reading ?? Promise.resolve()).then(() => read());
}
function subscribe(listener) {
    listeners.add(listener);
    if (!subscribed) {
        subscribed = true;
        (0, repository_1.getMediaRepository)().subscribe(() => void read());
    }
    return () => {
        listeners.delete(listener);
    };
}
function current() {
    return snapshot;
}
function server() {
    return EMPTY;
}
/** The manifest's sheets as items; a sheet the migration has already filed is left to its row. */
function sheetItems(filed) {
    const filedSrcs = new Set(filed.map((item) => item.src));
    return sheets_1.CONCEPT_SHEETS.filter((sheet) => !filedSrcs.has(sheet.src)).map((sheet) => ({
        id: `sheet:${sheet.id}`,
        kind: 'image',
        bucket: '',
        path: sheet.src,
        src: sheet.src,
        sha256: '',
        bytes: 0,
        mime: 'image/png',
        width: sheet.width,
        height: sheet.height,
        length: '',
        title: sheet.title,
        credit: 'debaser.site',
        tags: ['CONCEPT SHEET'],
        folderPath: null,
        source: 'sheet',
        uploadedBy: null,
        uploadedByLabel: 'debaser.site',
        createdAt: '2026-09-21T00:00:00.000Z',
    }));
}
function useCatalogue() {
    const state = (0, react_1.useSyncExternalStore)(subscribe, current, server);
    (0, react_1.useEffect)(() => {
        if (state.loading)
            void read();
    }, [state.loading]);
    const reload = (0, react_1.useCallback)(() => void read(), []);
    return (0, react_1.useMemo)(() => {
        const items = [...state.filed, ...sheetItems(state.filed)];
        const usesById = new Map();
        for (const use of state.uses) {
            const list = usesById.get(use.mediaId) ?? [];
            list.push(use);
            usesById.set(use.mediaId, list);
        }
        return {
            entries: items.map((item) => ({ item, uses: usesById.get(item.id) ?? [] })),
            items,
            answered: state.answered,
            loading: state.loading,
            bytesUsed: state.filed.reduce((sum, item) => sum + item.bytes, 0),
            reload,
        };
    }, [state, reload]);
}
/**
 * A catalogued track as the player's own kind: the shelf's row when it has one, else from the record. Shared by
 * the catalogue page and the archive search's DEBASER.SITE rows, so a track plays the same from either.
 */
function catalogueTrack(item, queue) {
    const onShelf = queue.find((track) => track.src === item.src);
    if (onShelf !== undefined)
        return onShelf;
    return {
        id: item.path.length === 0 ? item.src : item.path,
        title: item.title,
        credit: item.credit,
        kind: 'FROM THE CATALOGUE',
        src: item.src,
        length: item.length.length === 0 ? '--:--' : item.length,
        tags: item.tags,
        folderPath: item.folderPath ?? null,
        shelf: item.bucket.length === 0 ? 'archive' : 'bucket',
    };
}
/** The kinds, in the order the page's tabs draw them. */
exports.MEDIA_KINDS = ['image', 'audio', 'video'];
exports.KIND_LABELS = {
    image: 'IMAGES',
    audio: 'AUDIO',
    video: 'VIDEO',
};
