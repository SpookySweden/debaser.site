'use client';

/**
 * LEAGUEBOT (SPEC-leaguebot.md, Luke 2026-11-17): enter a Riot ID and server, and read that player's League of Legends
 * stats, live game and reviews, with advice. Open to everyone (2A). Your own Riot ID can be kept on your account, private
 * (3B), or in this browser when signed out. Everything else is read live from OP.GG and U.GG and stored nowhere.
 *
 * The address carries the player looked at (`/leaguebot?id=Name%23TAG&server=EUW`), so a look-up can be linked.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { fillHistory, lookUpPlayer, LookupError, wantsBrowserFill, wantsBrowserHistory } from '../lib/leaguebot/client';
import { DEFAULT_REGION, REGIONS, regionById, type RegionId } from '../lib/leaguebot/regions';
import { formatRiotId, parseRiotId, sameRiotId, type RiotId } from '../lib/leaguebot/riot-id';
import { riotIdInBrowser, riotIdStore, type SavedRiotId } from '../lib/leaguebot/riot-id-store';
import { addRecent, cleanRecent, serverFixes, tagFix, type Fix, type Recent } from '../lib/leaguebot/find-help';
import { loadStaticData, profileIconUrl, rankEmblemUrl, type StaticData } from '../lib/leaguebot/static-data';
import { FAULT } from '../lib/leaguebot/look';
import { rankText, type PlayerAnswer } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_MAIN, PLATE_PRESSED, TITLE_BAR } from '../lib/ui/controls';
import { useAuth } from './AuthProvider';
import LeagueBuild from './LeagueBuild';
import { goToChunk, SMALL_PRINT } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import LeagueImprove from './LeagueImprove';
import LeagueLive from './LeagueLive';
import LeagueReview from './LeagueReview';
import LeagueStats from './LeagueStats';
import LeagueTime from './LeagueTime';
import LeagueFindBuild from './LeagueFindBuild';
import LeagueTimeAlone from './LeagueTimeAlone';
import { explain, explainFrom, type Explanation } from '../lib/ui/explain';

type Tab = 'stats' | 'live' | 'review' | 'time' | 'build' | 'improve';
const TABS: { tab: Tab; label: string }[] = [
  { tab: 'stats', label: 'STATS' },
  { tab: 'live', label: 'LIVE' },
  { tab: 'review', label: 'REVIEW' },
  { tab: 'time', label: 'TIME' },
  { tab: 'build', label: 'BUILD' },
  { tab: 'improve', label: 'IMPROVE' },
];

/** What each tab's key says it does (EXPLAIN). */
const TAB_WORDS: Record<Tab, Explanation> = {
  stats: { what: "Shows this player's ranked numbers.", why: 'Champions, lanes, LP over time and what to work on. Left and right arrows move between the tabs.' },
  live: { what: 'Shows the game this player is in right now.', why: 'All ten players, the lane matchup and a match clock, once the game has loaded.' },
  review: { what: "Lists this player's recent games to go through.", why: 'Any one of them, minute by minute against the lane opponent.' },
  time: { what: "Shows this player's average at any minute on one champion.", why: 'Level, gold, CS, items, stats and skills from their last 10 games on it; move the scale and everything follows.' },
  build: { what: 'Plans a build: a champion, a level and up to six items.', why: 'Its stats and gold as you go, the minute each item would be done, two builds side by side, and what an item is worth. Kept in this browser.' },
  improve: { what: 'Shows one thing to try next game, and your goals.', why: 'Up to three goals ticked off game by game, today and your own records, and the habits read from the games you opened in REVIEW. Kept in this browser; never a score.' },
};

type Looked = { id: RiotId; region: RegionId; answer: PlayerAnswer };

/**
 * Where you were (step 2: "never asked twice"), in this browser only: the last server and tab, and the last few players
 * looked up. Your own Riot ID stays in riot-id-store (on your account when signed in).
 */
const MEMORY = 'debaser.leaguebot.v1';
type Memory = { region?: RegionId; tab?: Tab; recent?: Recent[] };

function recall(): Memory {
  try {
    const raw = JSON.parse(window.localStorage.getItem(MEMORY) ?? '{}') as Record<string, unknown>;
    const region = regionById(raw.region)?.id;
    const tab = TABS.find((t) => t.tab === raw.tab)?.tab;
    return { region, tab, recent: cleanRecent(raw.recent) };
  } catch {
    return {};
  }
}

function remember(next: Memory) {
  try {
    window.localStorage.setItem(MEMORY, JSON.stringify({ ...recall(), ...next }));
  } catch {
    // a full or blocked storage: nothing is remembered, everything still works
  }
}

/** What a first visit is told LEAGUEBOT does, one line a tab. */
const WHAT_IT_DOES: { tab: string; line: string }[] = [
  { tab: 'STATS', line: 'Your last 100 ranked games: champions, lanes, LP over time, and what to work on.' },
  { tab: 'LIVE', line: 'Once your game loads: all ten players, your lane matchup, and a match clock.' },
  { tab: 'REVIEW', line: 'Any recent game, minute by minute against your lane opponent.' },
  { tab: 'TIME', line: 'Pick a champion and a minute: your usual level, gold, items and stats by then.' },
  { tab: 'BUILD', line: 'Plan a build of up to six items: its stats, its gold, and when each item would be done.' },
  { tab: 'IMPROVE', line: 'One thing to try next game, up to three goals of your own, today and your records, and your habits.' },
];

function readAddress(): { id: RiotId; region: RegionId } | null {
  const params = new URLSearchParams(window.location.search);
  const id = parseRiotId(params.get('id'));
  if (id === null) return null;
  return { id, region: regionById(params.get('server'))?.id ?? DEFAULT_REGION };
}

function writeAddress(id: RiotId, region: RegionId) {
  const url = new URL(window.location.href);
  url.searchParams.set('id', formatRiotId(id));
  url.searchParams.set('server', region);
  window.history.replaceState(window.history.state, '', url.toString());
}

export default function LeagueBot() {
  const { status } = useAuth();
  // A guest (an anonymous account) keeps theirs in the browser, like a visitor.
  const signedIn = status === 'signed-in';
  const [text, setText] = useState('');
  const [region, setRegion] = useState<RegionId>(DEFAULT_REGION);
  const [saved, setSaved] = useState<SavedRiotId | null>(null);
  const [looked, setLooked] = useState<Looked | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [data, setData] = useState<StaticData | null>(null);
  const [dataFailed, setDataFailed] = useState(false);
  const [tab, setTabNow] = useState<Tab>('stats');
  const [recent, setRecent] = useState<Recent[]>([]);
  /** What to offer when a Riot ID wasn't found or had no tag: built only from what was typed. */
  const [fixes, setFixes] = useState<Fix[]>([]);
  /** The look-up that failed for a reason other than "not found", for TRY AGAIN. */
  const [retry, setRetry] = useState<{ id: RiotId; region: RegionId } | null>(null);
  /** The browser's memory has been read (the champion-on-its-own panel waits for it, so nothing flashes). */
  const [ready, setReady] = useState(false);
  const setTab = (next: Tab) => {
    setTabNow(next);
    remember({ tab: next });
  };
  /** A number's owner on another tab: that tab, with the chunk open and the focus on its header. */
  const goTo = (next: Tab, chunk: string) => goToChunk(next, chunk, () => setTab(next));
  const chooseRegion = (next: RegionId) => {
    setRegion(next);
    remember({ region: next });
  };
  /** The browser is reading the rest of the 100 games from OP.GG. */
  const [filling, setFilling] = useState<'games' | 'lp' | null>(null);
  const asked = useRef(0);

  useEffect(() => {
    loadStaticData().then(setData, () => setDataFailed(true));
  }, []);

  const lookUp = useCallback(async (id: RiotId, where: RegionId, refresh = false) => {
    const ticket = (asked.current += 1);
    setBusy(true);
    setError(null);
    setNotice(null);
    setFixes([]);
    setRetry(null);
    setText(formatRiotId(id));
    setRegion(where);
    writeAddress(id, where);
    try {
      const answer = await lookUpPlayer(id, where, refresh);
      if (ticket !== asked.current) return;
      if (answer.notFound) {
        setLooked(null);
        const offers = serverFixes(id, where);
        setFixes(offers);
        setError(`Not found on ${where}: nobody called ${formatRiotId(id)} plays there.${offers.length > 0 ? ` Try ${offers.map((o) => o.region).join(' or ')}?` : ''} Or check the spelling and the tag after the #.`);
      } else {
        const kept = addRecent(recall().recent ?? [], { ...id, region: where });
        setRecent(kept);
        remember({ region: where, recent: kept });
        setLooked({ id, region: where, answer });
        // U.GG turned the server away (or nobody kept LP): show what came now, and fill in from OP.GG in this browser.
        if (wantsBrowserFill(answer)) {
          setFilling(wantsBrowserHistory(answer) ? 'games' : 'lp');
          void fillHistory(answer, id, where)
            .then((filled) => {
              if (ticket === asked.current) setLooked({ id, region: where, answer: filled });
            })
            .finally(() => {
              if (ticket === asked.current) setFilling(null);
            });
        } else setFilling(null);
      }
    } catch (failure) {
      if (ticket !== asked.current) return;
      setError(failure instanceof LookupError ? failure.message : 'Something went wrong. Try again in a minute.');
      setRetry({ id, region: where });
    } finally {
      if (ticket === asked.current) setBusy(false);
    }
  }, []);

  // On arrival: the player in the address, or else your saved Riot ID.
  useEffect(() => {
    if (status === 'loading') return;
    let gone = false;
    void riotIdStore(signedIn)
      .load()
      .then((mine) => {
        if (gone) return;
        setSaved(mine);
        // Where you were: the player in the address, else your own Riot ID, else the last one looked up here.
        const memory = recall();
        setRecent(memory.recent ?? []);
        if (memory.tab) setTabNow(memory.tab);
        const last = memory.recent?.[0];
        const start = readAddress() ?? (mine ? { id: { name: mine.name, tag: mine.tag }, region: mine.region } : last ? { id: { name: last.name, tag: last.tag }, region: last.region } : null);
        if (start && asked.current === 0) void lookUp(start.id, start.region);
        else if (memory.region) setRegion(memory.region);
        setReady(true);
      });
    return () => {
      gone = true;
    };
  }, [signedIn, status, lookUp]);

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const id = parseRiotId(text);
    if (id === null) {
      const offer = tagFix(text, region);
      setFixes(offer ? [offer] : []);
      setRetry(null);
      setError(
        offer
          ? `No tag: a Riot ID is Name#TAG, and the tag is under your name in the League client. Many players on ${region} have #${offer.id.tag}.`
          : 'Write the Riot ID as Name#TAG: the name, a #, then the tag (it is under your name in the League client).',
      );
      return;
    }
    void lookUp(id, region);
  };

  const isMine = looked !== null && saved !== null && saved.region === looked.region && sameRiotId(saved, looked.id);

  const saveMine = async () => {
    if (!looked) return;
    const next: SavedRiotId = { name: looked.id.name, tag: looked.id.tag, region: looked.region };
    const ok = await riotIdStore(signedIn).save(next);
    if (ok) {
      setSaved(next);
      setNotice(riotIdInBrowser(signedIn) ? 'Saved in this browser. LEAGUEBOT opens on it next time.' : 'Saved to your account, private. LEAGUEBOT opens on it next time.');
    } else setNotice("Couldn't save it. Try again in a minute.");
  };

  const forgetRecent = () => {
    setRecent([]);
    remember({ recent: [] });
  };

  const forgetMine = async () => {
    const ok = await riotIdStore(signedIn).forget();
    if (ok) {
      setSaved(null);
      setNotice('Forgotten.');
    } else setNotice("Couldn't forget it. Try again in a minute.");
  };

  const answer = looked?.answer ?? null;
  const profile = answer?.profile ?? null;
  const solo = profile?.ranks.find((r) => r.queue === 'SOLO') ?? null;
  const flex = profile?.ranks.find((r) => r.queue === 'FLEX' && r.tier !== null) ?? null;
  const games = solo && solo.wins !== null && solo.losses !== null ? solo.wins + solo.losses : null;

  return (
    // R1202-02 (Luke, 2026-12-02: "Yes, shorten it"): the shared top is kept whole but packed tighter, so every tab's
    // content starts higher: labels beside their boxes, smaller gaps, and the sources line inside the player's block.
    <div className="space-y-2" data-leaguebot>
      <section aria-labelledby="lb-find">
        {/* R1204-01: once a player is on screen the search row speaks for itself (RIOT ID, LOOK UP), so its title line
            is heard but not drawn, and the tab's own content starts a line higher. */}
        <h2 id="lb-find" className={looked ? 'sr-only' : TITLE_BAR}>
          FIND A PLAYER
        </h2>
        <form onSubmit={submit} className="flex flex-wrap items-center gap-2 px-2 py-1" data-leaguebot-find>
          <label htmlFor="lb-riot-id" className="flex min-w-0 flex-1 items-center gap-2 text-label text-ink sm:max-w-sm">
            RIOT ID
            <input
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Name#TAG"
              autoComplete="off"
              spellCheck={false}
              maxLength={24}
              className={`${FIELD_TIGHT} min-w-0 flex-1`}
              id="lb-riot-id"
              data-leaguebot-id
            />
          </label>
          <label htmlFor="lb-server" className="flex items-center gap-2 text-label text-ink">
            SERVER
            <select id="lb-server" value={region} onChange={(event) => chooseRegion(event.target.value as RegionId)} className={FIELD_TIGHT} data-leaguebot-server>
              {REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={PLATE_MAIN} disabled={busy} {...explain('Looks up the player written in RIOT ID on the server chosen beside it.', 'To see their rank, ranked games and the game they are in. Enter in the box does the same.')}>
            {busy ? 'LOOKING...' : 'LOOK UP · ENTER'}
          </button>
          {saved && !isMine ? (
            <button
              type="button"
              className={PLATE}
              onClick={() => {
                void lookUp({ name: saved.name, tag: saved.tag }, saved.region);
              }}
              {...explain('Writes your saved Riot ID back into the box and looks it up on its own server.', 'The quick way home after looking at somebody else.')}
            >
              [ MINE: {formatRiotId(saved)} ]
            </button>
          ) : null}
        </form>
        <div className="px-2 pb-1" role="status" aria-live="polite" data-leaguebot-status>
          {error ? <p className={FAULT}>! {error}</p> : notice ? <p className="text-label text-ink">{notice}</p> : busy ? <p className="text-label text-ink">READING OP.GG AND U.GG...</p> : null}
        </div>
        {error && (fixes.length > 0 || retry) ? (
          <div className="flex flex-wrap gap-2 px-2 pb-1" data-leaguebot-fixes>
            {fixes.map((fix) => (
              <button key={`${fix.region}:${formatRiotId(fix.id)}`} type="button" className={PLATE} onClick={() => void lookUp(fix.id, fix.region)} {...explain(`Looks up ${formatRiotId(fix.id)} on ${fix.region}.`)}>
                [ {fix.label} ]
              </button>
            ))}
            {retry ? (
              <button type="button" className={PLATE} onClick={() => void lookUp(retry.id, retry.region)} data-leaguebot-again {...explain(`Asks for ${formatRiotId(retry.id)} again.`)}>
                [ TRY AGAIN ]
              </button>
            ) : null}
          </div>
        ) : null}
        {recent.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2 px-2 pb-1 text-label text-ink" data-leaguebot-recent>
            <span>LOOKED UP HERE:</span>
            {recent.map((r) => {
              const showing = looked !== null && looked.region === r.region && sameRiotId(looked.id, r);
              return (
                <button key={`${r.region}:${formatRiotId(r)}`} type="button" className={showing ? `${PLATE_PRESSED} cursor-pointer` : PLATE} aria-pressed={showing} onClick={() => void lookUp({ name: r.name, tag: r.tag }, r.region)} {...explain(`Looks up ${formatRiotId(r)} on ${r.region} again.`, 'The last few players looked up in this browser.')}>
                  [ {formatRiotId(r)} · {r.region} ]
                </button>
              );
            })}
            <button type="button" className={PLATE} onClick={forgetRecent} data-leaguebot-forget-recent {...explain('Clears the list of players looked up in this browser.', 'Your own saved Riot ID is kept.')}>
              [ CLEAR LIST ]
            </button>
          </div>
        ) : null}
      </section>

      {looked === null && !busy ? (
        <section aria-labelledby="lb-what" data-leaguebot-intro>
          <h2 id="lb-what" className={TITLE_BAR}>
            WHAT YOU GET
          </h2>
          <dl className="px-2">
            {WHAT_IT_DOES.map((row) => (
              <div key={row.tab} className="rule-pixel flex gap-3 py-2 text-prose text-ink">
                <dt className="w-24 shrink-0">{row.tab}</dt>
                <dd>{row.line}</dd>
              </div>
            ))}
          </dl>
          <p className="px-2 pt-2 text-label text-ink">Your Riot ID is under your name in the League client: NAME#TAG. Nothing about other players is stored on the site; the last few you look up are listed in this browser only.</p>
        </section>
      ) : null}

      {looked === null && ready && data ? <LeagueFindBuild data={data} place="first" /> : null}
      {looked === null && ready && data ? <LeagueTimeAlone region={region} data={data} /> : null}

      {looked && answer ? (
        <>
          <section aria-labelledby="lb-player" className="flex flex-wrap items-center gap-3 px-2" data-leaguebot-player>
            {profile ? <LeagueIcon src={data && profile.iconId ? profileIconUrl(data.patch, profile.iconId) : null} name="Profile icon" size="lg" /> : null}
            <div className="min-w-0 flex-1">
              <h2 id="lb-player" className="text-title text-ink">
                {looked.id.name}
                <span className="text-ink"> #{looked.id.tag}</span>
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-label text-ink" data-leaguebot-sources>
                <span>
                  {looked.region}
                  {profile?.level ? ` · LEVEL ${profile.level}` : ''}
                </span>
                <button type="button" className={PLATE} onClick={() => void lookUp(looked.id, looked.region, true)} disabled={busy} {...explain('Asks for this player again instead of showing the answer kept from before.', 'After a game has just finished.', 'THE SITE ASKS AFRESH AT MOST ONCE A MINUTE FOR ONE PLAYER.')}>
                  [ REFRESH ]
                </button>
                {isMine ? (
                  <>
                    <span>· YOUR RIOT ID{riotIdInBrowser(signedIn) ? ', KEPT IN THIS BROWSER' : ', KEPT ON YOUR ACCOUNT'}</span>
                    <button type="button" className={PLATE} onClick={() => void forgetMine()} {...explain('Stops keeping this Riot ID as your own.', 'LEAGUEBOT no longer opens on it. THIS IS ME saves one again.')}>
                      [ FORGET ]
                    </button>
                  </>
                ) : (
                  <button type="button" className={PLATE} onClick={() => void saveMine()} {...explain('Keeps the player on screen as your own Riot ID.', 'LEAGUEBOT then opens on it next time. Signed in it is kept privately on your account, otherwise in this browser.')}>
                    [ THIS IS ME ]
                  </button>
                )}
              </div>
              <p className={SMALL_PRINT}>
                {answer.profileSource ? `RANK FROM ${answer.profileSource}` : 'NO RANK'} · {answer.matchesSource ? `GAMES FROM ${answer.matchesSource}` : 'NO GAMES'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {solo?.tier ? <LeagueIcon src={rankEmblemUrl(solo.tier)} name={solo.tier} size="lg" /> : null}
              <div>
                <p className="text-heading text-ink">{solo ? rankText(solo.tier, solo.division, solo.lp) : profile ? 'UNRANKED' : 'RANK UNKNOWN'}</p>
                <p className="text-label tabular-nums text-ink">
                  RANKED SOLO
                  {solo && games ? ` · ${solo.wins}W ${solo.losses}L · ${Math.round(((solo.wins ?? 0) / games) * 100)}%` : ''}
                  {solo?.hotStreak ? ' · ON A WIN STREAK' : ''}
                </p>
                {flex ? <p className="text-label text-ink">FLEX: {rankText(flex.tier, flex.division, flex.lp)}</p> : null}
              </div>
            </div>
          </section>

          {filling ? (
            <p className="px-2 text-label text-ink" role="status" data-leaguebot-filling>
              {filling === 'games'
                ? 'READING YOUR LAST 100 GAMES FROM OP.GG... (U.GG ISN\'T ANSWERING LEAGUEBOT\'S SERVER, SO YOUR BROWSER ASKS OP.GG)'
                : 'READING LP HISTORY FROM OP.GG...'}
            </p>
          ) : null}
          {(answer.notes.length > 0 && filling !== 'games') || dataFailed ? (
            <ul className="space-y-1 px-2" data-leaguebot-notes>
              {(filling === 'games' ? [] : answer.notes).map((note) => (
                <li key={note} className={FAULT}>
                  ! {note}
                </li>
              ))}
              {dataFailed ? <li className={FAULT}>! Riot&apos;s champion names didn&apos;t load: champions show as numbers.</li> : null}
              {filling !== 'games' && answer.notes.length > 0 ? (
                <li>
                  <button type="button" className={PLATE} onClick={() => void lookUp(looked.id, looked.region, true)} disabled={busy} data-leaguebot-notes-again {...explain('Asks the sources again for this player.', 'What is shown now stays until the new answer comes.', 'THE SITE ASKS AFRESH AT MOST ONCE A MINUTE FOR ONE PLAYER.')}>
                    [ TRY AGAIN ]
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}

          <div
            role="tablist"
            aria-label="Player views"
            className="flex flex-wrap gap-2 px-2"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
              const at = TABS.findIndex((t) => t.tab === tab);
              const next = TABS[(at + (event.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length].tab;
              setTab(next);
              document.getElementById(`lb-tab-${next}`)?.focus();
            }}
          >
            {TABS.map((each) => (
              <button
                key={each.tab}
                type="button"
                role="tab"
                id={`lb-tab-${each.tab}`}
                aria-selected={tab === each.tab}
                aria-controls={`lb-panel-${each.tab}`}
                tabIndex={tab === each.tab ? 0 : -1}
                onClick={() => setTab(each.tab)}
                className={tab === each.tab ? `${PLATE_PRESSED} cursor-pointer` : PLATE}
                {...explainFrom(TAB_WORDS[each.tab])}
              >
                [ {each.label} ]
              </button>
            ))}
          </div>

          <div role="tabpanel" id={`lb-panel-${tab}`} aria-labelledby={`lb-tab-${tab}`} tabIndex={0} className="focus-visible:outline-2 focus-visible:outline-focus-ring">
            <p className={`px-2 ${SMALL_PRINT}`} data-leaguebot-whats-here>
              WHAT&apos;S HERE: {TAB_WORDS[tab].what.toUpperCase()}
            </p>
            {tab === 'stats' ? (
              answer.matches ? (
                <LeagueStats key={`${looked.region}:${formatRiotId(looked.id)}`} who={`${looked.region}:${formatRiotId(looked.id)}`} id={looked.id} region={looked.region} profile={profile} matches={answer.matches} matchesSource={answer.matchesSource} data={data} />
              ) : (
                <p className="p-2 text-label text-ink">THE MATCH HISTORY DIDN&apos;T LOAD. TRY [ REFRESH ] IN A MINUTE.</p>
              )
            ) : null}
            {tab === 'review' ? (
              answer.matches ? (
                <LeagueReview key={`${looked.region}:${formatRiotId(looked.id)}`} who={`${looked.region}:${formatRiotId(looked.id)}`} onGo={goTo} id={looked.id} region={looked.region} matches={answer.matches} matchesSource={answer.matchesSource} data={data} />
              ) : (
                <p className="p-2 text-label text-ink">THE MATCH HISTORY DIDN&apos;T LOAD. TRY [ REFRESH ] IN A MINUTE.</p>
              )
            ) : null}
            {tab === 'live' ? <LeagueLive key={`${looked.region}:${formatRiotId(looked.id)}`} who={`${looked.region}:${formatRiotId(looked.id)}`} onGo={goTo} id={looked.id} region={looked.region} data={data} matches={answer.matches} /> : null}
            {tab === 'time' ? <LeagueTime key={`${looked.region}:${formatRiotId(looked.id)}`} id={looked.id} region={looked.region} matches={answer.matches} data={data} /> : null}
            {tab === 'build' ? <LeagueBuild key={`${looked.region}:${formatRiotId(looked.id)}`} who={`${looked.region}:${formatRiotId(looked.id)}`} id={looked.id} region={looked.region} matches={answer.matches} data={data} /> : null}
            {tab === 'improve' ? (
              answer.matches ? (
                <LeagueImprove key={`${looked.region}:${formatRiotId(looked.id)}`} who={`${looked.region}:${formatRiotId(looked.id)}`} id={looked.id} region={looked.region} profile={profile} matches={answer.matches} data={data} />
              ) : (
                <p className="p-2 text-label text-ink">THE MATCH HISTORY DIDN&apos;T LOAD. TRY [ REFRESH ] IN A MINUTE.</p>
              )
            ) : null}
          </div>
        </>
      ) : null}

      <footer className="px-2 pt-2 text-label text-ink" data-leaguebot-notice>
        LEAGUEBOT isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or
        managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc. Player data from
        OP.GG and U.GG. The matchup per cent on LIVE is reckoned from U.GG&apos;s counts, with weights set on AramHex&apos;s open counts (CC BY-NC) and DeepARAM&apos;s
        (MIT).
      </footer>
    </div>
  );
}
