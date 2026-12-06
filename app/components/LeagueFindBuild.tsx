'use client';

/**
 * FIND A BUILD (SPEC-leaguebot-builds.md, push 1; Luke, 2026-12-05: "Section inside BUILD"): pick a champion, a lane and
 * a rank, and the build card shows that champion's most played build this patch (`LeagueBuildCard`). It heads BUILD
 * after a look-up and also stands on LEAGUEBOT's first screen before one, so a visitor can use it with no Riot ID typed.
 * The builds are read from the files the per-patch script on SERVER keeps (`/api/leaguebot/builds`); a press here never
 * reaches U.GG. Only champions are offered, never a person.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { isRankId, RANKS } from '../lib/leaguebot/champion-minutes';
import { cleanBuild, type Build } from '../lib/leaguebot/build';
import { BUILD_DRAFT_KEY, BUILD_START_LEVEL } from '../lib/leaguebot/build-store';
import { limitWords, type AskAnswer, type AskBy } from '../lib/leaguebot/builds/ask';
import { QUESTION_MAX } from '../lib/leaguebot/builds/match';
import type { BuildTag, TagAnswer } from '../lib/leaguebot/builds/tags';
import type { BuildsAnswer } from '../lib/leaguebot/builds/ugg-overview';
import { askForBuild, askPicked, lookUpBuild, lookUpTag } from '../lib/leaguebot/client';
import { compact, full } from '../lib/leaguebot/display/compact';
import { FAULT } from '../lib/leaguebot/look';
import { browserStorage } from '../lib/leaguebot/review-store';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { LANES, type Lane } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueBuildCard from './LeagueBuildCard';
import { PatchNotesFold } from './LeagueChangeNotes';
import LeagueIcon from './LeagueIcon';
import { percent } from './LeagueItemCard';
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

type Tagged = { kind: 'reading'; tag: BuildTag } | { kind: 'none'; tag: BuildTag } | { kind: 'failed'; tag: BuildTag; why: string } | { kind: 'list'; tag: BuildTag; answer: Extract<TagAnswer, { kind: 'tag' }> };

/**
 * BUILDS TAGGED ... (push 3): the builds that carry the pressed tag, most played first, at Emerald and up this patch. Each
 * row opens that champion's build in that lane on the card above, at the rank picked there.
 */
function TagList({ state, data, place, onOpen, onClose }: { state: Tagged; data: StaticData; place: string; onOpen: (championId: number, lane: Lane) => void; onClose: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = `lb-fb-${place}-tagged`;
  useEffect(() => {
    if (state.kind !== 'reading') heading.current?.focus();
  }, [state.kind, state.tag.id]);
  const list = state.kind === 'list' ? state.answer : null;
  return (
    <section aria-labelledby={titleId} className="space-y-1 border-l-thick border-line bg-paper px-2 py-2" data-fb-tagged={state.tag.id}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} ref={heading} tabIndex={-1} className="text-heading text-ink">
          BUILDS TAGGED {state.tag.word}
          {list ? ` (${list.total})` : ''}
        </h3>
        <button type="button" className={PLATE} onClick={onClose} data-fb-tagged-close {...explain('Closes this list of builds.')}>
          [ CLOSE ]
        </button>
      </div>
      <p className="text-label text-ink-quiet" data-fb-tagged-means>
        {state.tag.means}
      </p>
      <div role="status">
        {state.kind === 'reading' ? <p className="text-label text-ink">READING THE LIST...</p> : null}
        {state.kind === 'none' ? <p className="text-label text-ink">NO BUILD CARRIES THIS TAG THIS PATCH.</p> : null}
      </div>
      {state.kind === 'failed' ? (
        <p className={FAULT} role="alert">
          ! {state.why}
        </p>
      ) : null}
      {list ? (
        <>
          <ul className="grid gap-1 sm:grid-cols-2" data-fb-tagged-list>
            {list.builds.map((b) => {
              const name = championName(data, b.championId);
              return (
                <li key={`${b.championId}:${b.lane}`}>
                  <button type="button" className={`${PLATE} flex w-full items-center gap-2 text-left`} onClick={() => onOpen(b.championId, b.lane)} data-fb-tagged-row={`${b.championId}:${b.lane}`} {...explain(`Shows ${name}'s ${b.lane.toLowerCase()} build on the card above.`)}>
                    <LeagueIcon src={data.champions.get(b.championId)?.icon} name={name} size="sm" decorative />
                    <span className="min-w-0 flex-1">
                      {name.toUpperCase()} · {b.lane}
                    </span>
                    <span className="tabular-nums" title={`${full(b.games)} games at Emerald and up`}>
                      {percent(b.wins, b.games)} WIN · {compact(b.games)} GAMES
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-label text-ink-quiet">
            {list.total > list.builds.length ? `THE ${list.builds.length} MOST PLAYED OF ${list.total}. ` : ''}GAMES AND WIN RATES AT EMERALD AND UP THIS PATCH.
          </p>
        </>
      ) : null}
    </section>
  );
}

type Asked =
  | { kind: 'idle' }
  | { kind: 'reading'; question: string; keep: AskAnswer | null }
  | { kind: 'failed'; why: string }
  | { kind: 'answer'; answer: AskAnswer; question: string };

/** The grey examples in the box, one a visit, in turn (SPEC: "tanky ap top", "adc that beats assassins"). */
const EXAMPLES = ['tanky ap top', 'adc that beats assassins', 'easy jungler for a new player', 'mid with lots of poke', 'support that peels', 'cosy farming top laner'];
const EXAMPLE_KEY = 'debaser.leaguebot.ask-example.v1';
/** Which rung answered (push 5), as the line under the list says it. */
const ANSWERED_BY: Record<AskBy, string> = {
  matcher: 'THE QUICK MATCHER',
  picked: 'YOUR PICKS',
  saved: 'A SAVED ANSWER',
  groq: 'GROQ, A FREE AI SERVICE',
  cloudflare: 'CLOUDFLARE, A FREE AI SERVICE',
  guess: 'A QUICK GUESS: THE CLEVER MATCHERS ARE RESTING',
};

/** The visitor's own clock, 24-hour: "14:05". */
const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

const laneWord = (lane: Lane) => (lane === 'BOTTOM' ? 'BOTTOM LANE' : lane === 'SUPPORT' ? 'SUPPORT' : `${lane} LANE`);

/**
 * ASK FOR A BUILD (push 4): a plain-word question, read on the server by the quick matcher (no AI), answered with the
 * builds of this patch that fit. READ AS shows how it was read; each piece can be taken off and the list follows at once,
 * without counting as another question. A row opens that build on the card below.
 */
function AskBox({ data, place, onOpen }: { data: StaticData; place: string; onOpen: (championId: number, lane: Lane) => void }) {
  const [question, setQuestion] = useState('');
  const [example, setExample] = useState(EXAMPLES[0]);
  const [asked, setAsked] = useState<Asked>({ kind: 'idle' });
  const ticket = useRef(0);
  const readAs = useRef<HTMLParagraphElement>(null);
  const focusReadAs = useRef(false);
  const id = (part: string) => `lb-fb-${place}-${part}`;

  useEffect(() => {
    // One example a visit, in turn; a blocked storage keeps the first. Read after the first paint (storage is the
    // browser's), so the server's page and the browser's first draw agree.
    try {
      const turn = (Number(window.localStorage.getItem(EXAMPLE_KEY)) || 0) % EXAMPLES.length;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExample(EXAMPLES[turn]);
      window.localStorage.setItem(EXAMPLE_KEY, String(turn + 1));
    } catch {
      // nothing kept: the first example stays
    }
  }, []);

  useEffect(() => {
    // After a take-off, once the new answer is drawn, the keyboard goes back to READ AS (the key pressed is gone).
    if (asked.kind === 'answer' && focusReadAs.current) {
      focusReadAs.current = false;
      readAs.current?.focus();
    }
  }, [asked]);

  /** `keep`: the answer left on screen while a take-off is read, so nothing below jumps. */
  const run = (asking: Promise<AskAnswer>, words: string, keep: AskAnswer | null) => {
    const mine = (ticket.current += 1);
    focusReadAs.current = keep !== null;
    setAsked({ kind: 'reading', question: words, keep });
    asking.then(
      (answer) => {
        if (mine !== ticket.current) return;
        setAsked({ kind: 'answer', answer, question: words });
      },
      (error: unknown) => {
        if (mine === ticket.current) setAsked({ kind: 'failed', why: error instanceof Error ? error.message : "The question didn't go through." });
      },
    );
  };
  const submit = () => {
    const words = question.trim();
    if (words !== '') run(askForBuild(words), words, null);
  };
  const answer = asked.kind === 'answer' ? asked.answer : asked.kind === 'reading' ? asked.keep : null;
  const got = answer?.kind === 'asked' ? answer : null;
  const takeOff = (what: { tag?: string; lane?: Lane; champion?: number }) => {
    if (!got || asked.kind !== 'answer') return; // one take-off at a time
    const tags = got.read.tags.map((t) => t.id).filter((t) => t !== what.tag);
    const lanes = got.read.lanes.filter((l) => l !== what.lane);
    const champions = got.read.champions.filter((c) => c !== what.champion);
    if (tags.length + lanes.length + champions.length === 0) {
      setAsked({ kind: 'idle' });
      document.getElementById(id('question'))?.focus();
      return;
    }
    run(askPicked({ tags, lanes, champions }), asked.question, got);
  };
  const nothing = got !== null && got.read.tags.length + got.read.lanes.length + got.read.champions.length === 0;

  return (
    <div className="space-y-1" data-fb-ask-box>
      <form
        role="search"
        aria-label="Ask for a build"
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label htmlFor={id('question')} className="flex min-w-0 flex-1 flex-col text-label text-ink sm:max-w-md">
          ASK FOR A BUILD
          <input
            id={id('question')}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder={example}
            autoComplete="off"
            maxLength={QUESTION_MAX}
            className={`${FIELD_TIGHT} mt-1 w-full`}
            data-fb-question
            {...explain('Type what you want in plain words, then Enter: the builds that fit appear below.', 'Read on this site by a word matcher first. What it can’t place goes, as words only, to a free AI service.')}
          />
        </label>
        <button type="submit" className={PLATE} disabled={question.trim() === ''} data-fb-ask-go {...explain('Asks for the builds that fit what you typed.')}>
          [ ASK ]
        </button>
      </form>
      <p className="text-label text-ink-quiet" data-fb-ask-note>
        Questions the quick matcher can&apos;t place go, as words only, to a free AI service (Groq or Cloudflare).
      </p>
      <div role="status" data-fb-ask-status>
        {asked.kind === 'reading' && !asked.keep ? <p className="text-label text-ink">READING THE QUESTION...</p> : null}
        {answer?.kind === 'limit' ? (
          <p className="text-label text-ink" data-fb-ask-limit={answer.per}>
            {limitWords(answer, clock)}
          </p>
        ) : null}
        {answer?.kind === 'not-read' ? <p className="text-label text-ink">NO BUILDS HAVE BEEN READ FOR THIS PATCH YET: SERVER READS THEM ONCE A PATCH. TRY AGAIN LATER.</p> : null}
        {nothing ? (
          <p className="text-label text-ink" data-fb-ask-nothing>
            NOTHING IN &quot;{asked.kind === 'idle' || asked.kind === 'failed' ? '' : asked.question.toUpperCase()}&quot; MATCHED A TAG, A LANE OR A CHAMPION. TRY WORDS LIKE TANKY, POKE, EASY, JUNGLE, OR A CHAMPION&apos;S NAME.
          </p>
        ) : null}
      </div>
      {asked.kind === 'failed' ? (
        <p className={FAULT} role="alert">
          ! {asked.why}
        </p>
      ) : null}
      {got && !nothing ? (
        <section aria-labelledby={id('read-as')} className="space-y-1 border-l-thick border-line bg-paper px-2 py-2" aria-busy={asked.kind === 'reading'} data-fb-ask-answer={got.by}>
          <div className="flex flex-wrap items-center gap-1" data-fb-read-as>
            <p id={id('read-as')} ref={readAs} tabIndex={-1} className="text-label text-ink-quiet">
              READ AS
            </p>
            {got.read.tags.map((t) => (
              <button key={t.id} type="button" className={PLATE} onClick={() => takeOff({ tag: t.id })} data-fb-read-tag={t.id} {...explain(`Takes ${t.word} off; the list follows.`, t.means)}>
                {t.word} ×
              </button>
            ))}
            {got.read.lanes.map((l) => (
              <button key={l} type="button" className={PLATE} onClick={() => takeOff({ lane: l })} data-fb-read-lane={l} {...explain(`Takes ${laneWord(l)} off; the list follows.`)}>
                {laneWord(l)} ×
              </button>
            ))}
            {got.read.champions.map((c) => (
              <button key={c} type="button" className={PLATE} onClick={() => takeOff({ champion: c })} data-fb-read-champion={c} {...explain(`Takes ${championName(data, c)} off; the list follows.`)}>
                {championName(data, c).toUpperCase()} ×
              </button>
            ))}
          </div>
          {got.read.unplaced.length > 0 ? (
            <p className="text-label text-ink-quiet" data-fb-unplaced>
              NOT PLACED: {got.read.unplaced.join(', ').toUpperCase()}
            </p>
          ) : null}
          {got.read.clashed.length > 0 ? (
            <p className="text-label text-ink-quiet" data-fb-clashed>
              LEFT OUT, AS IT CONTRADICTS A TAG BEFORE IT: {got.read.clashed.join(', ').toUpperCase()}
            </p>
          ) : null}
          {got.builds.length === 0 ? (
            <p className="text-label text-ink" data-fb-ask-empty>
              NO BUILD THIS PATCH FITS ALL OF THAT: TAKE SOMETHING OFF.
            </p>
          ) : (
            <ul className="grid gap-1 sm:grid-cols-2" data-fb-ask-list>
              {got.builds.map((b) => {
                const name = championName(data, b.championId);
                const fits = b.fits.map((f) => got.read.tags.find((t) => t.id === f)?.word ?? f);
                return (
                  <li key={`${b.championId}:${b.lane}`}>
                    <button type="button" className={`${PLATE} flex w-full flex-wrap items-center gap-2 text-left`} onClick={() => onOpen(b.championId, b.lane)} data-fb-ask-row={`${b.championId}:${b.lane}`} {...explain(`Shows ${name}'s ${b.lane.toLowerCase()} build on the card below.`)}>
                      <LeagueIcon src={data.champions.get(b.championId)?.icon} name={name} size="sm" decorative />
                      <span className="min-w-0 flex-1">
                        {name.toUpperCase()} · {b.lane}
                        {fits.length > 0 ? <span className="block text-ink-quiet">FITS {fits.join(' · ')}</span> : null}
                      </span>
                      <span className="tabular-nums" title={`${full(b.games)} games at Emerald and up`}>
                        {percent(b.wins, b.games)} WIN · {compact(b.games)} GAMES
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="text-label text-ink-quiet" data-fb-answered-by>
            ANSWERED BY: {ANSWERED_BY[got.by]}.{got.total > got.builds.length ? ` THE ${got.builds.length} BEST OF ${got.total}.` : ''} GAMES AND WIN RATES AT EMERALD AND UP THIS PATCH.
          </p>
        </section>
      ) : null}
    </div>
  );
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
  const [tagged, setTagged] = useState<Tagged | null>(null);
  const tagTicket = useRef(0);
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
  const showTag = (tag: BuildTag) => {
    const mine = (tagTicket.current += 1);
    setTagged({ kind: 'reading', tag });
    lookUpTag(tag.id).then(
      (found) => {
        if (mine === tagTicket.current) setTagged(found.kind === 'tag' ? { kind: 'list', tag, answer: found } : { kind: 'none', tag });
      },
      (error: unknown) => {
        if (mine === tagTicket.current) setTagged({ kind: 'failed', tag, why: error instanceof Error ? error.message : "The list didn't load." });
      },
    );
  };
  const openTagged = (who: number, where: Lane) => {
    setChampion(who);
    setLane(where);
    setQuery('');
    remember({ champion: who, lane: where });
    ask(who, where, rank);
    document.getElementById(id('title'))?.scrollIntoView({ block: 'start' });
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
        <p className="text-label text-ink">Every champion&apos;s most played build this patch. Ask in plain words, or pick a champion, a lane and a rank.</p>
        <AskBox data={data} place={place} onOpen={openTagged} />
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
        {answer?.kind === 'found' ? <LeagueBuildCard key={askedKey} answer={answer} data={data} base={base} onUse={use} onTag={showTag} /> : null}
        {tagged ? <TagList state={tagged} data={data} place={place} onOpen={openTagged} onClose={() => setTagged(null)} /> : null}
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
