'use client';

/**
 * REVIEW's LANE RACE (SPEC-leaguebot-20.md, push 3: feature 9): one folded section under an opened game. One sentence
 * first; then a scale through the game with you and your lane opponent at that minute (gold, CS, XP, level, and who is
 * ahead in a sign and a word); then every minute the lead went from one of you to the other, with what had just
 * happened. The scale and its four rows never change height; the list, which does, comes last.
 * The section's open state belongs to the REVIEW tab's own `useChunks` (LeagueReview.tsx), which takes `racePlan`.
 */

import { useState } from 'react';
import { changeWords, firstRaceMinute, lastRaceMinute, leadChanges, raceAt, raceHeadline, RACE_FLOOR, RACE_MEASURES, type RaceMeasure } from '../lib/leaguebot/lane-race';
import type { MatchReview } from '../lib/leaguebot/review-types';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { Chunk, type ChunkPlan, type Chunks } from './LeagueChunks';
import StatLabel from './LeagueStat';

/** LANE RACE's chunk for REVIEW's plan: none when the game has no known lane opponent. */
export function racePlan(review: MatchReview): ChunkPlan[] {
  return review.opponent && review.frames.length >= 2 ? [{ id: 'race', mark: String(review.frames.length) }] : [];
}

export default function LeagueLaneRace({ review, data, chunks }: { review: MatchReview; data: StaticData | null; chunks: Chunks }) {
  const first = firstRaceMinute(review);
  const last = lastRaceMinute(review);
  const [minute, setMinute] = useState(() => Math.max(first, Math.min(10, last)));
  const [measure, setMeasure] = useState<RaceMeasure>('gold');
  if (!review.opponent || review.frames.length < 2) return null;

  const them = championName(data, review.opponent.championId);
  const at = Math.max(first, Math.min(minute, last));
  const rows = raceAt(review, at) ?? [];
  const changes = leadChanges(review, measure, them);
  const word = RACE_MEASURES.find((m) => m.id === measure)?.word ?? '';

  return (
    <Chunk tab="review" id="race" title="LANE RACE" count={changes.length} note={`you against ${them}, minute by minute`} chunks={chunks}>
      {/* The sentence follows the measure picked further down: its box holds all three unseen, so it never changes height. */}
      <div className="grid px-2 pt-1 text-prose text-ink">
        <p className="col-start-1 row-start-1" data-headline="review-race">
          {raceHeadline(review, measure, them)}
        </p>
        {RACE_MEASURES.map((m) => (
          <p key={m.id} className="invisible col-start-1 row-start-1" aria-hidden="true">
            {raceHeadline(review, m.id, them)}
          </p>
        ))}
      </div>

      <div className="space-y-2 px-2 py-2">
        <p className="text-heading tabular-nums text-ink" data-race-minute>
          MINUTE {at}
          {at === last ? ' (THE END)' : ''}
        </p>
        <input
          type="range"
          min={first}
          max={last}
          step={1}
          value={at}
          onChange={(event) => setMinute(Number(event.target.value))}
          aria-label={`Minute of the game, for you against ${them}`}
          aria-valuetext={`Minute ${at}`}
          className="h-5 w-full cursor-pointer accent-bubble"
          data-race-slider
          {...explain(`Moves through this game a minute at a time; you and ${them} below follow.`, 'Arrows step a minute, Home and End go to the start and the end of the game.')}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-label text-ink" data-race-table>
          <caption className="sr-only">
            You against {them} at minute {at}
          </caption>
          <thead>
            <tr className="text-left">
              <th scope="col" className="px-2 py-1 font-normal">
                AT MINUTE {at}
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                YOU
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal uppercase">
                {them}
              </th>
              <th scope="col" className="px-2 py-1 font-normal">
                YOU ARE
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="rule-pixel" data-race-row={row.id}>
                <th scope="row" className="px-2 py-1 text-left font-normal">
                  <StatLabel label={row.word} />
                </th>
                <td className="px-2 py-1 text-right tabular-nums">{row.me}</td>
                <td className="px-2 py-1 text-right tabular-nums">{row.them}</td>
                <td className="px-2 py-1 tabular-nums">{row.lead}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 px-2 py-2">
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Whose lead to follow">
          <span className="text-label text-ink">THE LEAD IN:</span>
          {RACE_MEASURES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={m.id === measure ? PLATE_PRESSED : PLATE}
              aria-pressed={m.id === measure}
              onClick={() => setMeasure(m.id)}
              data-race-measure={m.id}
              {...explain(`Follows the ${m.word === 'GOLD' ? 'gold' : m.word} lead between you and ${them}: the sentence above and the list below.`, `A lead counts from ${RACE_FLOOR[m.id]} ${m.word === 'GOLD' ? 'gold' : m.word} apart: closer than that is nobody's lead.`)}
            >
              [{m.word}]
            </button>
          ))}
        </div>
        {changes.length === 0 ? (
          <p className="text-label text-ink" data-race-none>
            NOBODY LED ON {word} IN THIS GAME.
          </p>
        ) : (
          <ol className="space-y-1" data-race-changes>
            {changes.map((change) => (
              <li key={change.minute} className="rule-pixel flex flex-wrap items-baseline gap-x-2 gap-y-1 py-1 text-label text-ink" data-race-change={change.minute}>
                <span className="tabular-nums">{changeWords(change, them)}</span>
                <span className="min-w-0 flex-1">{change.why.length > 0 ? `IN THE MINUTE BEFORE: ${change.why.join('; ').toUpperCase()}.` : 'NOTHING STANDS OUT IN THE MINUTE BEFORE: IT CAME FROM THE LANE ITSELF.'}</span>
                <button type="button" className={PLATE} onClick={() => setMinute(change.minute)} data-race-go={change.minute} {...explain(`Moves the scale above to minute ${change.minute}, to see both of you at that moment.`)}>
                  [ SEE MINUTE {change.minute} ]
                </button>
              </li>
            ))}
          </ol>
        )}
        <p className="text-label text-ink-quiet">FROM ONE READING A MINUTE: A LEAD THAT CAME AND WENT INSIDE A MINUTE IS NOT SEEN. YOUR TRIPS TO BASE ARE KNOWN FROM YOUR BUYS; {them.toUpperCase()}&apos;S ARE NOT KNOWN.</p>
      </div>
    </Chunk>
  );
}
