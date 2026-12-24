"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.importPicture = importPicture;
exports.installPictures = installPictures;
/**
 * Imported pictures, for the Reference tag: a picture to trace over, on a layer of its own that renders leave out. The file stays in this browser and
 * in project files.
 */
const actions_1 = require("./actions");
const engine_1 = require("./engine");
const history_1 = require("./history");
const layers_1 = require("./layers");
const planes_1 = require("./planes");
const project_1 = require("./project");
const sound_1 = require("./sound");
const storage_1 = require("./storage");
const store_1 = require("./store");
const bitmaps = new Map();
async function loadAssets(project) {
    const images = Object.values(project.drawings).flatMap((drawing) => [...drawing.planes.line, ...drawing.planes.colour]).filter((op) => op.kind === 'image');
    for (const op of images) {
        if (bitmaps.has(op.assetId))
            continue;
        const blob = await (0, storage_1.readFile)(project.id, `assets/${op.assetId}`);
        if (blob !== null)
            bitmaps.set(op.assetId, await createImageBitmap(blob));
    }
}
/** A picture becomes a new Reference layer, held for the rest of the shot from this frame, fitted to the sheet. */
async function importPicture(file) {
    const engine = (0, engine_1.getEngine)();
    let bitmap;
    try {
        bitmap = await createImageBitmap(file);
    }
    catch {
        engine.notify('THIS BROWSER CANNOT READ THAT PICTURE', true);
        return;
    }
    const swap = engine.swapCount;
    const projectId = engine.project.id;
    const assetId = (0, sound_1.newAssetId)();
    await (0, storage_1.writeFile)(projectId, `assets/${assetId}`, file);
    bitmaps.set(assetId, bitmap);
    // Only now is the project read: a stroke made while the file was being stored has to stay.
    if (engine.swapCount !== swap)
        return;
    if (engine.isBusy()) {
        engine.notify('ONE MOMENT', true);
        return;
    }
    const state = store_1.useStudio.getState();
    const before = state.project;
    const { frame } = state;
    const reference = before.tags.find((tag) => tag.id === 'reference');
    const added = (0, project_1.addNode)(before, 'layer', state.layerId, `PICTURE ${before.nodes.length + 1}`);
    const tagged = (0, project_1.updateNode)(added.project, added.id, { tagId: reference?.id ?? null, locked: reference?.behaviours.startLocked ?? false });
    const made = (0, project_1.addDrawing)(tagged, added.id, frame, Math.max(1, tagged.frames - frame));
    const fit = Math.min(before.width / bitmap.width, before.height / bitmap.height);
    const width = bitmap.width * fit;
    const height = bitmap.height * fit;
    const op = { kind: 'image', id: `i_${assetId}`, plane: 'line', assetId, x: (before.width - width) / 2, y: (before.height - height) / 2, width, height };
    const key = (0, planes_1.planeKey)(made.cel.drawingId, 'line');
    const canvas = engine.planes.openNow(key);
    if (canvas === null)
        return;
    const rect = { x: 0, y: 0, w: canvas.width, h: canvas.height };
    const copy = (0, history_1.copyRect)(canvas, rect);
    canvas.getContext('2d')?.drawImage(bitmap, op.x, op.y, op.width, op.height);
    engine.planes.markDirty(key);
    engine.pushStep('IMPORT PICTURE', before, (0, project_1.addOp)(made.project, made.cel.drawingId, 'line', op), [{ key, rect, before: copy, after: (0, history_1.copyRect)(canvas, rect) }]);
    (0, layers_1.selectRow)(added.id);
    engine.notify('PICTURE ADDED ON A REFERENCE LAYER');
}
let installed = false;
/** Tell the engine about pictures: called once when the studio opens. */
function installPictures() {
    if (installed)
        return;
    installed = true;
    const engine = (0, engine_1.getEngine)();
    engine.opPainters.image = (ctx, op) => {
        if (op.kind !== 'image')
            return;
        const bitmap = bitmaps.get(op.assetId);
        if (bitmap !== undefined)
            ctx.drawImage(bitmap, op.x, op.y, op.width, op.height);
    };
    engine.onProjectSwap.push(() => {
        void loadAssets(store_1.useStudio.getState().project);
    });
    void loadAssets(store_1.useStudio.getState().project);
}
(0, actions_1.addActions)([{ id: 'picture.import', label: 'IMPORT A PICTURE', group: 'FILE', key: 'ctrl+i', run: () => document.getElementById('animate-import-picture')?.click() }]);
