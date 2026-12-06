'use client';

import { useState } from 'react';
import { exportSize, startExport, stopExport, type ExportKind } from '../../lib/animate/export';
import { slotFileName } from '../../lib/animate/pixel';
import { PIXEL_SCALES } from '../../lib/animate/pixel-export';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { AnimatePanelFrame } from './AnimatePanels';
import { explain } from '../../lib/ui/explain';

const SCALES = [
  { scale: 1, label: '100%' },
  { scale: 0.5, label: '50%' },
  { scale: 0.25, label: '25%' },
];

/** A pixel project grows in whole steps only, so each pixel is an exact square block (PIXEL MODE push 4). */
const PIXEL_SIZES = PIXEL_SCALES.map((scale) => ({ scale, label: `${scale}X` }));

/** Exports. Built in this browser and saved where the person says. */
export default function AnimateExportPanel() {
  const project = useStudio((state) => state.project);
  const pixel = project.pixel !== undefined;
  const slot = project.pixel?.slot ?? null;
  const [scale, setScale] = useState(pixel ? 1 : 0.5);
  const [rangeOnly, setRangeOnly] = useState(project.range !== null);
  // A pixel drawing's sheet is see-through (the stage shows a checkerboard behind it), so its exports are too unless asked otherwise.
  const [transparent, setTransparent] = useState(pixel);
  const progress = useStudio((state) => state.exportProgress);
  const sizes = pixel ? PIXEL_SIZES : SCALES;
  const shown = sizes.some((item) => item.scale === scale) ? scale : sizes[0].scale;
  const { w, h } = exportSize(project, shown);
  const run = (kind: ExportKind) => void startExport(kind, { scale: shown, rangeOnly, transparent });
  const key = (kind: ExportKind, label: string, what: string, more: string) => (
    <button type="button" className={PLATE_MEDIUM} disabled={progress !== null} onClick={() => run(kind)} {...explain(what, more)}>
      [ {label} ]
    </button>
  );

  return (
    <AnimatePanelFrame title="EXPORT">
      <div className="flex flex-col gap-2">
        <div role="group" aria-label="Size" className="flex flex-wrap items-center gap-1">
          <span>SIZE</span>
          {sizes.map((item) => (
            <button
              key={item.scale}
              type="button"
              className={shown === item.scale ? PLATE_PRESSED : PLATE_MEDIUM}
              aria-pressed={shown === item.scale}
              onClick={() => setScale(item.scale)}
              {...(pixel
                ? explain(`Exports each pixel as a ${item.scale} by ${item.scale} square.`, 'Hard edges at every size: nothing is blurred. The size in pixels shows beside the keys.')
                : explain(`Exports at ${item.label.replace('%', ' percent')} of the sheet's size.`, 'Smaller makes a lighter file. The size in pixels shows beside the keys.'))}
            >
              [ {item.label} ]
            </button>
          ))}
          <span data-animate-export-size>
            {w} x {h}
          </span>
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={rangeOnly} disabled={project.range === null} onChange={(event) => setRangeOnly(event.target.checked)} />
          ONLY THE IN/OUT RANGE
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={transparent} onChange={(event) => setTransparent(event.target.checked)} />
          {pixel ? 'SEE-THROUGH (PNG, GIF, SHEET)' : 'PNG WITH NO PAPER'}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          {pixel && key('still', 'PNG', 'Saves the frame on screen as one PNG picture.', 'At the size picked above, every pixel a hard square.')}
          {key('gif', 'GIF', 'Builds an animated GIF and saves it where you choose.', pixel ? 'In the drawing’s exact colours when it has 256 or fewer; see-through when ticked.' : 'It has the paper behind it and no sound.')}
          {pixel && key('sheet', 'SPRITE SHEET', 'Saves every different frame side by side in one PNG, with a JSON file saying where each sits and how long it shows.', 'In the shape Aseprite’s sheet export writes, so game tools read it. Both come in one zip.')}
          {key('png', 'PNG FRAMES', 'Builds one PNG picture per frame, in a zip, and saves it where you choose.', pixel ? 'At the size picked above.' : 'Tick PNG WITH NO PAPER for a see-through background.')}
          {key('mp4', 'MP4', 'Builds an MP4 video and saves it where you choose.', 'With the sound if this browser can; if not, it says so.')}
          {key('webm', 'WEBM', 'Builds a WebM video and saves it where you choose.', 'With the sound if this browser can; if not, it says so.')}
          {progress !== null && (
            <>
              <span role="status">{progress}</span>
              <button type="button" className={PLATE_MEDIUM} onClick={stopExport} {...explain('Stops the export that is being built.', 'Your project is not changed.')}>
                [ STOP ]
              </button>
            </>
          )}
        </div>
        {slot !== null && (
          <div className="flex flex-wrap items-center gap-2" data-animate-export-slot>
            {key('slot', 'EXPORT FOR SLOT', `Saves the frame on screen as ${slotFileName(slot.file)}, at exactly ${project.width} x ${project.height}, see-through.`, `That is the file and size the art slot waits for. Put it in place as ${slot.file}.`)}
            <span>
              {slotFileName(slot.file)} AT {project.width} x {project.height}
            </span>
          </div>
        )}
      </div>
    </AnimatePanelFrame>
  );
}
