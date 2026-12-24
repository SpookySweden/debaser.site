"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BLEND_LABELS = void 0;
exports.selectRow = selectRow;
exports.newRow = newRow;
exports.deleteRow = deleteRow;
exports.applyTag = applyTag;
exports.setRow = setRow;
exports.tweakRow = tweakRow;
exports.toggleRow = toggleRow;
exports.dropRow = dropRow;
exports.rowTag = rowTag;
/**
 * What the layer list's keys do: the pure edits in `project.ts`, made undoable, with the studio's own idea of "the active row" kept right.
 */
const actions_1 = require("./actions");
const brushes_1 = require("./brushes");
const engine_1 = require("./engine");
const project_1 = require("./project");
const store_1 = require("./store");
const tags_1 = require("./tags");
exports.BLEND_LABELS = {
    normal: 'NORMAL',
    multiply: 'MULTIPLY',
    screen: 'SCREEN',
    overlay: 'OVERLAY',
    add: 'ADD',
};
function selectRow(id) {
    const state = store_1.useStudio.getState();
    const node = (0, project_1.findNode)(state.project, id);
    if (node === null)
        return;
    // A row that isn't a Figure has only its one plane; a Figure keeps whichever the tool wants.
    const brush = (0, engine_1.getEngine)().brushForTool(state.tool);
    const plane = node.kind === 'layer' && (0, tags_1.isFigure)(state.project, node) && brush !== null && brushes_1.BRUSH_SHAPES[brush].colourPlane ? 'colour' : 'line';
    store_1.useStudio.setState({ layerId: id, plane });
    (0, engine_1.getEngine)().invalidate();
}
/** A new row just above the active one (inside it, if it's a folder). */
function newRow(kind, tagId = null) {
    const engine = (0, engine_1.getEngine)();
    const { layerId } = store_1.useStudio.getState();
    let id = '';
    engine.edit(kind === 'folder' ? 'NEW FOLDER' : 'NEW LAYER', (project) => {
        const added = (0, project_1.addNode)(project, kind, layerId);
        id = added.id;
        if (tagId === null)
            return added.project;
        const tag = project.tags.find((t) => t.id === tagId);
        if (tag === undefined)
            return added.project;
        const { blend, opacity } = tag.behaviours.layerDefaults;
        return (0, project_1.updateNode)(added.project, id, { tagId, name: `${tag.name} ${added.project.nodes.length}`, blend, opacity, locked: tag.behaviours.startLocked });
    });
    if (id !== '')
        selectRow(id);
}
function deleteRow(id) {
    const engine = (0, engine_1.getEngine)();
    const before = engine.project;
    engine.edit('DELETE LAYER', (project) => (0, project_1.deleteNode)(project, id));
    const after = engine.project;
    if (after === before) {
        engine.notify('THE LAST LAYER STAYS');
        return;
    }
    if ((0, project_1.findNode)(after, store_1.useStudio.getState().layerId) === null) {
        const rows = (0, project_1.visibleRows)(after);
        store_1.useStudio.setState({ layerId: rows.find((n) => n.kind === 'layer')?.id ?? (0, project_1.firstLayer)(after)?.id ?? '' });
    }
}
/**
 * A tag put on a row, or taken off. A layer takes what the tag starts a layer with, so a Shade multiplies from the moment it's a Shade.
 * A folder only passes the tag down.
 */
function applyTag(id, tagId) {
    const engine = (0, engine_1.getEngine)();
    engine.edit('TAG', (project) => {
        const node = (0, project_1.findNode)(project, id);
        if (node === null)
            return project;
        const tag = tagId === null ? undefined : project.tags.find((t) => t.id === tagId);
        if (tag === undefined || node.kind === 'folder')
            return (0, project_1.updateNode)(project, id, { tagId });
        const { blend, opacity } = tag.behaviours.layerDefaults;
        return (0, project_1.updateNode)(project, id, { tagId, blend, opacity, locked: node.locked || tag.behaviours.startLocked });
    });
    selectRow(id);
}
function setRow(id, change, label = 'LAYER') {
    (0, engine_1.getEngine)().edit(label, (project) => (0, project_1.updateNode)(project, id, change));
}
/** A slider's stream of values is not an undo step each. */
function tweakRow(id, change) {
    (0, engine_1.getEngine)().tweak((project) => (0, project_1.updateNode)(project, id, change));
}
function toggleRow(id, field) {
    const node = (0, project_1.findNode)(store_1.useStudio.getState().project, id);
    if (node !== null)
        setRow(id, { [field]: !node[field] }, field.toUpperCase());
}
/**
 * A dropped row. `before` is the row it lands above (null: the bottom of the list); `into` is the folder it goes inside (null: the top
 * level), which also says where it lands among that folder's rows.
 */
function dropRow(id, before, into) {
    const engine = (0, engine_1.getEngine)();
    const { project } = store_1.useStudio.getState();
    if (into !== null && (0, project_1.isInside)(project, into, id)) {
        engine.notify('A FOLDER CANNOT GO INSIDE ITSELF', true);
        return;
    }
    engine.edit('MOVE LAYER', (p) => (0, project_1.moveNode)(p, id, before, into));
}
function stepActive(direction) {
    const { project, layerId } = store_1.useStudio.getState();
    const rows = (0, project_1.visibleRows)(project);
    const at = rows.findIndex((n) => n.id === layerId);
    const next = rows[at + direction];
    if (next !== undefined)
        selectRow(next.id);
}
function activeRow(run) {
    const { layerId } = store_1.useStudio.getState();
    if (layerId !== '')
        run(layerId);
}
/** The tag a row shows, and whether it's only passed down from a folder. */
function rowTag(id) {
    const { project } = store_1.useStudio.getState();
    const node = (0, project_1.findNode)(project, id);
    if (node === null)
        return null;
    const tag = (0, tags_1.tagOf)(project, node);
    return tag === null ? null : { name: tag.name, colour: tag.colour, mark: tag.mark, inherited: node.tagId === null };
}
/** Ctrl + 1 to 9: a new layer with that tag. Bound by place in the list, so it follows whatever the person has made. */
function newTaggedLayer(index) {
    const tag = store_1.useStudio.getState().project.tags[index];
    if (tag === undefined) {
        (0, engine_1.getEngine)().notify(`NO TAG ${index + 1} YET`);
        return;
    }
    newRow('layer', tag.id);
    store_1.useStudio.setState({ notice: { text: `NEW ${tag.name} LAYER`, fault: false } });
}
(0, actions_1.addActions)(Array.from({ length: 9 }, (_, i) => ({
    id: `tag.layer.${i + 1}`,
    label: `NEW LAYER WITH TAG ${i + 1}`,
    group: 'TAGS',
    key: `ctrl+${i + 1}`,
    run: () => newTaggedLayer(i),
})));
(0, actions_1.addActions)([
    { id: 'tag.panel', label: 'TAGS', group: 'TAGS', key: 'shift+t', run: () => store_1.useStudio.setState({ panel: store_1.useStudio.getState().panel === 'tags' ? 'none' : 'tags' }) },
    { id: 'layer.new', label: 'NEW LAYER', group: 'LAYERS', key: 'shift+n', run: () => newRow('layer') },
    { id: 'layer.folder', label: 'NEW FOLDER', group: 'LAYERS', key: 'shift+g', run: () => newRow('folder') },
    { id: 'layer.up', label: 'LAYER ABOVE', group: 'LAYERS', key: 'arrowup', run: () => stepActive(-1) },
    { id: 'layer.down', label: 'LAYER BELOW', group: 'LAYERS', key: 'arrowdown', run: () => stepActive(1) },
    { id: 'layer.moveup', label: 'MOVE LAYER UP', group: 'LAYERS', key: 'alt+arrowup', run: () => activeRow((id) => (0, engine_1.getEngine)().edit('MOVE LAYER', (p) => (0, project_1.nudgeNode)(p, id, -1))) },
    { id: 'layer.movedown', label: 'MOVE LAYER DOWN', group: 'LAYERS', key: 'alt+arrowdown', run: () => activeRow((id) => (0, engine_1.getEngine)().edit('MOVE LAYER', (p) => (0, project_1.nudgeNode)(p, id, 1))) },
    { id: 'layer.visible', label: 'HIDE / SHOW LAYER', group: 'LAYERS', key: 'v', run: () => activeRow((id) => toggleRow(id, 'visible')) },
    { id: 'layer.lock', label: 'LOCK LAYER', group: 'LAYERS', key: 'alt+l', run: () => activeRow((id) => toggleRow(id, 'locked')) },
    { id: 'layer.solo', label: 'SOLO LAYER', group: 'LAYERS', key: 'alt+s', run: () => activeRow((id) => toggleRow(id, 'solo')) },
    { id: 'layer.delete', label: 'DELETE LAYER', group: 'LAYERS', key: 'alt+delete', run: () => activeRow(deleteRow) },
    { id: 'layer.panel', label: 'SHOW / HIDE THE LAYER LIST', group: 'VIEW', key: 'l', run: () => (0, store_1.updateSettings)({ showLayers: !store_1.useStudio.getState().settings.showLayers }) },
    { id: 'settings.panel', label: 'SETTINGS', group: 'VIEW', key: 'ctrl+,', run: () => store_1.useStudio.setState({ panel: store_1.useStudio.getState().panel === 'settings' ? 'none' : 'settings' }) },
]);
