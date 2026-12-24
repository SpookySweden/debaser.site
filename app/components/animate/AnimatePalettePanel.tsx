'use client';

import { useRef } from 'react';
import { inkOn, readPalette } from '../../lib/animate/colours';
import { getEngine } from '../../lib/animate/engine';
import { readPaletteFile, writeGpl, writeHex, writePaintNet, writePal } from '../../lib/animate/palette-formats';
import { markUsed, uniqueSwatches } from '../../lib/animate/palette-library';
import { saveBlobAs } from '../../lib/animate/project-file';
import type { Swatch } from '../../lib/animate/types';
import AnimatePaletteLibrary from './AnimatePaletteLibrary';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM } from '../../lib/ui/controls';
import { AnimatePanelFrame } from './AnimatePanels';
import { explain } from '../../lib/ui/explain';

/** The palette file kinds SAVE AS writes: Aseprite, GIMP and Lospec read .gpl, .hex and .pal; Paint.NET reads .txt; .json is ANIMATE's own. */
const SAVE_KINDS: { ext: string; write: (name: string, swatches: Swatch[]) => string; what: string }[] = [
  { ext: '.gpl', write: writeGpl, what: 'a GIMP palette, which Aseprite, Krita and GIMP open' },
  { ext: '.hex', write: (_, swatches) => writeHex(swatches), what: 'a list of colour codes, as Lospec gives them' },
  { ext: '.pal', write: (_, swatches) => writePal(swatches), what: 'a JASC palette, which Aseprite and many older programs open' },
  { ext: '.txt', write: (_, swatches) => writePaintNet(swatches), what: 'a Paint.NET palette' },
  { ext: '.json', write: (_, swatches) => JSON.stringify({ animatePalette: 1, swatches }, null, 2), what: "ANIMATE's own palette file" },
];

/** Any colour at all, the palette, and carrying a palette between projects as a file. The pop-up has the swatches; this is the rest. */
export default function AnimatePalettePanel() {
  const colour = useStudio((state) => state.colour);
  const palette = useStudio((state) => state.project.palette);
  const file = useRef<HTMLInputElement>(null);
  const has = palette.some((swatch) => swatch.colour === colour);
  const engine = getEngine();
  return (
    <AnimatePanelFrame title="COLOURS" wide>
      <label className="mb-2 flex items-center gap-2 text-title">
        <span>ANY COLOUR</span>
        <input
          type="color"
          aria-label="Colour"
          value={colour}
          onChange={(event) => useStudio.setState({ colour: event.target.value })}
          className="h-10 w-16 cursor-pointer border-line border-ink bg-paper p-0"
        />
      </label>
      <div role="group" aria-label="Palette" className="mb-2 grid grid-cols-8 gap-1">
        {palette.map((swatch, at) => (
          <button
            key={`${swatch.colour} ${at}`}
            type="button"
            aria-label={swatch.name}
            aria-pressed={colour === swatch.colour}
            title={swatch.name}
            {...explain(`Takes up the colour ${swatch.name.toLowerCase()}.`, 'These squares are the palette of this project.')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center border-line border-ink text-key"
            style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }}
            onClick={() => useStudio.setState({ colour: swatch.colour })}
          >
            {colour === swatch.colour ? 'x' : ''}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Palette keys" className="flex flex-wrap gap-x-1">
        <button
          type="button"
          className={PLATE_MEDIUM}
          disabled={has}
          aria-label="Keep this colour in the palette"
          {...explain('Adds the colour you have now to the palette.', 'Greyed out if it is already there.')}
          onClick={() => engine.edit('PALETTE', (project) => ({ ...project, palette: [...project.palette, { name: colour.toUpperCase(), colour }] }))}
        >
          [ KEEP IT ]
        </button>
        <button
          type="button"
          className={PLATE_MEDIUM}
          disabled={!has}
          aria-label="Take this colour out of the palette"
          {...explain('Takes the colour you have now out of the palette.', 'Greyed out if it is not in it. UNDO brings it back.')}
          onClick={() => engine.edit('PALETTE', (project) => ({ ...project, palette: project.palette.filter((swatch) => swatch.colour !== colour) }))}
        >
          [ DROP IT ]
        </button>
        <button type="button" className={PLATE_MEDIUM} aria-label="Load a palette file" onClick={() => file.current?.click()} {...explain('Loads a palette file (.gpl, .hex, .pal, .txt or .json) in place of the whole strip.', 'UNDO brings the old palette back.')}>
          [ LOAD ]
        </button>
      </div>
      <div role="group" aria-label="Save the palette as a file" className="mt-1 flex flex-wrap items-center gap-x-1">
        <span>SAVE AS</span>
        {SAVE_KINDS.map((kind) => (
          <button
            key={kind.ext}
            type="button"
            className={PLATE_MEDIUM}
            aria-label={`Save the palette as ${kind.ext}`}
            {...explain(`Saves the strip as ${kind.what} (palette${kind.ext}), where you choose.`, 'For carrying these colours to another project or program.')}
            onClick={() => void saveBlobAs(new Blob([kind.write(engine.project.name, palette)], { type: kind.ext === '.json' ? 'application/json' : 'text/plain' }), `palette${kind.ext}`, 'Palette', [kind.ext])}
          >
            [ {kind.ext.slice(1).toUpperCase()} ]
          </button>
        ))}
        <input
          ref={file}
          type="file"
          accept=".json,.gpl,.hex,.pal,.txt"
          className="sr-only"
          tabIndex={-1}
          aria-label="Palette file"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = '';
            if (chosen === undefined) return;
            void chosen.text().then((text) => {
              const read = chosen.name.toLowerCase().endsWith('.json') ? readPalette(text) : readPaletteFile(chosen.name, text);
              if (read === null) engine.notify('THAT IS NOT A PALETTE FILE', true);
              else {
                const swatches = uniqueSwatches(read);
                engine.edit('PALETTE', (project) => ({ ...project, palette: swatches }));
                markUsed(swatches);
              }
            });
          }}
        />
      </div>
      <AnimatePaletteLibrary />
    </AnimatePanelFrame>
  );
}
