/**
 * ANIMATE's full screen: the sheet and the timeline over everything, and back. In its own small file, so the key in the site window's
 * corner (`AnimateFullKey.tsx`) can press it without loading the studio.
 */
import { updateSettings, useStudio } from './store';

/** The layers, if they were out on the way in to full screen. */
let layersBeforeFull = false;
/** A mark is under the pen, and full screen was asked for meanwhile. */
let penDown = false;
let owed = false;

/**
 * Full screen is the sheet and the timeline and nothing else, so the layers fold away on the way in, and come back on the way out.
 * Asked for mid-stroke, it waits for the pen to lift: the sheet moving out from under the nib would put a jump in the line.
 */
export function toggleFull(): void {
  if (penDown) {
    owed = !owed;
    return;
  }
  const { full, showLayers } = useStudio.getState().settings;
  if (full) {
    updateSettings({ full: false, showLayers: showLayers || layersBeforeFull });
    layersBeforeFull = false;
  } else {
    layersBeforeFull = showLayers;
    updateSettings({ full: true, showLayers: false });
  }
}

/** Told by the engine: a mark or a tool's drag is under way, or has landed. */
export function fullPenDown(on: boolean): void {
  penDown = on;
  if (on || !owed) return;
  owed = false;
  toggleFull();
}

/** The sheet has gone (another page): nothing is under the pen, and nothing is owed. */
export function forgetFullPen(): void {
  penDown = false;
  owed = false;
}
