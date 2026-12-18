'use client';

import { DENSITIES, densityOther, type MediaDensity } from '../lib/web/media-density';
import { FILTER_KEY } from './WebFilterFold';
import { explain } from '../lib/ui/explain';

/**
 * MEDIA's one CALM / DENSE key (Luke, 2026-12-17): it names what a press does, as FILL WINDOW does, so on DENSE it reads CALM.
 * It stands in the one row above the pictures; a narrow window that stepped down by itself says so beside it.
 */
export default function WebDensityKey({ drawn, stepped, onPick }: { drawn: MediaDensity; /** A narrow window stepped the page down by itself. */ stepped: boolean; onPick: (setting: MediaDensity) => void }) {
  const next = densityOther(drawn);
  const target = DENSITIES.find((one) => one.value === next);
  const label = target?.label ?? '';
  return (
    <>
      <button
        type="button"
        onClick={() => onPick(next)}
        aria-label={`${label}: ${target?.line.toLowerCase() ?? ''}`}
        className={FILTER_KEY}
        data-density-key
        data-density-next={next}
        {...explain(next === 'calm' ? 'Gives the cards more room: three across.' : 'Fits more on the page: four across.', 'Only the look changes, never what is found. Remembered for the theme you are wearing.')}
      >
        {`[ ${label} ]`}
      </button>
      {stepped ? (
        <span role="status" className="text-label text-ink-quiet" data-density-stepped>
          NARROW WINDOW: CALM FOR NOW
        </span>
      ) : null}
    </>
  );
}
