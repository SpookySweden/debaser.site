'use client';

import { applyShift, setShift, useEffects } from '../../lib/animate/pixel-effects';
import type { ColourShift } from '../../lib/animate/pixel';
import { useStudio } from '../../lib/animate/store';
import { PLATE_MEDIUM } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { AnimatePanelFrame } from './AnimatePanels';

const ROWS: { key: keyof ColourShift; label: string; most: number; what: string }[] = [
  { key: 'hue', label: 'HUE', most: 180, what: 'Turns every colour round the colour wheel, in degrees. Greys stay grey.' },
  { key: 'strength', label: 'STRENGTH', most: 100, what: 'Makes colours stronger or weaker: -100 is grey.' },
  { key: 'lightness', label: 'LIGHTNESS', most: 100, what: 'Makes colours lighter or darker: -100 is black, 100 is white.' },
];

const close = () => useStudio.setState({ panel: 'none' });

/** HUE, LIGHTNESS: three sliders, each with its typed number, seen on the sheet as they move; APPLY lays it, CANCEL leaves every pixel. */
export default function AnimateHuePanel() {
  const shift = useEffects((state) => state.shift);
  const selected = useStudio((state) => state.hasSelection);
  return (
    <AnimatePanelFrame title="HUE, LIGHTNESS">
      <div
        className="flex flex-col gap-3 text-title"
        data-animate-hue
        // The studio's keys leave a typed box alone, so Esc is heard here too.
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation();
            close();
          }
        }}
      >
        <p>{selected ? 'ONLY WHAT IS SELECTED.' : 'THE WHOLE DRAWING.'}</p>
        {ROWS.map((row) => (
          <div key={row.key} className="flex items-end gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span>{row.label}</span>
              <input
                type="range"
                aria-label={row.label}
                min={-row.most}
                max={row.most}
                step={1}
                value={shift[row.key]}
                onChange={(event) => setShift({ [row.key]: Number(event.target.value) })}
                className="h-6 w-full cursor-pointer accent-bubble"
                {...explain(row.what, 'Seen on the sheet as you drag.')}
              />
            </label>
            <input
              type="number"
              aria-label={`${row.label} number`}
              min={-row.most}
              max={row.most}
              value={shift[row.key]}
              onChange={(event) => setShift({ [row.key]: Number(event.target.value) })}
              className="frame w-24 bg-paper px-1 py-0.5 font-mono text-title text-ink outline-none focus:outline-2 focus:outline-dotted focus:outline-focus-ring"
            />
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={PLATE_MEDIUM} onClick={applyShift} {...explain('Lays these colours on the drawing.', 'One UNDO takes it back.')}>
            [ APPLY ]
          </button>
          <button type="button" className={PLATE_MEDIUM} onClick={close} {...explain('Closes this and leaves every pixel as it was (ESC).', 'Nothing is changed.')}>
            [ CANCEL ]
          </button>
        </div>
      </div>
    </AnimatePanelFrame>
  );
}
