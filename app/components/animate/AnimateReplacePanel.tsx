'use client';

import { applyReplace, useEffects } from '../../lib/animate/pixel-effects';
import { useStudio } from '../../lib/animate/store';
import type { Swatch } from '../../lib/animate/types';
import { PLATE_LARGE, PLATE_MEDIUM, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { inkOn } from '../../lib/animate/colours';
import { AnimatePanelFrame } from './AnimatePanels';

/** One of the two colours: what it is now, any colour by hand, the named ones, and the palette. */
function Choice({ title, value, named, palette, onPick }: { title: string; value: string; named: [string, string | null][]; palette: Swatch[]; onPick: (colour: string) => void }) {
  return (
    <div role="group" aria-label={title} className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-16">{title}</span>
        <input type="color" aria-label={`${title} colour`} value={value} onChange={(event) => onPick(event.target.value)} className="h-10 w-16 cursor-pointer border-line border-ink bg-paper p-0" />
        <span className="font-mono">{value.toUpperCase()}</span>
        {named.map(
          ([name, colour]) =>
            colour !== null && (
              <button key={name} type="button" className={value === colour.toLowerCase() ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={value === colour.toLowerCase()} onClick={() => onPick(colour.toLowerCase())} {...explain(`Takes ${colour.toUpperCase()} as the colour for ${title}.`, `That is the colour ${name.toLowerCase()} has now.`)}>
                [ {name} ]
              </button>
            ),
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {palette.map((swatch, at) => (
          <button
            key={`${swatch.colour} ${at}`}
            type="button"
            aria-label={`${title} ${swatch.name}`}
            title={swatch.name}
            aria-pressed={value === swatch.colour.toLowerCase()}
            {...explain(`Takes the palette colour ${swatch.name.toLowerCase()} for ${title}.`, 'These squares are the palette of this project.')}
            className="flex h-9 w-9 cursor-pointer items-center justify-center border-line border-ink text-key"
            style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }}
            onClick={() => onPick(swatch.colour.toLowerCase())}
          >
            {value === swatch.colour.toLowerCase() ? 'x' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}

/** REPLACE COLOUR: every pixel of one colour becomes another, here or on every frame of the layer. */
export default function AnimateReplacePanel() {
  const { from, to, under, everyFrame, swatchToo } = useEffects();
  const main = useStudio((state) => state.colour);
  const second = useStudio((state) => state.colour2);
  const palette = useStudio((state) => state.project.palette);
  const selected = useStudio((state) => state.hasSelection);
  const inStrip = palette.some((swatch) => swatch.colour.toLowerCase() === from);
  return (
    <AnimatePanelFrame title="REPLACE COLOUR" wide>
      <div className="flex flex-col gap-3 text-title" data-animate-replace>
        <Choice title="FROM" value={from} named={[['UNDER THE PEN', under], ['MAIN', main]]} palette={palette} onPick={(colour) => useEffects.setState({ from: colour })} />
        <Choice title="TO" value={to} named={[['SECOND', second], ['MAIN', main]]} palette={palette} onPick={(colour) => useEffects.setState({ to: colour })} />
        <div role="group" aria-label="Where" className="flex flex-wrap gap-2">
          <button type="button" className={everyFrame ? PLATE_MEDIUM : PLATE_PRESSED} aria-pressed={!everyFrame} onClick={() => useEffects.setState({ everyFrame: false })} {...explain('Changes only the drawing on this frame.', 'The other drawings stay as they are.')}>
            [ THIS DRAWING ]
          </button>
          <button type="button" className={everyFrame ? PLATE_PRESSED : PLATE_MEDIUM} aria-pressed={everyFrame} onClick={() => useEffects.setState({ everyFrame: true })} {...explain('Changes every drawing on this layer.', 'One UNDO takes all of it back.')}>
            [ EVERY FRAME OF THIS LAYER ]
          </button>
        </div>
        {inStrip && (
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={swatchToo} onChange={(event) => useEffects.setState({ swatchToo: event.target.checked })} className="h-5 w-5 accent-bubble" />
            CHANGE THAT COLOUR IN THE PALETTE TOO
          </label>
        )}
        <p>{selected ? 'ONLY WHAT IS SELECTED.' : 'THE WHOLE CANVAS.'}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={PLATE_LARGE} onClick={() => void applyReplace()} {...explain('Turns every pixel of the FROM colour into the TO colour.', 'It says how many pixels changed; one UNDO takes it back.')}>
            [ REPLACE ]
          </button>
          <button type="button" className={PLATE_LARGE} onClick={() => useStudio.setState({ panel: 'none' })} {...explain('Closes this and changes nothing (ESC).', 'Nothing is changed.')}>
            [ CANCEL ]
          </button>
        </div>
      </div>
    </AnimatePanelFrame>
  );
}
