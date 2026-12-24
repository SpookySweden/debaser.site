"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WATCH_DATA_SOURCE = void 0;
exports.getWatchRepository = getWatchRepository;
exports.registerBrowserRoom = registerBrowserRoom;
exports.repositoryFor = repositoryFor;
const client_1 = require("../supabase/client");
const mock_watch_repository_1 = require("./mock-watch-repository");
const supabase_watch_repository_1 = require("./supabase-watch-repository");
exports.WATCH_DATA_SOURCE = process.env.NEXT_PUBLIC_WATCH_DATA_SOURCE === 'supabase' && client_1.isSupabaseConfigured ? 'supabase' : 'mock';
let repository = null;
function getWatchRepository() {
    if (repository === null) {
        repository = exports.WATCH_DATA_SOURCE === 'supabase' ? (0, supabase_watch_repository_1.getSupabaseWatchRepository)() : (0, mock_watch_repository_1.getMockWatchRepository)();
    }
    return repository;
}
/** Rooms kept in this browser only: a signed-out visitor's own room (SPEC-rooms-queues.md), by its id. */
const browserRooms = new Map();
/** A visitor's room says where it lives, so every window that reads or writes it asks this browser and nothing else. */
function registerBrowserRoom(roomId, store) {
    browserRooms.set(roomId, store);
}
/** The store that holds this room: the browser's for a visitor's own room, the site's for every other. */
function repositoryFor(roomId) {
    return browserRooms.get(roomId) ?? getWatchRepository();
}
