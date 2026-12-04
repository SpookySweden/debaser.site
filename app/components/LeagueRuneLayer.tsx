'use client';

/**
 * A counted rune page under a stat panel (R1201-38; Luke, 2026-12-01: "properly incorporate runes into the stats in the
 * timeline and in the build planner, with it clearly marked and switchable"). Shared by BUILD's planner (part A) and
 * TIME's stat panel (part B), so both say the same things the same way: the marked amounts already in the panel, the
 * runes that vary with their steps keys (starting at NONE), the time-based ones by minute, the numbers that are not a
 * stat, what is not counted, and the patch the numbers were read on. `mark` names the data attributes (`data-build-…`,
 * `data-time-…`) the checks and drives find it by.
 */

import { RUNE_NUMBERS_PATCH, SHARD_NUMBERS_PATCH } from '../lib/leaguebot/runes/rune-numbers';
import type { RuneLayer } from '../lib/leaguebot/runes/rune-stats';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

export type StepPress = 'less' | 'more' | 'none' | 'full';

const at = (mark: string, name: string, value: string | number | boolean = true) => ({ [`data-${mark}-${name}`]: value });

export default function LeagueRuneLayer({
  layer,
  title,
  mark,
  level,
  minute,
  follows,
  patch,
  onStep,
}: {
  layer: RuneLayer;
  /** The line over the amounts, e.g. "* FROM RUNES (MY PAGE), ALREADY IN THE PANEL ABOVE:". */
  title: string;
  mark: 'build' | 'time';
  level: number;
  minute: number;
  /** What the time-based runes follow, in words: "GAME MINUTE ABOVE", "THE TIMELINE'S MINUTE". */
  follows: string;
  /** Riot's patch now (Data Dragon), to say when the table is older. */
  patch: string;
  onStep: (runeId: number, max: number, press: StepPress) => void;
}) {
  return (
    <div className="space-y-1" {...at(mark, 'runes-counted')}>
      <p className="text-label text-ink">{title}</p>
      {layer.rows.length > 0 ? (
        <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2" {...at(mark, 'rune-rows')}>
          {layer.rows.map((row, n) => (
            <li key={`${row.id}-${row.key}-${n}`} className="text-label tabular-nums text-ink" {...at(mark, 'rune-row', row.id)}>
              {row.text}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-label text-ink" {...at(mark, 'rune-rows-none')}>
          NOTHING YET: THE RUNES THAT VARY ARE AT NONE, AND NO OTHER RUNE ON THIS PAGE GIVES A STAT AT LEVEL {level}, {minute}:00.
        </p>
      )}
      {layer.varying.length > 0 ? (
        <ul className="space-y-1" aria-label="Runes that vary, set by hand">
          {layer.varying.map((rune) => (
            <li key={rune.id} className="flex flex-wrap items-center gap-1 text-label text-ink" {...at(mark, 'rune-steps', rune.id)}>
              <span className="tabular-nums" {...at(mark, 'rune-said')}>
                {rune.said}
              </span>
              {rune.max === 1 ? (
                <button
                  type="button"
                  className={rune.step === 1 ? PLATE_PRESSED : PLATE}
                  aria-pressed={rune.step === 1}
                  onClick={() => onStep(rune.id, 1, rune.step === 1 ? 'none' : 'full')}
                  {...at(mark, 'rune-switch', rune.id)}
                  {...explain(`Switches ${rune.rune} between its two states; its amounts follow.`)}
                >
                  [ SWITCH ]
                </button>
              ) : (
                <>
                  <button type="button" className={PLATE} onClick={() => onStep(rune.id, rune.max, 'less')} {...at(mark, 'rune-less', rune.id)} {...explain(`One step less of ${rune.rune}.`, 'Never below NONE.')}>
                    [ - ]
                  </button>
                  <button type="button" className={PLATE} onClick={() => onStep(rune.id, rune.max, 'more')} {...at(mark, 'rune-more', rune.id)} {...explain(`One step more of ${rune.rune}.`, `Never past ${rune.max}.`)}>
                    [ + ]
                  </button>
                  <button type="button" className={PLATE} onClick={() => onStep(rune.id, rune.max, 'none')} {...at(mark, 'rune-none', rune.id)} {...explain(`${rune.rune} back to none.`)}>
                    [ NONE ]
                  </button>
                  <button type="button" className={PLATE} onClick={() => onStep(rune.id, rune.max, 'full')} {...at(mark, 'rune-full', rune.id)} {...explain(`${rune.rune} all the way, ${rune.max} of ${rune.max}.`)}>
                    [ FULL ]
                  </button>
                </>
              )}
              {rune.beyond ? <span>({rune.beyond})</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {layer.timed.map((rune) => (
        <p key={rune.id} className="text-label tabular-nums text-ink" {...at(mark, 'rune-timed', rune.id)}>
          {rune.rune.toUpperCase()} BY GAME MINUTE (FOLLOWS {follows}): {rune.at.map((when) => `${when.minute}:00 ${when.text}`).join(' · ')}
          {rune.note ? `; ${rune.note.toUpperCase()}` : ''}
        </p>
      ))}
      {layer.listed.length > 0 ? (
        <div {...at(mark, 'rune-listed')}>
          <p className="text-label text-ink">NOT ADDED TO A STAT (DAMAGE, HEALING AND THE LIKE), AT LEVEL {level}:</p>
          <ul>
            {layer.listed.map((rune) => (
              <li key={rune.id} className="text-label text-ink">
                {rune.rune.toUpperCase()}: {rune.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {layer.uncounted.length > 0 ? (
        <p className="text-label text-ink" {...at(mark, 'rune-uncounted')}>
          NOT COUNTED: {layer.uncounted.map((rune) => `${rune.rune.toUpperCase()} (${rune.why})`).join(' · ')}
        </p>
      ) : null}
      <p className="text-label text-ink" {...at(mark, 'rune-patch')}>
        RUNE NUMBERS READ FROM RIOT&apos;S OWN TEXT FOR PATCH {RUNE_NUMBERS_PATCH}; SHARD NUMBERS FROM RIOT&apos;S PATCH NOTES UP TO THE SAME PATCH ({SHARD_NUMBERS_PATCH}).
        {patch !== RUNE_NUMBERS_PATCH ? ` RIOT IS NOW ON ${patch}, SO A FEW MAY HAVE MOVED.` : ''}
      </p>
    </div>
  );
}
