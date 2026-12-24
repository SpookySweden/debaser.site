"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FILE_EXTENSION = void 0;
exports.safeFileName = safeFileName;
exports.assetIdsOf = assetIdsOf;
exports.buildProjectFile = buildProjectFile;
exports.saveBlobAs = saveBlobAs;
exports.readProjectFile = readProjectFile;
/**
 * The project file: a ZIP holding `project.json`, a PNG per plane and any imported pictures and sounds. Work can leave the browser, be
 * backed up, and come back. The site never sees it.
 */
const project_1 = require("./project");
const planes_1 = require("./planes");
const storage_1 = require("./storage");
const zip_1 = require("./zip");
const bridge_1 = require("../shell/bridge");
exports.FILE_EXTENSION = '.animate.zip';
/** A file name: the project's own, without anything a file system refuses. */
function safeFileName(name) {
    const cleaned = name.replace(/[\\/:*?"<>|]+/g, ' ').trim();
    return cleaned === '' ? 'UNTITLED' : cleaned.slice(0, 80);
}
/** Every asset a project points at. */
function assetIdsOf(project) {
    const ids = new Set();
    if (project.audio !== null)
        ids.add(project.audio.assetId);
    for (const drawing of Object.values(project.drawings)) {
        for (const plane of ['line', 'colour']) {
            for (const op of drawing.planes[plane])
                if (op.kind === 'image')
                    ids.add(op.assetId);
        }
    }
    return [...ids];
}
/** The project as one file. The drawings no cel uses are left behind. `pictureFor` gives a plane's newest picture. */
async function buildProjectFile(project, pictureFor) {
    const unused = new Set((0, project_1.unusedDrawings)(project));
    const drawings = Object.fromEntries(Object.entries(project.drawings).filter(([id]) => !unused.has(id)));
    const kept = { ...project, drawings };
    const entries = [{ name: 'project.json', bytes: new TextEncoder().encode(JSON.stringify(kept)) }];
    for (const drawing of Object.values(drawings)) {
        for (const plane of ['line', 'colour']) {
            if (drawing.planes[plane].length === 0)
                continue;
            const key = (0, planes_1.planeKey)(drawing.id, plane);
            const blob = await pictureFor(key);
            if (blob !== null)
                entries.push({ name: `planes/${(0, planes_1.planeFile)(key)}`, bytes: new Uint8Array(await blob.arrayBuffer()) });
        }
    }
    for (const assetId of assetIdsOf(kept)) {
        const blob = await (0, storage_1.readFile)(project.id, `assets/${assetId}`);
        if (blob !== null)
            entries.push({ name: `assets/${assetId}`, bytes: new Uint8Array(await blob.arrayBuffer()) });
    }
    return new Blob((0, zip_1.zipParts)(entries), { type: 'application/zip' });
}
/** Save with the browser's own file dialog where it has one, otherwise as a download. False when the person cancelled. */
async function saveBlobAs(blob, name, description, extensions) {
    const picker = window.showSaveFilePicker;
    if (picker !== undefined) {
        try {
            const handle = await picker.call(window, { suggestedName: name, types: [{ description, accept: { [blob.type || 'application/octet-stream']: extensions } }] });
            const writable = await handle.createWritable();
            await writable.write(blob);
            await writable.close();
            return true;
        }
        catch (error) {
            if (error.name === 'AbortError')
                return false;
            // Anything else (a blocked dialog): fall through to a download.
        }
    }
    // In the app: its own answer, so FILE SAVED is said only when the phone has the file.
    const inApp = (0, bridge_1.saveInAppAnswer)(blob, name);
    if (inApp !== null)
        return inApp;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
}
/** A project file read and its pictures stored under a new project id, so it can't overwrite anything already here. */
async function readProjectFile(file, newProjectId) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let entries;
    try {
        entries = (0, zip_1.zipList)(bytes);
    }
    catch {
        return null;
    }
    const head = entries.find((entry) => entry.name === 'project.json');
    if (head === undefined)
        return null;
    let parsed;
    try {
        parsed = JSON.parse(new TextDecoder().decode(await (0, zip_1.zipExtract)(bytes, head)));
    }
    catch {
        return null;
    }
    const project = (0, project_1.readProject)(parsed);
    if (project === null)
        return null;
    for (const entry of entries) {
        if (entry.name === 'project.json' || entry.name.includes('..'))
            continue;
        const content = await (0, zip_1.zipExtract)(bytes, entry);
        if (entry.name.startsWith('planes/')) {
            await (0, storage_1.writeFile)(newProjectId, entry.name.slice('planes/'.length), new Blob([content], { type: 'image/png' }));
        }
        else if (entry.name.startsWith('assets/')) {
            await (0, storage_1.writeFile)(newProjectId, entry.name, new Blob([content]));
        }
    }
    return { ...project, id: newProjectId };
}
