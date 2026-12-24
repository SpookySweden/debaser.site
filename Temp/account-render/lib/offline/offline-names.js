"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OFFLINE_FACE = exports.OFFLINE_WHOSE = exports.OFFLINE_PAGE = exports.OFFLINE_STORE = void 0;
/** What the OFFLINE page is kept under, by name (SPEC-listen-offline.md pushes 4 and 5): its store, its address, whose keep it shows, its lettering. */
exports.OFFLINE_STORE = 'debaser-offline-v1';
exports.OFFLINE_PAGE = '/offline';
/** The account whose keep the page shows; not there: nobody is signed in. */
exports.OFFLINE_WHOSE = '/offline/whose';
exports.OFFLINE_FACE = '/offline/face';
