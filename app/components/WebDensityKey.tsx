'use client';

import { DENSITIES, densityBeside, type MediaDensity } from '../lib/web/media-density';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * MEDIA's DENSITY key (MEDIA-DESIGN 5d): five stops from one box and big pictures to everything at once, with an arrow at each
 * end. Always directly under the search box, at every stop and in every theme, so it is also the way back from MINIMAL.
 */
export default function WebDensityKey({ drawn, stepped, onPick }: { drawn: MediaDensity; /** A narrow window stepped the page down by itself (Q14). */ stepped: boolean; onPick: (stop: MediaDensity) => void }) {
  const end = (by: -1 | 1) => {
    const next = densityBeside(drawn, by);
    const label = DENSITIES.find((stop) => stop.value === next)?.label ?? '';
    return (
      <button type="button" onClick={() => onPick(next)} disabled={next === drawn} aria-label={by < 0 ? `Less on the page: ${label}` : `More on the page: ${label}`} className={PLATE} data-density-step={by} {...explain(by < 0 ? 'One step calmer: bigger cards with less on them.' : 'One step fuller: smaller cards with more on them.', 'Only the look changes, never what is found.')}>
        {by < 0 ? '[ ◄ ]' : '[ ► ]'}
      </button>
    );
  };
  return (
    <div role="group" aria-label="Density" className="mb-1 flex flex-wrap items-center gap-1" data-density-key data-undo-picks="DENSITY">
      <span className="mr-1 text-label font-bold text-ink">DENSITY:</span>
      {end(-1)}
      {DENSITIES.map((stop) => {
        const on = stop.value === drawn;
        return (
          <button key={stop.value} type="button" onClick={() => onPick(stop.value)} aria-pressed={on} aria-label={`Density: ${stop.label}. ${stop.line}`} className={on ? PLATE_PRESSED : PLATE} data-density={stop.value} {...explain(`Sets how much the page shows and how big its cards are: ${stop.line.toLowerCase()}.`, 'Remembered for the theme you are wearing. In GRID, arrows move between cards, Enter goes to a card\'s keys and Esc comes back.')}>
            {on ? stop.label : `[ ${stop.label} ]`}
          </button>
        );
      })}
      {end(1)}
      {stepped ? (
        <span role="status" className="text-label text-ink-quiet" data-density-stepped>
          NARROW WINDOW: CALM FOR NOW. PRESS A STOP TO USE IT HERE.
        </span>
      ) : null}
    </div>
  );
}
