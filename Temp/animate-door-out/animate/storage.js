"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMeta = getMeta;
exports.setMeta = setMeta;
exports.saveProjectData = saveProjectData;
exports.loadProjectData = loadProjectData;
exports.listProjects = listProjects;
exports.deleteProjectData = deleteProjectData;
exports.writePlanePicture = writePlanePicture;
exports.writeFile = writeFile;
exports.readFile = readFile;
exports.listFiles = listFiles;
exports.deleteFile = deleteFile;
exports.askToKeepStorage = askToKeepStorage;
const workers_1 = require("./workers");
const DB_NAME = 'debaser-animate';
const DB_VERSION = 1;
const ROOT = 'animate';
let dbPromise = null;
function openDb() {
    if (dbPromise !== null)
        return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
            const db = request.result;
            db.createObjectStore('projects', { keyPath: 'id' });
            db.createObjectStore('drawings');
            db.createObjectStore('blobs');
            db.createObjectStore('meta');
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => {
            dbPromise = null;
            reject(request.error);
        };
    });
    return dbPromise;
}
function done(request) {
    return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}
function finished(tx) {
    return new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}
async function getMeta(key) {
    const db = await openDb();
    const value = await done(db.transaction('meta').objectStore('meta').get(key));
    return value ?? null;
}
async function setMeta(key, value) {
    const db = await openDb();
    const tx = db.transaction('meta', 'readwrite');
    tx.objectStore('meta').put(value, key);
    await finished(tx);
}
/** The project without its drawings, which are stored one by one so an autosave writes only what changed. */
async function saveProjectData(project, changed, savedAt) {
    const db = await openDb();
    const tx = db.transaction(['projects', 'drawings'], 'readwrite');
    const head = {
        ...project,
        drawings: undefined,
        savedAt,
        drawingIds: Object.keys(project.drawings),
    };
    tx.objectStore('projects').put(head);
    const store = tx.objectStore('drawings');
    for (const drawing of changed)
        store.put(drawing, `${project.id}/${drawing.id}`);
    await finished(tx);
}
async function loadProjectData(id) {
    const db = await openDb();
    const tx = db.transaction(['projects', 'drawings']);
    const head = (await done(tx.objectStore('projects').get(id)));
    if (head === undefined)
        return null;
    const drawings = {};
    const store = tx.objectStore('drawings');
    const ids = head.drawingIds ?? [];
    const rows = await Promise.all(ids.map((drawingId) => done(store.get(`${id}/${drawingId}`))));
    rows.forEach((row, i) => {
        if (row !== undefined)
            drawings[ids[i]] = row;
    });
    return { ...head, drawings };
}
async function listProjects() {
    const db = await openDb();
    const rows = (await done(db.transaction('projects').objectStore('projects').getAll()));
    return rows.map((row) => ({ id: row.id, name: row.name, savedAt: row.savedAt ?? 0 })).sort((a, b) => b.savedAt - a.savedAt);
}
async function deleteProjectData(id) {
    const db = await openDb();
    const tx = db.transaction(['projects', 'drawings', 'blobs'], 'readwrite');
    tx.objectStore('projects').delete(id);
    const range = IDBKeyRange.bound(`${id}/`, `${id}/￿`);
    tx.objectStore('drawings').delete(range);
    tx.objectStore('blobs').delete(range);
    await finished(tx);
    try {
        const root = await navigator.storage.getDirectory();
        const animate = await root.getDirectoryHandle(ROOT);
        await animate.removeEntry(id, { recursive: true });
    }
    catch {
        // Nothing stored there.
    }
}
// ── pictures and other files ─────────────────────────────────────────────────────────────
/** `file` is a project-relative name, such as `d_3.line.png` or `assets/a_4`. */
function opfsPath(projectId, file) {
    return [ROOT, projectId, ...file.split('/')];
}
let saveWorker = null;
const pending = new Map();
let nextJob = 1;
function worker() {
    if (saveWorker !== null)
        return saveWorker;
    saveWorker = (0, workers_1.startWorker)('save');
    if (saveWorker !== null) {
        saveWorker.onmessage = (event) => {
            pending.get(event.data.id)?.(event.data.ok);
            pending.delete(event.data.id);
        };
        // A worker that dies answers nothing: everything waiting on it falls back to IndexedDB, and the next write starts a new one.
        saveWorker.onerror = () => {
            for (const resolve of pending.values())
                resolve(false);
            pending.clear();
            saveWorker?.terminate();
            saveWorker = null;
        };
    }
    return saveWorker;
}
/** A plane's picture to storage. The worker encodes it; if that fails, the page does, into IndexedDB. */
async function writePlanePicture(projectId, file, canvas) {
    const bitmap = await createImageBitmap(canvas);
    const w = worker();
    if (w !== null) {
        const id = nextJob;
        nextJob += 1;
        const wrote = await new Promise((resolve) => {
            pending.set(id, resolve);
            w.postMessage({ id, path: opfsPath(projectId, file), bitmap }, [bitmap]);
            // No answer in a minute: treated as failed, so a stuck worker can't stop every save after it.
            setTimeout(() => {
                if (pending.delete(id))
                    resolve(false);
            }, 60_000);
        });
        if (wrote)
            return true;
    }
    else {
        bitmap.close();
    }
    try {
        await writeBlobToDb(projectId, file, await canvas.convertToBlob({ type: 'image/png' }));
        return true;
    }
    catch {
        return false;
    }
}
async function writeBlobToDb(projectId, file, blob) {
    const db = await openDb();
    const tx = db.transaction('blobs', 'readwrite');
    tx.objectStore('blobs').put(blob, `${projectId}/${file}`);
    await finished(tx);
}
/** Any file to storage, from the page: a project file being opened, an imported picture, a sound. */
async function writeFile(projectId, file, blob) {
    try {
        let dir = await navigator.storage.getDirectory();
        const path = opfsPath(projectId, file);
        for (const part of path.slice(0, -1))
            dir = await dir.getDirectoryHandle(part, { create: true });
        const handle = await dir.getFileHandle(path[path.length - 1], { create: true });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
    }
    catch {
        await writeBlobToDb(projectId, file, blob);
    }
}
async function readFile(projectId, file) {
    try {
        let dir = await navigator.storage.getDirectory();
        const path = opfsPath(projectId, file);
        for (const part of path.slice(0, -1))
            dir = await dir.getDirectoryHandle(part);
        const handle = await dir.getFileHandle(path[path.length - 1]);
        return await handle.getFile();
    }
    catch {
        // Not there: it may have gone to IndexedDB instead.
    }
    try {
        const db = await openDb();
        const blob = await done(db.transaction('blobs').objectStore('blobs').get(`${projectId}/${file}`));
        return blob ?? null;
    }
    catch {
        return null;
    }
}
/** What's in one of a project's folders. Older versions live in private files only. */
async function listFiles(projectId, folder) {
    try {
        let dir = await navigator.storage.getDirectory();
        for (const part of [ROOT, projectId, folder])
            dir = await dir.getDirectoryHandle(part);
        const names = [];
        for await (const name of dir.keys())
            names.push(name);
        return names;
    }
    catch {
        return [];
    }
}
async function deleteFile(projectId, file) {
    try {
        let dir = await navigator.storage.getDirectory();
        const path = opfsPath(projectId, file);
        for (const part of path.slice(0, -1))
            dir = await dir.getDirectoryHandle(part);
        await dir.removeEntry(path[path.length - 1]);
    }
    catch {
        // Already gone.
    }
}
/** Ask the browser not to clear this site's storage under pressure. It may say no; the work still saves. */
async function askToKeepStorage() {
    try {
        await navigator.storage?.persist?.();
    }
    catch {
        // Nothing to do.
    }
}
