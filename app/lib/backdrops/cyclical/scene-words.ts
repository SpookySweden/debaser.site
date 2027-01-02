import type { ScenePart } from './scene-live';

/**
 * A saved scene's road between the page and the sky (SPEC-starfield-3 push 7), as one-press action words (`fireBackdropAction`,
 * read back in `dive.ts`) and one answer (`Engine.scene`). Words only: the page needs none of the sky's code.
 */

/** Asks the sky for what it holds, to save: it answers with the next step (`Engine.scene`). */
export const SCENE_SAVE = 'scene-save';
export const SCENE_LOAD = 'scene-load|';
const LOAD = SCENE_LOAD;

/** Puts a saved scene's galaxy on the sky. */
export const sceneAction = (part: ScenePart): string => LOAD + JSON.stringify(part);

/** A `sceneAction` word read back: its parts, unchecked (`scene-live.ts` checks them); null for any other action. */
export function readSceneAction(action: string): { galaxy: unknown; bodies: unknown; sky: unknown } | null {
  if (!action.startsWith(LOAD)) return null;
  try {
    const raw: unknown = JSON.parse(action.slice(LOAD.length));
    return typeof raw === 'object' && raw !== null && 'galaxy' in raw && 'bodies' in raw && 'sky' in raw ? raw : null;
  } catch {
    return null;
  }
}
