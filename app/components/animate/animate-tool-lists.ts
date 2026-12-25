/** The tools as words, for whatever shows them: the pop-up at the pen, and the column beside a pixel sheet. One list, so they can't disagree. */
import { toolKeyWords } from '../../lib/animate/actions';
import { getEngine } from '../../lib/animate/engine';
import type { ToolId } from '../../lib/animate/store';
import type { TileItem } from './AnimateTiles';

const picker = (inHand: ToolId) => (id: ToolId, label: string, what: string, why: string): TileItem => ({ label, on: inHand === id, run: () => getEngine().setTool(id), keys: toolKeyWords(id), words: { what, why } });

export function pixelToolItems(inHand: ToolId): TileItem[] {
  const pick = picker(inHand);
  return [
    pick('pxpencil', 'PENCIL', 'Takes up the pixel pencil: whole pixels, hard-edged, in the colour in hand.', 'Size 1 to 16, square or round; PIXEL PERFECT keeps 1-pixel lines clean.'),
    pick('pxeraser', 'ERASER', 'Takes up the pixel eraser: whole pixels back to clear.', 'The same sizes and shapes as the pencil.'),
    pick('pxshade', 'SHADE', 'Takes up shade: each stroke moves the pixels it passes one swatch on along the colour strip; hold Shift for one back (SHIFT + E).', 'Only colours in the strip change, once a stroke; order the strip dark to light for shading.'),
    pick('bucket', 'BUCKET', 'Takes up the pixel bucket: one press fills pixels of the colour you press.', 'TOUCHING fills the joined ones, EVERY fills them all.'),
    pick('pick', 'PICK', 'Takes up the eyedropper: press a pixel to take its colour.', 'Holding Alt does the same with any tool.'),
    pick('pxline', 'LINE', 'Takes up the line: drag from one end to the other.', 'Hold Shift to keep it flat, upright or at 45 degrees.'),
    pick('pxbox', 'BOX', 'Takes up the box: drag from corner to corner.', 'Hold Shift for a square; FILLED or OUTLINE is in the pop-up at the pen.'),
    pick('pxoval', 'OVAL', 'Takes up the oval: drag across the box it fits in.', 'Hold Shift for a circle; FILLED or OUTLINE is in the pop-up at the pen.'),
    pick('pxselect', 'SELECT', 'Takes up the box select: drag a box of whole pixels (M).', 'Drag inside it to move it; SHIFT adds to it.'),
    pick('pxlasso', 'LASSO', 'Takes up the lasso: draw round the pixels to select (Q).', 'Drag inside it to move it; SHIFT adds to it.'),
    pick('pxwand', 'WAND', 'Takes up the magic wand: press a colour to select it (W).', 'TOUCHING or EVERY and TOLERANCE are in the pop-up at the pen, as for the bucket.'),
    pick('hand', 'HAND', 'Takes up the hand, for dragging the sheet around the window.', 'The drawing is not moved on the sheet.'),
  ];
}

export function drawingToolItems(inHand: ToolId): TileItem[] {
  const pick = picker(inHand);
  return [
    pick('ink', 'INK', 'Takes up the ink brush, a smooth line that thins and thickens with the pen.', 'For clean lines.'),
    pick('pencil', 'PENCIL', 'Takes up the pencil, a grainy line.', 'For rough drawing and sketching.'),
    pick('flat', 'FLAT', 'Takes up the flat colour brush, which paints a wide, even stroke.', 'On a figure layer it paints on the colour plane, apart from the lines.'),
    pick('eraser', 'ERASER', 'Takes up the eraser, which rubs out what you draw over.', 'For taking out part of a drawing.'),
    pick('fill', 'BUCKET', 'Takes up the bucket: one press colours the area you press.', 'For filling a shape you have drawn round.'),
    pick('fillbrush', 'FILL BRUSH', 'Takes up the fill brush: every area your stroke crosses is coloured.', 'For filling many small areas in one go.'),
    pick('filleraser', 'FILL ERASER', 'Takes up the fill eraser: every area your stroke crosses loses its colour.', 'For emptying many areas in one go.'),
    pick('pick', 'PICK COLOUR', 'Takes up the colour picker: press the drawing to take its colour.', 'For matching a colour already used.'),
    pick('lasso', 'LASSO', 'Takes up the lasso: draw round part of a drawing to select it.', 'What is selected can be moved, sized or turned.'),
    pick('rect', 'BOX', 'Takes up the box select: drag a box round part of a drawing to select it.', 'What is selected can be moved, sized or turned.'),
    pick('shift', 'TRACE', 'Takes up Shift and Trace: move a neighbouring drawing on screen to draw over it.', 'That drawing itself is not changed.'),
    pick('hand', 'HAND', 'Takes up the hand, for dragging the sheet around the window.', 'The drawing is not moved on the sheet.'),
  ];
}
