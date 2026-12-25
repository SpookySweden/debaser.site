'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ComponentProps } from 'react';
import { allActions, keyLabel, keyOf, pixelSizeBy, swapColours, toggleFull, toggleMenu } from '../../lib/animate/actions';
import { closeTools, keepToolsBox } from '../../lib/animate/tools-box';
import { DITHER_PATTERNS, MAX_PIXEL_BRUSH, MIN_PIXEL_BRUSH, type DitherPattern } from '../../lib/animate/pixel';
import { centreAxes, cycleSymmetry, moveAxis, toggleTiled } from '../../lib/animate/pixel-tools';
import { inkOn } from '../../lib/animate/colours';
import { getEngine } from '../../lib/animate/engine';
import { copyPixels, cutPixels, deletePixels, flipSideways, flipUpDown, pastePixels, selectAll, selectNone, turnLeft, turnRight } from '../../lib/animate/pixel-select';
import { newRow } from '../../lib/animate/layers';
import { toggleSmarts } from '../../lib/animate/smart';
import { updateSettings, useStudio, type PixelToolSettings } from '../../lib/animate/store';
import { setOnion } from '../../lib/animate/timeline';
import { MAX_BRUSH_SIZE, MIN_BRUSH_SIZE } from '../../lib/animate/brushes';
import { drawingToolItems, pixelToolItems } from './animate-tool-lists';
import { Stepper, TILE_GAP, TILE_WIDTH, TileGrid, type TileItem } from './AnimateTiles';
import { KEY_FOCUS, TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { WindowKey } from '../WindowKey';

function press(item: TileItem): void {
  updateSettings({ hintSeen: true });
  item.run();
}

function Colours() {
  const colour = useStudio((state) => state.colour);
  const palette = useStudio((state) => state.project.palette);
  return (
    <div role="group" aria-label="Colours" className="flex max-w-80 flex-wrap gap-1">
      {palette.map((swatch, at) => (
        <button
          key={`${swatch.colour} ${at}`}
          type="button"
          aria-label={swatch.name}
          aria-pressed={colour === swatch.colour}
          title={swatch.name}
          {...explain(`Takes up the colour ${swatch.name.toLowerCase()}.`, 'For changing colour without leaving the sheet.')}
          className="flex h-9 w-9 cursor-pointer items-center justify-center border-line border-ink text-key"
          style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }}
          onClick={() => useStudio.setState({ colour: swatch.colour })}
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
function PixelSteps({ columns }: { columns: number }) {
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

/** Wide enough for one column of words and a stepper's two keys, tall enough for a few of them. */
const LEAST = { w: 220, h: 168 };
/** Until someone sizes it: two columns, so most of the sheet stays clear beside it. A sheet too narrow for three (a phone's) gives it all its width. */
const START_COLUMNS = 2;
const WIDE_COLUMNS = 3;
/** The box's own frame, the room round the words and a scroll bar. */
const AROUND = 34;
/** Between the box and the edge of the sheet. */
const EDGE = 4;
/** One arrow press on the title or the corner. */
const NUDGE = 16;

const between = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value));
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-NUDGE, 0], ArrowRight: [NUDGE, 0], ArrowUp: [0, -NUDGE], ArrowDown: [0, NUDGE] };

type Place = { x: number; y: number; w: number; h: number };

/** A key held and dragged, or moved with the arrows: the box's title and its corner. */
function DragKey({ from, place, onDrag, onPlace, onLift, ...explainProps }: ComponentProps<'button'> & {
  /** Where the box is now. */
  from: Place;
  /** Where it goes, dragged this far. */
  place: (from: Place, dx: number, dy: number) => Partial<Place>;
  onDrag: (to: Partial<Place>) => void;
  onPlace: (to: Partial<Place>) => void;
  /** The pointer has let go, or been taken away. */
  onLift: () => void;
}) {
  const grab = useRef<{ x: number; y: number; from: Place } | null>(null);
  return (
    <button
      type="button"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        grab.current = { x: event.clientX, y: event.clientY, from };
      }}
      onPointerMove={(event) => {
        const held = grab.current;
        if (held !== null) onDrag(place(held.from, event.clientX - held.x, event.clientY - held.y));
      }}
      onPointerUp={(event) => {
        const held = grab.current;
        grab.current = null;
        if (held === null) return;
        const [dx, dy] = [event.clientX - held.x, event.clientY - held.y];
        // A plain press on it changes nothing.
        if (dx !== 0 || dy !== 0) onPlace(place(held.from, dx, dy));
        onLift();
      }}
      onPointerCancel={() => {
        grab.current = null;
        onLift();
      }}
      onKeyDown={(event) => {
        const by = ARROWS[event.key];
        if (by === undefined) return;
        event.preventDefault();
        event.stopPropagation();
        onPlace(place(from, ...by));
      }}
      {...explainProps}
    />
  );
}

/**
 * The tool pop-up: a block of big words that stays open while you draw and pick, until its close key, its key again or Escape. Moved by its
 * title and sized by its corner, both with the arrows too. Only the box itself takes presses: round it the sheet is drawn on as ever.
 */
function ToolsPopup({ popup }: { popup: NonNullable<ReturnType<typeof useStudio.getState>['popup']> }) {
  const uiScale = useStudio((state) => state.settings.uiScale);
  const kept = useStudio((state) => state.settings.tools);
  const leftHanded = useStudio((state) => state.settings.leftHanded);
  const full = useStudio((state) => state.settings.full);
  const tool = useStudio((state) => state.tool);
  const onionOn = useStudio((state) => state.project.onion.on);
  const smartOn = useStudio((state) => state.smartOn);
  const canUndo = useStudio((state) => state.canUndo);
  const canRedo = useStudio((state) => state.canRedo);
  const showLayers = useStudio((state) => state.settings.showLayers);
  const isPixel = useStudio((state) => state.project.pixel !== undefined);
  // The tiles name their keys, which a remap changes.
  useStudio((state) => state.settings.shortcuts);
  const layer = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  /** The room over the sheet, how tall the box is drawn and where the keys in the corner on its side end, once measured. */
  const [room, setRoom] = useState<{ w: number; h: number; tall: number; under: number } | null>(null);
  /** Under the pointer: where it would be put down. */
  const [moving, setMoving] = useState<Partial<Place> | null>(null);

  useLayoutEffect(() => {
    const sheet = layer.current;
    const el = box.current;
    if (sheet === null || el === null) return undefined;
    // In whole page pixels: a press that adds rows (SYMMETRY's mirror lines, a pattern's MIX) makes it taller, and it moves up so its foot stays in view.
    // The keys in the corner on its side (LAYERS, or LEAVE FULL; left-handed, MENU, TOOLS and the line beside them).
    const corner = sheet.parentElement?.querySelector(`[data-animate-corner="${leftHanded ? 'left' : 'right'}"]`) ?? null;
    const watch = new ResizeObserver(() => setRoom({ w: sheet.clientWidth, h: sheet.clientHeight, tall: el.offsetHeight, under: corner === null ? 0 : corner.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top }));
    watch.observe(sheet);
    watch.observe(el);
    if (corner !== null) watch.observe(corner);
    return () => watch.disconnect();
  }, [leftHanded, full]);

  // Kept fully on the sheet, however near an edge the pen was and however small the window has got; what was chosen is not forgotten for it.
  const most = { w: room === null ? Infinity : Math.max(1, room.w - EDGE * 2), h: room === null ? Infinity : Math.max(1, room.h - EDGE * 2) };
  const least = { w: Math.min(most.w, LEAST.w * uiScale), h: Math.min(most.h, LEAST.h * uiScale) };
  const wide = (count: number) => (count * TILE_WIDTH + (count - 1) * TILE_GAP + AROUND) * uiScale;
  const narrow = most.w <= wide(WIDE_COLUMNS);
  const w = between(moving?.w ?? kept.w ?? wide(narrow ? WIDE_COLUMNS : START_COLUMNS), least.w, most.w);
  // Not put anywhere yet: against the side of the sheet, under the keys in that corner, so the drawing is not covered.
  const atSide = popup.side === true && moving === null && !narrow;
  const under = (room?.under ?? 0) + EDGE;
  const wantH = moving?.h ?? kept.h;
  const tallest = atSide && room !== null ? Math.max(least.h, room.h - under - EDGE) : most.h;
  const h = wantH === null ? null : between(wantH, least.h, tallest);
  const tall = h ?? room?.tall ?? 0;
  const wantX = moving?.x ?? (atSide ? (leftHanded ? EDGE : most.w) : popup.pen === true ? (leftHanded ? popup.x - w - 12 : popup.x + 12) : popup.x);
  const wantY = moving?.y ?? (atSide ? under : popup.pen === true ? popup.y - 12 : popup.y);
  const x = room === null ? 0 : between(wantX, EDGE, Math.max(EDGE, room.w - w - EDGE));
  const y = room === null ? 0 : between(wantY, EDGE, Math.max(EDGE, room.h - tall - EDGE));
  const columns = between(Math.floor((w / uiScale - AROUND + TILE_GAP) / (TILE_WIDTH + TILE_GAP)), 1, 8);

  // Opened at the pen: that is where it stands from now on, and where its key opens it next.
  const settling = popup.pen === true && room !== null && room.tall > 0;
  useEffect(() => {
    if (!settling) return;
    useStudio.setState({ popup: { x, y } });
    keepToolsBox({ x, y });
  }, [settling, x, y]);

  // From a key, the keyboard starts on the tool in hand. A pen just presses what it wants.
  const fromKey = popup.focus === true;
  useEffect(() => {
    if (!fromKey) return;
    const el = box.current;
    (el?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]') ?? el?.querySelector('button'))?.focus({ preventScroll: true });
  }, [fromKey]);

  const across = (from: Place, dx: number): { x: number; w: number } => {
    const right = (room?.w ?? Infinity) - EDGE;
    const atEdge = from.x + from.w >= right - 1;
    const next = between(from.w + dx, least.w, atEdge ? most.w : Math.max(least.w, right - from.x));
    return { x: atEdge ? Math.min(from.x, right - next) : from.x, w: next };
  };
  const put = (place: Partial<Place>) => {
    const at = { x: place.x ?? x, y: place.y ?? y };
    useStudio.setState({ popup: at });
    keepToolsBox({ ...at, ...(place.w === undefined ? {} : { w: place.w }), ...(place.h === undefined ? {} : { h: place.h }) });
  };
  /** Bigger as far as the sheet's edge, so sizing never slides it along; standing against the right edge, where it starts, it grows the other way. */
  const sized = (from: Place, dx: number, dy: number): Place => ({
    ...from,
    ...across(from, dx),
    h: between(from.h + dy, least.h, Math.max(least.h, (room?.h ?? Infinity) - from.y - EDGE)),
  });
  // Only its place: untouched, its height stays what its words give it. Taken from the side of the sheet, it stays as tall as it stood there.
  const moved = (from: Place, dx: number, dy: number): Partial<Place> => ({
    ...(popup.side === true && !narrow ? { h: from.h } : {}),
    x: between(from.x + dx, EDGE, Math.max(EDGE, (room?.w ?? Infinity) - from.w - EDGE)),
    y: between(from.y + dy, EDGE, Math.max(EDGE, (room?.h ?? Infinity) - from.h - EDGE)),
  });
  const from = { x, y, w, h: tall };
  const lift = () => setMoving(null);

  const engine = getEngine();
  const tools: TileItem[] = isPixel ? pixelToolItems(tool) : drawingToolItems(tool);
  const actions: TileItem[] = [
    { label: 'UNDO', disabled: !canUndo, run: () => engine.undo(), words: { what: 'Takes back your last change.', why: 'Greyed out while there is nothing to take back.' } },
    { label: 'REDO', disabled: !canRedo, run: () => engine.redo(), words: { what: 'Puts back the change you last took back.', why: 'Greyed out until something has been undone.' } },
    { label: 'NEW LAYER', run: () => newRow('layer'), words: { what: 'Adds a new empty layer and picks it.', why: 'For drawing something apart from what is already there.' } },
    { label: 'ONION', on: onionOn, run: () => setOnion(!onionOn), words: { what: onionOn ? 'Turns onion skin off.' : 'Turns onion skin on: the drawings either side show faintly.', why: 'For lining a drawing up with its neighbours.' } },
    ...(isPixel
      ? []
      : [
          { label: 'SMART', on: smartOn, run: toggleSmarts, words: { what: smartOn ? 'Turns the smarts off, so strokes land exactly as drawn.' : 'Turns the smarts back on for the layers whose tags have them.', why: 'Smarts are what keep colour inside and under the lines.' } },
          { label: 'SWAP', name: 'Swap the two colours', run: swapColours, words: { what: 'Swaps the colour in hand with the second colour.', why: 'For flicking between two colours while you draw. Both show in the line at the top.' } },
        ]),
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
    <div ref={layer} className="pointer-events-none absolute inset-0 z-30 overflow-hidden" data-animate-popup-layer>
      <div
        ref={box}
        role="toolbar"
        aria-label="Tools"
        data-animate-popup
        className="pointer-events-auto absolute left-0 top-0 flex flex-col frame bg-paper text-ink"
        style={{ width: w, height: h ?? undefined, maxHeight: room === null ? undefined : tallest, transform: `translate(${x}px, ${y}px)`, opacity: room === null ? 0 : 1 }}
      >
        <div className="flex shrink-0 items-center gap-2 px-2 pt-1.5 text-key" style={{ zoom: uiScale }}>
          <DragKey
            from={from}
            place={moved}
            onDrag={setMoving}
            onPlace={put}
            onLift={lift}
            aria-label="Move the tools"
            title="DRAG TO MOVE"
            data-animate-tools-move
            className={`${TITLE_BAR} min-w-0 flex-1 cursor-move touch-none text-left ${KEY_FOCUS}`}
            {...explain('Drag it to move the tools; with the keyboard on it, the arrows do.', 'They stay open where you put them, and open there next time.')}
          >
            TOOLS
          </DragKey>
          <WindowKey mark="close" aria-label="Close the tools" title={toolsKeyTitle()} data-animate-tools-close onClick={closeTools} {...explain('Closes the tools.', "Their key or the pen's right button opens them again.")} />
        </div>
        {/* A tile's words go onto a second line in a narrow box, and a stepper's keys under its name. */}
        <div onKeyDown={walk} data-animate-tools-body className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden [&_[data-animate-stepper]]:flex-wrap [&_[data-animate-tile]]:whitespace-normal">
          <div className="flex flex-col gap-2 p-2" style={{ zoom: uiScale }}>
            <TileGrid items={tools} columns={columns} onPress={press} />
            <div className="border-t-line border-ink pt-2">
              <TileGrid items={actions} columns={columns} onPress={press} />
            </div>
            <div className="flex flex-wrap items-start justify-between gap-3 border-t-line border-ink pt-2">
              <Colours />
              <BrushSteps />
            </div>
            {isPixel && <PixelSteps columns={columns} />}
          </div>
        </div>
        <div className="flex shrink-0 justify-end p-0.5" style={{ zoom: uiScale }}>
          <DragKey
            from={from}
            place={sized}
            onDrag={setMoving}
            onPlace={put}
            onLift={lift}
            aria-label="Resize the tools"
            title="DRAG TO RESIZE"
            data-animate-tools-size
            className={`side-grip-dots h-4 w-6 cursor-nwse-resize touch-none text-ink ${KEY_FOCUS}`}
            {...explain('Drag it to make the tools bigger or smaller; with the keyboard on it, the arrows do.', 'The words rearrange to fit, down to one column. The size is kept in this browser.')}
          />
        </div>
      </div>
    </div>
  );
}

/** The close key's tip, with the key that does the same. */
function toolsKeyTitle(): string {
  const action = allActions().find((candidate) => candidate.id === 'tools.popup');
  const key = action === undefined ? '' : keyOf(action);
  return key === '' ? 'CLOSE (ESC)' : `CLOSE (${keyLabel(key)} OR ESC)`;
}

export default function AnimatePopup() {
  const popup = useStudio((state) => state.popup);
  return popup === null ? null : <ToolsPopup popup={popup} />;
}
