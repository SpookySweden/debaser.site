"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.artOnDisk = artOnDisk;
exports.artNotDrawn = artNotDrawn;
/**
 * Which of the watched art files were on disk when the site was built (`ART_ON_DISK`, written by next.config.ts).
 *
 * A slot whose drawing does not exist yet shows its text stand-in without asking for the file, so a guest's page makes
 * no request that can only come back "not found" (review fixes, 2026-11-17). The day the drawing is dropped into
 * `assets/`, the next build lists it and the slot shows it. Only the paths next.config.ts watches are ever listed.
 */
const ON_DISK = (process.env.ART_ON_DISK ?? '').split(',').filter((path) => path.length > 0);
function artOnDisk(path) {
    return ON_DISK.includes(path);
}
const NOT_ON_DISK = (process.env.ART_NOT_ON_DISK ?? '').split(',').filter((path) => path.length > 0);
/** A watched drawing the build looked for and did not find: asking for it could only come back "not found". */
function artNotDrawn(path) {
    return NOT_ON_DISK.includes(path);
}
