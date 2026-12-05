'use client';

/**
 * LEAGUEBOT's REVIEW tab (SPEC-leaguebot.md, phase 3): the recent games as a list; one opens to the game against your lane
 * opponent minute by minute (gold, CS and XP at 10, 15 and 20, and a chart), what to change, your build and skill order,
 * the deaths and objectives in order, and all ten scoreboards. The detail is U.GG's alone. An opened game leads with one
 * headline sentence and four numbers against your usual on that champion (step 3 of SPEC-leaguebot-timescale.md), then
 * named chunks that open on a press and stay as left.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { LANE_WORDS } from '../lib/leaguebot/advice';
import { lookUpReview, LookupError } from '../lib/leaguebot/client';
import { clockText } from '../lib/leaguebot/live-advice';
import type { RegionId } from '../lib/leaguebot/regions';
import type { MatchReview, ReviewPlayer } from '../lib/leaguebot/review-types';
import { reviewAdvice } from '../lib/leaguebot/review-advice';
import { sameRiotId, type RiotId } from '../lib/leaguebot/riot-id';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { line } from '../lib/leaguebot/stats';
import { championFamily } from '../lib/leaguebot/display/champion-family';
import { FAMILY_EDGE, FAMILY_WORD } from '../lib/leaguebot/display/families';
import { FAULT } from '../lib/leaguebot/look';
import type { MatchSummary, SourceName } from '../lib/leaguebot/types';
import { PLATE, TITLE_BAR } from '../lib/ui/controls';
import LeagueAdvice from './LeagueAdvice';
import LeagueChart from './LeagueChart';
import LeagueDamageSplit from './LeagueDamageSplit';
import { AllKey, AREAS, Area, Chunk, Figures, SMALL_PRINT, useChunks, type Chunks, type Figure, type Versus } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import LeagueLaneRace, { racePlan } from './LeagueLaneRace';
import LeagueMet from './LeagueMet';
import LeagueNotebookNote from './LeagueNotebookNote';
import LeagueItemCard from './LeagueItemCard';
import LeagueNumber from './LeagueNumber';
import LeaguePhaseRow from './LeaguePhaseRow';
import StatLabel from './LeagueStat';
import LeagueWholeGame, { wholePlan } from './LeagueWholeGame';
import { UsualAgainst } from './LeagueUsual';
import { explain } from '../lib/ui/explain';

const ago = (ms: number, now: number) => {
  const hours = Math.max(0, Math.round((now - ms) / 3_600_000));
  if (hours < 1) return 'JUST NOW';
  if (hours < 24) return `${hours} H AGO`;
  return `${Math.round(hours / 24)} D AGO`;
};

const signed = (value: number) => `${value > 0 ? '+' : ''}${value.toLocaleString('en-GB')}`;

const EVENT_WORDS: Record<string, string> = {
  death: 'YOU DIED',
  kill: 'YOU KILLED',
  dragon: 'DRAGON',
  grubs: 'VOID GRUBS',
  herald: 'RIFT HERALD',
  baron: 'BARON',
  tower: 'TOWER',
  inhibitor: 'INHIBITOR',
};

/** A REVIEW chunk. */
function Section(props: { title: string; id: string; count?: number; note?: string; chunks: Chunks; children: React.ReactNode }) {
  return <Chunk tab="review" {...props} />;
}

function Scoreboard({ title, id, players, me, data }: { title: string; id: string; players: ReviewPlayer[]; me: ReviewPlayer; data: StaticData | null }) {
  return (
    <section aria-labelledby={id} className="min-w-0">
      {/* Focusable from the [ BOTH SCOREBOARDS ] key under the numbers at the top. */}
      <h4 id={id} tabIndex={-1} className={`${TITLE_BAR} focus-visible:outline-2 focus-visible:outline-current`}>
        {title}
      </h4>
      <div className="overflow-x-auto">
        <table className="w-full text-label text-ink">
          <thead>
            <tr className="text-left">
              <th scope="col" className="px-2 py-1 font-normal">
                PLAYER
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                <StatLabel label="K/D/A" />
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                <StatLabel label="CS" />
              </th>
              <th scope="col" className="px-2 py-1 text-right font-normal">
                <StatLabel label="DAMAGE" />
              </th>
              <th scope="col" className="hidden px-2 py-1 font-normal xl:table-cell">
                ITEMS
              </th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr key={`${p.team}-${p.championId}`} className={`rule-pixel ${sameRiotId(p, me) ? 'bg-pointed' : ''}`}>
                <th scope="row" className="px-2 py-1 text-left font-normal">
                  <span className="flex items-center gap-2">
                    <LeagueIcon src={data?.champions.get(p.championId)?.icon} name={championName(data, p.championId)} size="md" decorative />
                    <span className="min-w-0 truncate">
                      {championName(data, p.championId)}
                      {sameRiotId(p, me) ? ' (YOU)' : ''}
                    </span>
                  </span>
                </th>
                <td className="whitespace-nowrap px-2 py-1 text-right tabular-nums">
                  {p.kills}/{p.deaths}/{p.assists}
                </td>
                <td className="px-2 py-1 text-right tabular-nums">{p.cs}</td>
                <td className="px-2 py-1 text-right">
                  <LeagueNumber value={p.damage} word="damage" data-damage />
                </td>
                <td className="hidden px-2 py-1 xl:table-cell">
                  <span className="flex gap-0.5">
                    {p.items
                      .filter((i) => i > 0)
                      .map((i, n) => (
                        <LeagueIcon key={`${i}-${n}`} src={data?.items.get(i)?.icon} name={data?.items.get(i)?.name ?? String(i)} size="sm" />
                      ))}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** An opened game (exported for the restyle check). */
export function ReviewDetail({
  review,
  data,
  usualOf,
  who,
  onGo,
  id,
  matches,
  region,
  startedAt,
}: {
  review: MatchReview;
  /** 12b: the server and the game's start (U.GG's, from the list) find the same game on OP.GG. */
  region: RegionId;
  startedAt: number;
  /** The looked-up player and the match history the window already holds: MET BEFORE reads them, and asks nobody. */
  id: RiotId;
  matches: readonly MatchSummary[];
  data: StaticData | null;
  usualOf: (championId: number) => ReturnType<typeof line> | null;
  who: string;
  onGo?: (tab: 'stats', chunk: string) => void;
}) {
  const name = (id: number) => championName(data, id);
  const { me, opponent } = review;
  const usual = usualOf(me.championId);
  const advice = reviewAdvice(review, name, usual);
  const marks = [10, 15, 20].map((minute) => review.frames.find((f) => f.minute === minute)).filter((f) => f !== undefined);
  const goldLine = review.frames.map((f) => ({
    x: f.minute,
    y: f.gold[0] - f.gold[1],
  }));
  const firstBack = review.buys.findIndex((b) => b.atSec > 90);
  const start = firstBack < 0 ? review.buys : review.buys.slice(0, firstBack);
  const later = firstBack < 0 ? [] : review.buys.slice(firstBack);
  const allies = review.players.filter((p) => p.team === me.team);
  const enemies = review.players.filter((p) => p.team !== me.team);
  const mine = review.teams.find((t) => t.team === me.team);
  const theirs = review.teams.find((t) => t.team !== me.team);
  const showLane = opponent !== null && marks.length > 0;
  const family = championFamily(data?.champions.get(me.championId));
  // YOUR BUILD in phases (the restyle's rules 8 and 9): finished items and boots as item cards, the parts on the way small.
  const isFinished = (itemId: number) => {
    const item = data?.items.get(itemId);
    // Upgraded boots count (built from the plain ones); the plain 300-gold Boots are a part on the way.
    return item ? (item.completed || (item.boots && item.from.length > 0)) && !item.consumable : false;
  };
  const finished = later.filter((b) => isFinished(b.itemId));
  const parts = later.filter((b) => !isFinished(b.itemId));

  const chunks = useChunks(
    'review',
    `${who}|${review.id}`,
    [
      { id: 'advice', mark: data ? advice.map((a) => a.text).join('|') : undefined },
      ...(showLane ? [{ id: 'lane', mark: String(marks.length) }] : []),
      { id: 'build', mark: String(later.length) },
      { id: 'timeline', mark: String(review.events.length) },
      { id: 'met' },
      ...racePlan(review),
      ...wholePlan(review),
    ],
    ['advice'],
  );

  // The headline and four numbers: this game against your usual on this champion (STATS owns that usual), and the gold
  // against your lane opponent at 15:00 (or the last of 10/15/20 the game reached).
  const champ = name(me.championId);
  const minutes = Math.max(1, review.durationSec / 60);
  const kda = (me.kills + me.assists) / Math.max(1, me.deaths);
  const csMin = me.cs / minutes;
  const goldAt = marks.find((f) => f.minute === 15) ?? marks[marks.length - 1] ?? null;
  const goldDiff = goldAt ? goldAt.gold[0] - goldAt.gold[1] : null;
  const versusUsual = (value: number, pick: (l: NonNullable<typeof usual>) => number | null, show: (v: number) => string, higherIsBetter: boolean, places: number): Versus | null => {
    const then = usual ? pick(usual) : null;
    if (!usual || then === null) return null;
    return { against: `YOUR USUAL ON ${champ.toUpperCase()}`, value: show(then), games: usual.games, diff: value - then, places, higherIsBetter, same: 0.05 };
  };
  const cells: Figure[] = [
    { label: 'KDA', value: kda.toFixed(2), sample: `THIS GAME: ${me.kills}/${me.deaths}/${me.assists}`, versus: versusUsual(kda, (l) => l.kda, (v) => v.toFixed(2), true, 1) },
    { label: 'DEATHS', value: String(me.deaths), sample: 'THIS GAME', versus: versusUsual(me.deaths, (l) => l.deaths, (v) => v.toFixed(1), false, 1) },
    { label: 'CS A MINUTE', value: csMin.toFixed(1), sample: `THIS GAME: ${me.cs} CS IN ${clockText(review.durationSec)}`, versus: versusUsual(csMin, (l) => l.csPerMin, (v) => v.toFixed(1), true, 1) },
    goldAt && goldDiff !== null && opponent
      ? { label: `GOLD AT ${goldAt.minute}:00`, value: signed(goldDiff), sample: 'THIS GAME', note: `${goldDiff >= 0 ? 'AHEAD OF' : 'BEHIND'} ${name(opponent.championId).toUpperCase()}, YOUR LANE OPPONENT` }
      : { label: 'VISION A MINUTE', value: (me.vision / minutes).toFixed(2), sample: `THIS GAME: VISION ${me.vision}`, versus: versusUsual(me.vision / minutes, (l) => l.visionPerMin, (v) => v.toFixed(2), true, 2) },
  ];
  const headline = `${review.win ? 'A win' : 'A loss'} on ${champ}${me.lane ? `, ${LANE_WORDS[me.lane]}` : ''}${opponent ? `, against ${name(opponent.championId)}` : ''}, ${clockText(review.durationSec)}: ${me.kills}/${me.deaths}/${me.assists}${
    goldAt && goldDiff !== null && opponent ? `, ${goldDiff >= 0 ? `${signed(goldDiff)} gold ahead` : `${Math.abs(goldDiff).toLocaleString('en-GB')} gold behind`} at ${goldAt.minute}:00` : ''
  }.`;

  return (
    <div className={AREAS} data-leaguebot-review-detail>
      <div className="space-y-3">
      {/* The restyle's rule 11: the game's one accent, a thin edge in its champion's main family (said in words too). */}
      <div className={`flex flex-wrap items-center gap-3 border-l-thick px-2 ${family ? FAMILY_EDGE[family] : 'border-transparent'}`} data-review-head data-champion-family={family ?? undefined}>
        <LeagueIcon src={data?.champions.get(me.championId)?.icon} name={champ} size="lg" />
        <div className="min-w-0">
          {family ? <p className="text-label text-ink-quiet">LEANS TO {FAMILY_WORD[family]} (RIOT&apos;S RATING)</p> : null}
          <p className="text-heading text-ink" data-headline="review">
            {headline}
          </p>
          {mine && theirs ? (
            <p className="text-label text-ink" data-review-teams>
              TEAMS: <StatLabel label="KILLS" /> {mine.kills}-{theirs.kills} · <StatLabel label="TOWERS" /> {mine.towers}-{theirs.towers} · <StatLabel label="DRAGONS" /> {mine.dragons}-
              {theirs.dragons} · <StatLabel label="BARONS" /> {mine.barons}-{theirs.barons}
              {mine.inhibitors !== undefined && theirs.inhibitors !== undefined ? (
                <>
                  {' '}
                  · <StatLabel label="INHIBITORS" /> {mine.inhibitors}-{theirs.inhibitors}
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      </div>

      <div className="space-y-2 px-2">
        <Figures id="lb-review-numbers" cells={cells} />
        <div className="flex flex-wrap items-center gap-2">
          {onGo ? (
            <button
              type="button"
              className={PLATE}
              onClick={() => onGo('stats', 'champions')}
              data-go="stats:champions"
              {...explain(`Opens STATS at your CHAMPIONS table, where your usual numbers on ${champ} and every other champion live.`, 'The comparisons above are set against those numbers.')}
            >
              [ YOUR CHAMPIONS ON STATS ]
            </button>
          ) : null}
          <button
            type="button"
            className={PLATE}
            onClick={() => document.getElementById('lb-review-allies')?.focus()}
            data-go="review:scoreboards"
            {...explain("Goes to both teams' scoreboards for this game, with every player's K/D/A, CS, damage and items.", 'Your own line there is the same game as the numbers above.')}
          >
            [ BOTH SCOREBOARDS ]
          </button>
          <AllKey tab="review" chunks={chunks} />
        </div>
      </div>
      </div>

      <Area tab="review" id="glance" title="AT A GLANCE" pair>
          <Section title="WHAT TO CHANGE" id="advice" count={advice.length} note="from this game's numbers" chunks={chunks}>
            <LeagueAdvice lines={advice} empty="A CLEAN GAME: NOTHING STANDS OUT." />
          </Section>

          {opponent && showLane ? (
            <Section title="AGAINST YOUR LANE OPPONENT" id="lane" count={marks.length} note={`you against ${name(opponent.championId)}`} chunks={chunks}>
              <div className="overflow-x-auto">
                <table className="w-full text-label text-ink">
                  <thead>
                    <tr className="text-left">
                      <th scope="col" className="px-2 py-1 font-normal">
                        AT
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        <StatLabel label="GOLD" />
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        <StatLabel label="CS" />
                      </th>
                      <th scope="col" className="px-2 py-1 text-right font-normal">
                        XP
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {marks.map((f) => (
                      <tr key={f.minute} className="rule-pixel">
                        <th scope="row" className="px-2 py-1 text-left font-normal">
                          {f.minute}:00
                        </th>
                        <td className="px-2 py-1 text-right tabular-nums">{signed(f.gold[0] - f.gold[1])}</td>
                        <td className="px-2 py-1 text-right tabular-nums">{signed(f.cs[0] - f.cs[1])}</td>
                        <td className="px-2 py-1 text-right tabular-nums">{signed(f.xp[0] - f.xp[1])}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className={`px-2 pt-2 ${SMALL_PRINT}`}>GOLD AHEAD (ABOVE THE LINE) OR BEHIND, EACH MINUTE</p>
              <LeagueChart
                series={[{ label: 'Gold difference', points: goldLine, tone: 'ink' }]}
                label="Gold ahead of or behind your lane opponent, each minute"
                yText={(y) => signed(Math.round(y))}
                xText={(x) => `${x}:00`}
                zero
              />
              {/* Feature 12: this game against what players of the champion in this lane and rank usually have. */}
              <UsualAgainst championId={me.championId} champText={champ} lane={me.lane} patch={data?.patch ?? null} marks={marks.map((f) => ({ minute: f.minute, gold: f.gold[0], cs: f.cs[0], xp: f.xp[0] }))} />
              {/* Feature 13: the visitor's own note against this champion, kept in this browser. */}
              <div className="px-2 pt-2">
                <LeagueNotebookNote key={opponent.championId} championId={opponent.championId} championName={name(opponent.championId)} icon={data?.champions.get(opponent.championId)?.icon} source={LEAGUEBOT_DATA_SOURCE} />
              </div>
            </Section>
          ) : null}

          <Section title="YOUR BUILD" id="build" count={later.length} note="in the order you bought it" chunks={chunks}>
            <div className="space-y-2 px-2 py-1.5">
              <LeaguePhaseRow title="START">
                <div className="flex flex-wrap items-center gap-1">
                  {start.map((b, i) => (
                    <LeagueIcon key={`s${i}`} src={data?.items.get(b.itemId)?.icon} name={data?.items.get(b.itemId)?.name ?? String(b.itemId)} size="md" />
                  ))}
                </div>
              </LeaguePhaseRow>
              {data && finished.length > 0 ? (
                <LeaguePhaseRow title="FINISHED ITEMS" note="in the order you finished them">
                  <ol className="grid gap-1 sm:grid-cols-2" aria-label="Finished items, in the order bought">
                    {finished.map((b, i) => (
                      <LeagueItemCard key={`f${i}`} id={b.itemId} data={data} when={clockText(b.atSec)} />
                    ))}
                  </ol>
                </LeaguePhaseRow>
              ) : null}
              {(data ? parts : later).length > 0 ? (
                <LeaguePhaseRow title={data ? 'PARTS ON THE WAY' : 'BOUGHT'}>
                  <ol className="flex flex-wrap gap-2" aria-label={data ? 'Parts bought on the way, in order' : 'Items bought after the start'}>
                    {(data ? parts : later).map((b, i) => (
                      <li key={`b${i}`} className="flex flex-col items-center text-label text-ink">
                        <LeagueIcon src={data?.items.get(b.itemId)?.icon} name={data?.items.get(b.itemId)?.name ?? String(b.itemId)} size="md" />
                        <span className="tabular-nums">{clockText(b.atSec)}</span>
                      </li>
                    ))}
                  </ol>
                </LeaguePhaseRow>
              ) : null}
              {review.skills.length > 0 ? (
                <LeaguePhaseRow title="SKILLS">
                  <p className="font-mono text-label text-ink" aria-label={`Skill order: ${review.skills.join(' ')}`}>
                    {review.skills.join(' ')}
                  </p>
                </LeaguePhaseRow>
              ) : null}
            </div>
          </Section>

          <Section title="TIMELINE" id="timeline" count={review.events.length} note="your kills and deaths, and the objectives" chunks={chunks}>
            <ol className="px-2">
              {review.events.map((e, i) => (
                <li key={i} className="rule-pixel flex gap-3 py-1 text-label text-ink">
                  <span className="w-12 shrink-0 tabular-nums">{clockText(e.atSec)}</span>
                  <span>
                    {e.kind === 'death' || e.kind === 'kill' ? (
                      <>
                        {EVENT_WORDS[e.kind]} {e.championId ? (e.kind === 'death' ? `(by ${name(e.championId)})` : name(e.championId)) : ''}
                      </>
                    ) : (
                      <>
                        <StatLabel label={EVENT_WORDS[e.kind] ?? ''} />
                        {e.detail ? ` (${e.detail.toUpperCase()})` : ''} TAKEN
                        {e.team === null ? '' : e.team === me.team ? ' BY YOUR TEAM' : ' BY THEIR TEAM'}
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ol>
          </Section>
      </Area>

      <Area tab="review" id="went" title="HOW IT WENT">
        <LeagueLaneRace key={review.id} review={review} data={data} chunks={chunks} />
        <LeagueWholeGame
          review={review}
          data={data}
          chunks={chunks}
          damageExtra={
            <LeagueDamageSplit
              key={review.id}
              id={id}
              region={region}
              target={{ championId: me.championId, opponentChampionId: opponent?.championId ?? null, startedAt, durationSec: review.durationSec }}
              champText={champ}
              opponentText={opponent ? name(opponent.championId) : null}
              lane={me.lane}
              patch={data?.patch ?? null}
            />
          }
        />
      </Area>

      <Area tab="review" id="there" title="WHO WAS THERE" pair>
        <Section title="MET BEFORE" id="met" note="from your own last games, this one left out" chunks={chunks}>
          <LeagueMet history={matches} me={id} players={review.players} myTeam={me.team} data={data} exceptGameId={review.id} />
        </Section>
        <div className="min-w-0 space-y-3">
          <Scoreboard title="YOUR TEAM" id="lb-review-allies" players={allies} me={me} data={data} />
          <Scoreboard title="ENEMY TEAM" id="lb-review-enemies" players={enemies} me={me} data={data} />
        </div>
      </Area>
    </div>
  );
}

export default function LeagueReview({
  id,
  region,
  matches,
  matchesSource,
  data,
  who = '',
  onGo,
}: {
  id: RiotId;
  region: RegionId;
  matches: MatchSummary[];
  matchesSource: SourceName | null;
  data: StaticData | null;
  /** The looked-up player (`EUW:name#tag`), so what was seen is kept per player. */
  who?: string;
  /** Opens a chunk on another tab (the owner of a number shown here). */
  onGo?: (tab: 'stats', chunk: string) => void;
}) {
  const recent = useMemo(() => [...matches].sort((a, b) => b.at - a.at).slice(0, 20), [matches]);
  const [open, setOpen] = useState<MatchSummary | null>(null);
  const [review, setReview] = useState<MatchReview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());
  // Keyboard focus follows: into the opened game's back key, and back to that game's row on the way out.
  const backKey = useRef<HTMLButtonElement | null>(null);
  const returnTo = useRef<string | null>(null);
  useEffect(() => {
    if (open !== null) backKey.current?.focus();
    else if (returnTo.current !== null) {
      document.querySelector<HTMLButtonElement>(`[data-review-game="${returnTo.current}"]`)?.focus();
      returnTo.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (open === null) return;
    let gone = false;
    lookUpReview(id, region, open.id, open.version, true).then(
      (next) => {
        if (!gone) setReview(next);
      },
      (failure: unknown) => {
        if (!gone) setError(failure instanceof LookupError ? failure.message : "Couldn't open this game. Try again in a minute.");
      },
    );
    return () => {
      gone = true;
    };
  }, [open, id, region]);

  const usualOf = (championId: number) => {
    const games = matches.filter((m) => m.championId === championId);
    return games.length > 0 ? line(games) : null;
  };

  if (matchesSource === 'OP.GG') {
    return <p className={`${FAULT} m-2`}>! These games came from OP.GG, which has no minute-by-minute detail. Press [ REFRESH ] to try U.GG again.</p>;
  }

  if (open) {
    return (
      <div className="space-y-3" data-leaguebot-review="open">
        <div className="px-2">
          <button
            type="button"
            ref={backKey}
            className={PLATE}
            onClick={() => {
              returnTo.current = open.id;
              setOpen(null);
              setReview(null);
              setError(null);
            }}
            {...explain('Closes this game and goes back to the list of recent games.', 'To open another one.')}
          >
            [ ◄ ALL GAMES ]
          </button>
        </div>
        <div role="status" aria-live="polite">
          {review ? null : error ? <p className={`${FAULT} mx-2`}>! {error}</p> : <p className="px-2 text-label text-ink">READING THE GAME FROM U.GG...</p>}
        </div>
        {review ? <ReviewDetail review={review} data={data} usualOf={usualOf} who={who} onGo={onGo} id={id} matches={matches} region={region} startedAt={open.at} /> : null}
      </div>
    );
  }

  return (
    <section aria-labelledby="lb-review-list" data-leaguebot-review="list">
      <h3 id="lb-review-list" className={TITLE_BAR}>
        RECENT GAMES
      </h3>
      <p className="px-2 pt-1 text-label text-ink">RANKED SOLO, NEWEST FIRST. OPEN ONE FOR ITS REVIEW.</p>
      <ol className="px-2">
        {recent.map((game) => (
          <li key={game.id} className="rule-pixel">
            <button
              type="button"
              data-review-game={game.id}
              onClick={() => {
                setReview(null);
                setError(null);
                setOpen(game);
              }}
              className="flex w-full cursor-pointer items-center gap-3 px-1 py-2 text-left text-prose text-ink hover:bg-pointed focus-visible:outline-2 focus-visible:outline-focus-ring"
              {...explain('Opens this game\'s review.', 'Your game minute by minute against your lane opponent, with your build and the timeline, read from U.GG.')}
            >
              <span className={`w-8 shrink-0 text-center font-mono ${game.win ? 'bg-sun text-ink-plate' : 'bg-ena text-ink-bar'}`}>
                <span aria-hidden="true">{game.win ? 'W' : 'L'}</span>
                <span className="sr-only">{game.win ? 'Win' : 'Loss'}</span>
              </span>
              <LeagueIcon src={data?.champions.get(game.championId)?.icon} name={championName(data, game.championId)} size="md" decorative />
              <span className="w-28 truncate">{championName(data, game.championId)}</span>
              <span className="w-20 tabular-nums">
                {game.kills}/{game.deaths}/{game.assists}
              </span>
              <span className="w-16 tabular-nums">{game.cs} CS</span>
              <span className="hidden w-16 tabular-nums sm:inline">{clockText(game.durationSec)}</span>
              <span className="hidden w-24 sm:inline">{game.lane ? LANE_WORDS[game.lane].toUpperCase() : ''}</span>
              <span className="ml-auto">{ago(game.at, now)}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
