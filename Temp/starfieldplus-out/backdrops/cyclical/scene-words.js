"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sceneAction = exports.SCENE_SAVE = void 0;
exports.readSceneAction = readSceneAction;
/**
 * A saved scene's road between the page and the sky (SPEC-starfield-3 push 7), as one-press action words (`fireBackdropAction`,
 * read back in `dive.ts`) and one answer (`Engine.scene`). Words only: the page needs none of the sky's code.
 */
/** Asks the sky for what it holds, to save: it answers with the next step (`Engine.scene`). */
exports.SCENE_SAVE = 'scene-save';
const LOAD = 'scene-load|';
/** Puts a saved scene's galaxy on the sky. */
const sceneAction = (part) => LOAD + JSON.stringify(part);
exports.sceneAction = sceneAction;
/** A `sceneAction` word read back: its parts, unchecked (`scene-live.ts` checks them); null for any other action. */
function readSceneAction(action) {
    if (!action.startsWith(LOAD))
        return null;
    try {
        const raw = JSON.parse(action.slice(LOAD.length));
        return typeof raw === 'object' && raw !== null && 'galaxy' in raw && 'bodies' in raw && 'sky' in raw ? raw : null;
    }
    catch {
        return null;
    }
}
