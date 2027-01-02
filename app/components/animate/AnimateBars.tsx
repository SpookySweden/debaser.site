'use client';

import { allActions, keyLabel, keyOf, toggleFramesMenu, toggleFull, toggleMenu, toggleTools } from '../../lib/animate/actions';
import { BRUSH_LABELS } from '../../lib/animate/brushes';
import { getEngine } from '../../lib/animate/engine';
import { togglePlaying } from '../../lib/animate/playback';
import { importPicture } from '../../lib/animate/picture';
import { FILE_EXTENSION } from '../../lib/animate/project-file';
import { BROWSER_SAVED, serverKeeper, serverWords } from '../../lib/animate/server-keeper';
import { makeSmart } from '../../lib/animate/smart';
import { updateSettings, useStudio, type ToolId } from '../../lib/animate/store';
import { snapBack } from '../../lib/animate/trace';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const TOOL_WORD: Record<ToolId, string> = {
  ...BRUSH_LABELS,
  lasso: 'LASSO',
  rect: 'BOX',
  pick: 'PICK',
  hand: 'HAND',
  shift: 'TRACE',
  pxpencil: 'PENCIL',
  pxeraser: 'ERASER',
  pxshade: 'SHADE',
  bucket: 'BUCKET',
  pxline: 'LINE',
  pxbox: 'BOX',
  pxoval: 'OVAL',
  pxselect: 'SELECT',
  pxlasso: 'LASSO',
  pxwand: 'WAND',
};

/** The current tool, colour and size, and the quiet word about saving: read, not pressed. */
export function StatusWords() {
  const tool = useStudio((state) => state.tool);
  const colour = useStudio((state) => state.colour);
  const brushes = useStudio((state) => state.brushes);
  const saveState = useStudio((state) => state.saveState);
  const serverState = useStudio((state) => state.serverState);
  const serverKeptAt = useStudio((state) => state.serverKeptAt);
  const smartOn = useStudio((state) => state.smartOn);
  const pixelSize = useStudio((state) => state.settings.pixelTools.size);
  const colour2 = useStudio((state) => state.colour2);
  const held = useStudio((state) => state.held);
  const swapKey = [useActionKey('tool.swap'), useActionKey('px.swap')].find((key) => key !== '');
  const brush = getEngine().brushForTool(tool);
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-key text-ink" data-animate-status>
      {/* A key held down lends the pen another tool: said while it does. */}
      <span data-animate-held={held ?? undefined}>{TOOL_WORD[held ?? tool]}</span>
      <span aria-label={`Colour ${colour}`} className="inline-block h-4 w-4 border-line border-ink" style={{ backgroundColor: colour }} />
      <span aria-label={`Second colour ${colour2}`} title={swapKey === undefined ? undefined : `${swapKey} SWAPS THEM`} className="-ml-1 inline-block h-3 w-3 self-end border-line border-ink" style={{ backgroundColor: colour2 }} />
      {brush !== null && <span>{Math.round(brushes[brush].size)}</span>}
      {(tool === 'pxpencil' || tool === 'pxeraser' || tool === 'pxline' || tool === 'pxshade') && <span>{pixelSize}</span>}
      {!smartOn && <span className="bg-bubble-pale px-1 text-ink-bar">SMART OFF</span>}
      <span role="status" className={saveState === 'failed' ? 'bg-bubble-pale px-1 text-ink-bar' : 'text-ink'} data-animate-save={saveState}>
        {saveState === 'failed' ? 'NOT SAVING' : saveState === 'saved' ? BROWSER_SAVED : ''}
      </span>
      {(saveState === 'saved' || saveState === 'failed') && serverWords(serverState, serverKeptAt) !== '' && <span aria-hidden="true">·</span>}
      <span className={serverState === 'full' || serverState === 'failed' || serverState === 'newer' ? 'bg-bubble-pale px-1 text-ink-bar' : 'text-ink'} data-animate-server-status={serverState}>
        {serverWords(serverState, serverKeptAt)}
      </span>
    </span>
  );
}

/** Another browser has kept newer work on this drawing: the two ways on. Nothing is sent to the server until one is pressed. */
export function NewerKeys() {
  const newer = useStudio((state) => state.serverState === 'newer');
  if (!newer) return null;
  return (
    <span className="flex flex-wrap items-center gap-1 bg-paper" data-animate-newer>
      <button type="button" className={PLATE_MEDIUM} onClick={() => void serverKeeper.openNewer()} {...explain('Opens the newer work from the server in place of what is here.', 'If what is here is different, it is kept on the server as an older version first.')}>
        [ OPEN IT ]
      </button>
      <button type="button" className={PLATE_MEDIUM} onClick={() => void serverKeeper.stayHere()} {...explain('Carries on with what is here, which becomes the newest on the server.', 'The other version is kept there and never falls out: MENU, ON THE SERVER.')}>
        [ STAY HERE ]
      </button>
    </span>
  );
}

export function PlayKey() {
  const playing = useStudio((state) => state.playing);
  return (
    <button type="button" className={playing ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={playing} title="ENTER" onClick={() => togglePlaying(getEngine())} {...explain(playing ? 'Stops the playback (ENTER).' : 'Plays the animation (ENTER).', 'For checking how the movement reads.')}>
      [ {playing ? 'STOP' : 'PLAY'} ]
    </button>
  );
}

/** Where we are, and for a long shot, how far along getting it ready is. */
export function FrameWords() {
  const frame = useStudio((state) => state.frame);
  const frames = useStudio((state) => state.project.frames);
  const readying = useStudio((state) => state.readying);
  if (readying !== null) return <span role="status" className="whitespace-nowrap text-key text-ink">{Math.round(readying * 100)}%</span>;
  return <span className="whitespace-nowrap text-key text-ink" data-animate-frame={frame}>{`${frame + 1}/${frames}`}</span>;
}

export function FramesKey() {
  const open = useStudio((state) => state.panel === 'frames');
  return (
    <button type="button" className={open ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={open} title="SHIFT + F" onClick={toggleFramesMenu} data-animate-frames-key {...explain('Opens or closes the timeline menu: drawings, holds, range, onion and sound (SHIFT + F).', 'Everything to do with frames is in it.')}>
      [ FRAMES ]
    </button>
  );
}

/** The key an action answers to now, as it reads on screen: it is different in a pixel project, and after a remap. '' for none. */
export function useActionKey(id: string): string {
  useStudio((state) => state.settings.shortcuts);
  useStudio((state) => state.project.pixel !== undefined);
  const action = allActions().find((candidate) => candidate.id === id);
  return action === undefined ? '' : keyLabel(keyOf(action));
}

/** A key's name in brackets after what it does, or nothing where it has none. */
const inBrackets = (key: string) => (key === '' ? '' : ` (${key})`);

export function ToolsKey() {
  const open = useStudio((state) => state.popup !== null);
  const key = useActionKey('tools.popup');
  return (
    <button type="button" className={open ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={open} title={`${key === '' ? '' : `${key}, OR `}THE PEN'S RIGHT BUTTON`} onClick={toggleTools} data-animate-tools-key {...explain(`${open ? 'Closes' : 'Opens'} the tool pop-up: tools, undo, colours and brush size${inBrackets(key)}.`, "It stays open while you draw. The pen's right button brings it to the pen.")}>
      [ TOOLS ]
    </button>
  );
}

export function LayersKey() {
  const shown = useStudio((state) => state.settings.showLayers);
  const key = useActionKey('layer.panel');
  return (
    <button type="button" className={shown ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={shown} title={key === '' ? undefined : key} onClick={() => updateSettings({ showLayers: !shown })} data-animate-layers-key {...explain(`${shown ? 'Hides' : 'Shows'} the layer list${inBrackets(key)}.`, 'For more room to draw, or for working with layers.')}>
      [ LAYERS ]
    </button>
  );
}

export function MenuKey() {
  return (
    <button type="button" className={PLATE_MEDIUM} title="?" onClick={toggleMenu} data-animate-menu-key {...explain('Opens or closes the menu of everything the studio can do, with its keys (?).', 'For finding anything that has no key of its own on screen.')}>
      [ MENU ]
    </button>
  );
}

/** The way out of full screen, the one key that stands over the sheet there. */
export function LeaveFullKey() {
  return (
    <button type="button" className={PLATE_MEDIUM} title="`" onClick={toggleFull} data-animate-leave-full {...explain('Leaves full screen and brings the keys back (`).', 'Full screen is just the sheet and the timeline.')}>
      [ LEAVE FULL ]
    </button>
  );
}

/** Keys that only mean something now: Shift and Trace's options with its tool in hand, MAKE SMART with something selected. */
export function WhenItApplies() {
  const tool = useStudio((state) => state.tool);
  const hasSelection = useStudio((state) => state.hasSelection);
  const mode = useStudio((state) => state.traceMode);
  const side = useStudio((state) => state.traceSide);
  const on = useStudio((state) => state.shiftTraceOn);
  const uiScale = useStudio((state) => state.settings.uiScale);
  // A pixel selection has its own keys in the tools pop-up; MAKE SMART is for ANIMATE's drawn colour.
  const pixel = useStudio((state) => state.project.pixel !== undefined);
  if (tool !== 'shift' && (!hasSelection || pixel)) return null;
  return (
    <div className="absolute bottom-1 left-1 z-20 flex max-w-full flex-wrap gap-x-1 bg-paper" style={{ zoom: uiScale }}>
      {tool === 'shift' && (
        <div role="group" aria-label="Shift and Trace" className="flex flex-wrap gap-x-1" data-animate-trace-keys>
          {(['prev', 'next'] as const).map((value) => (
            <button key={value} type="button" className={side === value ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={side === value} onClick={() => useStudio.setState({ traceSide: value })} {...explain(value === 'prev' ? 'Picks the drawing before this one as the one you move about.' : 'Picks the drawing after this one as the one you move about.', 'Only where it shows on screen moves; the drawing is not changed.')}>
              [ {value === 'prev' ? 'BEFORE' : 'AFTER'} ]
            </button>
          ))}
          {(['move', 'turn', 'scale'] as const).map((value) => (
            <button key={value} type="button" className={mode === value ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={mode === value} onClick={() => useStudio.setState({ traceMode: value })} {...explain(value === 'move' ? 'Makes dragging slide the traced drawing.' : value === 'turn' ? 'Makes dragging turn the traced drawing.' : 'Makes dragging make the traced drawing bigger or smaller.', 'For lining it up under what you are drawing.')}>
              [ {value.toUpperCase()} ]
            </button>
          ))}
          <button type="button" className={PLATE_MEDIUM} disabled={!on} onClick={snapBack} title="SHIFT + J" {...explain('Puts the shifted drawings back where they belong (SHIFT + J).', 'Greyed out until one has been shifted. No drawing is changed.')}>
            [ SNAP BACK ]
          </button>
        </div>
      )}
      {hasSelection && (
        <button type="button" className={PLATE_MEDIUM} onClick={() => void makeSmart()} title="SHIFT + Q" data-animate-make-smart {...explain("Treats the selected colour as if it had been drawn with this layer tag's smarts (SHIFT + Q).", 'The layer needs a tag with smarts. UNDO takes it back.')}>
          [ MAKE SMART ]
        </button>
      )}
    </div>
  );
}

/** The browser's file pickers, which OPEN A FILE and IMPORT A PICTURE press from the menu or the keyboard. */
export function FilePickers() {
  return (
    <>
      <input
        id="animate-open-file"
        type="file"
        accept={`${FILE_EXTENSION},.zip,.aseprite,.ase`}
        className="sr-only"
        tabIndex={-1}
        aria-label="Open a project or Aseprite file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file !== undefined) void getEngine().openFile(file);
        }}
      />
      <input
        id="animate-import-picture"
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-label="Import a picture"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file !== undefined) void importPicture(file);
        }}
      />
    </>
  );
}
