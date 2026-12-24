'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { getEngine } from '../../lib/animate/engine';
import { DEFAULT_FPS, DEFAULT_HEIGHT, DEFAULT_WIDTH } from '../../lib/animate/project';
import { formatStamp } from '../../lib/forum/format';
import type { ProjectListing } from '../../lib/animate/storage';
import { COPY_DIVISORS, copySize, switchRule } from '../../lib/animate/pixel-export';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM, PLATE_PRESSED, TITLE_BAR } from '../../lib/ui/controls';
import AnimateExportPanel from './AnimateExportPanel';
import AnimateHuePanel from './AnimateHuePanel';
import AnimateReplacePanel from './AnimateReplacePanel';
import AnimateNewPixel from './AnimateNewPixel';
import AnimateMenu from './AnimateMenu';
import AnimateOnionPanel from './AnimateOnionPanel';
import AnimatePalettePanel from './AnimatePalettePanel';
import AnimateSettings from './AnimateSettings';
import AnimateServerPanel from './AnimateServerPanel';
import AnimateSoundPanel from './AnimateSoundPanel';
import AnimateTagPanel from './AnimateTagPanel';
import { explain, NOTE } from '../../lib/ui/explain';

/** The panel that floats over the studio. Esc-free: its key or `[ CLOSE ]` shuts it; the studio's keys still work behind it. */
export function AnimatePanelFrame({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  const uiScale = useStudio((state) => state.settings.uiScale);
  return (
    // Held inside the studio's own box, so at any interface size it's all reachable and nothing hides behind the site's strips.
    <div className="pointer-events-none absolute inset-1 z-40 flex justify-end">
      <div role="dialog" aria-label={title} className={`pointer-events-auto flex h-fit max-h-full max-w-full flex-col frame bg-paper p-3 text-key text-ink ${wide ? 'w-[44rem]' : 'w-[28rem]'}`} style={{ zoom: uiScale }}>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className={TITLE_BAR}>{title}</h2>
          <button type="button" className={PLATE_MEDIUM} onClick={() => useStudio.setState({ panel: 'none' })} {...explain('Closes this panel again.', 'For getting back to the whole sheet.')}>
            [ CLOSE ]
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function SizeField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  return (
    <label className="flex flex-col gap-0.5">
      {label}
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        aria-label={label}
        onChange={(event) => onChange(Math.max(min, Math.min(max, Math.round(Number(event.target.value)) || min)))}
        className="frame w-20 bg-paper px-1 py-0.5 font-mono text-key text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring"
      />
    </label>
  );
}

/** What the Aseprite file just opened held that ANIMATE can't. */
function OpenedNotes() {
  const notes = useStudio((state) => state.openedNotes);
  if (notes.length === 0) return null;
  return (
    <div className="mb-2 flex flex-col gap-1 text-title" data-animate-opened>
      <p>OPENED, BUT:</p>
      <ul className="flex list-disc flex-col gap-1 pl-5">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * PIXEL MODE on a big drawing (SPEC-pixel-mode.md, "The pixel switch on a big drawing"): from 513 to 2048 on the long side it asks once,
 * MAKE A PIXEL COPY (half, quarter, eighth, hard-edged) or KEEP THIS SIZE; over 2048 only the copy.
 */
function PixelModePanel() {
  const width = useStudio((state) => state.project.width);
  const height = useStudio((state) => state.project.height);
  const rule = switchRule(width, height);
  const close = () => useStudio.setState({ panel: 'none' });
  return (
    <AnimatePanelFrame title="PIXEL MODE">
      <OpenedNotes />
      <div className="flex flex-col gap-2" data-animate-pixel-mode>
        <p>
          THIS DRAWING IS BIG FOR PIXEL ART ({width} x {height}).
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {COPY_DIVISORS.map((divisor) => {
            const size = copySize(width, height, divisor);
            return (
              <button
                key={divisor}
                type="button"
                className={PLATE_MEDIUM}
                onClick={() => {
                  close();
                  void getEngine().pixelCopy(divisor);
                }}
                {...explain(`Makes a new pixel project at 1/${divisor} of this size (${size.width} x ${size.height}), every pixel hard-edged.`, 'This drawing stays as it is. The layers and timing come along; the sound stays here.')}
              >
                [ MAKE A PIXEL COPY 1/{divisor} ]
              </button>
            );
          })}
        </div>
        {rule === 'ask' ? (
          <button
            type="button"
            className={PLATE_MEDIUM}
            onClick={() => {
              close();
              getEngine().setPixelMode(true);
            }}
            {...explain('Turns PIXEL MODE on for this drawing at its own size.', 'It works; the grid shows from 4x, and fills and exports are slower at this size.')}
          >
            [ KEEP THIS SIZE ]
          </button>
        ) : (
          <p>OVER 2048 A SIDE, PIXEL MODE NEEDS A SMALLER COPY.</p>
        )}
      </div>
    </AnimatePanelFrame>
  );
}

function ProjectsPanel() {
  const currentId = useStudio((state) => state.project.id);
  const [list, setList] = useState<ProjectListing[] | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [versions, setVersions] = useState<{ name: string; time: number }[]>([]);
  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT, fps: DEFAULT_FPS });
  const [kind, setKind] = useState<'drawing' | 'pixel'>('drawing');

  useEffect(() => {
    let live = true;
    void getEngine()
      .autosave()
      .then(() => getEngine().listProjects())
      .then((rows) => {
        if (live) setList(rows);
      });
    void getEngine()
      .versions()
      .then((rows) => {
        if (live) setVersions(rows);
      });
    return () => {
      live = false;
    };
  }, [currentId]);

  const reload = () => void getEngine().listProjects().then(setList);
  /** A new project was asked for: once it is there, the panel is out of its way. If the open one couldn't be saved first, nothing was made. */
  const made = () => {
    if (getEngine().project.id === currentId) reload();
    else useStudio.setState({ panel: 'none' });
  };

  return (
    <AnimatePanelFrame title="PROJECTS">
      <div className="mb-2 flex flex-wrap items-center gap-1" role="group" aria-label="New project kind">
        <span>NEW:</span>
        <button type="button" className={kind === 'drawing' ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={kind === 'drawing'} onClick={() => setKind('drawing')} {...explain('A new drawing project: ANIMATE\'s brushes, at any size.', 'For drawn animation.')}>
          [ DRAWING ]
        </button>
        <button type="button" className={kind === 'pixel' ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={kind === 'pixel'} data-animate-kind="pixel" onClick={() => setKind('pixel')} {...explain('A new pixel project: whole pixels, hard edges, a grid, up to 512 a side.', 'For pixel art, and for drawing for the site\'s slots.')}>
          [ PIXEL ]
        </button>
      </div>
      {kind === 'pixel' && <AnimateNewPixel onMade={made} />}
      <form
        className={`mb-2 flex-wrap items-end gap-2 ${kind === 'drawing' ? 'flex' : 'hidden'}`}
        onSubmit={(event) => {
          event.preventDefault();
          void getEngine().newProject(undefined, size.width, size.height, size.fps).then(made);
        }}
      >
        <SizeField label="WIDE" value={size.width} min={16} max={7680} onChange={(width) => setSize({ ...size, width })} />
        <SizeField label="TALL" value={size.height} min={16} max={7680} onChange={(height) => setSize({ ...size, height })} />
        <SizeField label="FPS" value={size.fps} min={1} max={60} onChange={(fps) => setSize({ ...size, fps })} />
        <button type="submit" className={PLATE_MEDIUM} {...explain('Starts a new project at the size and speed typed beside it.', 'The one you are in is saved in this browser first; if it cannot be, nothing new is started.')}>
          [ NEW ]
        </button>
      </form>
      {list === null && <p>LOOKING...</p>}
      {list !== null && list.length === 0 && <p>NO PROJECTS SAVED IN THIS BROWSER YET.</p>}
      <ul className="flex flex-col gap-1">
        {list?.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-2">
            <span className={`min-w-0 flex-1 truncate ${row.id === currentId ? 'text-accent-ink' : ''}`}>{row.name}</span>
            {row.id !== currentId && (
              <button type="button" className={PLATE_MEDIUM} onClick={() => void getEngine().switchProject(row.id)} {...explain('Opens this project in place of the one you are in.', 'The one you are in is saved in this browser first.')}>
                [ OPEN ]
              </button>
            )}
            {confirming === row.id ? (
              <button
                type="button"
                className={PLATE_MEDIUM}
                {...explain('Deletes this project and its drawings from this browser.', 'A file you saved from it is not touched.', NOTE.undo)}
                onClick={() => {
                  setConfirming(null);
                  void getEngine().deleteProject(row.id).then(reload);
                }}
              >
                [ REALLY DELETE ]
              </button>
            ) : (
              <button type="button" className={PLATE_MEDIUM} onClick={() => setConfirming(row.id)} {...explain('Asks whether to delete this project: the key changes and wants a second press.', 'For clearing out projects you no longer want.', NOTE.asks)}>
                [ DELETE ]
              </button>
            )}
          </li>
        ))}
      </ul>
      {versions.length > 0 && (
        <>
          <h3 className="mt-3 text-accent-ink">OLDER VERSIONS OF THIS ONE</h3>
          <ul className="flex flex-col gap-1">
            {versions.map((version) => (
              <li key={version.name} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate">{formatStamp(new Date(version.time).toISOString())}</span>
                <button type="button" className={PLATE_MEDIUM} onClick={() => void getEngine().openVersion(version.name)} {...explain('Opens this older version as a new project of its own.', 'The project you have now stays as it is.')}>
                  [ OPEN A COPY ]
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </AnimatePanelFrame>
  );
}

/** Whichever floating panel is open. */
export default function AnimatePanels() {
  const panel = useStudio((state) => state.panel);
  if (panel === 'menu') return <AnimateMenu />;
  if (panel === 'palette') return <AnimatePalettePanel />;
  if (panel === 'projects') return <ProjectsPanel />;
  if (panel === 'onion') return <AnimateOnionPanel />;
  if (panel === 'export') return <AnimateExportPanel />;
  if (panel === 'settings') return <AnimateSettings />;
  if (panel === 'tags') return <AnimateTagPanel />;
  if (panel === 'sound') return <AnimateSoundPanel />;
  if (panel === 'pixelmode') return <PixelModePanel />;
  if (panel === 'server') return <AnimateServerPanel />;
  if (panel === 'replace') return <AnimateReplacePanel />;
  if (panel === 'hue') return <AnimateHuePanel />;
  if (panel === 'opened')
    return (
      <AnimatePanelFrame title="OPENED" wide>
        <OpenedNotes />
      </AnimatePanelFrame>
    );
  return null;
}
