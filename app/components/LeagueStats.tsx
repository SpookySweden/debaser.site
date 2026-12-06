'use client';

/**
 * LEAGUEBOT's STATS tab (SPEC-leaguebot.md, phase 1; step 3 of SPEC-leaguebot-timescale.md): the long view of a player's
 * ranked games. One headline sentence and four big numbers (the last 20 against the games before), then named chunks that
 * open on a press and stay as left: advice, totals, recent form, the other recent measures, LP over time, champions,
 * lanes and the lane opponents they lose to. Every number says what it is and how many games it comes from.
 */

import { useCallback, useMemo } from 'react';
import { LANE_WORDS, statsAdvice } from '../lib/leaguebot/advice';
import { ladderText, ladderValue } from '../lib/leaguebot/ladder';
import { lpCaption, lpEmpty } from '../lib/leaguebot/lp-view';
import type { RegionId } from '../lib/leaguebot/regions';
import type { RiotId } from '../lib/leaguebot/riot-id';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { championFamily } from '../lib/leaguebot/display/champion-family';
import { FAMILY_EDGE, FAMILY_INK, FAMILY_WORD } from '../lib/leaguebot/display/families';
import { computeStats, type Line } from '../lib/leaguebot/stats';
import { signed } from '../lib/leaguebot/timescale';
import { rankText, type MatchSummary, type Profile, type SourceName } from '../lib/leaguebot/types';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueAdvice from './LeagueAdvice';
import LeagueChart from './LeagueChart';
import LeagueDuo from './LeagueDuo';
import { AllKey, AREAS, Area, Chunk, Figures, SMALL_PRINT, useChunks, versusWords, type ChunkPlan, type Chunks, type Figure as BigFigure } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import LeagueNotebook from './LeagueNotebook';
import LeagueSpans, { spanPlan } from './LeagueSpans';
import StatLabel from './LeagueStat';

const pct = (rate: number) => `${Math.round(rate * 100)}%`;
const dash = (value: number | null, unit = '') => (value === null ? '—' : `${value}${unit}`);
const day = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** A STATS chunk. */
function Section(props: { title: string; id: string; count?: number; note?: string; chunks: Chunks; children: React.ReactNode }) {
  return <Chunk tab="stats" {...props} />;
}

function Figure({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0 px-2 py-1.5">
      <dt className="text-label text-ink">
        <StatLabel label={label} />
      </dt>
      <dd className="text-heading tabular-nums text-ink">{value}</dd>
      {sub ? <dd className="text-label text-ink-quiet">{sub}</dd> : null}
    </div>
  );
}

const TREND_ROWS: {
  label: string;
  pick: (l: Line) => number | null;
  show: (v: number) => string;
  higherIsBetter: boolean;
  /** LATELY's change: its decimal places and what follows the number (the restyle's rule 6). */
  places?: number;
  unit?: string;
  /** One of the four big numbers at the top, which own it (LATELY keeps the rest): its label and how its change is written. */
  top?: { label: string; scale: number; places: number; unit?: string };
}[] = [
  {
    label: 'Win rate',
    pick: (l) => l.winRate,
    show: pct,
    higherIsBetter: true,
    top: { label: 'WIN RATE', scale: 100, places: 0, unit: '%' },
  },
  {
    label: 'KDA',
    pick: (l) => l.kda,
    show: (v) => v.toFixed(2),
    higherIsBetter: true,
    top: { label: 'KDA', scale: 1, places: 1 },
  },
  {
    label: 'Deaths a game',
    pick: (l) => l.deaths,
    show: (v) => v.toFixed(1),
    higherIsBetter: false,
    top: { label: 'DEATHS A GAME', scale: 1, places: 1 },
  },
  {
    label: 'CS a minute',
    pick: (l) => l.csPerMin,
    show: (v) => v.toFixed(1),
    higherIsBetter: true,
    top: { label: 'CS A MINUTE', scale: 1, places: 1 },
  },
  {
    label: 'Gold a minute',
    pick: (l) => l.goldPerMin,
    show: (v) => String(v),
    higherIsBetter: true,
    places: 0,
  },
  {
    label: 'Vision a minute',
    pick: (l) => l.visionPerMin,
    show: (v) => v.toFixed(2),
    higherIsBetter: true,
    places: 2,
  },
  {
    label: 'Kill participation',
    pick: (l) => l.killParticipation,
    show: (v) => `${v}%`,
    higherIsBetter: true,
    places: 0,
    unit: '%',
  },
];

/** A difference smaller than this is called the same (win rate in points of a hundred). */
const sameUnder = (label: string) => (label === 'Win rate' ? 1 : 0.05);

export default function LeagueStats({
  profile,
  matches,
  matchesSource,
  data,
  who = '',
  id,
  region,
}: {
  profile: Profile | null;
  matches: MatchSummary[];
  matchesSource: SourceName | null;
  data: StaticData | null;
  /** The looked-up player (`EUW:name#tag`), so what was seen is kept per player. */
  who?: string;
  /** The looked-up player and their server: with both, COMPARE WITH ANOTHER PLAYER is offered (feature 16). */
  id?: RiotId;
  region?: RegionId;
}) {
  const stats = useMemo(() => computeStats(matches), [matches]);
  const name = (id: number) => championName(data, id);
  // The side-by-side panel works its table out again when these change: they hold still between draws.
  const duoName = useCallback((champion: number) => championName(data, champion), [data]);
  const duoIcon = useCallback((champion: number) => data?.champions.get(champion)?.icon ?? null, [data]);
  const advice = useMemo(() => statsAdvice(stats, (id) => championName(data, id)), [stats, data]);
  const icon = (id: number) => data?.champions.get(id)?.icon ?? null;
  // The notebook's picker: every champion Riot's data names (none until it has loaded; kept notes still list by number).
  const noteChampions = useMemo(() => (data ? [...data.champions].map(([id, c]) => ({ id, name: c.name, icon: c.icon })) : []), [data]);
  const { all, recent, before } = stats;
  const sample = `last ${all.games} ranked solo games${matchesSource ? `, from ${matchesSource}` : ''}`;
  // With 20 games or fewer the totals are the same games as the top numbers, so OVERVIEW leaves those four to them.
  const sameGames = all.games === recent.games;
  const older = all.games - recent.games;

  const lpPoints = (profile?.lpHistory ?? []).map((p) => ({
    x: Date.parse(p.at),
    y: ladderValue(p.tier, p.division, p.lp),
  }));
  const solo = profile?.ranks.find((r) => r.queue === 'SOLO');
  // Today's rank closes the line, dated at the newest game (the last time the LP moved).
  const newest = matches.reduce((latest, m) => Math.max(latest, m.at + m.durationSec * 1000), 0);
  const lastPoint = lpPoints[lpPoints.length - 1];
  if (solo?.tier && solo.lp !== null && lastPoint && newest > lastPoint.x)
    lpPoints.push({
      x: newest,
      y: ladderValue(solo.tier, solo.division, solo.lp),
    });

  const newestGames = [...matches].sort((a, b) => b.at - a.at).slice(0, 20);
  const lately = TREND_ROWS.filter((row) => !row.top && row.pick(recent) !== null && before !== null && row.pick(before) !== null);
  const overview: { label: string; value: string; sub?: string }[] = [
    ...(sameGames
      ? []
      : [
          { label: 'WIN RATE', value: pct(all.winRate), sub: `${all.wins}W ${all.games - all.wins}L` },
          { label: 'KDA', value: all.kda.toFixed(2), sub: `${all.kills}/${all.deaths}/${all.assists}` },
          { label: 'CS/MIN', value: all.csPerMin.toFixed(1) },
        ]),
    { label: 'GOLD/MIN', value: String(all.goldPerMin) },
    { label: 'VISION/MIN', value: dash(all.visionPerMin) },
    { label: 'KILL PART.', value: dash(all.killParticipation, '%') },
    { label: 'MIN A GAME', value: `${all.avgMinutes}` },
    { label: 'CHAMPIONS', value: String(stats.champions.length), sub: `${stats.recentPool} IN THE LAST 20` },
  ];

  const plan: ChunkPlan[] = [
    // The advice names champions: its mark waits for Riot's names, so a stand-in name never reads as a change later.
    { id: 'advice', mark: data ? advice.map((a) => a.text).join('|') : undefined },
    { id: 'overview', mark: String(all.games) },
    { id: 'form', mark: newestGames[0]?.id ?? '' },
    ...(before ? [{ id: 'lately', mark: String(recent.games + before.games) }] : []),
    ...spanPlan(matches),
    ...(profile ? [{ id: 'lp', mark: String(lpPoints[lpPoints.length - 1]?.y ?? '') }] : []),
    ...(profile && profile.pastSeasons.length > 0 ? [{ id: 'seasons', mark: String(profile.pastSeasons.length) }] : []),
    { id: 'champions', mark: String(stats.champions.length) },
    { id: 'lanes', mark: String(stats.lanes.length) },
    ...(stats.opponents.length > 0 ? [{ id: 'opponents', mark: String(stats.opponents.length) }] : []),
    ...(id && region ? [{ id: 'duo' }] : []),
    { id: 'notebook' },
  ];
  const chunks = useChunks('stats', who, plan, ['advice']);

  if (all.games === 0) {
    return <p className="p-2 text-label text-ink">NO RANKED SOLO GAMES FOUND FOR THIS PLAYER YET.</p>;
  }

  // The four numbers at the top: the last 20 games, each against the games before (or why there is no comparison).
  const cells: BigFigure[] = TREND_ROWS.filter((row) => row.top).map((row) => {
    const top = row.top!;
    const now = row.pick(recent) ?? 0;
    const then = before ? row.pick(before) : null;
    return {
      label: top.label,
      value: row.show(now),
      sample: `LAST ${recent.games} ${recent.games === 1 ? 'GAME' : 'GAMES'}`,
      versus:
        before && then !== null
          ? { against: `THE ${before.games} GAMES BEFORE`, value: row.show(then), games: before.games, diff: (now - then) * top.scale, places: top.places, unit: top.unit, higherIsBetter: row.higherIsBetter, same: sameUnder(row.label) }
          : null,
      note: before ? undefined : older === 0 ? 'NOTHING OLDER TO COMPARE WITH YET' : `ONLY ${older} OLDER ${older === 1 ? 'GAME' : 'GAMES'}: TOO FEW TO COMPARE`,
    };
  });
  const betterIn = cells.filter((cell) => cell.versus && versusWords(cell.versus).change?.includes('BETTER')).length;
  const lost = recent.games - recent.wins;
  const headline = `Last ${recent.games} ${recent.games === 1 ? 'game' : 'games'}: ${recent.wins} won, ${lost} lost; ${
    before ? `better than the ${before.games} before in ${betterIn} of 4 numbers.` : older === 0 ? 'nothing older to compare with yet.' : `only ${older} older, too few to compare.`
  }`;
  const toTop = (
    <button
      type="button"
      className={PLATE}
      onClick={() => document.getElementById('lb-stats-numbers')?.focus()}
      {...explain('Goes to the four big numbers at the top of STATS: win rate, KDA, deaths and CS a minute, the last 20 games against the games before.', 'Those four live there only, so they are never shown twice.')}
    >
      [ WIN RATE, KDA, DEATHS, CS: AT THE TOP ]
    </button>
  );

  return (
    <div className={AREAS} data-leaguebot-stats>
      <div className="space-y-2 px-2 pt-1">
        <p className="text-heading text-ink" data-headline="stats">
          {headline}
        </p>
        <Figures id="lb-stats-numbers" cells={cells} />
        <AllKey tab="stats" chunks={chunks} />
      </div>

      <Area tab="stats" id="now" title="RIGHT NOW" pair>
          <Section title="ADVICE" id="advice" count={advice.length} note={`from your ${sample}`} chunks={chunks}>
            <LeagueAdvice lines={advice} empty="NOTHING STANDS OUT: KEEP DOING WHAT YOU'RE DOING." />
          </Section>

          <Section title="OVERVIEW" id="overview" count={overview.length} note={sample} chunks={chunks}>
            <dl className="grid grid-cols-2 sm:grid-cols-4">
              {overview.map((f) => (
                <Figure key={f.label} label={f.label} value={f.value} sub={f.sub} />
              ))}
            </dl>
            {sameGames ? <div className="px-2 pb-1">{toTop}</div> : null}
          </Section>

          <Section title="FORM" id="form" count={newestGames.length} note="newest on the left" chunks={chunks}>
            <ol className="flex flex-wrap gap-1 px-2 py-1.5" aria-label={`Last ${stats.form.length} games: ${stats.form.filter(Boolean).length} won`}>
              {newestGames.map((game) => (
                <li
                  key={game.id}
                  className="flex flex-col items-center gap-0.5"
                  title={`${name(game.championId)}: ${game.win ? 'win' : 'loss'}, ${game.kills}/${game.deaths}/${game.assists}, ${day(game.at)}`}
                >
                  <LeagueIcon src={icon(game.championId)} name={name(game.championId)} size="md" />
                  <span className={`w-8 text-center font-mono text-label ${game.win ? 'bg-sun text-ink-plate' : 'bg-ena text-ink-bar'}`}>
                    <span aria-hidden="true">{game.win ? 'W' : 'L'}</span>
                    <span className="sr-only">{game.win ? 'Win' : 'Loss'}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Section>

          {before ? (
            <Section title="LATELY" id="lately" count={lately.length} note={`last ${recent.games} games against the ${before.games} before`} chunks={chunks}>
              <div className="overflow-x-auto">
                <table className="w-full text-label text-ink">
                  <thead>
                    <tr className="text-left">
                      <th scope="col" className="px-2 py-1 font-normal">
                        MEASURE
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        LAST {recent.games}
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        BEFORE
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        CHANGE
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lately.map((row) => {
                      const now = row.pick(recent)!;
                      const then = row.pick(before)!;
                      const better = row.higherIsBetter ? now > then : now < then;
                      const same = Math.abs(now - then) < (row.label === 'Win rate' ? 0.01 : 0.05);
                      return (
                        <tr key={row.label} className="rule-pixel">
                          <th scope="row" className="px-2 py-1 text-left font-normal">
                            <StatLabel label={row.label} />
                          </th>
                          <td className="px-2 py-1 text-right tabular-nums">{row.show(now)}</td>
                          <td className="px-2 py-1 text-right tabular-nums">{row.show(then)}</td>
                          <td className="whitespace-nowrap px-2 py-1 text-right tabular-nums" data-lately-change>
                            {same ? (
                              'SAME'
                            ) : (
                              <>
                                {`${signed(now - then, row.places ?? 1)}${row.unit ?? ''} `}
                                <span aria-hidden="true">{better ? '▲' : '▼'}</span>
                                {better ? ' BETTER' : ' WORSE'}
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="px-2 py-1">{toTop}</div>
            </Section>
          ) : null}
      </Area>

      {profile ? (
        <Area tab="stats" id="climb" title="YOUR CLIMB" pair>
          {profile ? (
            <Section title="LP OVER TIME" id="lp" count={lpPoints.length} note={lpCaption(profile.lpHistory, profile.lpFrom)} chunks={chunks}>
              {lpPoints.length >= 2 ? (
                <LeagueChart series={[{ label: 'LP', points: lpPoints, tone: 'ink' }]} label="Ranked solo LP over time" yText={ladderText} xText={day} />
              ) : (
                <p className="px-2 py-2 text-prose text-ink" data-leaguebot-lp-empty>
                  {lpEmpty(profile.lpHistory)}
                </p>
              )}
            </Section>
          ) : null}

          {profile && profile.pastSeasons.length > 0 ? (
            <Section title="PAST SEASONS" id="seasons" count={Math.min(6, profile.pastSeasons.length)} note="ranked solo, newest first" chunks={chunks}>
              <ul className="flex flex-wrap gap-x-4 gap-y-1 px-2 py-1.5 text-label text-ink">
                {profile.pastSeasons.slice(0, 6).map((season) => (
                  <li key={season.season}>{rankText(season.tier, season.division, season.lp)}</li>
                ))}
              </ul>
            </Section>
          ) : null}
        </Area>
      ) : null}

      <Area tab="stats" id="play" title="WHAT YOU PLAY" pair>
          <Section title="CHAMPIONS" id="champions" count={Math.min(10, stats.champions.length)} note={sample} chunks={chunks}>
            <div className="overflow-x-auto">
              <table className="w-full text-label text-ink">
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="px-2 py-1 font-normal">
                      CHAMPION
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      GAMES
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      WIN
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      <StatLabel label="KDA" />
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      <StatLabel label="CS/MIN" />
                    </th>
                    <th scope="col" className="hidden px-2 py-1 text-right font-normal sm:table-cell">
                      K.P.
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.champions.slice(0, 10).map((c) => {
                    // The restyle's rule 11: a thin edge in the champion's main family, its word for screen readers.
                    const family = championFamily(data?.champions.get(c.championId));
                    return (
                    <tr key={c.championId} className="rule-pixel">
                      <th scope="row" className={`border-l-thick px-2 py-1 text-left font-normal ${family ? FAMILY_EDGE[family] : 'border-transparent'}`} data-champion-family={family ?? undefined}>
                        <span className="flex items-center gap-2">
                          <LeagueIcon src={icon(c.championId)} name={name(c.championId)} size="md" decorative />
                          <span className="truncate">{name(c.championId)}</span>
                          {/* R1206-01: the family in a quiet word too, so it is never the edge colour alone (the screen reader has it below). */}
                          {family ? (
                            <span aria-hidden="true" data-champion-word="true" className={`shrink-0 ${SMALL_PRINT}`}>
                              {FAMILY_WORD[family]}
                            </span>
                          ) : null}
                          {family ? <span className="sr-only">, LEANS TO {FAMILY_WORD[family]}</span> : null}
                        </span>
                      </th>
                      <td className="px-2 py-1 text-right tabular-nums">{c.games}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{pct(c.winRate)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{c.kda.toFixed(2)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{c.csPerMin.toFixed(1)}</td>
                      <td className="hidden px-2 py-1 text-right tabular-nums sm:table-cell">{dash(c.killParticipation, '%')}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* The edge's meaning in words, so it is never colour alone (each word in its own ink). */}
            {data ? (
              <p className={`${SMALL_PRINT} px-2`} data-champion-legend>
                THE EDGE IS RIOT&apos;S RATING: <span className={FAMILY_INK.magic}>LEANS TO MAGIC</span>, <span className={FAMILY_INK.attack}>LEANS TO ATTACK</span>
              </p>
            ) : null}
          </Section>

          <Section title="LANES" id="lanes" count={stats.lanes.length} note={sample} chunks={chunks}>
            <div className="overflow-x-auto">
              <table className="w-full text-label text-ink">
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="px-2 py-1 font-normal">
                      LANE
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      GAMES
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      WIN
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      <StatLabel label="KDA" />
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      <StatLabel label="CS/MIN" />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {stats.lanes.map((l) => (
                    <tr key={l.lane} className="rule-pixel">
                      <th scope="row" className="px-2 py-1 text-left font-normal uppercase">
                        {LANE_WORDS[l.lane]}
                      </th>
                      <td className="px-2 py-1 text-right tabular-nums">{l.games}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{pct(l.winRate)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{l.kda.toFixed(2)}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{l.csPerMin.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
      </Area>

      <Area tab="stats" id="deeper" title="DIG DEEPER" pair>
          <LeagueSpans matches={matches} data={data} chunks={chunks} />
      </Area>

      {/* WHO YOU FACE stays last so its MATCHUP NOTEBOOK is the page's last chunk: a growing notebook moves nothing above it. */}
      <Area tab="stats" id="face" title="WHO YOU FACE" pair>
          {stats.opponents.length > 0 ? (
            <Section title="HARDEST LANE OPPONENTS" id="opponents" count={Math.min(6, stats.opponents.length)} note="met at least twice" chunks={chunks}>
              <div className="overflow-x-auto">
                <table className="w-full text-label text-ink">
                  <thead>
                    <tr className="text-left">
                      <th scope="col" className="px-2 py-1 font-normal">
                        AGAINST
                      </th>
                      <th scope="col" className="px-2 py-1 font-normal">
                        LANE
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        WON
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.opponents.slice(0, 6).map((o) => (
                      <tr key={`${o.championId}:${o.lane}`} className="rule-pixel">
                        <th scope="row" className="px-2 py-1 text-left font-normal">
                          <span className="flex items-center gap-2">
                            <LeagueIcon src={icon(o.championId)} name={name(o.championId)} size="md" decorative />
                            <span className="truncate">{name(o.championId)}</span>
                          </span>
                        </th>
                        <td className="px-2 py-1 uppercase">{LANE_WORDS[o.lane]}</td>
                        <td className="px-2 py-1 text-right tabular-nums">
                          {o.wins} OF {o.games}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          ) : null}

          {/* Feature 16: another player's games beside these, asked for on a press and kept nowhere. */}
          {id && region ? (
            <Section title="COMPARE WITH ANOTHER PLAYER" id="duo" note="their games are asked for when you press COMPARE, and kept nowhere" chunks={chunks}>
              <LeagueDuo me={id} region={region} stats={stats} nameOf={duoName} iconOf={duoIcon} />
            </Section>
          ) : null}

          {/* Feature 13: every note the visitor has written against a champion, kept in this browser. */}
          <Section title="MATCHUP NOTEBOOK" id="notebook" note="your own notes, kept in this browser only" chunks={chunks}>
            <LeagueNotebook source={LEAGUEBOT_DATA_SOURCE} champions={noteChampions} />
          </Section>
      </Area>
    </div>
  );
}
