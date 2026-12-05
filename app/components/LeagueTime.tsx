'use client';

/**
 * LEAGUEBOT's TIME tab (SPEC-leaguebot-timescale.md, step 1; Luke 2026-11-30: "show a selectable scale of a timeframe in
 * the game and then the selected champion / user playing the champions average items, average stats as seen in game,
 * average level, everything"). Pick one of the player's champions, move the scale, and every number answers at once:
 * the player's own average at that minute over their last 10 games on it, against their lane opponents.
 *
 * Built for a reader who loses the thread easily (the SPEC's rules): one big readout and one sentence first, four big
 * numbers, then named chunks that open with one press and stay as left; nothing moves by itself; the champion, sample,
 * patch and pin stay in view; the champion, minute and open chunks come back next time (this browser only).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { lookUpTimeGames, lookUpTopPlayers, type TimeSample } from '../lib/leaguebot/client';
import type { TopPlayersAnswer } from '../lib/leaguebot/top-players-answer';
import { PANEL_NOTE, PANEL_NOTE_RUNES, statPanel, sumItemStats } from '../lib/leaguebot/champion-stats';
import { gamePages, type GamePage } from '../lib/leaguebot/runes/game-pages';
import { adaptiveIsAp, cleanSteps, runeLayer, runesMoved, stepAfter } from '../lib/leaguebot/runes/rune-stats';
import type { RegionId } from '../lib/leaguebot/regions';
import { formatRiotId, type RiotId } from '../lib/leaguebot/riot-id';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import { clock, finishTimes, firstBack, headline, lastMinute, momentAt, newItems, signed, spikes, suggestion, suggestionText, type ItemBook, type Moment } from '../lib/leaguebot/timescale';
import { FAULT } from '../lib/leaguebot/look';
import type { Lane, MatchSummary } from '../lib/leaguebot/types';
import { PLATE, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { AllKey, Figures, type Figure } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import LeagueItemCard from './LeagueItemCard';
import { FAMILY_INK } from '../lib/leaguebot/display/families';
import { panelFamily } from '../lib/leaguebot/display/panel-family';
import LeagueRuneLayer, { type StepPress } from './LeagueRuneLayer';
import StatLabel from './LeagueStat';
import { RankPicker, useChampionMinutes, usualLine, useUsualRank } from './LeagueUsual';
import { usualAt, usualWho, type UsualAt } from '../lib/leaguebot/champion-minutes';

const MEMORY = 'debaser.leaguebot.time.v1';
/**
 * `runePage`, `runesOn`, `runeSteps` (R1201-38 part B): the page of the player's own counted in the stat panel (its id
 * names every rune on it, so it is the same page on any visit), ON/OFF, and the varying runes' steps. No page is counted
 * until one is pressed.
 */
type Remembered = { champion?: number; minute?: number; open?: string[]; runePage?: string | null; runesOn?: boolean; runeSteps?: Record<number, number> };

function recall(): Remembered {
  try {
    const raw = window.localStorage.getItem(MEMORY);
    return raw ? (JSON.parse(raw) as Remembered) : {};
  } catch {
    return {};
  }
}

function remember(next: Remembered) {
  try {
    window.localStorage.setItem(MEMORY, JSON.stringify({ ...recall(), ...next }));
  } catch {
    // a full or blocked storage: nothing is remembered, everything still works
  }
}

const CHUNKS = ['items', 'stats', 'skills', 'timings'] as const;
type Chunk = (typeof CHUNKS)[number];
const DEFAULT_OPEN: Chunk[] = ['items', 'stats'];
const STOPS = [5, 10, 15, 20, 25, 30, 35, 40];

const whole = (value: number) => Math.round(value).toLocaleString('en-GB');
const tenth = (value: number) => (Math.round(value * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });

type Loaded = { key: string; sample: TimeSample | null; failed: string | null };

export default function LeagueTime({ id, region, matches, data }: { id: RiotId; region: RegionId; matches: MatchSummary[] | null; data: StaticData | null }) {
  // The player's champions from STATS, most played first.
  const champions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const m of matches ?? []) counts.set(m.championId, (counts.get(m.championId) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([championId, games]) => ({ championId, games }));
  }, [matches]);

  // What was left last time (this browser): the champion if this player plays it, the minute, the open chunks. TIME is
  // only drawn after a look-up in the browser, so reading the browser's storage while drawing is safe.
  const [picked, setPicked] = useState<number | null>(() => recall().champion ?? null);
  const [minute, setMinute] = useState(() => {
    const kept = recall().minute;
    return typeof kept === 'number' ? Math.min(40, Math.max(1, Math.round(kept))) : 15;
  });
  const [pin, setPin] = useState<number | null>(null);
  const [open, setOpen] = useState<Set<Chunk>>(() => {
    const kept = recall().open;
    return new Set(Array.isArray(kept) ? kept.filter((c): c is Chunk => (CHUNKS as readonly string[]).includes(c)) : DEFAULT_OPEN);
  });
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const asked = useRef(0);
  // Pressing the champion already showing (or TRY AGAIN) asks for its games again.
  const [attempt, setAttempt] = useState(0);
  // The minute shown before the last move: `+ NEW` marks what appeared since then (since the last stop after a jump).
  const [from, setFrom] = useState<number | null>(null);
  // RUNES IN THE STATS (R1201-38 part B): which of the player's own pages is counted, ON/OFF and the steps.
  const [runes, setRunes] = useState<TimeRunes>(() => {
    const kept = recall();
    return { page: typeof kept.runePage === 'string' ? kept.runePage : null, on: kept.runesOn !== false, steps: cleanSteps(kept.runeSteps) };
  });
  const keepRunes = (next: TimeRunes) => {
    setRunes(next);
    remember({ runePage: next.page, runesOn: next.on, runeSteps: next.steps });
  };
  const champion = champions.some((c) => c.championId === picked) ? picked : (champions[0]?.championId ?? null);
  // Feature 12: what players of this champion, in the lane this player plays it, usually have at the minute.
  const [rank, setRank] = useUsualRank();
  const usual = useChampionMinutes(champion, champion === null ? null : laneOf(matches, champion), rank, data?.patch ?? null);

  const key = champion === null ? '' : `${region}:${formatRiotId(id)}:${champion}`;
  useEffect(() => {
    if (champion === null) return;
    const ticket = (asked.current += 1);
    lookUpTimeGames(id, region, champion, matches).then(
      (sample) => {
        if (ticket === asked.current) setLoaded({ key, sample, failed: null });
      },
      () => {
        if (ticket === asked.current) setLoaded({ key, sample: null, failed: "The games didn't load. Pick the champion again in a minute." });
      },
    );
  }, [id, region, champion, matches, key, attempt]);

  const sample = loaded?.key === key ? loaded.sample : null;
  const failed = loaded?.key === key ? loaded.failed : null;
  const games = useMemo(() => sample?.games ?? [], [sample]);
  // The pages the player really took in these games (each game's own record), the most taken first.
  const pages = useMemo(() => (data ? gamePages(games, data.runes) : []), [games, data]);
  const book = useMemo<ItemBook>(() => (data ? itemBook(data) : new Map()), [data]);
  const last = useMemo(() => lastMinute(games), [games]);
  const at = Math.min(minute, last);
  const moment = useMemo(() => momentAt(games, at, book), [games, at, book]);
  const pinned = useMemo(() => (pin === null ? null : momentAt(games, pin, book)), [games, pin, book]);
  const before = useMemo(() => pinned ?? momentAt(games, from ?? at - 1, book), [pinned, games, at, from, book]);
  const fresh = useMemo(() => (moment ? newItems(moment, before) : new Set<number>()), [moment, before]);
  const stops = useMemo(() => spikes(games, book), [games, book]);
  // Rule 14: one plain line, only when the first item's timing in wins and losses differs by the rule (timescale.ts).
  const hint = useMemo(() => suggestion(games, book), [games, book]);
  const finishes = useMemo(() => finishTimes(games, book), [games, book]);
  const back = useMemo(() => firstBack(games), [games]);
  const finished = useMemo(() => new Set([...book].filter(([, facts]) => facts.completed).map(([itemId]) => itemId)), [book]);

  const name = (itemId: number) => data?.items.get(itemId)?.name ?? `ITEM ${itemId}`;
  const champ = champion === null ? null : (data?.champions.get(champion) ?? null);
  const champText = champion === null ? '' : championName(data, champion);

  const move = (to: number) => {
    const next = Math.min(last, Math.max(1, Math.round(to)));
    if (next !== at) setFrom(at);
    setMinute(next);
    remember({ minute: next });
  };
  const pick = (championId: number) => {
    if (championId === champion) {
      again();
      return;
    }
    setPin(null);
    setFrom(null);
    setPicked(championId);
    remember({ champion: championId });
  };
  const again = () => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  };
  const flip = (chunk: Chunk) => {
    const next = new Set(open);
    if (next.has(chunk)) next.delete(chunk);
    else next.add(chunk);
    setOpen(next);
    remember({ open: [...next] });
  };
  const allOpen = CHUNKS.every((c) => open.has(c));
  const toggleAll = () => {
    const next = allOpen ? new Set<Chunk>() : new Set<Chunk>(CHUNKS);
    setOpen(next);
    remember({ open: [...next] });
  };

  // The stops in order: every five minutes and the named spikes, for Page Up / Page Down and the keys under the track.
  const named = [
    stops.level6 !== null ? { label: 'LVL 6', minute: stops.level6, why: 'The minute you usually reach level 6 (median).' } : null,
    stops.firstItem !== null ? { label: '1ST ITEM', minute: stops.firstItem, why: 'The minute your first finished item is usually done (median).' } : null,
    stops.secondItem !== null ? { label: '2ND ITEM', minute: stops.secondItem, why: 'The minute your second finished item is usually done (median).' } : null,
  ].filter((s): s is NamedStop => s !== null && s.minute <= last);

  if (champions.length === 0) {
    return <p className="p-2 text-label text-ink">NO GAMES TO AVERAGE YET: TIME NEEDS THE PLAYER&apos;S RECENT GAMES FROM STATS.</p>;
  }

  return (
    <div className="space-y-3 p-2" data-leaguebot-time>
      {/* The strip: always in view, so nothing has to be remembered. */}
      <section aria-label="Champion and sample" className="space-y-2" data-time-strip>
        <div className="flex flex-wrap items-center gap-3">
          {champion !== null ? <LeagueIcon src={champ?.icon} name={champText} size="lg" decorative /> : null}
          <div className="min-w-0">
            <p className="text-heading text-ink">{champText || 'PICK A CHAMPION'}</p>
            <p className="text-label text-ink" role="status" data-time-sample>
              {sample ? (sample.games.length > 0 ? `FROM ${id.name.toUpperCase()}'S LAST ${sample.games.length} GAMES ON ${champText.toUpperCase()}` : 'NO GAMES READ') : 'READING THE GAMES FROM U.GG...'}
              {data ? ` · PATCH ${data.patch}` : ''}
              {pin !== null ? ` · PINNED AT ${pin}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Champion">
          {champions.map((c) => (
            <button
              key={c.championId}
              type="button"
              aria-pressed={c.championId === champion}
              onClick={() => pick(c.championId)}
              className={`${c.championId === champion ? PLATE_PRESSED : PLATE} flex items-center gap-1`}
              {...explain(`Averages this player's last 10 games on ${championName(data, c.championId)}.`, `${c.games} of their recent games were on it.`)}
            >
              <LeagueIcon src={data?.champions.get(c.championId)?.icon} name={championName(data, c.championId)} size="sm" decorative />
              {championName(data, c.championId).toUpperCase()}
            </button>
          ))}
        </div>
      </section>

      {failed ? <p className={FAULT}>! {failed}</p> : null}
      {sample?.notes.map((note) => (
        <p key={note} className={FAULT}>
          ! {note}
        </p>
      ))}
      {failed || (sample && sample.notes.length > 0) ? (
        <button type="button" className={PLATE} onClick={again} data-time-again {...explain(`Asks for the games on ${champText} again.`)}>
          [ TRY AGAIN ]
        </button>
      ) : null}
      {sample && sample.games.length === 0 && !failed ? (
        <p className="text-label text-ink" data-time-empty>
          {sample.asked === 0 ? `NO RECENT RANKED GAMES ON ${champText.toUpperCase()} TO AVERAGE. PICK ANOTHER CHAMPION.` : 'NONE OF THE GAMES CAME FROM U.GG, SO THERE IS NOTHING TO AVERAGE YET.'}
        </p>
      ) : null}

      {games.length > 0 ? (
        <>
          {/* The scale. */}
          <section aria-labelledby="lb-time-scale" className="space-y-1" data-time-scale>
            <TimeScale at={at} last={last} named={named} onMove={move} />
            {moment && moment.going < moment.total ? (
              <p className="text-label text-ink" data-time-going>
                MINUTE {at}: {moment.going} OF {moment.total} GAMES STILL GOING
              </p>
            ) : null}
            {games.length < 3 ? <p className="text-label text-ink">FROM {games.length === 1 ? 'ONE GAME' : 'TWO GAMES'}: READ IT LOOSELY.</p> : null}
          </section>

          {moment ? (
            <>
              <p className="text-heading text-ink" data-time-headline>
                {headline(moment, finished, name)}
              </p>

              {hint ? (
                <p className="flex gap-3 text-prose text-ink" data-time-suggest>
                  <span aria-hidden="true" className="font-mono">
                    &gt;
                  </span>
                  <span>{suggestionText(hint, name)}</span>
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2" data-time-usual>
                <p className="min-w-0 text-label text-ink" role="status" data-time-usual-who>
                  {usualLine(usual, (m) => usualWho(m, champText))}
                </p>
                <RankPicker rank={rank} onRank={setRank} id="lb-time-rank" />
              </div>

              <BigNumbers moment={moment} pinned={pinned} usual={usual.kind === 'minutes' ? usualAt(usual.minutes, at) : null} />

              <div className="flex flex-wrap items-center gap-2">
                {pin === at ? (
                  <button type="button" className={PLATE} onClick={() => setPin(null)} data-time-pin {...explain('Stops comparing with the pinned minute.')}>
                    [ UNPIN ]
                  </button>
                ) : (
                  <button type="button" className={PLATE} onClick={() => setPin(at)} data-time-pin {...explain(`Pins minute ${at}: move the scale and every number shows its change since then.`)}>
                    [ PIN {at} ]
                  </button>
                )}
                {pin !== null && pin !== at ? (
                  <button type="button" className={PLATE} onClick={() => setPin(null)} {...explain('Stops comparing with the pinned minute.')}>
                    [ UNPIN {pin} ]
                  </button>
                ) : null}
                <AllKey tab="time" chunks={{ allOpen, toggleAll }} />
              </div>

              <ChunkBox id="items" title={`ITEMS (${moment.items.length})`} open={open.has('items')} onFlip={() => flip('items')}>
                {data ? (
                  <ul className="grid gap-1 p-2 sm:grid-cols-2" data-time-items>
                    {moment.items.map((item) => (
                      <LeagueItemCard
                        key={item.id}
                        id={item.id}
                        data={data}
                        note={
                          <>
                            IN {item.games} OF {moment.going} GAMES
                            {fresh.has(item.id) ? <span className="font-strong text-ink"> · + NEW</span> : null}
                          </>
                        }
                      />
                    ))}
                  </ul>
                ) : (
                <ul className="flex flex-wrap gap-3 p-2" data-time-items>
                  {moment.items.map((item) => (
                    <li key={item.id} className="flex items-center gap-1 text-label text-ink">
                      <LeagueIcon src={undefined} name={name(item.id)} decorative />
                      <span>
                        {name(item.id)}
                        <span className="tabular-nums">
                          {' '}
                          {item.games}/{moment.going}
                        </span>
                        {fresh.has(item.id) ? <span className="font-strong"> + NEW</span> : null}
                      </span>
                    </li>
                  ))}
                </ul>
                )}
                <p className="px-2 pb-1 text-label text-ink">
                  {moment.next ? `NEXT, USUALLY: ${name(moment.next.id).toUpperCase()} (${moment.next.games} OF ${moment.going} GAMES)` : 'NO FINISHED ITEM USUALLY COMES NEXT.'} · HELD IN AT LEAST HALF THE GAMES.
                  SELLING ISN&apos;T IN THE DATA: WHEN THE BAG IS FULL THE CHEAPEST ITEM COUNTS AS SOLD.
                </p>
              </ChunkBox>

              <StatsChunk moment={moment} open={open.has('stats')} onFlip={() => flip('stats')} data={data} champion={champion} minute={at} games={games.length} pages={pages} runes={runes} onRunes={keepRunes} />

              <ChunkBox id="skills" title="SKILLS" open={open.has('skills')} onFlip={() => flip('skills')}>
                <p className="p-2 text-prose tabular-nums text-ink" data-time-skills>
                  {moment.skills.join(' ')}
                </p>
                <p className="px-2 pb-1 text-label text-ink">THE ORDER MOST GAMES TOOK, AS FAR AS LEVEL {Math.round(moment.level.me)}.</p>
              </ChunkBox>

              <ChunkBox id="timings" title={`TIMINGS (${finishes.length + (stops.level6 !== null ? 1 : 0) + (back !== null ? 1 : 0)})`} open={open.has('timings')} onFlip={() => flip('timings')}>
                <ul className="space-y-1 p-2" data-time-timings>
                  {back !== null ? <li className="rule-pixel text-label tabular-nums text-ink">FIRST BACK · {clock(back)} · MEDIAN</li> : null}
                  {stops.level6 !== null ? <li className="rule-pixel text-label text-ink">LEVEL 6 · MINUTE {stops.level6}</li> : null}
                  {finishes.map((f) => (
                    <li key={f.id} className="rule-pixel flex items-center gap-1 text-label tabular-nums text-ink">
                      <LeagueIcon src={data?.items.get(f.id)?.icon} name={name(f.id)} size="sm" decorative />
                      {name(f.id)} · {clock(f.medianSec)} · MEDIAN OF {f.games} GAMES
                    </li>
                  ))}
                </ul>
              </ChunkBox>

              {champion !== null && data ? (
                <VsTopPlayers key={`${region}:${champion}`} id={id} region={region} champion={champion} champText={champText} lane={laneOf(matches, champion)} patch={data.patch} at={at} mine={moment} book={book} name={name} data={data} />
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/** The lane this player most often played the champion in (MID when the games don't say). */
function laneOf(matches: MatchSummary[] | null, championId: number): Lane {
  const counts = new Map<Lane, number>();
  for (const m of matches ?? []) if (m.championId === championId && m.lane) counts.set(m.lane, (counts.get(m.lane) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'MID';
}

export type NamedStop = { label: string; minute: number; why: string };

/**
 * The scale: one big readout, a real slider, and text keys for the stops (every five minutes, then the named spikes), with
 * the keyboard's keys written under it so nobody has to find them (step 2). Shared by TIME and by a champion without a player.
 */
export function TimeScale({ at, last, named, onMove }: { at: number; last: number; named: readonly NamedStop[]; onMove: (minute: number) => void }) {
  const fives = STOPS.filter((s) => s <= last);
  const allStops = [...new Set([...fives, ...named.map((s) => s.minute)])].sort((a, b) => a - b);
  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      const next = event.key === 'PageUp' ? allStops.find((s) => s > at) : [...allStops].reverse().find((s) => s < at);
      if (next !== undefined) onMove(next);
    } else if (/^[1-8]$/.test(event.key)) {
      event.preventDefault();
      onMove(Number(event.key) * 5);
    }
  };
  return (
    <>
      <h3 id="lb-time-scale" className="text-headline tabular-nums text-ink" data-time-minute>
        MINUTE {at}
      </h3>
      <input
        type="range"
        min={1}
        max={last}
        step={1}
        value={at}
        onChange={(event) => onMove(Number(event.target.value))}
        onKeyDown={onKey}
        aria-label="Minute of the game"
        aria-valuetext={`Minute ${at}`}
        aria-describedby="lb-time-keys"
        className="h-5 w-full cursor-pointer accent-bubble"
        data-time-slider
        {...explain('Moves through the game a minute at a time; everything below follows.', 'Arrows step a minute, Page Up and Page Down jump to the next stop, Home and End go to the ends, keys 1 to 8 go to minute 5, 10 ... 40.')}
      />
      <div className="flex flex-wrap gap-1" role="group" aria-label="Jump to a minute">
        {fives.map((s) => (
          <button key={s} type="button" className={s === at ? PLATE_PRESSED : PLATE} aria-pressed={s === at} onClick={() => onMove(s)} data-time-stop={s} {...explain(`Goes to minute ${s}.`, `Key ${s / 5} does the same while the scale has focus.`)}>
            [{s}]
          </button>
        ))}
        {named.map((s) => (
          <button key={s.label} type="button" className={s.minute === at ? PLATE_PRESSED : PLATE} aria-pressed={s.minute === at} onClick={() => onMove(s.minute)} data-time-stop={s.label} {...explain(s.why)}>
            [{s.label} · {s.minute}]
          </button>
        ))}
      </div>
      <p id="lb-time-keys" className="text-label text-ink" data-time-keys>
        ON THE SCALE: ARROWS A MINUTE · PAGE UP / DOWN THE NEXT STOP · 1 TO 8 MINUTE 5 TO 40 · HOME / END THE ENDS
      </p>
    </>
  );
}

/** OP.GG's usual build for a champion, in order and without times: what shows when the top players' games can't be read. */
export function UsualBuild({ answer, champText, name, data }: { answer: Extract<TopPlayersAnswer, { kind: 'build' }>; champText: string; name: (itemId: number) => string; data: StaticData }) {
  return (
    <div className="space-y-1" data-time-top-build>
      <p className={FAULT}>! {answer.why}</p>
      {answer.build ? (
        <>
          <p className="text-label text-ink">
            INSTEAD: OP.GG&apos;S USUAL BUILD FOR {champText.toUpperCase()} {answer.build.lane}, IN ORDER, WITHOUT TIMES
          </p>
          <ul className="flex flex-wrap gap-3">
            {[...answer.build.starter, ...answer.build.core, ...(answer.build.boots !== null ? [answer.build.boots] : [])].map((itemId, index) => (
              <li key={`${itemId}-${index}`} className="flex items-center gap-1 text-label text-ink">
                <LeagueIcon src={data.items.get(itemId)?.icon} name={name(itemId)} size="sm" decorative />
                {name(itemId)}
              </li>
            ))}
          </ul>
          {answer.build.skills.length > 0 ? <p className="text-label tabular-nums text-ink">SKILLS: {answer.build.skills.join(' ')}</p> : null}
        </>
      ) : null}
    </div>
  );
}

type TopState = { kind: 'idle' } | { kind: 'reading' } | { kind: 'failed'; why: string } | { kind: 'answer'; answer: TopPlayersAnswer };

/**
 * VS TOP PLAYERS (SPEC-leaguebot-timescale.md, "Defaults taken", Q1 A): only on a press, a few recent games of OP.GG's top
 * players on this champion, set beside the player's own numbers at the same minute. Always labelled with the real number of
 * games; when they can't be read, OP.GG's usual build order (no times) and why. Self-contained, so it can open elsewhere.
 */
function VsTopPlayers({
  id,
  region,
  champion,
  champText,
  lane,
  patch,
  at,
  mine,
  book,
  name,
  data,
}: {
  id: RiotId;
  region: RegionId;
  champion: number;
  champText: string;
  lane: Lane;
  patch: string;
  at: number;
  mine: Moment;
  book: ItemBook;
  name: (itemId: number) => string;
  data: StaticData;
}) {
  const [state, setState] = useState<TopState>({ kind: 'idle' });
  const games = useMemo(() => (state.kind === 'answer' && state.answer.kind === 'top' ? state.answer.games : []), [state]);
  const top = useMemo(() => (games.length > 0 ? momentAt(games, at, book) : null), [games, at, book]);

  const ask = () => {
    setState({ kind: 'reading' });
    document.getElementById('lb-time-top')?.focus();
    lookUpTopPlayers(id, region, champion, lane, patch).then(
      (answer) => setState({ kind: 'answer', answer }),
      (error: unknown) => setState({ kind: 'failed', why: error instanceof Error ? error.message : "The top players' games didn't load." }),
    );
  };

  const yourGames = `YOU · ${mine.going} ${mine.going === 1 ? 'GAME' : 'GAMES'}`;
  const versusTop = (theirs: string, diff: number, places: number, same: number) =>
    top ? { against: 'TOP PLAYERS', value: theirs, games: top.going, ownGames: mine.going, diff, places, higherIsBetter: true, same } : null;
  const cells: Figure[] = top
    ? [
        { label: `LEVEL AT ${at}`, value: tenth(mine.level.me), sample: yourGames, versus: versusTop(tenth(top.level.me), mine.level.me - top.level.me, 1, 0.05) },
        { label: `GOLD AT ${at}`, value: whole(mine.gold.me), sample: yourGames, versus: versusTop(whole(top.gold.me), mine.gold.me - top.gold.me, 0, 1) },
        { label: `CS AT ${at}`, value: whole(mine.cs.me), sample: yourGames, versus: versusTop(whole(top.cs.me), mine.cs.me - top.cs.me, 0, 0.5) },
      ]
    : [];

  return (
    <section aria-labelledby="lb-time-top" data-time-chunk="top">
      <h3 id="lb-time-top" className={`${TITLE_BAR} outline-none`} tabIndex={-1}>
        VS TOP PLAYERS
      </h3>
      <div className="space-y-2 p-2" data-time-top>
        {state.kind === 'idle' || state.kind === 'failed' ? (
          <>
            <button type="button" className={PLATE} onClick={ask} data-time-top-ask {...explain(`Reads a few recent games of this server's top ${champText} players and sets your numbers beside theirs.`, 'Takes up to half a minute the first time; kept for the patch after that.')}>
              [ COMPARE WITH TOP PLAYERS ]
            </button>
            {state.kind === 'failed' ? <p className={FAULT} role="alert">! {state.why}</p> : null}
          </>
        ) : null}
        {state.kind === 'reading' ? <p className="text-label text-ink" role="status">READING TOP PLAYERS&apos; GAMES: UP TO HALF A MINUTE...</p> : null}
        {state.kind === 'answer' && state.answer.kind === 'top' ? (
          <>
            <p className="text-label text-ink" data-time-top-label>
              TOP PLAYERS · {state.answer.games.length} {state.answer.games.length === 1 ? 'GAME' : 'GAMES'} · {state.answer.players} {state.answer.players === 1 ? 'PLAYER' : 'PLAYERS'} FROM OP.GG&apos;S {champText.toUpperCase()} LEADERBOARD ON THIS SERVER
            </p>
            {top ? (
              <>
                <Figures id="lb-time-top-numbers" cells={cells} />
                <p className="text-label text-ink" data-time-top-items>
                  THEY HOLD BY {at}: {top.items.length > 0 ? top.items.map((item) => name(item.id).toUpperCase()).join(', ') : 'NO FINISHED OR PART ITEM IN HALF THEIR GAMES'}
                  {top.going < top.total ? ` · ${top.going} OF ${top.total} OF THEIR GAMES STILL GOING` : ''}
                </p>
              </>
            ) : (
              <p className="text-label text-ink">NONE OF THEIR GAMES LASTED TO MINUTE {at}.</p>
            )}
          </>
        ) : null}
        {state.kind === 'answer' && state.answer.kind === 'build' ? <UsualBuild answer={state.answer} champText={champText} name={name} data={data} /> : null}
      </div>
    </section>
  );
}

/** The change's arrow, from its sign: up, down, or none for no change or a pair (K / D). */
function arrow(change: string) {
  if (change.includes('/')) return null;
  // A no-break space: the arrow never leaves its number. For the eye only: the sign already says it to a screen reader.
  if (change.startsWith('+')) return <span aria-hidden="true">{'\u00a0▲'}</span>;
  if (change.startsWith('-') || change.startsWith('−')) return <span aria-hidden="true">{'\u00a0▼'}</span>;
  return null;
}

// Exported for the restyle check (Temp/check-leaguebot-restyle-6b.cjs); used only here.
export function BigNumbers({ moment, pinned, usual }: { moment: Moment; pinned: Moment | null; usual: UsualAt | null }) {
  const cells: { label: string; me: string; them: string | null; usual: string; change: string | null; bar?: number; barWhy?: string }[] = [
    { label: 'LEVEL', me: tenth(moment.level.me), them: moment.level.them === null ? null : tenth(moment.level.them), usual: usual ? tenth(usual.level) : '-', change: pinned ? signed(moment.level.me - pinned.level.me, 1) : null },
    { label: 'GOLD', me: whole(moment.gold.me), them: moment.gold.them === null ? null : whole(moment.gold.them), usual: usual ? whole(usual.gold) : '-', change: pinned ? signed(moment.gold.me - pinned.gold.me) : null, bar: Math.round(moment.gold.me / 500), barWhy: 'ONE # PER 500 GOLD' },
    { label: 'CS', me: whole(moment.cs.me), them: moment.cs.them === null ? null : whole(moment.cs.them), usual: usual ? whole(usual.cs) : '-', change: pinned ? signed(moment.cs.me - pinned.cs.me) : null, bar: Math.round(moment.cs.me / 10), barWhy: 'ONE # PER 10 CS' },
    { label: 'K / D', me: `${tenth(moment.kills)} / ${tenth(moment.deaths)}`, them: null, usual: usual ? `${tenth(usual.kills)} / ${tenth(usual.deaths)}` : '-', change: pinned ? `${signed(moment.kills - pinned.kills, 1)} / ${signed(moment.deaths - pinned.deaths, 1)}` : null },
  ];
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-time-numbers>
      {cells.map((cell) => (
        <div key={cell.label} className="frame min-w-0 p-2">
          <dt className="text-label text-ink">
            <StatLabel label={cell.label} />
          </dt>
          {/* The change keeps to the value's line (rule 6): in a narrow box only its SINCE drops below, never the number; on a phone a
              long K / D change takes the next line rather than run off the side. */}
          <dd className="flex flex-wrap items-baseline gap-x-2 text-ink">
            <span className="shrink-0 whitespace-nowrap text-display tabular-nums">{cell.me}</span>
            {cell.change !== null ? (
              <span className="grow basis-0 text-label font-strong tabular-nums" data-time-change>
                {cell.change}
                {arrow(cell.change)} <span className="whitespace-nowrap">SINCE {pinned?.minute}</span>
              </span>
            ) : null}
          </dd>
          <dd className="text-label tabular-nums text-ink">{cell.them !== null ? `LANE OPPONENT ${cell.them}` : cell.label === 'K / D' ? 'YOURS ONLY: ASSISTS AREN’T IN THE DATA' : 'NO LANE OPPONENT'}</dd>
          <dd className="text-label tabular-nums text-ink" data-time-usual-cell={cell.label}>
            CHAMPION&apos;S USUAL {cell.usual}
          </dd>
          {cell.bar !== undefined ? (
            <dd className="overflow-hidden text-label text-ink" aria-hidden="true" {...explain(`A text bar: ${(cell.barWhy ?? '').toLowerCase()}.`)}>
              {'#'.repeat(Math.min(40, cell.bar))}
            </dd>
          ) : null}
        </div>
      ))}
    </dl>
  );
}

function ChunkBox({ id, title, open, onFlip, children }: { id: string; title: string; open: boolean; onFlip: () => void; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`lb-time-${id}`} data-time-chunk={id}>
      <h3 id={`lb-time-${id}`} className={TITLE_BAR}>
        <button type="button" aria-expanded={open} aria-controls={`lb-time-${id}-body`} onClick={onFlip} className="w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current" {...explain(open ? `Folds the ${title} section away; press again to open it.` : `Opens the ${title} section; press again to fold it away.`)}>
          {open ? '[-]' : '[+]'} {title}
        </button>
      </h3>
      <div id={`lb-time-${id}-body`} hidden={!open}>
        {children}
      </div>
    </section>
  );
}

type TimeRunes = { page: string | null; on: boolean; steps: Record<number, number> };

// Exported for the restyle check; used only here.
export function StatsChunk({
  moment,
  open,
  onFlip,
  data,
  champion,
  minute,
  games,
  pages,
  runes,
  onRunes,
}: {
  moment: Moment;
  open: boolean;
  onFlip: () => void;
  data: StaticData | null;
  champion: number | null;
  minute: number;
  games: number;
  pages: GamePage[];
  runes: TimeRunes;
  onRunes: (next: TimeRunes) => void;
}) {
  const champ = champion === null ? null : data?.champions.get(champion);
  const level = Math.min(18, Math.max(1, Math.round(moment.level.me)));
  const itemStats = moment.items.map((item) => data?.items.get(item.id)?.stats ?? {});
  // RUNES IN THE STATS (R1201-38 part B): a page the player really took in these games, counted as one marked layer;
  // the time-based runes follow the timeline's minute, the ones that vary start at NONE. OFF or no page: as before.
  const chosen = pages.find((p) => p.page.id === runes.page) ?? null;
  const items = sumItemStats(itemStats);
  const layer =
    chosen && runes.on && data && champ
      ? runeLayer(chosen.page, { level, minute, steps: runes.steps, ranged: champ.ranged ?? false, adaptiveAp: adaptiveIsAp(items.ad ?? 0, items.ap ?? 0, champ.leansAp ?? false) }, data.runes)
      : null;
  const rows = champ?.stats ? statPanel(champ.stats, level, itemStats, champ.usesMana, layer?.adds ?? {}) : [];
  const setStep = (runeId: number, max: number, press: StepPress) => {
    const step = stepAfter(runes.steps[runeId] ?? 0, max, press);
    const steps = { ...runes.steps };
    if (step === 0) delete steps[runeId];
    else steps[runeId] = step;
    onRunes({ ...runes, steps });
  };
  return (
    <ChunkBox id="stats" title={`STATS (${rows.length})`} open={open} onFlip={onFlip}>
      {rows.length > 0 ? (
        <>
          <dl className="grid grid-cols-2 gap-x-4 p-2 sm:grid-cols-4" data-time-stats>
            {rows.map((row) => (
              <div key={row.key} className="flex justify-between gap-2 text-label text-ink">
                <dt>
                  <StatLabel label={row.label}>{row.label.toUpperCase()}</StatLabel>
                </dt>
                <dd className={`tabular-nums ${panelFamily(row.key) ? FAMILY_INK[panelFamily(row.key)!] : ''}`.trim()} data-panel-family={panelFamily(row.key) ?? undefined}>
                  {row.text}
                  {layer && runesMoved(row.key, layer.adds) ? '*' : ''}
                </dd>
              </div>
            ))}
          </dl>
          <p className="px-2 pb-1 text-label text-ink" data-time-panel-note>
            AT LEVEL {level} WITH THE ITEMS ABOVE. {(layer ? PANEL_NOTE_RUNES : PANEL_NOTE).toUpperCase()}
          </p>
          <section aria-labelledby="lb-time-runes" className="space-y-1 px-2 pb-2" data-time-runes>
            <h4 id="lb-time-runes" className="text-label font-strong text-ink">
              RUNES IN THE STATS: YOUR OWN PAGES FROM THESE GAMES (REAL)
            </h4>
            {pages.length === 0 ? (
              <p className="text-label text-ink" data-time-runes-none>
                THESE GAMES&apos; RECORDS HOLD NO WHOLE RUNE PAGE, SO NONE CAN BE COUNTED.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="The rune page counted in the stats">
                <span className="text-label text-ink">PAGE:</span>
                <button
                  type="button"
                  className={!chosen ? PLATE_PRESSED : PLATE}
                  aria-pressed={!chosen}
                  onClick={() => onRunes({ ...runes, page: null, on: false })}
                  data-time-rune-page="none"
                  {...explain('Counts no rune page: the panel is from level and items alone.')}
                >
                  [ NO PAGE ]
                </button>
                {pages.map((p) => (
                  <button
                    key={p.page.id}
                    type="button"
                    className={chosen?.page.id === p.page.id ? PLATE_PRESSED : PLATE}
                    aria-pressed={chosen?.page.id === p.page.id}
                    onClick={() => onRunes({ ...runes, page: p.page.id, on: true })}
                    data-time-rune-page={p.page.id}
                    {...explain(`Counts the ${p.page.name} page in the stats, each amount marked with its rune.`, `Taken in ${p.games} of these ${games} games; read from each game's own record.`)}
                  >
                    [ {p.page.name.toUpperCase()} · {p.games} OF {games} ]
                  </button>
                ))}
                {chosen ? (
                  <button
                    type="button"
                    className={runes.on ? PLATE_PRESSED : PLATE}
                    aria-pressed={runes.on}
                    onClick={() => onRunes({ ...runes, on: !runes.on })}
                    data-time-runes-on
                    {...explain(runes.on ? 'Takes the runes out of the panel: level and items only.' : 'Puts the page back into the panel, each amount marked with its rune.')}
                  >
                    [ RUNES COUNTED: {runes.on ? 'ON' : 'OFF'} ]
                  </button>
                ) : null}
              </div>
            )}
            {chosen && !layer ? (
              <p className="text-label text-ink" data-time-runes-off>
                RUNES COUNTED: OFF, SO THE PANEL ABOVE IS FROM LEVEL AND ITEMS ONLY.
              </p>
            ) : null}
            {chosen && layer && data ? (
              <>
                <LeagueRuneLayer
                  layer={layer}
                  title={`* FROM RUNES (${chosen.page.name.toUpperCase()}, REAL: TAKEN IN ${chosen.games} OF THESE ${games} GAMES), ALREADY IN THE PANEL ABOVE:`}
                  mark="time"
                  level={level}
                  minute={minute}
                  follows="THE TIMELINE'S MINUTE"
                  patch={data.patch}
                  onStep={setStep}
                />
                {!chosen.shardsKnown ? (
                  <p className="text-label text-ink" data-time-runes-no-shards>
                    THESE GAMES&apos; RECORDS DON&apos;T HOLD THIS PAGE&apos;S SHARDS, SO NO SHARD IS COUNTED.
                  </p>
                ) : null}
              </>
            ) : null}
          </section>
        </>
      ) : (
        <p className="p-2 text-label text-ink">RIOT&apos;S NUMBERS FOR THIS CHAMPION DIDN&apos;T LOAD, SO THE PANEL CAN&apos;T BE WORKED OUT.</p>
      )}
    </ChunkBox>
  );
}
