'use client';

/**
 * REVIEW's whole game (SPEC-leaguebot-20.md, push 1): four chunks under an opened game, each one sentence first and the
 * rest behind its fold.
 * - ALL TEN, MINUTE BY MINUTE: a scale you move through the game, and all ten players at that minute, in the order of
 *   the number you pick.
 * - YOUR DEATHS, ONE BY ONE: when, where on the map in words, who and how many, you against your killer, about how
 *   much gold you were carrying and about how many teammates were near.
 * - WARDS: yours by kind and by phase of the game, beside your lane opponent's.
 * - FIGHTS & DAMAGE: what you dealt and took each minute, and the minutes where it jumped.
 * The chunks' open state belongs to the REVIEW tab's own `useChunks` (LeagueReview.tsx), which takes `wholePlan`.
 */

import { useMemo, useState } from 'react';
import { clockText } from '../lib/leaguebot/live-advice';
import type { MatchReview } from '../lib/leaguebot/review-types';
import { sameRiotId } from '../lib/leaguebot/riot-id';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import {
  damageHeadline,
  damageOf,
  deathsHeadline,
  deathsOf,
  deathWords,
  fightsOf,
  lastWholeMinute,
  meIndex,
  tenAt,
  tenHeadline,
  wardsHeadline,
  wardsOf,
  WHOLE_MEASURES,
  type WardRead,
  type WholeMeasure,
} from '../lib/leaguebot/whole-game';
import { PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueChart from './LeagueChart';
import { Chunk, type ChunkPlan, type Chunks } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import StatLabel from './LeagueStat';

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');

/** The whole game's chunks for REVIEW's plan: none when the answer carried no per-player minutes. */
export function wholePlan(review: MatchReview): ChunkPlan[] {
  const whole = review.whole;
  const me = meIndex(review);
  if (!whole || whole.minutes.length < 2 || me < 0) return [];
  return [
    { id: 'ten', mark: String(whole.minutes.length) },
    { id: 'deaths', mark: String(whole.kills.filter((kill) => kill.victim === me).length) },
    { id: 'wards', mark: String(whole.wards.filter((ward) => ward.player === me).length) },
    { id: 'damage', mark: String(whole.minutes.length) },
  ];
}

const STOPS = [5, 10, 15, 20, 25, 30];

const WARD_HEADS: { key: keyof Pick<WardRead, 'placed' | 'trinket' | 'sight' | 'control' | 'cleared'>; word: string }[] = [
  { key: 'placed', word: 'PLACED' },
  { key: 'trinket', word: 'TRINKET' },
  { key: 'sight', word: 'FROM AN ITEM' },
  { key: 'control', word: 'CONTROL' },
  { key: 'cleared', word: 'CLEARED' },
];

export default function LeagueWholeGame({ review, data, chunks, damageExtra }: { review: MatchReview; data: StaticData | null; chunks: Chunks; damageExtra?: React.ReactNode }) {
  const name = (id: number) => championName(data, id);
  const me = meIndex(review);
  const last = lastWholeMinute(review);
  const [minute, setMinute] = useState(() => Math.min(15, last));
  const [by, setBy] = useState<WholeMeasure>('gold');
  const book = useMemo(() => (data ? itemBook(data) : null), [data]);
  const deaths = useMemo(() => deathsOf(review, book), [review, book]);
  // The longest sentences ALL TEN can say about this game (any minute, any order), for the box that holds its place.
  const longest = useMemo(() => {
    const all = new Set<string>();
    for (let m = 0; m <= last; m += 1) for (const measure of WHOLE_MEASURES) all.add(tenHeadline(review, m, measure.id, (id) => championName(data, id)));
    return [...all].sort((a, b) => b.length - a.length).slice(0, 6);
  }, [review, last, data]);

  if (!review.whole || last < 1 || me < 0) return null;

  const at = Math.min(minute, last);
  const order = tenAt(review, at, by);
  const myTeam = review.me.team;
  const opponent = review.opponent ? review.players.findIndex((p) => review.opponent !== null && sameRiotId(p, review.opponent)) : -1;
  const myWards = wardsOf(review, me);
  const theirWards = opponent >= 0 ? wardsOf(review, opponent) : null;
  const opponentName = opponent >= 0 ? name(review.players[opponent].championId) : null;
  const damage = damageOf(review, me);
  const fights = fightsOf(review, me);
  const wardRows: { who: string; read: WardRead }[] = [{ who: 'YOU', read: myWards }, ...(theirWards && opponentName ? [{ who: opponentName.toUpperCase(), read: theirWards }] : [])];
  const stops = STOPS.filter((s) => s < last);

  return (
    <div className="space-y-3" data-whole-game>
      <Chunk tab="review" id="ten" title="ALL TEN, MINUTE BY MINUTE" note="every player at the minute you pick" chunks={chunks}>
        {/*
          The sentence follows the scale under it, so its box must not change height or the scale would move under the
          hand. The longest sentences this game can say lie unseen in the same box: it is as tall as the tallest of
          them at any width and any text size, and only the words inside change.
        */}
        <div className="grid px-2 pt-1 text-prose text-ink">
          <p className="col-start-1 row-start-1" data-headline="whole-ten">
            {tenHeadline(review, at, by, name)}
          </p>
          {longest.map((line) => (
            <p key={line} className="invisible col-start-1 row-start-1" aria-hidden="true">
              {line}
            </p>
          ))}
        </div>
        <div className="space-y-2 px-2 py-2">
          <p className="text-heading tabular-nums text-ink" data-whole-minute>
            MINUTE {at}
            {at === last ? ' (THE END)' : ''}
          </p>
          <input
            type="range"
            min={0}
            max={last}
            step={1}
            value={at}
            onChange={(event) => setMinute(Number(event.target.value))}
            aria-label="Minute of the game, for all ten players"
            aria-valuetext={`Minute ${at}`}
            className="h-5 w-full cursor-pointer accent-bubble"
            data-whole-slider
            {...explain('Moves through this game a minute at a time; the ten players below follow.', 'Arrows step a minute, Page Up and Page Down jump further, Home and End go to the start and the end of the game.')}
          />
          <div className="flex flex-wrap gap-1" role="group" aria-label="Jump to a minute">
            {stops.map((s) => (
              <button key={s} type="button" className={s === at ? PLATE_PRESSED : PLATE} aria-pressed={s === at} onClick={() => setMinute(s)} data-whole-stop={s} {...explain(`Goes to minute ${s} of this game.`)}>
                [{s}]
              </button>
            ))}
            <button type="button" className={at === last ? PLATE_PRESSED : PLATE} aria-pressed={at === last} onClick={() => setMinute(last)} data-whole-stop="end" {...explain('Goes to the end of this game.', 'The totals every player finished with.')}>
              [END]
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Put the ten in order of">
            <span className="text-label text-ink">MOST FIRST:</span>
            {WHOLE_MEASURES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={m.id === by ? PLATE_PRESSED : PLATE}
                aria-pressed={m.id === by}
                onClick={() => setBy(m.id)}
                data-whole-sort={m.id}
                {...explain(`Puts the ten players in order of ${m.word.toLowerCase()} at the minute picked, the most first.`, 'The sentence above follows the number you pick.')}
              >
                [{m.word}]
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-label text-ink" data-whole-ten>
            <caption className="sr-only">
              All ten players at minute {at}, the most {WHOLE_MEASURES.find((m) => m.id === by)?.word.toLowerCase()} first
            </caption>
            <thead>
              <tr className="text-left">
                <th scope="col" className="px-2 py-1 font-normal">
                  PLAYER
                </th>
                <th scope="col" className="px-2 py-1 font-normal">
                  TEAM
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal">
                  <StatLabel label="LEVEL" />
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal" aria-sort={by === 'gold' ? 'descending' : undefined}>
                  <StatLabel label="GOLD" />
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal" aria-sort={by === 'xp' ? 'descending' : undefined}>
                  XP
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal" aria-sort={by === 'cs' ? 'descending' : undefined}>
                  <StatLabel label="CS" />
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal" aria-sort={by === 'damage' ? 'descending' : undefined}>
                  ALL DAMAGE
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal" aria-sort={by === 'taken' ? 'descending' : undefined}>
                  <StatLabel label="DAMAGE TAKEN" />
                </th>
              </tr>
            </thead>
            <tbody>
              {order.map(({ player, at: row }) => {
                const p = review.players[player];
                return (
                  <tr key={player} className={`rule-pixel ${player === me ? 'bg-pointed' : ''}`} data-whole-row={player === me ? 'me' : p.team === myTeam ? 'ally' : 'enemy'}>
                    <th scope="row" className="px-2 py-1 text-left font-normal">
                      <span className="flex items-center gap-2">
                        <LeagueIcon src={data?.champions.get(p.championId)?.icon} name={name(p.championId)} size="sm" decorative />
                        <span className="min-w-0 truncate">
                          {name(p.championId)}
                          {player === me ? ' (YOU)' : ''}
                        </span>
                      </span>
                    </th>
                    <td className="px-2 py-1">{p.team === myTeam ? 'YOURS' : 'THEIRS'}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{row.level}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{thousands(row.gold)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{thousands(row.xp)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{row.cs}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{thousands(row.damage)}</td>
                    <td className="px-2 py-1 text-right tabular-nums">{thousands(row.taken)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="px-2 py-1 text-label text-ink-quiet">
          EVERY NUMBER IS THE TOTAL SO FAR AT THAT MINUTE, FROM U.GG, WHICH SAMPLES EACH PLAYER ONCE A MINUTE. ALL DAMAGE COUNTS MINIONS AND MONSTERS TOO; DAMAGE TO CHAMPIONS ALONE IS ON THE SCOREBOARDS.
        </p>
      </Chunk>

      <Chunk tab="review" id="deaths" title="YOUR DEATHS, ONE BY ONE" count={deaths.length} note="when, where, who, and what you had" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="whole-deaths">
          {deathsHeadline(deaths)}
        </p>
        <ol className="px-2">
          {deaths.map((death, i) => {
            const mark = Math.floor(death.atSec / 60);
            const killer = death.killer === null ? null : name(review.players[death.killer]?.championId ?? 0);
            return (
              <li key={i} className="rule-pixel flex gap-3 py-1.5 text-label text-ink" data-whole-death>
                <span className="w-12 shrink-0 tabular-nums">{clockText(death.atSec)}</span>
                <span className="min-w-0 space-y-0.5">
                  <span className="block font-strong">{deathWords(death, review, name).toUpperCase()}</span>
                  <span className="block">
                    AT {mark}:00 YOU: <StatLabel label="LEVEL" /> {death.myLevel}, <StatLabel label="GOLD" /> {thousands(death.myGold)} EARNED
                    {killer && death.killerLevel !== null && death.killerGold !== null ? (
                      <>
                        {' '}
                        · {killer.toUpperCase()}: LEVEL {death.killerLevel}, {thousands(death.killerGold)} GOLD EARNED
                      </>
                    ) : null}
                  </span>
                  <span className="block">
                    {death.pocket !== null ? `ABOUT ${thousands(death.pocket)} GOLD NOT YET SPENT · ` : ''}
                    {death.alliesNear === null
                      ? 'NO PLACE GIVEN, SO WHO WAS NEAR IS NOT KNOWN'
                      : `ABOUT ${death.alliesNear} TEAMMATE${death.alliesNear === 1 ? '' : 'S'} NEAR, ${death.enemies} OF THEIR TEAM TOOK PART${death.outnumbered ? ': OUTNUMBERED' : ''}`}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
        {deaths.length > 0 ? (
          <p className="px-2 py-1 text-label text-ink-quiet">
            &quot;ABOUT&quot;: WHO WAS NEAR COMES FROM WHERE EACH PLAYER STOOD AT THE NEAREST MINUTE MARK, AND UNSPENT GOLD FROM WHAT YOUR ITEMS COST (SELLING IS NOT IN THE DATA).
          </p>
        ) : null}
      </Chunk>

      <Chunk tab="review" id="wards" title="WARDS" count={myWards.placed} note="yours by kind and by phase of the game" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="whole-wards">
          {wardsHeadline(myWards, theirWards, opponentName)}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-label text-ink" data-whole-wards>
            <caption className="sr-only">Wards placed by kind, wards cleared, and wards placed in each phase of the game</caption>
            <thead>
              <tr className="text-left">
                <th scope="col" className="px-2 py-1 font-normal">
                  WHO
                </th>
                {WARD_HEADS.map((head) => (
                  <th key={head.key} scope="col" className="px-2 py-1 text-right font-normal">
                    {head.word}
                  </th>
                ))}
                <th scope="col" className="px-2 py-1 text-right font-normal">
                  0 TO 10 MIN
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal">
                  10 TO 20 MIN
                </th>
                <th scope="col" className="px-2 py-1 text-right font-normal">
                  AFTER 20 MIN
                </th>
              </tr>
            </thead>
            <tbody>
              {wardRows.map((row) => (
                <tr key={row.who} className="rule-pixel">
                  <th scope="row" className="px-2 py-1 text-left font-normal">
                    {row.who}
                  </th>
                  {WARD_HEADS.map((head) => (
                    <td key={head.key} className="px-2 py-1 text-right tabular-nums">
                      {row.read[head.key]}
                    </td>
                  ))}
                  {row.read.phases.map((count, phase) => (
                    <td key={phase} className="px-2 py-1 text-right tabular-nums">
                      {count}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="px-2 py-1 text-label text-ink-quiet">U.GG GIVES THE KIND AND THE TIME OF EACH WARD BUT NOT ITS PLACE, SO WHERE THEY WENT CAN&apos;T BE SHOWN.</p>
      </Chunk>

      <Chunk tab="review" id="damage" title="FIGHTS & DAMAGE" count={fights.length} note="the damage you took each minute, and your fights" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="whole-damage">
          {damageHeadline(review, me)}
        </p>
        <p className="px-2 pt-2 text-label text-ink">
          <StatLabel label="DAMAGE TAKEN" /> IN EACH MINUTE
        </p>
        <LeagueChart
          series={[{ label: 'Damage taken', points: damage.map((m) => ({ x: m.minute, y: m.taken })), tone: 'ink' }]}
          label="The damage you took in each minute of the game"
          yText={(y) => thousands(y)}
          xText={(x) => `${x}:00`}
        />
        {fights.length > 0 ? (
          <>
            <p className="px-2 pt-1 text-label text-ink">YOUR FIGHTS: THE MINUTES YOU TOOK THE MOST, GOT A KILL, HELPED WITH ONE OR DIED</p>
            <ol className="px-2">
              {fights.map((fight) => (
                <li key={fight.minute} className="rule-pixel flex gap-3 py-1 text-label text-ink" data-whole-fight>
                  <span className="w-28 shrink-0 tabular-nums">
                    {fight.minute - 1}:00 TO {fight.minute}:00
                  </span>
                  <span>
                    TOOK {thousands(fight.taken)} · DEALT {thousands(fight.dealt)} IN ALL
                    {fight.kills > 0 ? ` · ${fight.kills} KILL${fight.kills === 1 ? '' : 'S'}` : ''}
                    {fight.assists > 0 ? ` · ${fight.assists} ASSIST${fight.assists === 1 ? '' : 'S'}` : ''}
                    {fight.died ? ' · YOU DIED' : ''}
                  </span>
                </li>
              ))}
            </ol>
          </>
        ) : (
          <p className="px-2 py-1 text-label text-ink">NO FIGHT STOOD OUT IN THIS GAME.</p>
        )}
        <p className="px-2 py-1 text-label text-ink-quiet">
          &quot;DEALT IN ALL&quot; COUNTS MINIONS AND MONSTERS TOO: U.GG GIVES DAMAGE TO CHAMPIONS ALONE ONLY FOR THE WHOLE GAME (THE SCOREBOARDS).
        </p>
        {/* 12b: the damage split from OP.GG, a closed fold at the end (REVIEW passes it in). */}
        {damageExtra}
      </Chunk>
    </div>
  );
}
