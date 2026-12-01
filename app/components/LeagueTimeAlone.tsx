'use client';

/**
 * A champion without a player (SPEC-leaguebot-timescale.md, "The champion without a player", built in step 2): with no
 * Riot ID looked up, pick any champion and a lane, press once, and read what this server's top players on it usually have
 * at any minute. The same scale as TIME; the top players' games come from the route TIME's VS TOP PLAYERS uses, and when
 * they can't be read, OP.GG's usual build without times, with why.
 *
 * Only champions are offered, never a person: the list is Riot's whole champion list, filtered by what is typed.
 */

import { useMemo, useRef, useState } from 'react';
import { lookUpTopPlayers } from '../lib/leaguebot/client';
import type { RegionId } from '../lib/leaguebot/regions';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import { lastMinute, momentAt, type ItemBook } from '../lib/leaguebot/timescale';
import type { TopPlayersAnswer } from '../lib/leaguebot/top-players-answer';
import { FAULT } from '../lib/leaguebot/look';
import { LANES, type Lane } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { Figures } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import { TimeScale, UsualBuild } from './LeagueTime';

const MEMORY = 'debaser.leaguebot.alone.v1';
type Remembered = { champion?: number; lane?: Lane; minute?: number };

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

const SHOWN = 8;
const whole = (value: number) => Math.round(value).toLocaleString('en-GB');
const tenth = (value: number) => (Math.round(value * 10) / 10).toLocaleString('en-GB', { maximumFractionDigits: 1 });

/** Every state but idle says which region:champion:lane it is about; only the one matching the current choice is shown. */
type State = { kind: 'idle' } | { kind: 'reading'; asked: string } | { kind: 'failed'; why: string; asked: string } | { kind: 'answer'; answer: TopPlayersAnswer; asked: string };

/** Drawn only in the browser after the first look (LeagueBot shows it once it knows nobody is being looked up). */
export default function LeagueTimeAlone({ region, data }: { region: RegionId; data: StaticData }) {
  const [query, setQuery] = useState('');
  const [champion, setChampion] = useState<number | null>(() => {
    const kept = recall().champion;
    return typeof kept === 'number' && data.champions.has(kept) ? kept : null;
  });
  const [lane, setLane] = useState<Lane>(() => {
    const kept = recall().lane;
    return kept && (LANES as readonly string[]).includes(kept) ? kept : 'MID';
  });
  const [minute, setMinute] = useState(() => {
    const kept = recall().minute;
    return typeof kept === 'number' ? Math.min(40, Math.max(1, Math.round(kept))) : 15;
  });
  const [state, setState] = useState<State>({ kind: 'idle' });
  // The newest press: a reply to an older one (a slow crawl answering after a quicker, kept one) is dropped.
  const ticket = useRef(0);

  const everyone = useMemo(() => [...data.champions].map(([id, facts]) => ({ id, name: facts.name, icon: facts.icon })).sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    if (words === '') return [];
    return everyone.filter((c) => c.name.toLowerCase().includes(words)).slice(0, SHOWN);
  }, [everyone, query]);

  const book = useMemo<ItemBook>(() => itemBook(data), [data]);
  const askedKey = champion === null ? '' : `${region}:${champion}:${lane}`;
  const current = state.kind !== 'idle' && state.asked === askedKey ? state : null;
  const answer = current?.kind === 'answer' ? current.answer : null;
  const reading = current?.kind === 'reading';
  const failed = current?.kind === 'failed' ? current.why : null;
  const games = useMemo(() => (answer?.kind === 'top' ? answer.games : []), [answer]);
  const last = useMemo(() => lastMinute(games), [games]);
  const at = Math.min(minute, last);
  const top = useMemo(() => (games.length > 0 ? momentAt(games, at, book) : null), [games, at, book]);
  const name = (itemId: number) => data.items.get(itemId)?.name ?? `ITEM ${itemId}`;
  const champText = champion === null ? '' : championName(data, champion);

  const pick = (id: number) => {
    setChampion(id);
    setQuery('');
    ticket.current += 1;
    setState({ kind: 'idle' });
    remember({ champion: id });
  };
  const pickLane = (next: Lane) => {
    setLane(next);
    ticket.current += 1;
    setState({ kind: 'idle' });
    remember({ lane: next });
  };
  const move = (to: number) => {
    const next = Math.min(last, Math.max(1, Math.round(to)));
    setMinute(next);
    remember({ minute: next });
  };
  const ask = () => {
    if (champion === null) return;
    const key = askedKey;
    const mine = (ticket.current += 1);
    setState({ kind: 'reading', asked: key });
    document.getElementById('lb-alone-result')?.focus();
    lookUpTopPlayers(null, region, champion, lane, data.patch).then(
      (got) => {
        if (mine === ticket.current) setState({ kind: 'answer', answer: got, asked: key });
      },
      (error: unknown) => {
        if (mine === ticket.current) setState({ kind: 'failed', why: error instanceof Error ? error.message : "The top players' games didn't load.", asked: key });
      },
    );
  };

  return (
    <section aria-labelledby="lb-alone" data-leaguebot-alone>
      <h2 id="lb-alone" className={TITLE_BAR}>
        NO RIOT ID? A CHAMPION ON ITS OWN
      </h2>
      <div className="space-y-2 p-2">
        <p className="text-label text-ink">PICK A CHAMPION AND A LANE: WHAT {region}&apos;S TOP PLAYERS ON IT USUALLY HAVE BY ANY MINUTE.</p>
        <div className="flex flex-wrap items-end gap-2">
          <label htmlFor="lb-alone-find" className="flex min-w-0 flex-1 flex-col text-label text-ink sm:max-w-xs">
            CHAMPION
            <input
              id="lb-alone-find"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={champText || 'Type part of a name'}
              autoComplete="off"
              spellCheck={false}
              maxLength={20}
              className={`${FIELD_TIGHT} mt-1 w-full`}
              data-alone-find
            />
          </label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lane">
            {LANES.map((each) => (
              <button key={each} type="button" aria-pressed={each === lane} className={each === lane ? PLATE_PRESSED : PLATE} onClick={() => pickLane(each)} data-alone-lane={each} {...explain(`Compares top players who play it ${each === 'BOTTOM' ? 'in the bottom lane' : each === 'SUPPORT' ? 'as support' : `in ${each.toLowerCase()}`}.`)}>
                [ {each} ]
              </button>
            ))}
          </div>
        </div>
        {query.trim() !== '' ? (
          found.length > 0 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Champions that match" data-alone-found>
              {found.map((c) => (
                <button key={c.id} type="button" className={`${PLATE} flex items-center gap-1`} onClick={() => pick(c.id)} {...explain(`Picks ${c.name} as the champion to set beside this server's top players.`)}>
                  <LeagueIcon src={c.icon} name={c.name} size="sm" decorative />
                  {c.name.toUpperCase()}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-label text-ink" role="status">NO CHAMPION&apos;S NAME HOLDS &quot;{query.trim().toUpperCase()}&quot;.</p>
          )
        ) : null}

        {champion !== null ? (
          <div className="flex flex-wrap items-center gap-3" data-alone-picked>
            <LeagueIcon src={data.champions.get(champion)?.icon} name={champText} size="lg" decorative />
            <p className="text-heading text-ink">
              {champText.toUpperCase()} · {lane} · {region}
            </p>
            {!reading && answer === null ? (
              <button type="button" className={PLATE} onClick={ask} data-alone-ask {...explain(`Reads a few recent games of ${region}'s top ${champText} players.`, 'Takes up to half a minute the first time; kept for the patch after that.')}>
                [ SHOW TOP PLAYERS ]
              </button>
            ) : null}
          </div>
        ) : null}

        <div id="lb-alone-result" tabIndex={-1} className="outline-none" role="status">
          {reading ? <p className="text-label text-ink">READING TOP PLAYERS&apos; GAMES: UP TO HALF A MINUTE...</p> : null}
        </div>
        {failed !== null ? (
          <p className={FAULT} role="alert">
            ! {failed}
          </p>
        ) : null}
        {answer?.kind === 'build' ? <UsualBuild answer={answer} champText={champText} name={name} data={data} /> : null}
        {answer?.kind === 'top' ? (
          <div className="space-y-2" data-alone-top>
            <p className="text-label text-ink" data-alone-label>
              TOP PLAYERS · {answer.games.length} {answer.games.length === 1 ? 'GAME' : 'GAMES'} · {answer.players} {answer.players === 1 ? 'PLAYER' : 'PLAYERS'} FROM OP.GG&apos;S {champText.toUpperCase()} LEADERBOARD ON {region} · PATCH {data.patch}
            </p>
            {games.length > 0 ? (
              <section aria-labelledby="lb-time-scale" className="space-y-1" data-time-scale>
                <TimeScale at={at} last={last} named={[]} onMove={move} />
              </section>
            ) : null}
            {top ? (
              <>
                {/* The same big numbers as STATS, REVIEW and LIVE, each with the games it averages. */}
                <Figures
                  id="lb-alone-numbers"
                  cells={[
                    { label: `LEVEL AT ${at}`, value: tenth(top.level.me), sample: `AVERAGE OF ${top.going} ${top.going === 1 ? 'GAME' : 'GAMES'}` },
                    { label: `GOLD AT ${at}`, value: whole(top.gold.me), sample: `AVERAGE OF ${top.going} ${top.going === 1 ? 'GAME' : 'GAMES'}` },
                    { label: `CS AT ${at}`, value: whole(top.cs.me), sample: `AVERAGE OF ${top.going} ${top.going === 1 ? 'GAME' : 'GAMES'}` },
                  ]}
                />
                <p className="text-label text-ink" data-alone-items>
                  THEY HOLD BY {at}: {top.items.length > 0 ? top.items.map((item) => name(item.id).toUpperCase()).join(', ') : 'NO ITEM IN HALF THEIR GAMES'}
                  {top.going < top.total ? ` · ${top.going} OF ${top.total} GAMES STILL GOING` : ''}
                </p>
              </>
            ) : games.length > 0 ? (
              <p className="text-label text-ink">NONE OF THEIR GAMES LASTED TO MINUTE {at}.</p>
            ) : (
              <p className="text-label text-ink">NO GAMES CAME BACK FOR THIS CHAMPION AND LANE.</p>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
