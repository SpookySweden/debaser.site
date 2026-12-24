"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerWorkers = registerWorkers;
exports.startWorker = startWorker;
const starters = {};
function registerWorkers(list) {
    Object.assign(starters, list);
}
/** A new worker, or null where there is no way to make one. */
function startWorker(name) {
    if (typeof Worker === 'undefined')
        return null;
    try {
        return starters[name]?.() ?? null;
    }
    catch {
        return null;
    }
}
