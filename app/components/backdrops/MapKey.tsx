'use client';

import { keyRows, type KeyRow } from '../../lib/backdrops/cyclical/map-key';
import { RAMP } from '../../lib/backdrops/cyclical/sim';

/**
 * A KEY TO THE MARKS (GALAXY MEANING, Luke 12-12): a row of SANDBOX's strip, opened by its `[ KEY ]` key. What the universe
 * map's marks mean: the kinds, the colours fresh to spent (`RAMP`, the map's own stops, in the page's own dyes so a theme
 * changes the card as it changes the map) and the rings. Plain dots, dotted rings and discs only: nothing is drawn that the
 * map does not draw. The words are `map-key.ts`'s.
 */
function Sample({ row }: { row: KeyRow }) {
  const size = row.sample === 'kind' ? 6 + (row.size ?? 1) * 4 : 14;
  const ink = row.ink !== undefined ? `var(--dye-${row.ink})` : 'var(--dye-white)';
  if (row.sample === 'ring') {
    const rings = row.size ?? 1;
    return (
      <span className="inline-flex items-center justify-center" style={{ width: 22, height: 22 }} aria-hidden="true">
        <span style={{ width: 8 + rings * 6, height: 8 + rings * 6, border: `2px dotted ${ink}`, borderRadius: '50%', opacity: rings === 1 ? 0.6 : 1 }} />
      </span>
    );
  }
  if (row.sample === 'ticks') {
    // Four short faint dotted corner ticks: a bracket, not a ring (`map-marks.ts` TICK).
    const tick = { position: 'absolute', width: 6, height: 6, opacity: 0.6, borderColor: ink, borderStyle: 'dotted' } as const;
    return (
      <span className="relative inline-block" style={{ width: 22, height: 22 }} aria-hidden="true">
        <span style={{ ...tick, left: 2, top: 2, borderTopWidth: 2, borderLeftWidth: 2 }} />
        <span style={{ ...tick, right: 2, top: 2, borderTopWidth: 2, borderRightWidth: 2 }} />
        <span style={{ ...tick, left: 2, bottom: 2, borderBottomWidth: 2, borderLeftWidth: 2 }} />
        <span style={{ ...tick, right: 2, bottom: 2, borderBottomWidth: 2, borderRightWidth: 2 }} />
      </span>
    );
  }
  if (row.sample === 'hatch') {
    return <span className="inline-block" style={{ width: 22, height: 14, backgroundImage: `repeating-linear-gradient(45deg, ${ink} 0 1px, transparent 1px 4px)` }} aria-hidden="true" />;
  }
  const hole = row.id === 'hole';
  return (
    <span className="inline-flex items-center justify-center" style={{ width: 22, height: 22 }} aria-hidden="true">
      <span style={{ width: size, height: size, borderRadius: '50%', background: hole ? 'var(--dye-black)' : ink, border: hole ? '1px solid var(--dye-white)' : undefined }} />
    </span>
  );
}

export default function MapKey() {
  return (
    <div className="sandbox-scenes" data-sandbox-key-card="" role="group" aria-label="KEY TO THE MARKS">
      {keyRows(RAMP).map((group) => (
        <div key={group.title} className="sandbox-row">
          <span className="text-ink-bar">{group.title}</span>
          {group.rows.map((row) => (
            <span key={row.id} className="inline-flex items-center gap-1" title={row.says} data-key-row={row.id}>
              <Sample row={row} />
              <span>{row.word}</span>
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}
