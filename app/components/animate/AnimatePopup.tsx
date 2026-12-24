'use client';

import { useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { pixelSizeBy, toggleFull, toggleMenu } from '../../lib/animate/actions';
import { DITHER_PATTERNS, MAX_PIXEL_BRUSH, MIN_PIXEL_BRUSH, type DitherPattern } from '../../lib/animate/pixel';
import { centreAxes, cycleSymmetry, moveAxis, toggleTiled } from '../../lib/animate/pixel-tools';
import { inkOn } from '../../lib/animate/colours';
import { getEngine } from '../../lib/animate/engine';
import { copyPixels, cutPixels, deletePixels, flipSideways, flipUpDown, pastePixels, selectAll, selectNone, swapColours, turnLeft, turnRight } from '../../lib/animate/pixel-select';
import { newRow } from '../../lib/animate/layers';
import { toggleSmarts } from '../../lib/animate/smart';
import { updateSettings, useStudio, type PixelToolSettings } from '../../lib/animate/store';
import { setOnion } from '../../lib/animate/timeline';
import { MAX_BRUSH_SIZE, MIN_BRUSH_SIZE } from '../../lib/animate/brushes';
import { Stepper, TileGrid, useTileColumns, type TileItem } from './AnimateTiles';
import { explain } from '../../lib/ui/explain';

const close = () => useStudio.setState({ popup: null });

function press(item: TileItem): void {
  updateSettings({ hintSeen: true });
  close();
  item.run();
}

function Colours() {
  const colour = useStudio((state) => state.colour);
  const palette = useStudio((state) => state.project.palette);
  return (
    <div role="group" aria-label="Colours" className="grid grid-cols-8 gap-1">
      {palette.map((swatch, at) => (
        <button
          key={`${swatch.colour} ${at}`}
          type="button"
          aria-label={swatch.name}
          aria-pressed={colour === swatch.colour}
          title={swatch.name}
          {...explain(`Takes up the colour ${swatch.name.toLowerCase()} and closes the pop-up.`, 'For changing colour without leaving the sheet.')}
          className="flex h-9 w-9 cursor-pointer items-center justify-center border-line border-ink text-key"
          style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }}
          onClick={() => {
            useStudio.setState({ colour: swatch.colour });
            close();
          }}
        >
          {colour === swatch.colour ? 'x' : ''}
        </button>
      ))}
    </div>
  );
}

const STEP = 0.1;
const LEAST_OPACITY = 0.05;
const nearest = (value: number) => Math.round(value * 100) / 100;

/** The brush in hand: its size, how solid it is and how steady. Only for a tool that has a brush. */
function BrushSteps() {
  const tool = useStudio((state) => state.tool);
  const brushes = useStudio((state) => state.brushes);
  const engine = getEngine();
  const brush = engine.brushForTool(tool);
  if (brush === null) return null;
  const { size, opacity, stabiliser } = brushes[brush];
  return (
    <div className="flex flex-col gap-1">
      <Stepper
        label="SIZE"
        value={String(Math.round(size))}
        canLess={size > MIN_BRUSH_SIZE}
        canMore={size < MAX_BRUSH_SIZE}
        less={() => engine.setBrushSize(brush, Math.max(MIN_BRUSH_SIZE, Math.min(size - 1, size / 1.25)))}
        more={() => engine.setBrushSize(brush, Math.min(MAX_BRUSH_SIZE, Math.max(size + 1, size * 1.25)))}
        lessWords={{ what: 'Makes the brush a step smaller.', why: 'The pop-up stays open, so you can press it again.' }}
        moreWords={{ what: 'Makes the brush a step bigger.', why: 'The pop-up stays open, so you can press it again.' }}
      />
      <Stepper
        label="OPACITY"
        value={`${Math.round(opacity * 100)}%`}
        canLess={opacity > LEAST_OPACITY}
        canMore={opacity < 1}
        less={() => engine.setBrushValue(brush, { opacity: opacity <= STEP ? LEAST_OPACITY : nearest(Math.max(STEP, opacity - STEP)) })}
        more={() => engine.setBrushValue(brush, { opacity: opacity < STEP ? STEP : nearest(Math.min(1, opacity + STEP)) })}
        lessWords={{ what: 'Makes the brush more see-through by one step.', why: 'For building colour up in thin layers.' }}
        moreWords={{ what: 'Makes the brush more solid by one step.', why: 'At full it covers what is under it.' }}
      />
      <Stepper
        label="STEADY"
        value={`${Math.round(stabiliser * 100)}%`}
        canLess={stabiliser > 0}
        canMore={stabiliser < 1}
        less={() => engine.setBrushValue(brush, { stabiliser: nearest(Math.max(0, stabiliser - STEP)) })}
        more={() => engine.setBrushValue(brush, { stabiliser: nearest(Math.min(1, stabiliser + STEP)) })}
        lessWords={{ what: 'Lowers the steadying of your line by one step.', why: 'The line follows your hand more closely.' }}
        moreWords={{ what: 'Raises the steadying of your line by one step.', why: 'It smooths out a shaky hand.' }}
      />
    </div>
  );
}

const TILE_GRIDS = [0, 8, 16, 32];

const DITHER_WORD: Record<DitherPattern, string> = { checker: 'CHECKER', '25': '25%', '50': '50%', '75': '75%', bayer: 'BAYER' };
const SYMMETRY_WORD = { x: 'X', y: 'Y', both: 'BOTH' } as const;
/** A doubled mirror-line position as pixels: 32 is 16, 31 is 15.5. */
const halfWord = (doubled: number) => (doubled % 2 === 0 ? String(doubled / 2) : (doubled / 2).toFixed(1));

/**
 * PIXEL MODE's settings for the tool in hand: the brush's size and shape, PIXEL PERFECT, FILLED or OUTLINE, the bucket's reach and
 * tolerance, and the tile grid. Pressing one changes it and leaves the pop-up open, so the change can be seen.
 */
function PixelSteps() {
  const tool = useStudio((state) => state.tool);
  const t = useStudio((state) => state.settings.pixelTools);
  const tileGrid = useStudio((state) => state.project.pixel?.tileGrid ?? 0);
  const hasSelection = useStudio((state) => state.hasSelection);
  const colour = useStudio((state) => state.colour);
  const colour2 = useStudio((state) => state.colour2);
  const symmetry = useStudio((state) => state.project.pixel?.symmetry ?? null);
  const tiled = useStudio((state) => state.project.pixel?.tiled === true);
  const axisX2 = useStudio((state) => state.project.pixel?.axisX2 ?? state.project.width);
  const axisY2 = useStudio((state) => state.project.pixel?.axisY2 ?? state.project.height);
  const width = useStudio((state) => state.project.width);
  const height = useStudio((state) => state.project.height);
  const columns = useTileColumns(4);
  const set = (change: Partial<PixelToolSettings>) => {
    updateSettings({ pixelTools: { ...t, ...change } });
    getEngine().paintUi();
  };
  const brushed = tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxline' || tool === 'pxshade';
  const dithers = tool === 'pxpencil' || tool === 'pxline' || tool === 'pxbox' || tool === 'pxoval' || tool === 'bucket';
  const items: TileItem[] = [];
  if (brushed) {
    items.push({ label: t.shape === 'square' ? 'SQUARE' : 'ROUND', run: () => set({ shape: t.shape === 'square' ? 'round' : 'square' }), words: { what: `The brush is ${t.shape}; press for ${t.shape === 'square' ? 'round' : 'square'}.`, why: 'A round brush drops the corners of a bigger dab.' } });
  }
  if (tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxshade') {
    items.push({ label: 'PIXEL PERFECT', on: t.perfect, run: () => set({ perfect: !t.perfect }), words: { what: t.perfect ? 'Turns pixel perfect off.' : 'Turns pixel perfect on: a 1-pixel line never doubles up where it turns.', why: 'For clean 1-pixel outlines; it only acts at size 1.' } });
  }
  if (tool === 'pxbox' || tool === 'pxoval') {
    items.push({ label: t.filled ? 'FILLED' : 'OUTLINE', run: () => set({ filled: !t.filled }), words: { what: t.filled ? 'Shapes are filled; press for outlines.' : 'Shapes are outlines; press for filled.', why: 'Hold Shift while dragging for a square or a circle.' } });
  }
  if (tool === 'bucket' || tool === 'pxwand') {
    items.push({ label: t.every ? 'EVERY' : 'TOUCHING', run: () => set({ every: !t.every }), words: { what: `${tool === 'pxwand' ? 'Selects' : 'Fills'} ${t.every ? 'every pixel of that colour on the layer; press for only those touching.' : 'the pixels of that colour touching the one pressed; press for every one.'}`, why: tool === 'pxwand' ? 'EVERY picks a colour all over in one press.' : 'EVERY recolours a colour all over in one press.' } });
  }
  if (dithers) {
    const next = DITHER_PATTERNS[(DITHER_PATTERNS.indexOf(t.dither) + 1) % DITHER_PATTERNS.length];
    items.push({
      label: t.dither === null ? 'SOLID' : `DITHER ${DITHER_WORD[t.dither]}`,
      on: t.dither !== null,
      run: () => set({ dither: next }),
      words: {
        what: t.dither === null ? `Lays the colour in hand (${colour}) alone; press for a dither of it and the second colour (${colour2}).` : `Lays ${colour} and ${colour2} in a ${DITHER_WORD[t.dither]} pattern; press for ${next === null ? 'solid' : DITHER_WORD[next]}.`,
        why: 'The pattern is fixed to the canvas, so strokes and fills that meet line up. 50% is an exact checkerboard.',
      },
    });
  }
  // The selection's keys: they act on what is selected, or on the whole layer when nothing is.
  const what = hasSelection ? 'the selected pixels' : 'the whole layer';
  if (tool === 'pxselect' || tool === 'pxlasso' || tool === 'pxwand' || hasSelection) {
    items.push(
      { label: 'FLIP SIDEWAYS', run: flipSideways, words: { what: `Flips ${what} left to right (SHIFT + H).`, why: 'Pixels stay whole: nothing is blurred or added.' } },
      { label: 'FLIP UPSIDE DOWN', run: flipUpDown, words: { what: `Flips ${what} top to bottom (SHIFT + V).`, why: 'Pixels stay whole: nothing is blurred or added.' } },
      { label: 'TURN RIGHT', run: turnRight, words: { what: `Turns ${what} a quarter turn clockwise (SHIFT + R).`, why: 'A quarter turn keeps every pixel whole.' } },
      { label: 'TURN LEFT', run: turnLeft, words: { what: `Turns ${what} a quarter turn anticlockwise (SHIFT + L).`, why: 'A quarter turn keeps every pixel whole.' } },
      { label: 'COPY', disabled: !hasSelection, run: () => void copyPixels(), words: { what: 'Copies the selected pixels (CTRL + C).', why: 'Greyed out until something is selected.' } },
      { label: 'CUT', disabled: !hasSelection, run: cutPixels, words: { what: 'Copies the selected pixels and clears them (CTRL + X).', why: 'Greyed out until something is selected.' } },
      { label: 'PASTE', run: pastePixels, words: { what: 'Puts the copied pixels back where they were copied from, selected, ready to drag (CTRL + V).', why: 'Drag them or nudge them with the arrows.' } },
      { label: 'DELETE', disabled: !hasSelection, run: deletePixels, words: { what: 'Clears the selected pixels (DELETE).', why: 'Greyed out until something is selected.' } },
      { label: 'ALL', run: selectAll, words: { what: 'Selects the whole canvas (CTRL + A).', why: 'For flipping or moving everything on the layer.' } },
      { label: 'NONE', disabled: !hasSelection, run: selectNone, words: { what: 'Lets go of the selection (CTRL + D).', why: 'Arrows nudge a selection by a pixel; SHIFT + arrows by 8.' } },
    );
  }
  items.push({ label: 'SWAP', run: swapColours, words: { what: `Swaps the colour in hand (${colour}) with the second colour (${colour2}) (X).`, why: 'For flicking between two colours while you draw.' } });
  items.push({
    label: symmetry === null ? 'SYMMETRY OFF' : `SYMMETRY ${SYMMETRY_WORD[symmetry]}`,
    on: symmetry !== null,
    run: cycleSymmetry,
    words: { what: 'Mirrors every mark: X left to right, Y top to bottom, BOTH four ways. Press for the next (SHIFT + S).', why: 'The dotted line is the mirror; move it below.' },
  });
  if (symmetry !== null) {
    items.push({ label: 'CENTRE', run: centreAxes, words: { what: 'Puts the mirror lines back in the middle of the canvas.', why: 'For a face or a body seen from the front.' } });
  }
  items.push({
    label: tiled ? 'TILED ON' : 'TILED OFF',
    on: tiled,
    run: toggleTiled,
    words: { what: tiled ? 'Shows the drawing once again.' : 'Shows the drawing 3 by 3, and a mark that runs off one edge comes back in on the other (SHIFT + X).', why: 'For tiles and patterns that repeat without a seam: draw on any copy.' },
  });
  const nextGrid = TILE_GRIDS[(TILE_GRIDS.indexOf(tileGrid) + 1) % TILE_GRIDS.length];
  items.push({
    label: tileGrid === 0 ? 'TILE GRID OFF' : `TILE GRID ${tileGrid}`,
    on: tileGrid > 0,
    run: () => getEngine().tweak((p) => (p.pixel === undefined ? p : { ...p, pixel: { ...p.pixel, tileGrid: nextGrid } })),
    words: { what: nextGrid === 0 ? 'Hides the tile grid.' : `Shows a grid every ${nextGrid} pixels.`, why: 'For drawing tiles and lining up to a slot\'s parts.' },
  });
  return (
    <div className="flex flex-col gap-1 border-t-line border-ink pt-2" data-animate-pixel-steps>
      {brushed && (
        <Stepper
          label="SIZE"
          value={String(t.size)}
          canLess={t.size > MIN_PIXEL_BRUSH}
          canMore={t.size < MAX_PIXEL_BRUSH}
          less={() => pixelSizeBy(-1)}
          more={() => pixelSizeBy(1)}
          lessWords={{ what: 'Makes the pixel brush one pixel smaller.', why: 'The pop-up stays open, so you can press it again.' }}
          moreWords={{ what: 'Makes the pixel brush one pixel bigger, up to 16.', why: 'The pop-up stays open, so you can press it again.' }}
        />
      )}
      {(tool === 'bucket' || tool === 'pxwand') && (
        <Stepper
          label="TOLERANCE"
          value={String(t.tolerance)}
          canLess={t.tolerance > 0}
          canMore={t.tolerance < 255}
          less={() => set({ tolerance: Math.max(0, t.tolerance - 8) })}
          more={() => set({ tolerance: Math.min(255, t.tolerance + 8) })}
          lessWords={{ what: 'The bucket takes only colours closer to the one pressed.', why: 'At 0 only that exact colour is filled.' }}
          moreWords={{ what: 'The bucket also takes colours a little further from the one pressed.', why: 'For filling over slightly different shades.' }}
        />
      )}
      {dithers && t.dither === 'bayer' && (
        <Stepper
          label="MIX"
          value={`${t.mix}/16`}
          canLess={t.mix > 1}
          canMore={t.mix < 15}
          less={() => set({ mix: Math.max(1, t.mix - 1) })}
          more={() => set({ mix: Math.min(15, t.mix + 1) })}
          lessWords={{ what: 'Less of the colour in hand in the Bayer dither, more of the second.', why: 'In sixteenths: 8/16 is half and half.' }}
          moreWords={{ what: 'More of the colour in hand in the Bayer dither, less of the second.', why: 'In sixteenths: 8/16 is half and half.' }}
        />
      )}
      {(symmetry === 'x' || symmetry === 'both') && (
        <Stepper
          label="MIRROR ACROSS"
          value={halfWord(axisX2)}
          canLess={axisX2 > 1}
          canMore={axisX2 < width * 2 - 1}
          less={() => moveAxis('x', -1)}
          more={() => moveAxis('x', 1)}
          lessWords={{ what: 'Moves the upright mirror line half a pixel left.', why: 'On a whole number it runs between two pixels; on a half, through the middle of one.' }}
          moreWords={{ what: 'Moves the upright mirror line half a pixel right.', why: 'On a whole number it runs between two pixels; on a half, through the middle of one.' }}
        />
      )}
      {(symmetry === 'y' || symmetry === 'both') && (
        <Stepper
          label="MIRROR DOWN"
          value={halfWord(axisY2)}
          canLess={axisY2 > 1}
          canMore={axisY2 < height * 2 - 1}
          less={() => moveAxis('y', -1)}
          more={() => moveAxis('y', 1)}
          lessWords={{ what: 'Moves the level mirror line half a pixel up.', why: 'On a whole number it runs between two pixels; on a half, through the middle of one.' }}
          moreWords={{ what: 'Moves the level mirror line half a pixel down.', why: 'On a whole number it runs between two pixels; on a half, through the middle of one.' }}
        />
      )}
      <TileGrid items={items} columns={columns} onPress={(item) => item.run()} />
    </div>
  );
}

/** The tool pop-up: at the pen, a block of big words, one press to pick, and it closes itself. Pressing anywhere else just closes it. */
export default function AnimatePopup() {
  const popup = useStudio((state) => state.popup);
  const uiScale = useStudio((state) => state.settings.uiScale);
  const leftHanded = useStudio((state) => state.settings.leftHanded);
  const full = useStudio((state) => state.settings.full);
  const tool = useStudio((state) => state.tool);
  const onionOn = useStudio((state) => state.project.onion.on);
  const smartOn = useStudio((state) => state.smartOn);
  const canUndo = useStudio((state) => state.canUndo);
  const canRedo = useStudio((state) => state.canRedo);
  const showLayers = useStudio((state) => state.settings.showLayers);
  const isPixel = useStudio((state) => state.project.pixel !== undefined);
  const columns = useTileColumns(4);
  const box = useRef<HTMLDivElement>(null);

  // Kept fully on the sheet, however near an edge the pen was; and scrolled inside itself if the sheet is smaller than it is.
  useLayoutEffect(() => {
    const el = box.current;
    if (el === null || popup === null) return;
    const place = () => {
      const parent = el.parentElement?.getBoundingClientRect();
      if (parent === undefined) return;
      const rect = el.getBoundingClientRect();
      const wantX = leftHanded ? popup.x - rect.width - 12 : popup.x + 12;
      const x = Math.max(4, Math.min(parent.width - rect.width - 4, wantX));
      const y = Math.max(4, Math.min(parent.height - rect.height - 4, popup.y - 12));
      el.style.transform = `translate(${x}px, ${y}px)`;
      el.style.visibility = 'visible';
    };
    place();
    // The keyboard starts on the tool in hand. A pen just presses what it wants.
    (el.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? el.querySelector('button'))?.focus({ preventScroll: true });
    // A press that adds rows (SYMMETRY's mirror lines, a pattern's MIX) makes it taller: it moves up so its foot stays in view.
    const watch = new ResizeObserver(place);
    watch.observe(el);
    return () => watch.disconnect();
  }, [popup, leftHanded, uiScale, columns]);

  if (popup === null) return null;
  const engine = getEngine();
  const pick = (id: typeof tool, label: string, does: string, why: string): TileItem => ({ label, on: tool === id, run: () => engine.setTool(id), words: { what: does, why: why } });
  const pixelTools: TileItem[] = [
    pick('pxpencil', 'PENCIL', 'Takes up the pixel pencil: whole pixels, hard-edged, in the colour in hand.', 'Size 1 to 16, square or round; PIXEL PERFECT keeps 1-pixel lines clean.'),
    pick('pxeraser', 'ERASER', 'Takes up the pixel eraser: whole pixels back to clear.', 'The same sizes and shapes as the pencil.'),
    pick('pxshade', 'SHADE', 'Takes up shade: each stroke moves the pixels it passes one swatch along the palette strip, to the right; hold Shift for the left (SHIFT + E).', 'Only colours in the strip change, once a stroke; order the strip dark to light for shading.'),
    pick('bucket', 'BUCKET', 'Takes up the pixel bucket: one press fills pixels of the colour you press.', 'TOUCHING fills the joined ones, EVERY fills them all.'),
    pick('pick', 'PICK', 'Takes up the eyedropper: press a pixel to take its colour.', 'Holding Alt does the same with any tool.'),
    pick('pxline', 'LINE', 'Takes up the line: drag from one end to the other.', 'Hold Shift to keep it flat, upright or at 45 degrees.'),
    pick('pxbox', 'BOX', 'Takes up the box: drag from corner to corner.', 'Hold Shift for a square; FILLED or OUTLINE below.'),
    pick('pxoval', 'OVAL', 'Takes up the oval: drag across the box it fits in.', 'Hold Shift for a circle; FILLED or OUTLINE below.'),
    pick('pxselect', 'SELECT', 'Takes up the box select: drag a box of whole pixels (M).', 'Drag inside it to move it; SHIFT adds to it.'),
    pick('pxlasso', 'LASSO', 'Takes up the lasso: draw round the pixels to select (Q).', 'Drag inside it to move it; SHIFT adds to it.'),
    pick('pxwand', 'WAND', 'Takes up the magic wand: press a colour to select it (W).', 'TOUCHING or EVERY and TOLERANCE below, as for the bucket.'),
    pick('hand', 'HAND', 'Takes up the hand, for dragging the sheet around the window.', 'The drawing is not moved on the sheet.'),
  ];
  const tools: TileItem[] = isPixel ? pixelTools : [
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
  const actions: TileItem[] = [
    { label: 'UNDO', disabled: !canUndo, run: () => engine.undo(), words: { what: 'Takes back your last change.', why: 'Greyed out while there is nothing to take back.' } },
    { label: 'REDO', disabled: !canRedo, run: () => engine.redo(), words: { what: 'Puts back the change you last took back.', why: 'Greyed out until something has been undone.' } },
    { label: 'NEW LAYER', run: () => newRow('layer'), words: { what: 'Adds a new empty layer and picks it.', why: 'For drawing something apart from what is already there.' } },
    { label: 'ONION', on: onionOn, run: () => setOnion(!onionOn), words: { what: onionOn ? 'Turns onion skin off.' : 'Turns onion skin on: the drawings either side show faintly.', why: 'For lining a drawing up with its neighbours.' } },
    ...(isPixel ? [] : [{ label: 'SMART', on: smartOn, run: toggleSmarts, words: { what: smartOn ? 'Turns the smarts off, so strokes land exactly as drawn.' : 'Turns the smarts back on for the layers whose tags have them.', why: 'Smarts are what keep colour inside and under the lines.' } }]),
    { label: 'LAYERS', on: showLayers, run: () => updateSettings({ showLayers: !showLayers }), words: { what: showLayers ? 'Hides the layer list.' : 'Shows the layer list.', why: 'For more room to draw, or for working with layers.' } },
    // In full screen this is the way back for a pen with no keyboard to hand.
    { label: full ? 'LEAVE FULL' : 'FULL SCREEN', run: toggleFull, words: { what: full ? 'Leaves full screen and brings the keys back.' : 'Goes full screen: just the sheet and the timeline.', why: 'This pop-up still opens there, so a pen can get back.' } },
    { label: 'MENU', run: toggleMenu, words: { what: 'Opens the menu of everything the studio can do, with its keys.', why: 'For anything that is not in this pop-up.' } },
    { label: 'COLOURS', run: () => useStudio.setState({ panel: 'palette' }), words: { what: 'Opens the colours panel, with every colour and the palette.', why: 'For a colour that is not among these squares.' } },
  ];

  // Arrows walk the block, for a person on the keyboard.
  const walk = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    const keys = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const at = keys.indexOf(document.activeElement as HTMLButtonElement);
    keys[Math.max(0, Math.min(keys.length - 1, at + by))]?.focus();
  };

  return (
    <div className="absolute inset-0 z-30 overflow-hidden" data-animate-popup-layer>
      <button type="button" aria-label="Close the tools" tabIndex={-1} className="absolute inset-0 h-full w-full cursor-default" onPointerDown={close} />
      <div ref={box} role="dialog" aria-label="Tools" data-animate-popup onKeyDown={walk} className="absolute left-0 top-0 overflow-auto frame bg-paper text-ink" style={{ visibility: 'hidden', maxWidth: 'calc(100% - 8px)', maxHeight: 'calc(100% - 8px)' }}>
        <div className="flex flex-col gap-2 p-2" style={{ zoom: uiScale }}>
          <TileGrid items={tools} columns={columns} onPress={press} />
          <div className="border-t-line border-ink pt-2">
            <TileGrid items={actions} columns={columns} onPress={press} />
          </div>
          <div className="flex flex-wrap items-start justify-between gap-3 border-t-line border-ink pt-2">
            <Colours />
            <BrushSteps />
          </div>
          {isPixel && <PixelSteps />}
        </div>
      </div>
    </div>
  );
}
