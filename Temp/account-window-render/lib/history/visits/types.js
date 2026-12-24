"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MOST_LINES = exports.CHUNK = exports.HistoryPaused = exports.SOURCE_WORDS = void 0;
/** One name per source, in the words the log shows. */
exports.SOURCE_WORDS = {
    site: 'DEBASER',
    youtube: 'YOUTUBE',
    'youtube-music': 'YOUTUBE MUSIC',
    browser: 'BROWSER PAGE',
};
/** History is paused: nothing more is taken. */
class HistoryPaused extends Error {
}
exports.HistoryPaused = HistoryPaused;
/** Lines sent in one request: the database takes at most 1000. */
exports.CHUNK = 500;
/** The most lines read for the log at once. */
exports.MOST_LINES = 5000;
