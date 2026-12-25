"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasDeep = exports.DOOR = exports.GROWN = exports.DEEP_BYTES = void 0;
exports.deepFiles = deepFiles;
/** What one of its pieces takes (PIECE.md, 4). */
exports.DEEP_BYTES = 160 * 160 * 12 + 200;
exports.GROWN = { deep: false };
/** What the grown land calls of the ladder, there once its files are (`deepFiles`): a piece grown; and the ladder's land laid over what `groundAt` has read. */
exports.DOOR = { steps: null, at: null };
const files = { on: null };
/** The ladder's files, fetched once. Null: nothing to wait for (off, or they are here). */
function deepFiles() {
    if (!exports.GROWN.deep || exports.DOOR.steps !== null)
        return null;
    files.on ?? (files.on = Promise.resolve().then(() => __importStar(require('./deep-at'))).then((its) => its.openDoor()));
    return files.on;
}
/** The kinds of world the ladder is made for: all that have grown land (`pieces.ts` isGrown). */
const KINDS = new Set(['temperate', 'ocean', 'desert', 'ice']);
const hasDeep = (w) => exports.GROWN.deep && KINDS.has(w.kind);
exports.hasDeep = hasDeep;
