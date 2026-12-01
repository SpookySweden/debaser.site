'use client';

/**
 * LEAGUEBOT 20, TWO PLAYERS SIDE BY SIDE (SPEC-leaguebot-20.md, push 4, feature 16). Two players' numbers, the same
 * champions and the same lanes lined up: one sentence first (what the two have in common), then ONE table at a time,
 * picked from a list (all games, each champion both play, each lane both play). Every stat has both numbers and, for
 * A set against B, a sign and a word: ▲ MORE, ▼ LESS, = SAME, or FEW GAMES where either side is thin. A comparison, not
 * a ranking: no score, and nothing says who is better.
 *
 * Plain props, nothing read here: each side is a label (the Riot ID as the window writes it) and the `Stats` STATS
 * already works out for one player (`computeStats`). Loading the second player, and where this sits, is wiring.
 * Nothing changes unless the list is changed or SWAP is pressed.
 */

import { useMemo, useState } from 'react';
import { duoBlocks, sideBySide, type DuoSide } from '../lib/leaguebot/compare/two-players';
import { FIELD_TIGHT, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueIcon from './LeagueIcon';
import LeagueStat from './LeagueStat';

const games = (n: number) => `${n} ${n === 1 ? 'GAME' : 'GAMES'}`;

export default function LeagueTwoPlayers({
  a,
  b,
  nameOf,
  iconOf,
}: {
  a: DuoSide;
  b: DuoSide;
  nameOf: (championId: number) => string;
  iconOf?: (championId: number) => string | null;
}) {
  const [swapped, setSwapped] = useState(false);
  const [picked, setPicked] = useState('all');
  const result = useMemo(() => (swapped ? sideBySide(b, a, nameOf) : sideBySide(a, b, nameOf)), [a, b, nameOf, swapped]);
  const blocks = useMemo(() => duoBlocks(result), [result]);
  const block = blocks.find((x) => x.key === picked) ?? result.all;
  const nobody = result.a.games === 0 || result.b.games === 0;
  const names = (ids: number[]) => ids.slice(0, 8).map((id) => nameOf(id).toUpperCase()).join(', ') + (ids.length > 8 ? `, AND ${ids.length - 8} MORE` : '');

  return (
    <div className="space-y-2 p-2" data-two-players>
      <p className="text-heading text-ink" role="status" data-duo-headline>
        {result.headline}
      </p>
      {nobody ? null : (
        <>
          <div className="flex flex-wrap items-end gap-2">
            <label htmlFor="lb-duo-block" className="flex min-w-0 flex-col text-label text-ink">
              SET SIDE BY SIDE
              <select id="lb-duo-block" value={block.key} onChange={(event) => setPicked(event.target.value)} className={`${FIELD_TIGHT} mt-1`} data-duo-pick>
                {blocks.map((x) => (
                  <option key={x.key} value={x.key}>
                    {x.title} ({x.gamesA} AND {x.gamesB})
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className={PLATE} onClick={() => setSwapped((now) => !now)} data-duo-swap {...explain('Swaps the two sides: the second player becomes A, the one the words MORE and LESS are about.')}>
              [ SWAP ]
            </button>
          </div>
          <table className="w-full text-label text-ink" data-duo-table={block.key}>
            <caption className="text-left">
              <span className="flex items-center gap-1">
                {iconOf && block.championId !== null ? <LeagueIcon src={iconOf(block.championId)} name={block.title} size="sm" decorative /> : null}
                {block.title}: A SET AGAINST B, STAT BY STAT
              </span>
            </caption>
            <thead>
              <tr className="text-left">
                <th scope="col">STAT</th>
                <th scope="col">
                  A: {result.a.label.toUpperCase()} · {games(block.gamesA)}
                </th>
                <th scope="col">
                  B: {result.b.label.toUpperCase()} · {games(block.gamesB)}
                </th>
                <th scope="col">A HAS</th>
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.key} data-duo-row={row.key}>
                  <th scope="row" className="text-left font-normal">
                    <LeagueStat label={row.label}>{row.label.toUpperCase()}</LeagueStat>
                  </th>
                  <td className="tabular-nums">{row.a}</td>
                  <td className="tabular-nums">{row.b}</td>
                  <td className={`tabular-nums ${row.diff !== null && row.word !== '= SAME' ? 'font-strong' : ''}`} data-duo-word>
                    {row.word}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {result.onlyA.length > 0 ? (
            <p className="text-label text-ink" data-duo-only="a">
              ONLY {result.a.label.toUpperCase()} PLAYS: {names(result.onlyA)}
            </p>
          ) : null}
          {result.onlyB.length > 0 ? (
            <p className="text-label text-ink" data-duo-only="b">
              ONLY {result.b.label.toUpperCase()} PLAYS: {names(result.onlyB)}
            </p>
          ) : null}
          <p className="text-label text-ink">MORE AND LESS ONLY SAY WHICH WAY A NUMBER GOES. THIS IS TWO SETS OF GAMES SIDE BY SIDE, NOT A RANKING OF TWO PLAYERS.</p>
        </>
      )}
    </div>
  );
}
