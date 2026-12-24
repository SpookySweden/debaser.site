'use client';

import { inkOn } from '../../lib/animate/colours';
import { swapColours } from '../../lib/animate/pixel-select';
import { useStudio } from '../../lib/animate/store';
import { KEY_FOCUS } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const SQUARE = `flex shrink-0 cursor-pointer items-center justify-center border-line border-ink text-heading ${KEY_FOCUS}`;
/** One column as far as it fits most windows; a bigger palette goes two across, still in its own order. */
const ONE_COLUMN = 16;

/**
 * The colour strip along one edge of a pixel sheet (SPEC-pixel-mode.md; Luke, 2026-12-23): MAIN and SECOND at its head, then the project's
 * palette. One press takes a colour as MAIN, the right button as SECOND. Beside the sheet, never over it.
 */
export default function AnimatePixelStrip() {
  const colour = useStudio((state) => state.colour);
  const colour2 = useStudio((state) => state.colour2);
  const palette = useStudio((state) => state.project.palette);
  const uiScale = useStudio((state) => state.settings.uiScale);
  const nameOf = (wanted: string) => palette.find((swatch) => swatch.colour === wanted)?.name.toLowerCase() ?? wanted;
  return (
    <div role="group" aria-label="Colour strip" data-animate-strip className="flex min-h-0 shrink-0 flex-col items-center gap-1 border-ink bg-sun-pale p-1 max-md:hidden" style={{ zoom: uiScale }}>
      <div className="flex flex-col items-center gap-1 border-b-line border-ink pb-1 text-heading text-ink">
        <span>MAIN</span>
        <button
          type="button"
          aria-label={`Main colour, ${nameOf(colour)}`}
          data-animate-main={colour}
          className={`${SQUARE} h-12 w-12`}
          style={{ backgroundColor: colour }}
          onClick={() => useStudio.setState({ panel: 'palette' })}
          {...explain('The colour the tools draw with. A press opens COLOURS, for any colour at all.', 'Pick another from the squares below it.')}
        />
        <span>SECOND</span>
        <button
          type="button"
          aria-label={`Second colour, ${nameOf(colour2)}`}
          data-animate-second={colour2}
          className={`${SQUARE} h-9 w-9`}
          style={{ backgroundColor: colour2 }}
          onClick={swapColours}
          {...explain('The other colour, for DITHER and for flicking between two. A press swaps it with MAIN (X).', 'The right button on a square below makes that one SECOND.')}
        />
      </div>
      <div role="group" aria-label="Palette strip" className={`grid min-h-0 gap-0.5 overflow-y-auto p-1 ${palette.length > ONE_COLUMN ? 'grid-cols-2' : 'grid-cols-1'}`}>
        {palette.map((swatch, at) => (
          <button
            key={`${swatch.colour} ${at}`}
            type="button"
            aria-label={swatch.colour === colour2 ? `${swatch.name}, second colour` : swatch.name}
            aria-pressed={swatch.colour === colour}
            title={swatch.name}
            data-animate-strip-colour={swatch.colour}
            className={`${SQUARE} h-9 w-9`}
            style={{ backgroundColor: swatch.colour, color: inkOn(swatch.colour) }}
            onClick={() => useStudio.setState({ colour: swatch.colour })}
            onContextMenu={() => useStudio.setState({ colour2: swatch.colour })}
            {...explain(`Takes up ${swatch.name.toLowerCase()} as MAIN; the right button takes it as SECOND.`, "These squares are this project's palette. SHADE moves along them in this order.")}
          >
            {swatch.colour === colour ? 'x' : swatch.colour === colour2 ? '2' : ''}
          </button>
        ))}
      </div>
    </div>
  );
}
