"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCanvasRepository = getCanvasRepository;
exports.participantsOf = participantsOf;
const mock_canvas_repository_1 = require("./mock-canvas-repository");
const repository_1 = require("./repository");
const supabase_canvas_repository_1 = require("./supabase-canvas-repository");
let repository = null;
function getCanvasRepository() {
    if (repository === null)
        repository = repository_1.WATCH_DATA_SOURCE === 'supabase' ? (0, supabase_canvas_repository_1.getSupabaseCanvasRepository)() : (0, mock_canvas_repository_1.getMockCanvasRepository)();
    return repository;
}
/** Everybody a piece's snapshots name, once each, crowned if any snapshot saw them crowned; the host first. */
function participantsOf(hostId, snapshots) {
    const byId = new Map();
    for (const snapshot of snapshots) {
        for (const person of snapshot.participants) {
            const known = byId.get(person.id);
            byId.set(person.id, known === undefined ? { ...person } : { ...known, crowned: known.crowned || person.crowned });
        }
    }
    const people = [...byId.values()];
    return [...people.filter((person) => person.id === hostId), ...people.filter((person) => person.id !== hostId)];
}
