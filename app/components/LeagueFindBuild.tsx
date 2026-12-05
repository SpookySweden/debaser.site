'use client';

/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, push 1; Luke, 2026-12-05: "Section inside BUILD"): pick a champion, a lane and
 * a rank, and the build card shows that champion's most played build this patch (`LeagueBuildCard`). It heads BUILD
 * after a look-up and also stands on LEAGUEBOT's first screen before one, so a visitor can use it with no Riot ID typed.
 * The builds are read from the files the per-patch script on SERVER keeps (`/api/leaguebot/builds`); a press here never
 * reaches U.GG. Only champions are offered, never a person.
 */

import { useMemo, useRef, useState } from 'react';
import { isRankId, RANKS } from '../lib/leaguebot/champion-minutes';
import { cleanBuild, type Build } from '../lib/leaguebot/build';
import { BUILD_DRAFT_KEY, BUILD_START_LEVEL } from '../lib/leaguebot/build-store';
import type { BuildsAnswer } from '../lib/leaguebot/builds/ugg-overview';
import { lookUpBuild } from '../lib/leaguebot/client';
import { FAULT } from '../lib/leaguebot/look';
import { browserStorage } from '../lib/leaguebot/review-store';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { LANES, type Lane } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueBuildCard from './LeagueBuildCard';
import { PatchNotesFold } from './LeagueChangeNotes';
import LeagueIcon from './LeagueIcon';
import { useUsualRank } from './LeagueUsual';

const MEMORY = 'debaser.leaguebot.find-build.v1';
type Remembered = { champion?: number; lane?: Lane };
const SHOWN = 8;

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

/** BUILD PLANNER's build as this browser keeps it, for the first screen (where the planner itself isn't drawn). */
export function keptPlanner(championId: number): Build {
  try {
    const raw = browserStorage()?.getItem(BUILD_DRAFT_KEY) ?? null;
    const held = raw === null ? null : cleanBuild(JSON.parse(raw));
    return { ...(held ?? { name: '', level: BUILD_START_LEVEL, items: [] }), championId };
  } catch {
    return { name: '', championId, level: BUILD_START_LEVEL, items: [] };
  }
}

/** On the first screen: the planner isn't drawn, so the build is kept for BUILD to open on after a look-up. */
function keepForBuild(build: Build): string {
  try {
    browserStorage()?.setItem(BUILD_DRAFT_KEY, JSON.stringify(build));
    return ' BUILD OPENS ON IT ONCE A RIOT ID IS LOOKED UP.';
  } catch {
    return ' THIS BROWSER WOULD NOT KEEP IT, SO BUILD WILL NOT OPEN ON IT.';
  }
}

type State = { kind: 'idle' } | { kind: 'reading'; asked: string } | { kind: 'failed'; why: string; asked: string } | { kind: 'answer'; answer: BuildsAnswer; asked: string };

/**
 * `planner`: inside BUILD, the planner's own build and its setter; left out on the first screen. `place` names the
 * section's ids apart, as both places can be in the page's history.
 */
export default function LeagueFindBuild({ data, place, planner }: { data: StaticData; place: 'first' | 'build'; planner?: { now: () => Build; change: (next: Build, words: string) => void } }) {
  const [query, setQuery] = useState('');
  const [champion, setChampion] = useState<number | null>(() => {
    const kept = recall().champion;
    return typeof kept === 'number' && data.champions.has(kept) ? kept : null;
  });
  const [lane, setLane] = useState<Lane>(() => {
    const kept = recall().lane;
    return kept && (LANES as readonly string[]).includes(kept) ? kept : 'MID';
  });
  const [rank, setRank] = useUsualRank();
  const [state, setState] = useState<State>({ kind: 'idle' });
  const ticket = useRef(0);
  const id = (part: string) => `lb-fb-${place}-${part}`;

  const everyone = useMemo(() => [...data.champions].map(([key, facts]) => ({ id: key, name: facts.name, icon: facts.icon })).sort((a, b) => a.name.localeCompare(b.name)), [data]);
  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    if (words === '') return [];
    return everyone.filter((c) => c.name.toLowerCase().includes(words)).slice(0, SHOWN);
  }, [everyone, query]);

  const askedKey = champion === null ? '' : `${champion}:${lane}:${rank}`;
  const current = state.kind !== 'idle' && state.asked === askedKey ? state : null;
  const champText = champion === null ? '' : championName(data, champion);

  const ask = (who: number | null, where: Lane, at: typeof rank) => {
    if (who === null) return;
    const key = `${who}:${where}:${at}`;
    const mine = (ticket.current += 1);
    setState({ kind: 'reading', asked: key });
    lookUpBuild(who, where, at).then(
      (answer) => {
        if (mine === ticket.current) setState({ kind: 'answer', answer, asked: key });
      },
      (error: unknown) => {
        if (mine === ticket.current) setState({ kind: 'failed', why: error instanceof Error ? error.message : "The build didn't load.", asked: key });
      },
    );
  };
  const pick = (next: number) => {
    setChampion(next);
    setQuery('');
    remember({ champion: next });
    ask(next, lane, rank);
  };
  const pickLane = (next: Lane) => {
    setLane(next);
    remember({ lane: next });
    ask(champion, next, rank);
  };
  const pickRank = (next: typeof rank) => {
    setRank(next);
    ask(champion, lane, next);
  };

  const use = (build: Build, what: string): string => {
    if (!planner) return `${what} IS KEPT FOR BUILD PLANNER.${keepForBuild(build)}`;
    const words = `${what} IS IN BUILD PLANNER BELOW.`;
    planner.change(build, words);
    return words;
  };
  const base = () => (planner ? planner.now() : keptPlanner(champion ?? 0));
  const answer = current?.kind === 'answer' ? current.answer : null;

  return (
    <section aria-labelledby={id('title')} className="space-y-2" data-find-build={place}>
      <h2 id={id('title')} className={TITLE_BAR}>
        FIND A BUILD
      </h2>
      <div className="space-y-2 px-2">
        <p className="text-label text-ink">Every champion&apos;s most played build this patch. Pick a champion, a lane and a rank.</p>
        <div className="flex flex-wrap items-end gap-2">
          <label htmlFor={id('find')} className="flex min-w-0 flex-1 flex-col text-label text-ink sm:max-w-xs">
            CHAMPION
            <input
              id={id('find')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={champText || 'Type part of a name'}
              autoComplete="off"
              spellCheck={false}
              maxLength={20}
              className={`${FIELD_TIGHT} mt-1 w-full`}
              data-fb-find
              {...explain('Type part of a champion name; the champions that match appear below as keys.')}
            />
          </label>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lane">
            {LANES.map((each) => (
              <button key={each} type="button" aria-pressed={each === lane} className={each === lane ? PLATE_PRESSED : PLATE} onClick={() => pickLane(each)} data-fb-lane={each} {...explain(`Shows the build players use ${each === 'BOTTOM' ? 'in the bottom lane' : each === 'SUPPORT' ? 'as support' : `in ${each.toLowerCase()}`}.`)}>
                [ {each} ]
              </button>
            ))}
          </div>
          <label className="flex flex-wrap items-center gap-1 text-label text-ink" htmlFor={id('rank')}>
            RANK
            <select id={id('rank')} value={rank} onChange={(event) => (isRankId(event.target.value) ? pickRank(event.target.value) : undefined)} className={FIELD_TIGHT} data-fb-rank {...explain("Shows the build of players in this rank.", 'The same rank list TIME, REVIEW and BUILD compare with; kept in this browser.')}>
              {RANKS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.word}
                </option>
              ))}
            </select>
          </label>
        </div>
        {query.trim() !== '' ? (
          found.length > 0 ? (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Champions that match" data-fb-found>
              {found.map((c) => (
                <button key={c.id} type="button" className={`${PLATE} flex items-center gap-1`} onClick={() => pick(c.id)} {...explain(`Shows ${c.name}'s most played build.`)}>
                  <LeagueIcon src={c.icon} name={c.name} size="sm" decorative />
                  {c.name.toUpperCase()}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-label text-ink" role="status">NO CHAMPION&apos;S NAME HOLDS &quot;{query.trim().toUpperCase()}&quot;.</p>
          )
        ) : null}

        {champion !== null && current === null ? (
          <button type="button" className={PLATE} onClick={() => ask(champion, lane, rank)} data-fb-ask {...explain(`Shows ${champText}'s most played ${lane.toLowerCase()} build.`)}>
            [ SHOW {champText.toUpperCase()}&apos;S BUILD ]
          </button>
        ) : null}
        <div role="status" data-fb-status>
          {current?.kind === 'reading' ? <p className="text-label text-ink">READING THE BUILD...</p> : null}
          {answer?.kind === 'none' ? (
            <p className="text-label text-ink" data-fb-none={answer.why}>
              {answer.why === 'not-read' ? "NO BUILDS HAVE BEEN READ FOR THIS PATCH YET: SERVER READS THEM ONCE A PATCH. TRY AGAIN LATER." : `NO BUILD FOR ${champText.toUpperCase()} THIS PATCH OR LAST.`}
            </p>
          ) : null}
        </div>
        {current?.kind === 'failed' ? (
          <p className={FAULT} role="alert">
            ! {current.why}
          </p>
        ) : null}
        {answer?.kind === 'found' ? <LeagueBuildCard key={askedKey} answer={answer} data={data} base={base} onUse={use} /> : null}
        <PatchNotesFold
          data={data}
          place={place}
          onChampion={(next) => {
            pick(next);
            document.getElementById(id('title'))?.scrollIntoView({ block: 'start' });
          }}
        />
      </div>
    </section>
  );
}
