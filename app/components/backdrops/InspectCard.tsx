'use client';

import type { Card, Row, RowKey } from '../../lib/backdrops/cyclical/edit-model';
import { nudged, SLIDER_PLACES, sliderAt, sliderValue } from '../../lib/backdrops/cyclical/edit-slider';
import { PLATE, PLATE_PRESSED, TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/**
 * CYCLICAL OMEGA's INSPECT and EDIT card (SPEC-starfield-3.md, push 5 and Luke's D6 "EDIT EVERYTHING"): the body you clicked,
 * its name, one line saying what it is, and every property the simulation uses as a row in real units, each set live. Type
 * and bracket keys only, in the site's own look (a framed window, a title line, `[ - ]` / `[ + ]` keys, sliders): nothing
 * drawn. Props only: the rows come in from `cardOf` (`edit-model.ts`), every change goes out through `onEdit` with the row's
 * key and its new value in the row's shown unit (a choice by its word, a switch true or false, the moons by their count),
 * and `[ RESET ]` asks for the rails back. Where the card sits on the screen is its caller's.
 */
export type InspectCardProps = {
  card: Card | null;
  onEdit: (key: RowKey, value: number | string | boolean) => void;
  onReset: () => void;
  /** Shown when given: follow the body with the camera. */
  onFollow?: () => void;
  /** Shown when given: put the card away. */
  onClose?: () => void;
};


function RowControl({ row, onEdit }: { row: Row; onEdit: InspectCardProps['onEdit'] }) {
  if (row.kind === 'worked') return null;
  if (row.kind === 'key') {
    // BODY EDITOR B9: one key that does one thing (`[ ROUND ORBIT ]`).
    const option = row.options?.[0];
    if (option === undefined) return null;
    return (
      <button type="button" className={PLATE} onClick={() => onEdit(row.key, option.value)} {...explain(row.tip, 'ON ITS RAILS, THE RAIL BECOMES THAT CIRCLE; A LOOSE BODY IS SET GOING ROUND')}>
        [ {option.label} ]
      </button>
    );
  }
  if (row.kind === 'choice' || row.kind === 'switch') {
    return (
      <span className="flex flex-wrap gap-1" role="group" aria-label={row.label}>
        {(row.options ?? []).map((option, index) => {
          const on = index === row.value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={on}
              className={on ? PLATE_PRESSED : PLATE}
              onClick={() => onEdit(row.key, row.kind === 'switch' ? option.value === 'on' : option.value)}
              {...explain(`SETS ${row.label} TO ${option.label}`, row.tip)}
            >
              [ {option.label} ]
            </button>
          );
        })}
      </span>
    );
  }
  if (row.kind === 'count') {
    return (
      <span className="flex gap-1">
        <button type="button" className={PLATE} disabled={row.value <= row.min} onClick={() => onEdit(row.key, row.value - 1)} {...explain('TAKES AWAY THE OUTERMOST MOON', row.tip)}>
          [ - MOON ]
        </button>
        <button type="button" className={PLATE} disabled={row.value >= row.max} onClick={() => onEdit(row.key, row.value + 1)} {...explain('ADDS A MOON FURTHER OUT THAN THE REST', row.tip)}>
          [ + MOON ]
        </button>
      </span>
    );
  }
  // BODY EDITOR F2: MASS and SIZE slide by their logarithm and move a tenth a press (`edit-model.ts`, `Row.log`).
  const log = row.log === true;
  return (
    <span className="flex items-center gap-1">
      <button type="button" className={PLATE} disabled={row.value <= row.min} onClick={() => onEdit(row.key, nudged(row, -1))} {...explain(log ? `LOWERS ${row.label} BY A TENTH` : `LOWERS ${row.label} BY ONE STEP`, row.tip)}>
        [ - ]
      </button>
      <input
        type="range"
        min={log ? 0 : row.min}
        max={log ? SLIDER_PLACES : row.max}
        step={log ? 1 : row.step}
        value={sliderAt(row)}
        aria-label={row.label}
        aria-valuetext={`${row.text} ${row.unit}`.trim()}
        {...explain(`SETS ${row.label} BY SLIDING`, row.tip)}
        onChange={(event) => onEdit(row.key, sliderValue(row, Number(event.target.value)))}
        className="h-5 w-full min-w-0 flex-1 cursor-pointer accent-bubble"
      />
      <button type="button" className={PLATE} disabled={row.value >= row.max} onClick={() => onEdit(row.key, nudged(row, 1))} {...explain(log ? `RAISES ${row.label} BY A TENTH` : `RAISES ${row.label} BY ONE STEP`, row.tip)}>
        [ + ]
      </button>
    </span>
  );
}

export default function InspectCard({ card, onEdit, onReset, onFollow, onClose }: InspectCardProps) {
  if (card === null) return null;
  return (
    <section className="inspect-card frame w-80 max-w-full bg-paper p-1.5 text-label text-ink" aria-label={`${card.name}: its numbers`} data-inspect-card={card.id}>
      <div className={`${TITLE_BAR} flex items-center justify-between gap-1`}>
        <span>{card.name}</span>
        {onClose !== undefined && (
          <button type="button" className={PLATE} onClick={onClose} {...explain('PUTS THIS CARD AWAY', 'THE BODY STAYS AS YOU LEFT IT')}>
            [ CLOSE ]
          </button>
        )}
      </div>
      <div data-inspect-line="">{card.line}</div>
      <ul className="mt-1">
        {card.rows.map((row) => (
          <li key={row.key} className="rule-pixel py-0.5" data-inspect-row={row.key}>
            <div className="flex justify-between gap-1" title={row.tip}>
              <span>{row.label}</span>
              <span className="text-accent-ink">
                {row.text}
                {row.unit === '' ? '' : ` ${row.unit}`}
              </span>
            </div>
            <RowControl row={row} onEdit={onEdit} />
          </li>
        ))}
      </ul>
      <div className="mt-1 flex flex-wrap gap-1">
        {onFollow !== undefined && (
          <button type="button" className={PLATE} onClick={onFollow} {...explain('THE CAMERA FOLLOWS THIS BODY', 'IT KEEPS IT IN THE MIDDLE AS IT MOVES')}>
            [ FOLLOW ]
          </button>
        )}
        <button type="button" className={PLATE} onClick={onReset} {...explain('PUTS EVERY BODY BACK ON ITS RAILS', 'EVERY EDIT IN THIS SYSTEM IS UNDONE, ADDED BODIES GO')}>
          [ RESET ]
        </button>
      </div>
    </section>
  );
}
