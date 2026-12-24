'use client';

import { useEffect, useRef, useState } from 'react';
import { formatStamp } from '../../lib/forum/format';
import { getEngine } from '../../lib/animate/engine';
import type { ProjectListing } from '../../lib/animate/storage';
import { startShown, useStudio } from '../../lib/animate/store';
import { PLATE_LARGE, PLATE_MEDIUM } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import AnimateNewPixel from './AnimateNewPixel';

/** How many of the last projects it offers; the rest are in PROJECTS. */
const LAST_SHOWN = 4;

/**
 * What ANIMATE opens with over a blank sheet (Luke, 2026-12-23: "A small choice (Recommended)"): PIXEL ART, DRAWING, OPEN A FILE and the last
 * projects. Any press on the sheet closes it and draws, so it is never in the way of someone who just wants to start.
 */
export default function AnimateStart() {
  const shown = useStudio(startShown);
  const uiScale = useStudio((state) => state.settings.uiScale);
  const [pixel, setPixel] = useState(false);
  const [last, setLast] = useState<ProjectListing[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const turned = useRef(false);

  // The key just pressed has gone with its step, so the keyboard goes on from the first key of the new one. Never as the page opens.
  useEffect(() => {
    if (!turned.current) return;
    turned.current = false;
    box.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [pixel]);

  useEffect(() => {
    if (!shown) return undefined;
    let live = true;
    const engine = getEngine();
    void engine.listProjects().then(
      (rows) => {
        if (live) setLast(rows.filter((row) => row.id !== engine.project.id).slice(0, LAST_SHOWN));
      },
      () => undefined, // A browser that keeps nothing has no last projects; it has been said already.
    );
    return () => {
      live = false;
    };
  }, [shown]);

  if (!shown) return null;

  const turn = (to: boolean) => {
    turned.current = true;
    setPixel(to);
  };
  const close = () => useStudio.setState({ startOpen: false });
  // The blank sheet already there will do, unless it is a pixel one.
  const draw = () => {
    if (getEngine().isPixel) void getEngine().newProject();
    else close();
  };

  return (
    // Only the choice itself takes presses: round it is the sheet, and a press there draws.
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-2">
      <div ref={box} role="group" aria-label="Start with" data-animate-start className="pointer-events-auto flex max-h-full max-w-full flex-col gap-2 overflow-y-auto frame bg-paper p-3 text-title text-ink" style={{ zoom: uiScale }}>
        {pixel ? (
          <>
            <p>HOW BIG, IN PIXELS?</p>
            <AnimateNewPixel onMade={() => undefined} />
            <div>
              <button type="button" className={PLATE_MEDIUM} onClick={() => turn(false)} {...explain('Goes back to the first choice.', 'Nothing has been started yet.')}>
                [ BACK ]
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={PLATE_LARGE} onClick={() => turn(true)} {...explain('Asks how big, then starts a pixel project: whole pixels, hard edges and a grid.', "For pixel art, and for drawing for the site's slots.")}>
                [ PIXEL ART ]
              </button>
              <button type="button" className={PLATE_LARGE} onClick={draw} {...explain("Starts a drawing with ANIMATE's brushes, on a white sheet.", 'For drawn animation. A press anywhere on the sheet does the same.')}>
                [ DRAWING ]
              </button>
              <button type="button" className={PLATE_LARGE} onClick={() => document.getElementById('animate-open-file')?.click()} {...explain('Opens a project file you saved, or an Aseprite file.', 'It opens as a project of its own.')}>
                [ OPEN A FILE ]
              </button>
            </div>
            {last.length > 0 && (
              <div role="group" aria-label="Your last projects" className="flex flex-col gap-1">
                <p>YOUR LAST PROJECTS</p>
                {last.map((row) => (
                  <div key={row.id} className="flex flex-wrap items-center gap-2">
                    <button type="button" data-animate-start-project={row.id} className={`${PLATE_MEDIUM} max-w-full truncate text-left`} onClick={() => void getEngine().switchProject(row.id)} {...explain('Opens this project where you left it.', 'Every project in this browser is under MENU, PROJECTS.')}>
                      [ {row.name} ]
                    </button>
                    {/* Many are UNTITLED: when it was last saved tells them apart. */}
                    {row.savedAt > 0 && <span className="text-key">{formatStamp(new Date(row.savedAt).toISOString())}</span>}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
