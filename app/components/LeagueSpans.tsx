'use client';

/**
 * STATS, you against yourself (SPEC-leaguebot-20.md, push 3: features 10 and 11): WINS AGAINST LOSSES, and ANY TWO
 * SPANS of your own games side by side (the last 10 against the 10 before, this patch against last, one champion or
 * lane against another). Two folded sections, each one sentence first. Nothing is asked for: both read the game list
 * STATS already holds. Each table always has the same rows, and each sentence's box holds its longest form unseen, so
 * choosing another pair moves nothing.
 */

import { useMemo, useState } from 'react';
import { FEW_GAMES } from '../lib/leaguebot/compare';
import { compareSpans, firstPair, presetsOf, spansHeadline, spansOf, winLossHeadline, winLossSpans, type Span, type SpanRow } from '../lib/leaguebot/spans';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import type { MatchSummary } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { Chunk, type Chunks } from './LeagueChunks';
import StatLabel from './LeagueStat';

/** The ids these two sections have in STATS' plan, with a mark that changes when the games do. */
export function spanPlan(matches: readonly MatchSummary[]): { id: string; mark: string }[] {
  const mark = `${matches.length}:${matches.reduce((latest, m) => Math.max(latest, m.at), 0)}`;
  return [
    { id: 'winloss', mark },
    { id: 'spans', mark },
  ];
}

/**
 * The heads are fixed words (FIRST and SECOND, as the two pickers above the table are called), never the spans' own
 * names: a long name would wrap a head and push every row down when another pair is picked.
 */
function Rows({ rows, a, b, kind, heads }: { rows: SpanRow[]; a: Span; b: Span; kind: 'winloss' | 'spans'; heads: [string, string, string] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-label text-ink" data-span-table={kind}>
        <caption className="sr-only">
          {a.label} against {b.label}, number by number
        </caption>
        <thead>
          <tr className="text-left">
            <th scope="col" className="px-2 py-1 font-normal">
              MEASURE
            </th>
            <th scope="col" className="px-2 py-1 text-right font-normal">
              {heads[0]}
            </th>
            <th scope="col" className="px-2 py-1 text-right font-normal">
              {heads[1]}
            </th>
            <th scope="col" className="px-2 py-1 font-normal">
              {heads[2]}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="rule-pixel" data-span-row={row.id}>
              <th scope="row" className="px-2 py-1 text-left font-normal">
                <StatLabel label={row.label} />
              </th>
              <td className="px-2 py-1 text-right tabular-nums">{row.a}</td>
              <td className="px-2 py-1 text-right tabular-nums">{row.b}</td>
              <td className="px-2 py-1 tabular-nums">{row.diff === null ? `FEW GAMES (${row.aGames} AND ${row.bGames})` : row.change}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const FEW_NOTE = `A NUMBER THAT RESTS ON FEWER THAN ${FEW_GAMES} GAMES ON EITHER SIDE IS SHOWN, WITH BOTH COUNTS, BUT NOT COMPARED.`;

/** A sentence in a box that already holds its longest form unseen, so a change of words never moves what is below. */
function Sentence({ id, text, longest }: { id: string; text: string; longest: string }) {
  return (
    <div className="grid px-2 pt-1 text-prose text-ink">
      <p className="col-start-1 row-start-1" data-headline={id}>
        {text}
      </p>
      <p className="invisible col-start-1 row-start-1" aria-hidden="true">
        {longest}
      </p>
    </div>
  );
}

export default function LeagueSpans({ matches, data, chunks }: { matches: MatchSummary[]; data: StaticData | null; chunks: Chunks }) {
  const [wins, losses] = useMemo(() => winLossSpans(matches), [matches]);
  const winRows = useMemo(() => compareSpans(wins, losses, 'more', ['winRate']), [wins, losses]);
  const spans = useMemo(() => spansOf(matches, (id) => championName(data, id)), [matches, data]);
  const presets = useMemo(() => presetsOf(spans), [spans]);
  const [picked, setPicked] = useState<[string, string] | null>(null);

  const find = (id: string) => spans.find((span) => span.id === id);
  // A pair picked before the games changed may name a span that is gone: then the section opens as it first would.
  const pair = picked && find(picked[0]) && find(picked[1]) ? picked : firstPair(spans);
  const a = pair ? find(pair[0]) : undefined;
  const b = pair ? find(pair[1]) : undefined;
  const rows = a && b ? compareSpans(a, b, 'better') : [];
  const longestLabel = spans.reduce((longest, span) => (span.label.length > longest.length ? span.label : longest), '');
  const longest = `${longestLabel} (100 games) against ${longestLabel} (100 games): ${longestLabel} has too few games to compare yet (${FEW_GAMES} needed on each side).`;

  return (
    <>
      <Chunk tab="stats" id="winloss" title="WINS AGAINST LOSSES" count={winRows.length} note={`${wins.games.length} won, ${losses.games.length} lost`} chunks={chunks}>
        <Sentence id="stats-winloss" text={winLossHeadline(wins, losses, winRows)} longest={winLossHeadline(wins, losses, winRows)} />
        <Rows rows={winRows} a={wins} b={losses} kind="winloss" heads={['WINS', 'LOSSES', 'WINS AGAINST LOSSES']} />
        <p className="px-2 py-1 text-label text-ink-quiet">
          YOUR OWN GAMES ONLY. MORE AND LESS, NOT BETTER AND WORSE: WHAT IS DIFFERENT IN THE GAMES YOU WIN. {FEW_NOTE}
        </p>
      </Chunk>

      <Chunk tab="stats" id="spans" title="YOU AGAINST YOURSELF" count={rows.length} note="any two parts of your own games" chunks={chunks}>
        {a && b ? (
          <>
            <Sentence id="stats-spans" text={spansHeadline(a, b, rows)} longest={longest} />
            <div className="space-y-2 px-2 py-2">
              {presets.length > 0 ? (
                <div className="flex flex-wrap gap-1" data-span-presets>
                  {presets.map((preset) => {
                    const on = pair !== null && pair[0] === preset.a && pair[1] === preset.b;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={on}
                        className={on ? PLATE_PRESSED : PLATE}
                        onClick={() => setPicked([preset.a, preset.b])}
                        data-span-preset={preset.id}
                        {...explain(`Sets ${preset.label.toLowerCase()}, number by number.`, 'Both halves are your own games, already read: nothing is asked for.')}
                      >
                        [ {preset.label} ]
                      </button>
                    );
                  })}
                </div>
              ) : null}
              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-1 text-label text-ink">
                  FIRST:
                  <select value={a.id} onChange={(event) => setPicked([event.target.value, b.id])} className={FIELD_TIGHT} data-span-side="a" {...explain('The first part of your games: every row reads the first against the second.')}>
                    {spans.map((span) => (
                      <option key={span.id} value={span.id}>
                        {span.label} ({span.games.length})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-1 text-label text-ink">
                  SECOND:
                  <select value={b.id} onChange={(event) => setPicked([a.id, event.target.value])} className={FIELD_TIGHT} data-span-side="b" {...explain('The part of your games the first is set against.', `A number that rests on fewer than ${FEW_GAMES} games on either side says FEW GAMES instead of a difference.`)}>
                    {spans.map((span) => (
                      <option key={span.id} value={span.id}>
                        {span.label} ({span.games.length})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <Rows rows={rows} a={a} b={b} kind="spans" heads={['FIRST', 'SECOND', 'FIRST AGAINST SECOND']} />
            <p className="px-2 py-1 text-label text-ink-quiet">{FEW_NOTE}</p>
          </>
        ) : (
          <p className="px-2 py-1 text-prose text-ink" data-headline="stats-spans">
            Not enough games yet to set one part of them against another.
          </p>
        )}
      </Chunk>
    </>
  );
}
