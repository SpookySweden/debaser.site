/**
 * What the panels read. The engine (`engine.ts`) does the work and writes here; each panel reads only the bit it draws, so a stroke or a
 * playing frame doesn't re-render the page (the same rule as the site's windows).
 */
import { create } from 'zustand';
import { DEFAULT_BRUSHES, LINEAR_CURVE, type BrushSettings, type PressureCurve } from './brushes';
import { DEFAULT_INK } from './colours';
import { createProject } from './project';
import type { BrushShape, DitherPattern } from './pixel';
import type { BrushId, PlaneName, Project } from './types';

/** PIXEL MODE's own tools (SPEC-pixel-mode.md): only in a pixel project. PICK and HAND are shared with drawing projects. */
export type PixelToolId = 'pxpencil' | 'pxeraser' | 'bucket' | 'pxline' | 'pxbox' | 'pxoval' | 'pxselect' | 'pxlasso' | 'pxwand' | 'pxshade';
export const PIXEL_TOOLS: readonly PixelToolId[] = ['pxpencil', 'pxeraser', 'bucket', 'pxline', 'pxbox', 'pxoval', 'pxselect', 'pxlasso', 'pxwand', 'pxshade'];

export type ToolId = BrushId | PixelToolId | 'lasso' | 'rect' | 'pick' | 'hand' | 'shift';

export function isPixelTool(tool: ToolId): tool is PixelToolId {
  return (PIXEL_TOOLS as readonly string[]).includes(tool);
}

/** How the pixel tools are set: kept with the settings, so they are the same next visit. */
export type PixelToolSettings = {
  size: number;
  shape: BrushShape;
  /** PIXEL PERFECT: a 1-pixel line never doubles up at a turn. */
  perfect: boolean;
  /** BOX and OVAL: FILLED, or OUTLINE when off. */
  filled: boolean;
  /** BUCKET: EVERY pixel of that colour, or only those TOUCHING when off. */
  every: boolean;
  /** BUCKET: how far a colour may differ and still count as the same, 0 to 255. */
  tolerance: number;
  /** DITHER (push 3): PENCIL, LINE, BOX, OVAL and BUCKET lay MAIN and SECOND through this pattern; null lays MAIN alone. */
  dither: DitherPattern | null;
  /** BAYER's share of MAIN, in sixteenths. */
  mix: number;
  /** OUTLINE: on the drawing's own edge pixels, or round them outside. */
  outlineInside: boolean;
  /** OUTLINE: diagonal corners filled. */
  outlineJoined: boolean;
};

export const DEFAULT_PIXEL_TOOLS: PixelToolSettings = { size: 1, shape: 'square', perfect: true, filled: false, every: false, tolerance: 0, dither: null, mix: 8, outlineInside: false, outlineJoined: false };

/** The tool pop-up's box, kept with the settings: open or not, where its corner stands on the stage, and its size. Null: not chosen yet. */
export type ToolsBox = { open: boolean; x: number | null; y: number | null; w: number | null; h: number | null };
export const DEFAULT_TOOLS_BOX: ToolsBox = { open: false, x: null, y: null, w: null, h: null };
/** Where the tools open without the pen: where they were put, or at the side of the sheet, which the box works out from its room. */
export const toolsPlace = ({ x, y }: ToolsBox): { x: number; y: number; side?: boolean } => (x !== null && y !== null ? { x, y } : { x: 4, y: 44, side: true });

export type Settings = {
  uiScale: number;
  full: boolean;
  /** How big the brush ring and other marks over the drawing are. */
  cursorScale: number;
  pressure: PressureCurve;
  tilt: boolean;
  autosaveSeconds: number;
  keepVersions: number;
  /** New drawings on 1s, 2s, 3s. */
  defaultHold: number;
  showThumbnails: boolean;
  leftHanded: boolean;
  /** Action id to key, for every action the person has moved. */
  shortcuts: Record<string, string>;
  defaultGap: number;
  bigBadge: boolean;
  showLayers: boolean;
  /** Stepping through frames plays each one's slice of sound. */
  scrubSound: boolean;
  /** How wide a frame is on the timeline. */
  frameWidth: number;
  /** How many layers the timeline shows at once. */
  timelineRows: number;
  /** The first-time hint has done its job. */
  hintSeen: boolean;
  /** PIXEL MODE's tools. */
  pixelTools: PixelToolSettings;
  /** The colour strip and the tool words beside a pixel sheet. */
  pixelBars: boolean;
  tools: ToolsBox;
};

export const DEFAULT_SETTINGS: Settings = {
  uiScale: 1,
  full: false,
  cursorScale: 1,
  pressure: LINEAR_CURVE,
  tilt: true,
  autosaveSeconds: 10,
  keepVersions: 3,
  defaultHold: 1,
  showThumbnails: true,
  leftHanded: false,
  shortcuts: {},
  defaultGap: 8,
  bigBadge: true,
  showLayers: false,
  scrubSound: true,
  frameWidth: 24,
  timelineRows: 1,
  hintSeen: false,
  pixelTools: DEFAULT_PIXEL_TOOLS,
  pixelBars: true,
  tools: DEFAULT_TOOLS_BOX,
};

const SETTINGS_KEY = 'debaser.animate.settings';
export const UI_SCALES = [1, 1.25, 1.5, 2, 2.5, 3];

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw !== null) {
      const stored = JSON.parse(raw) as Partial<Settings>;
      // Full screen is for the visit it was asked for in: ANIMATE never opens in it, with no keys in sight.
      return { ...DEFAULT_SETTINGS, ...stored, full: false, pixelTools: { ...DEFAULT_PIXEL_TOOLS, ...stored.pixelTools }, tools: { ...DEFAULT_TOOLS_BOX, ...stored.tools } };
    }
  } catch {
    // A blocked store: the defaults do.
  }
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Settings just last this visit.
  }
}

export type SaveState = 'saved' | 'saving' | 'failed' | 'waiting';
/** Push 5: keeping the project on the server. off: not for this person (signed out shows its own words); full and failed keep the browser copy. newer: another browser has kept newer work, so this one waits to be told. */
export type ServerState = 'off' | 'signedOut' | 'waiting' | 'saving' | 'kept' | 'newer' | 'full' | 'failed';
export type Panel = 'none' | 'menu' | 'frames' | 'palette' | 'settings' | 'projects' | 'export' | 'tags' | 'onion' | 'sound' | 'pixelmode' | 'server' | 'replace' | 'hue' | 'opened';

export type StudioState = {
  project: Project;
  ready: boolean;
  frame: number;
  layerId: string;
  plane: PlaneName;
  tool: ToolId;
  colour: string;
  /** The second colour: X swaps it with the colour in hand. PIXEL MODE dithers with it too. */
  colour2: string;
  brushes: Record<BrushId, BrushSettings>;
  settings: Settings;
  /** The master toggle: smarts on or off. */
  smartOn: boolean;
  playing: boolean;
  /** Getting frames ready for playback: 0 to 1, or null. */
  readying: number | null;
  lightTable: boolean;
  canUndo: boolean;
  canRedo: boolean;
  saveState: SaveState;
  serverState: ServerState;
  /** When the newest server version was made (ms), or null. */
  serverKeptAt: number | null;
  /** True when something has changed since the last project file was saved. */
  fileDirty: boolean;
  /** The choice ANIMATE opens with (PIXEL ART, DRAWING, OPEN A FILE, the last projects) is wanted: see `startShown`. */
  startOpen: boolean;
  /** The one line of feedback under the stage. Faults stay until the next thing happens. */
  notice: { text: string; fault: boolean } | null;
  panel: Panel;
  /** A view readout for the strip: percent. */
  zoomPercent: number;
  /** A selection exists. */
  hasSelection: boolean;
  /** Strokes picked by the selection, for MAKE SMART. */
  selectedStrokes: number;
  /** The tool pop-up, and where its corner stands on the stage. `pen`: beside the pen at that point, until it has settled. `focus`: opened from a key, so the keyboard starts in it. */
  popup: { x: number; y: number; pen?: boolean; side?: boolean; focus?: boolean } | null;
  /** A key held down that lends the pen another tool: Alt picks a colour, Space drags the sheet. */
  held: 'pick' | 'hand' | null;
  shiftTraceOn: boolean;
  traceMode: 'move' | 'turn' | 'scale';
  traceSide: 'prev' | 'next';
  /** An export under way, in words, or null. */
  exportProgress: string | null;
  /** Counts up as sounds finish decoding, so what draws them can look again. */
  soundReady: number;
  /** What the Aseprite file just opened held that ANIMATE can't: said once, after opening. */
  openedNotes: string[];
};

export const useStudio = create<StudioState>(() => ({
  project: createProject('p_new'),
  ready: false,
  frame: 0,
  layerId: 'n_1',
  plane: 'line',
  tool: 'ink',
  colour: DEFAULT_INK,
  colour2: '#ffffff',
  brushes: DEFAULT_BRUSHES,
  settings: DEFAULT_SETTINGS,
  smartOn: true,
  playing: false,
  readying: null,
  lightTable: false,
  canUndo: false,
  canRedo: false,
  saveState: 'saved',
  serverState: 'off',
  serverKeptAt: null,
  fileDirty: false,
  startOpen: false,
  notice: null,
  panel: 'none',
  zoomPercent: 100,
  hasSelection: false,
  selectedStrokes: 0,
  popup: null,
  held: null,
  shiftTraceOn: false,
  traceMode: 'move',
  traceSide: 'prev',
  exportProgress: null,
  soundReady: 0,
  openedNotes: [],
}));

/** Nothing has been drawn in it, and it has no sound. */
export function isBlank(project: Project): boolean {
  return project.audio === null && Object.values(project.drawings).every((drawing) => drawing.planes.line.length === 0 && drawing.planes.colour.length === 0);
}

/** The opening choice shows only over a blank sheet, so nothing that puts something on the sheet has to remember to close it. */
export function startShown(state: StudioState): boolean {
  return state.startOpen && isBlank(state.project);
}

export function loadStoredSettings(): void {
  const settings = loadSettings();
  // The tools stay open until they are closed, a reload included.
  useStudio.setState({ settings, popup: settings.tools.open ? toolsPlace(settings.tools) : null });
}

export function updateSettings(change: Partial<Settings>): void {
  const settings = { ...useStudio.getState().settings, ...change };
  useStudio.setState({ settings });
  saveSettings(settings);
}
