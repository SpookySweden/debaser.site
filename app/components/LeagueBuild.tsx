'use client';

/**
 * LEAGUEBOT's BUILD tab (SPEC-leaguebot-20.md, push 2: features 5 to 8). One sentence first, then four sections behind
 * their folds:
 *   BUILD PLANNER       a champion, a level, a game minute and up to six items; the stat panel and the gold follow
 *                       every change; start from your own usual build (what you held at that minute, R1202-01) or
 *                       what top players build; save by name, copy as text. Once your games are read, LEVEL and GAME
 *                       MINUTE each set the other (Luke: "Each sets the other", `usual-minute.ts`)
 *   SPIKES BY MINUTE    the minute each item would be finished on your usual gold on that champion
 *   SIDE BY SIDE        this build against a saved one, or two saved ones, stat by stat in signs and words
 *   WHAT AN ITEM IS WORTH   an item's stats priced in gold from Riot's basic items, against its price
 * Everything is worked out in the browser from Riot's own numbers for the patch (`build.ts`); builds are remembered in
 * this browser only (`build-store.ts`). Two keys ask the sources, each on a press and inside limits that already exist:
 * what top players build (TIME's own ask) and your usual gold (TIME's own ten games).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildGold,
  buildHeadline,
  buildPanel,
  buildRunes,
  buildText,
  BUILD_NAME_MAX,
  cleanBuild,
  compareHeadline,
  comparePanels,
  findItems,
  finishMinutes,
  itemWorth,
  knownBuild,
  LEVEL_MAX,
  refusal,
  spikesHeadline,
  statRates,
  STAT_KEYS,
  STAT_NAMES,
  usualCurve,
  worthHeadline,
  type Build,
  type GoldCurve,
} from '../lib/leaguebot/build';
import { BUILD_DRAFT_KEY, BUILD_START_LEVEL, BUILDS_KEPT, deleteBuild, saveBuild, savedBuilds } from '../lib/leaguebot/build-store';
import { PANEL_NOTE, PANEL_NOTE_RUNES, type ItemStatKey } from '../lib/leaguebot/champion-stats';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { RUNE_NUMBERS_PATCH, SHARD_NUMBERS_PATCH } from '../lib/leaguebot/runes/rune-numbers';
import type { RunePage } from '../lib/leaguebot/runes/rune-page';
import { runePagesKey, savedPages } from '../lib/leaguebot/runes/rune-store';
import { stepAfter, type PanelAddKey } from '../lib/leaguebot/runes/rune-stats';
import { lookUpTimeGames, lookUpTopPlayers } from '../lib/leaguebot/client';
import { summarisePlayerChamp } from '../lib/leaguebot/player-champ';
import type { RegionId } from '../lib/leaguebot/regions';
import { browserStorage } from '../lib/leaguebot/review-store';
import type { RiotId } from '../lib/leaguebot/riot-id';
import { championName, itemBook, type StaticData } from '../lib/leaguebot/static-data';
import { BAG, finishTimes, type TimeGame } from '../lib/leaguebot/timescale';
import { MINUTE_MAX, moveLevel, moveMinute, START_MINUTE, unlinkedLine, usualAtMinute, usualSentence, USUAL_MIN_GAMES } from '../lib/leaguebot/usual-minute';
import type { Lane, MatchSummary } from '../lib/leaguebot/types';
import { FIELD_TIGHT, PLATE, PLATE_PRESSED } from '../lib/ui/controls';
import { explain, NOTE } from '../lib/ui/explain';
import { AllKey, AREAS, Area, Chunk, useChunks } from './LeagueChunks';
import LeagueIcon from './LeagueIcon';
import LeagueItemSets from './LeagueItemSets';
import LeagueRunePages from './LeagueRunePages';
import StatLabel from './LeagueStat';

const DRAFT_KEY = BUILD_DRAFT_KEY;
/** How many found items are listed before MORE. */
const SHOWN = 8;
const START_LEVEL = BUILD_START_LEVEL;
/** Which rune amounts land in which panel row (R1201-38), so a row the runes changed is marked with *. */
const RUNE_KEYS: Record<string, PanelAddKey[]> = { ad: ['ad'], ap: ['ap'], hp: ['hp', 'hpPct'], armor: ['armor', 'armorPct'], mr: ['mr', 'mrPct'], as: ['asPct'], ms: ['msFlat', 'msPct'], haste: ['haste'], mana: ['mana'] };

const thousands = (value: number) => Math.round(value).toLocaleString('en-GB');

function laneOf(matches: MatchSummary[] | null, championId: number): Lane {
  const counts = new Map<Lane, number>();
  for (const m of matches ?? []) if (m.championId === championId && m.lane) counts.set(m.lane, (counts.get(m.lane) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'MID';
}

/** The champions this player has played most, most first. */
function mostPlayed(matches: MatchSummary[] | null, most = 6): number[] {
  const counts = new Map<number, number>();
  for (const m of matches ?? []) counts.set(m.championId, (counts.get(m.championId) ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1] || a[0] - b[0])
    .slice(0, most)
    .map(([id]) => id);
}

function draft(): Build | null {
  try {
    const raw = browserStorage()?.getItem(DRAFT_KEY) ?? null;
    return raw === null ? null : cleanBuild(JSON.parse(raw));
  } catch {
    return null;
  }
}

export default function LeagueBuild({ who, id, region, matches, data }: { who: string; id: RiotId; region: RegionId; matches: MatchSummary[] | null; data: StaticData | null }) {
  const played = useMemo(() => mostPlayed(matches), [matches]);
  const [build, setBuild] = useState<Build>(() => draft() ?? { name: '', championId: played[0] ?? 0, level: START_LEVEL, items: [] });
  const [champTyped, setChampTyped] = useState('');
  const [typed, setTyped] = useState('');
  const [stat, setStat] = useState<ItemStatKey | ''>('');
  const [shown, setShown] = useState(SHOWN);
  const [said, setSaid] = useState('');
  const [saved, setSaved] = useState<Build[]>(() => savedBuilds(browserStorage()));
  const [asking, setAsking] = useState<'' | 'top' | 'curve' | 'usual'>('');
  const [curve, setCurve] = useState<{ championId: number; whose: string; curve: GoldCurve } | null>(null);
  // R1202-01: the player's games on a champion minute by minute (TIME's own ten, read on a press), which tie GAME
  // MINUTE and LEVEL together; and the line under GAME MINUTE saying what the last move of either did.
  const [timeGames, setTimeGames] = useState<{ championId: number; games: TimeGame[] } | null>(null);
  const [linkSaid, setLinkSaid] = useState<{ championId: number; text: string } | null>(null);
  // YOUR USUAL's sentence, shown beside the result under START FROM; only while the champion and minute it was for stand.
  const [usualSaid, setUsualSaid] = useState<{ championId: number; minute: number; text: string } | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [sideA, setSideA] = useState('');
  const [sideB, setSideB] = useState<string | null>(null);
  const [worthId, setWorthId] = useState<number | null>(null);
  // R1201-38: the rune pages kept in this browser (RUNE PAGES below tells this list when it changes).
  const [runePages, setRunePages] = useState<RunePage[]>(() => savedPages(browserStorage(), runePagesKey(LEAGUEBOT_DATA_SOURCE)));
  const chunks = useChunks('build', who, [{ id: 'plan' }, { id: 'spikes' }, { id: 'versus', mark: String(saved.length) }, { id: 'worth' }, { id: 'runes' }, { id: 'sets' }], ['plan']);
  const book = useMemo(() => (data ? itemBook(data) : null), [data]);
  const rates = useMemo(() => (data ? statRates(data) : null), [data]);
  // A press that changes which keys a row has (an item moved or taken out, a saved build deleted) says here where the
  // keyboard goes next, so it is never left on a key that has gone.
  const focusNext = useRef<string[] | null>(null);
  // The build as it is now, for an answer that comes back after a wait: it is laid on this, not on the build as it
  // was when the key was pressed.
  const latest = useRef(build);
  useEffect(() => {
    latest.current = build;
  });
  useEffect(() => {
    const wanted = focusNext.current;
    if (wanted === null) return;
    focusNext.current = null;
    for (const selector of wanted) {
      const key = document.querySelector<HTMLElement>(selector);
      if (key && !key.matches(':disabled')) return key.focus();
    }
  });

  if (!data || !book || !rates) {
    return (
      <p className="px-2 py-2 text-prose text-ink" role="status" data-build-waiting>
        Riot&apos;s item list has not loaded yet, so there is nothing to build with. It is asked for again when you look a player up.
      </p>
    );
  }

  // A champion is always picked: the draft's, the most played, or the first by name.
  const firstByName = [...data.champions].sort((a, b) => a[1].name.localeCompare(b[1].name, 'en'))[0]?.[0] ?? 0;
  // And only items this patch still has: one Riot has removed drops out of a build kept from an older patch.
  const settle = (b: Build): Build => knownBuild(data.champions.has(b.championId) ? b : { ...b, championId: played.find((c) => data.champions.has(c)) ?? firstByName }, data);
  const now = settle(build);
  const kept = saved.map((b) => knownBuild(b, data));
  const champText = championName(data, now.championId);
  const change = (next: Build, say = '') => {
    setBuild(next);
    setSaid(say);
    setText(null);
    try {
      browserStorage()?.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // a full or blocked storage: the build is still on screen, only not remembered
    }
  };
  const itemName = (item: number) => data.items.get(item)?.name ?? `Item ${item}`;
  /** As many of these items as the build's rules take, in order. */
  const fitting = (items: number[], base: Build = now): number[] => {
    let next: Build = { ...base, items: [] };
    for (const item of items) if (refusal(next, item, data) === null) next = { ...next, items: [...next.items, item] };
    return next.items;
  };
  const add = (item: number) => {
    const why = refusal(now, item, data);
    if (why) setSaid(why);
    else change({ ...now, items: [...now.items, item] }, `${itemName(item)} added: ${now.items.length + 1} of ${BAG}.`);
  };
  const takeOut = (at: number) => {
    // The keyboard goes to the item now in that place, or the one before it, or back to the finder.
    focusNext.current = [`[data-build-take-out="${at}"]`, `[data-build-take-out="${at - 1}"]`, '[data-build-find]'];
    change({ ...now, items: now.items.filter((_, i) => i !== at) }, `${itemName(now.items[at])} taken out.`);
  };
  const move = (at: number, by: -1 | 1) => {
    const to = at + by;
    if (to < 0 || to >= now.items.length) return;
    const items = [...now.items];
    [items[at], items[to]] = [items[to], items[at]];
    // The keyboard follows the item: the same key in its new place, or the other one when it can go no further.
    focusNext.current = [`[data-build-move="${to}:${by}"]`, `[data-build-move="${to}:${-by}"]`];
    change({ ...now, items }, `${itemName(now.items[at])} is now item ${to + 1}.`);
  };

  const champions = champTyped.trim()
    ? [...data.champions]
        .filter(([, c]) => c.name.toLowerCase().includes(champTyped.trim().toLowerCase()))
        .sort((a, b) => a[1].name.localeCompare(b[1].name, 'en'))
        .slice(0, 6)
        .map(([c]) => c)
    : played.filter((c) => data.champions.has(c));
  const mine = summarisePlayerChamp(matches ?? [], now.championId, (item) => book.get(item));
  const minute = now.minute ?? START_MINUTE;
  const games = timeGames && timeGames.championId === now.championId ? timeGames.games : null;
  const linkLine = linkSaid && linkSaid.championId === now.championId ? linkSaid.text : unlinkedLine(games, champText);
  // Luke, "Each sets the other": the control moved keeps its value; the other is set once from it (usual-minute.ts).
  const setLevel = (level: number) => {
    const moved = moveLevel(now, level, games, champText);
    change(moved.build);
    setLinkSaid({ championId: now.championId, text: moved.line });
  };
  const setMinute = (to: number) => {
    const moved = moveMinute(now, to, games, champText);
    change(moved.build);
    setLinkSaid({ championId: now.championId, text: moved.line });
  };
  /** The games read for a champion are kept, and from then on GAME MINUTE and LEVEL follow each other. */
  const keepGames = (championId: number, read: TimeGame[]) => {
    setTimeGames({ championId, games: read });
    const name = championName(data, championId);
    setLinkSaid({ championId, text: read.length >= USUAL_MIN_GAMES ? `GAME MINUTE and LEVEL now follow each other, from your ${read.length} games on ${name}.` : unlinkedLine(read, name) });
  };
  /** The old YOUR USUAL: what was finished most in the history already read, at any minute. */
  const mostFinished = (base: Build): number[] => (mine ? fitting([...mine.items.slice(0, 1), ...mine.boots.slice(0, 1), ...mine.items.slice(1)].map((share) => share.id), base) : []);
  // R1202-01 (Luke: "make "your usual" account for the level/ time / gold"): what you held at GAME MINUTE in most of
  // your games, in the order bought, within your usual gold by then; LEVEL is set once to your usual level then.
  const startFromMine = async () => {
    if (!mine) return;
    const asked = { championId: now.championId, minute };
    setAsking('usual');
    setUsualSaid({ ...asked, text: `Reading your games on ${champText} minute by minute...` });
    try {
      const sample = await lookUpTimeGames(id, region, now.championId, matches);
      const current = settle(latest.current);
      if (current.championId !== now.championId) {
        setAsking('');
        setUsualSaid(null);
        return;
      }
      keepGames(current.championId, sample.games);
      const at = current.minute ?? START_MINUTE;
      const usual = usualAtMinute(sample.games, at, book);
      if (usual.kind === 'few') {
        change({ ...current, items: mostFinished(current) });
      } else {
        const next = { ...current, level: usual.level ?? current.level };
        change({ ...next, items: fitting(usual.items, next) });
      }
      setUsualSaid({ championId: current.championId, minute: at, text: usualSentence(usual, champText) });
    } catch {
      const current = settle(latest.current);
      // Champion changed while the read failed: nothing of the old champion lands on the new one's build.
      if (current.championId !== now.championId) {
        setAsking('');
        setUsualSaid(null);
        return;
      }
      change({ ...current, items: mostFinished(current) });
      setUsualSaid({ championId: current.championId, minute: current.minute ?? START_MINUTE, text: `Your games on ${champText} could not be read minute by minute just now, so this is what you finish most, at any minute.` });
    }
    setAsking('');
  };
  const usualLine = usualSaid && usualSaid.championId === now.championId && usualSaid.minute === minute ? usualSaid.text : '';
  const startFromTop = async () => {
    setAsking('top');
    setSaid(`Reading what top ${champText} players build...`);
    try {
      const answer = await lookUpTopPlayers(id, region, now.championId, laneOf(matches, now.championId), data.patch);
      // The answer took a moment. It goes onto the build as it is NOW (a level or name changed meanwhile stays), and
      // not at all when the champion was changed while it was on its way.
      const current = settle(latest.current);
      if (current.championId !== now.championId) {
        setAsking('');
        return;
      }
      if (answer.kind === 'top') {
        const times = finishTimes(answer.games, book);
        const most = [...times].sort((a, b) => b.games - a.games || a.medianSec - b.medianSec).slice(0, BAG + 2);
        const items = fitting(most.sort((a, b) => a.medianSec - b.medianSec).map((t) => t.id), current);
        change({ ...current, items }, `Started from what this server's top ${champText} players finished most in ${answer.games.length} recent games, in the order they finished them.`);
      } else if (answer.build) {
        const items = fitting([...answer.build.core.slice(0, 1), ...(answer.build.boots ? [answer.build.boots] : []), ...answer.build.core.slice(1)], current);
        change({ ...current, items }, `Started from the usual build on ${champText}. ${answer.why}`);
      } else {
        setSaid(`No build to start from on ${champText}. ${answer.why}`);
      }
    } catch {
      setSaid(`What top ${champText} players build could not be read just now. The build is as it was.`);
    }
    setAsking('');
  };
  const readCurve = async () => {
    setAsking('curve');
    try {
      const sample = await lookUpTimeGames(id, region, now.championId, matches);
      if (sample.games.length > 0) keepGames(now.championId, sample.games);
      if (sample.games.length === 0) setSaid(`No games on ${champText} could be read minute by minute, so there is no gold to lay the build against.`);
      else setCurve({ championId: now.championId, whose: `your usual gold on ${champText} (${sample.games.length} ${sample.games.length === 1 ? 'game' : 'games'})`, curve: usualCurve(sample.games) });
    } catch {
      setSaid(`Your games on ${champText} could not be read just now.`);
    }
    setAsking('');
  };

  const found = findItems(data, typed, stat === '' ? null : stat);
  // RUNES IN THE STATS (R1201-38): the page counted, as one more marked layer on the panel; OFF or no page gives the
  // panel from level and items alone.
  const counted = buildRunes(now, data, runePages);
  const panel = buildPanel(now, data, counted?.layer.adds ?? {});
  const pickPage = (pageId: string) => change({ ...now, runePage: pageId, runesOn: true });
  const setStep = (runeId: number, max: number, press: 'less' | 'more' | 'none' | 'full') => {
    const step = stepAfter(now.runeSteps?.[runeId] ?? 0, max, press);
    const steps = { ...(now.runeSteps ?? {}) };
    if (step === 0) delete steps[runeId];
    else steps[runeId] = step;
    change({ ...now, runeSteps: steps });
  };
  const gold = buildGold(now.items, data);
  const myCurve = curve && curve.championId === now.championId ? curve : null;
  const finishes = myCurve ? finishMinutes(now.items, myCurve.curve, data) : [];

  const save = () => {
    const result = saveBuild(browserStorage(), now);
    if (!result.ok) return setSaid(result.why);
    setSaved(result.builds);
    setSaid(result.replaced ? `Saved over the build called ${now.name.trim()}.` : `Saved as ${now.name.trim()}: ${result.builds.length} of ${BUILDS_KEPT} kept in this browser.`);
  };
  const copy = () => {
    const words = buildText(now, data);
    setText(words);
    void navigator.clipboard?.writeText(words).then(
      () => setSaid('Copied. The same text is below.'),
      () => setSaid('This browser would not copy by itself: the text is below, select it and copy.'),
    );
  };
  const remove = (name: string) => {
    const left = deleteBuild(browserStorage(), name);
    setDeleting(null);
    if (!left) return setSaid('This browser would not let the build be deleted.');
    focusNext.current = ['[data-build-name]'];
    setSaved(left);
    setSaid(`${name} deleted.`);
  };

  // SIDE BY SIDE: '' is the build on screen; anything else is a saved build's name.
  const sides = [{ name: '', label: 'THIS BUILD', build: now }, ...kept.map((b) => ({ name: b.name, label: b.name.toUpperCase(), build: b }))];
  const left = sides.find((s) => s.name === sideA) ?? sides[0];
  const right = sides.find((s) => s.name === (sideB ?? saved[0]?.name)) ?? null;
  const leftPanel = buildPanel(left.build, data);
  const rightPanel = right ? buildPanel(right.build, data) : null;
  const diffs = leftPanel && rightPanel ? comparePanels(leftPanel, rightPanel) : [];
  const sideWords = (s: (typeof sides)[number]) => `${s.label} (${championName(data, s.build.championId)}, level ${s.build.level})`;

  const worthItem = worthId !== null ? (data.items.get(worthId) ?? null) : now.items.length > 0 ? (data.items.get(now.items[0]) ?? null) : null;
  const worth = worthItem ? itemWorth(worthItem, rates) : null;
  const seeWorth = (item: number) => {
    setWorthId(item);
    chunks.go('worth');
  };

  return (
    <div className={`${AREAS} py-2`} data-leaguebot-build>
      <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2 px-2">
        <p className="min-w-0 flex-1 text-heading text-ink" data-headline="build">
          {buildHeadline(now, data)}
        </p>
        <AllKey tab="build" chunks={chunks} />
      </div>
      {/* What the last press did. Its box is always two lines tall (the second paragraph, unseen, holds them), so a
          sentence arriving moves nothing below it. */}
      <div className="grid px-2 text-label text-ink">
        <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-build-said>
          {said}
        </p>
        <p className="invisible col-start-1 row-start-1" aria-hidden="true">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>
      </div>

      <Area tab="build" id="plan" title="PLAN">
      <Chunk tab="build" id="plan" title="BUILD PLANNER" count={now.items.length} note={`a champion, a level and up to ${BAG} items`} chunks={chunks}>
        <div className="space-y-3 px-2 py-2">
          <section aria-labelledby="lb-build-champ" className="space-y-1" data-build-champions>
            <h4 id="lb-build-champ" className="text-label text-ink">
              CHAMPION: {champText.toUpperCase()}
            </h4>
            {/* The field comes first, so the keys changing as you type never move it. */}
            <div className="flex flex-wrap items-center gap-1">
              <label className="flex items-center gap-1 text-label text-ink">
                ANY CHAMPION:
                <input type="search" value={champTyped} onChange={(event) => setChampTyped(event.target.value)} className={FIELD_TIGHT} data-build-champion-find {...explain('Type part of a champion name; the keys beside it become the champions that match.', 'With nothing typed they are the champions this player has played most.')} />
              </label>
              {champions.map((c) => (
                <button
                  key={c}
                  type="button"
                  className={`${c === now.championId ? PLATE_PRESSED : PLATE} flex items-center gap-1`}
                  aria-pressed={c === now.championId}
                  onClick={() => change({ ...now, championId: c }, `Now building for ${championName(data, c)}.`)}
                  data-build-champion={c}
                  {...explain(`Makes ${championName(data, c)} the champion this build is for.`, 'The items stay; the stat panel follows the champion.')}
                >
                  <LeagueIcon src={data.champions.get(c)?.icon} name={championName(data, c)} size="sm" decorative />
                  {championName(data, c).toUpperCase()}
                </button>
              ))}
              {champions.length === 0 ? <span className="text-label text-ink">NO CHAMPION BY THAT NAME.</span> : null}
            </div>
          </section>

          <section aria-labelledby="lb-build-level" className="space-y-1">
            <h4 id="lb-build-level" className="text-label tabular-nums text-ink" data-build-level>
              <StatLabel label="LEVEL" /> {now.level}
            </h4>
            <input
              type="range"
              min={1}
              max={LEVEL_MAX}
              step={1}
              value={now.level}
              onChange={(event) => setLevel(Number(event.target.value))}
              aria-label="Champion level"
              aria-valuetext={`Level ${now.level}`}
              className="h-5 w-full cursor-pointer accent-bubble"
              data-build-level-slider
              {...explain('The level the stat panel is worked out at.', 'Arrows step a level; Home and End go to 1 and 18.', 'Once your games are read, GAME MINUTE moves to when you usually reach this level.')}
            />
          </section>

          {/* R1202-01 (Luke: "c for leaguebot", then "Each sets the other"): the game minute YOUR USUAL fills from,
              tied to LEVEL once the games are read. R1201-38's time-based runes will follow this same control. */}
          <section aria-labelledby="lb-build-minute" className="space-y-1">
            <h4 id="lb-build-minute" className="text-label tabular-nums text-ink" data-build-minute>
              <StatLabel label="GAME MINUTE" /> {minute}:00
            </h4>
            <input
              type="range"
              min={0}
              max={MINUTE_MAX}
              step={1}
              value={minute}
              onChange={(event) => setMinute(Number(event.target.value))}
              aria-label="Game minute"
              aria-valuetext={`Minute ${minute}`}
              className="h-5 w-full cursor-pointer accent-bubble"
              data-build-minute-slider
              {...explain('The minute of the game YOUR USUAL fills from: what you usually held then.', 'Arrows step a minute; Home and End go to 0 and 60.', 'Once your games are read, LEVEL moves to your usual level at this minute.')}
            />
            {/* What the last move did. Always two lines tall, so a longer line moves nothing below it. */}
            <div className="grid text-label text-ink">
              <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-build-link>
                {linkLine}
              </p>
              <p className="invisible col-start-1 row-start-1" aria-hidden="true">
                &nbsp;
                <br />
                &nbsp;
              </p>
            </div>
          </section>

          <section aria-labelledby="lb-build-items" className="space-y-1">
            <h4 id="lb-build-items" className="text-label tabular-nums text-ink">
              ITEMS: {now.items.length} OF {BAG} · <StatLabel label="GOLD" /> {thousands(gold)}
            </h4>
            {/* Always six places, a full one and an empty one the same height, so adding an item moves nothing below:
                the ADD key just pressed stays under the pointer. Rows are keyed by place, so a key keeps its spot. */}
            <ol className="space-y-1" data-build-items>
              {Array.from({ length: BAG }, (_, at) => {
                const item = now.items[at];
                if (item === undefined) {
                  return (
                    // The same pieces as a full place, unseen: the icon's square and the four keys, so the row is
                    // as tall, and wraps at the same width, as the item that will stand there.
                    <li key={at} className="flex flex-wrap items-center gap-2 text-label text-ink" data-build-slot="empty">
                      <span className="tabular-nums">{at + 1}.</span>
                      <span className="invisible inline-block h-6 w-6 shrink-0" aria-hidden="true" />
                      <span className="min-w-32 flex-1 truncate">EMPTY</span>
                      {['[ ◄ EARLIER ]', '[ LATER ► ]', '[ WORTH ]', '[ TAKE OUT ]'].map((key) => (
                        <span key={key} className={`${PLATE} invisible`} aria-hidden="true">
                          {key}
                        </span>
                      ))}
                    </li>
                  );
                }
                return (
                  <li key={at} className="flex flex-wrap items-center gap-2 text-label text-ink" data-build-slot="full" data-build-item={item}>
                    <span className="tabular-nums">{at + 1}.</span>
                    <LeagueIcon src={data.items.get(item)?.icon} name={itemName(item)} size="sm" decorative />
                    <span className="min-w-32 flex-1 truncate">
                      {itemName(item).toUpperCase()} · {thousands(data.items.get(item)?.gold ?? 0)}
                    </span>
                    <button type="button" className={PLATE} onClick={() => move(at, -1)} disabled={at === 0} data-build-move={`${at}:-1`} {...explain(`Moves ${itemName(item)} one place earlier in the build.`, 'The order is the order you would buy them: SPIKES BY MINUTE follows it.')}>
                      [ ◄ EARLIER ]
                    </button>
                    <button type="button" className={PLATE} onClick={() => move(at, 1)} disabled={at === now.items.length - 1} data-build-move={`${at}:1`} {...explain(`Moves ${itemName(item)} one place later in the build.`)}>
                      [ LATER ► ]
                    </button>
                    <button type="button" className={PLATE} onClick={() => seeWorth(item)} data-build-worth-key={at} {...explain(`Shows what ${itemName(item)}'s stats are worth in gold, in the WHAT AN ITEM IS WORTH section.`)}>
                      [ WORTH ]
                    </button>
                    <button type="button" className={PLATE} onClick={() => takeOut(at)} data-build-take-out={at} {...explain(`Takes ${itemName(item)} out of the build.`)}>
                      [ TAKE OUT ]
                    </button>
                  </li>
                );
              })}
            </ol>
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Start the build from">
              <span className="text-label text-ink">START FROM:</span>
              {mine && mine.items.length > 0 ? (
                <button type="button" className={PLATE} onClick={() => void startFromMine()} disabled={asking !== ''} data-build-start="mine" {...explain(`Fills the build with what you usually held at ${minute}:00 on ${champText}, within your usual gold by then, and puts LEVEL at your usual level then.`, 'Reads your last games on it minute by minute: up to ten, the same ones TIME reads; kept a day after that.', 'With fewer than 3 of them it fills what you finished most, at any minute, and says so.')}>
                  {asking === 'usual' ? '[ READING... ]' : '[ YOUR USUAL ]'}
                </button>
              ) : null}
              <button type="button" className={PLATE} onClick={() => void startFromTop()} disabled={asking !== ''} data-build-start="top" {...explain(`Reads what this server's top ${champText} players build and fills the build with it.`, 'One ask on this press, the same one TIME makes; kept after that.')}>
                [ WHAT TOP PLAYERS BUILD ]
              </button>
              <button type="button" className={PLATE} onClick={() => change({ ...now, items: [] }, 'The build is empty.')} disabled={now.items.length === 0} data-build-start="empty" {...explain('Takes every item out of the build.')}>
                [ EMPTY ]
              </button>
            </div>
            {/* R1202-01: YOUR USUAL's sentence beside what it filled (the minute, the games, the gold, the level). Two
                lines tall whether empty or not, so it arriving moves nothing below. */}
            {mine && mine.items.length > 0 ? (
              <div className="grid text-label text-ink">
                <p className="col-start-1 row-start-1" role="status" aria-live="polite" data-build-usual>
                  {usualLine}
                </p>
                <p className="invisible col-start-1 row-start-1" aria-hidden="true">
                  &nbsp;
                  <br />
                  &nbsp;
                </p>
              </div>
            ) : null}
          </section>

          <section aria-labelledby="lb-build-find" className="space-y-1" data-build-finder>
            <h4 id="lb-build-find" className="text-label text-ink">
              FIND AN ITEM
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-label text-ink">
                NAME:
                <input
                  type="search"
                  value={typed}
                  onChange={(event) => {
                    setTyped(event.target.value);
                    setShown(SHOWN);
                  }}
                  className={FIELD_TIGHT}
                  data-build-find
                  {...explain('Type part of an item name; the list below narrows as you type.', 'With nothing typed it lists finished items only.')}
                />
              </label>
              <label className="flex items-center gap-1 text-label text-ink">
                GIVES:
                <select
                  value={stat}
                  onChange={(event) => {
                    setStat(event.target.value as ItemStatKey | '');
                    setShown(SHOWN);
                  }}
                  className={FIELD_TIGHT}
                  data-build-stat
                  {...explain('Lists only items that give this stat, the cheapest first.')}
                >
                  <option value="">ANY STAT</option>
                  {STAT_KEYS.map((key) => (
                    <option key={key} value={key}>
                      {STAT_NAMES[key].label.toUpperCase()}
                      {STAT_NAMES[key].unit ? ' %' : ''}
                    </option>
                  ))}
                </select>
              </label>
              <span className="text-label tabular-nums text-ink" data-build-found>
                {found.length} {found.length === 1 ? 'ITEM' : 'ITEMS'}
                {stat !== '' ? ', CHEAPEST FIRST' : ''}
              </span>
            </div>
            <ul className="space-y-1" data-build-results>
              {found.slice(0, shown).map(({ id: item, item: entry }) => (
                <li key={item} className="flex flex-wrap items-center gap-2 text-label text-ink" data-build-result={item}>
                  <LeagueIcon src={entry.icon} name={entry.name} size="sm" decorative />
                  <span className="min-w-0 flex-1">
                    {entry.name.toUpperCase()} · {thousands(entry.gold)}
                    {stat !== '' ? ` · ${entry.stats[stat] ?? 0}${STAT_NAMES[stat].unit} ${STAT_NAMES[stat].label.toUpperCase()}` : ''}
                  </span>
                  <button type="button" className={PLATE} onClick={() => seeWorth(item)} {...explain(`Shows what ${entry.name}'s stats are worth in gold, in the WHAT AN ITEM IS WORTH section.`)}>
                    [ WORTH ]
                  </button>
                  <button type="button" className={PLATE} onClick={() => add(item)} data-build-add={item} {...explain(`Adds ${entry.name} to the build.`, `A build holds ${BAG} items, one pair of boots, each item once.`)}>
                    [ ADD ]
                  </button>
                </li>
              ))}
            </ul>
            {found.length > shown ? (
              <button type="button" className={PLATE} onClick={() => setShown(shown + SHOWN)} data-build-more {...explain(`Lists ${Math.min(SHOWN, found.length - shown)} more of the ${found.length} items found.`, 'Typing part of a name is quicker.')}>
                [ {found.length - shown} MORE ]
              </button>
            ) : null}
          </section>

          <section aria-labelledby="lb-build-panel" className="space-y-1">
            <h4 id="lb-build-panel" className="text-label text-ink">
              {champText.toUpperCase()} AT LEVEL {now.level} WITH THESE ITEMS
            </h4>
            {panel ? (
              <dl className="grid grid-cols-2 gap-x-4 sm:grid-cols-4" data-build-panel>
                {panel.map((row) => (
                  <div key={row.key} className="flex justify-between gap-2 text-label text-ink">
                    <dt>
                      <StatLabel label={row.label} />
                    </dt>
                    <dd className="tabular-nums">
                      {row.text}
                      {counted && (RUNE_KEYS[row.key] ?? []).some((key) => (counted.layer.adds[key] ?? 0) !== 0) ? '*' : ''}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-label text-ink">RIOT&apos;S FILE HAS NO BASE STATS FOR THIS CHAMPION, SO THERE IS NO PANEL.</p>
            )}
            <p className="text-label text-ink" data-build-panel-note>
              {(counted ? PANEL_NOTE_RUNES : PANEL_NOTE).toUpperCase()}
            </p>
          </section>

          {/* RUNES IN THE STATS (R1201-38; Luke: "properly incorporate runes into the stats ... clearly marked and
              switchable"): a saved page counted as one marked layer; the runes that vary are set by hand, starting at
              NONE; the time-based ones follow GAME MINUTE; a number that is not a stat is listed, never added. */}
          <section aria-labelledby="lb-build-runes" className="space-y-1" data-build-runes>
            <h4 id="lb-build-runes" className="text-label text-ink">
              RUNES IN THE STATS
            </h4>
            {runePages.length === 0 ? (
              <p className="text-label text-ink" data-build-runes-none>
                NO RUNE PAGE IS SAVED IN THIS BROWSER YET. MAKE ONE IN RUNE PAGES BELOW, AND IT CAN BE COUNTED HERE.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="The rune page counted in the stats">
                <span className="text-label text-ink">PAGE:</span>
                <button
                  type="button"
                  className={!counted && !now.runePage ? PLATE_PRESSED : PLATE}
                  aria-pressed={!now.runePage}
                  onClick={() => change({ ...now, runePage: undefined, runesOn: false })}
                  data-build-rune-page="none"
                  {...explain('Counts no rune page: the panel is from level and items alone.')}
                >
                  [ NO PAGE ]
                </button>
                {runePages.map((page) => (
                  <button
                    key={page.id}
                    type="button"
                    className={now.runePage === page.id ? PLATE_PRESSED : PLATE}
                    aria-pressed={now.runePage === page.id}
                    onClick={() => pickPage(page.id)}
                    data-build-rune-page={page.id}
                    {...explain(`Counts ${page.name} in the stats, each amount marked with its rune.`, 'RUNES COUNTED: OFF takes them out again without forgetting the page.')}
                  >
                    [ {page.name.toUpperCase()} ]
                  </button>
                ))}
                {now.runePage && runePages.some((page) => page.id === now.runePage) ? (
                  <button
                    type="button"
                    className={now.runesOn ? PLATE_PRESSED : PLATE}
                    aria-pressed={!!now.runesOn}
                    onClick={() => change({ ...now, runesOn: !now.runesOn })}
                    data-build-runes-on
                    {...explain(now.runesOn ? 'Takes the runes out of the panel: level and items only.' : 'Puts the page back into the panel, each amount marked with its rune.')}
                  >
                    [ RUNES COUNTED: {now.runesOn ? 'ON' : 'OFF'} ]
                  </button>
                ) : null}
              </div>
            )}
            {now.runePage && !counted && runePages.some((page) => page.id === now.runePage) ? (
              <p className="text-label text-ink" data-build-runes-off>
                RUNES COUNTED: OFF, SO THE PANEL ABOVE IS FROM LEVEL AND ITEMS ONLY.
              </p>
            ) : null}
            {counted ? (
              <div className="space-y-1" data-build-runes-counted>
                <p className="text-label text-ink">* FROM RUNES ({counted.page.name.toUpperCase()}), ALREADY IN THE PANEL ABOVE:</p>
                {counted.layer.rows.length > 0 ? (
                  <ul className="grid grid-cols-1 gap-x-4 sm:grid-cols-2" data-build-rune-rows>
                    {counted.layer.rows.map((row, at) => (
                      <li key={`${row.id}-${row.key}-${at}`} className="text-label tabular-nums text-ink" data-build-rune-row={row.id}>
                        {row.text}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-label text-ink" data-build-rune-rows-none>
                    NOTHING YET: THE RUNES THAT VARY ARE AT NONE, AND NO OTHER RUNE ON THIS PAGE GIVES A STAT AT LEVEL {now.level}, {minute}:00.
                  </p>
                )}
                {counted.layer.varying.length > 0 ? (
                  <ul className="space-y-1" aria-label="Runes that vary, set by hand">
                    {counted.layer.varying.map((rune) => (
                      <li key={rune.id} className="flex flex-wrap items-center gap-1 text-label text-ink" data-build-rune-steps={rune.id}>
                        <span className="tabular-nums" data-build-rune-said>
                          {rune.said}
                        </span>
                        {rune.max === 1 ? (
                          <button
                            type="button"
                            className={rune.step === 1 ? PLATE_PRESSED : PLATE}
                            aria-pressed={rune.step === 1}
                            onClick={() => setStep(rune.id, 1, rune.step === 1 ? 'none' : 'full')}
                            data-build-rune-switch={rune.id}
                            {...explain(`Switches ${rune.rune} between its two states; its amounts follow.`)}
                          >
                            [ SWITCH ]
                          </button>
                        ) : (
                          <>
                            <button type="button" className={PLATE} onClick={() => setStep(rune.id, rune.max, 'less')} data-build-rune-less={rune.id} {...explain(`One step less of ${rune.rune}.`, 'Never below NONE.')}>
                              [ - ]
                            </button>
                            <button type="button" className={PLATE} onClick={() => setStep(rune.id, rune.max, 'more')} data-build-rune-more={rune.id} {...explain(`One step more of ${rune.rune}.`, `Never past ${rune.max}.`)}>
                              [ + ]
                            </button>
                            <button type="button" className={PLATE} onClick={() => setStep(rune.id, rune.max, 'none')} data-build-rune-none={rune.id} {...explain(`${rune.rune} back to none.`)}>
                              [ NONE ]
                            </button>
                            <button type="button" className={PLATE} onClick={() => setStep(rune.id, rune.max, 'full')} data-build-rune-full={rune.id} {...explain(`${rune.rune} all the way, ${rune.max} of ${rune.max}.`)}>
                              [ FULL ]
                            </button>
                          </>
                        )}
                        {rune.beyond ? <span>({rune.beyond})</span> : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {counted.layer.timed.map((rune) => (
                  <p key={rune.id} className="text-label tabular-nums text-ink" data-build-rune-timed={rune.id}>
                    {rune.rune.toUpperCase()} BY GAME MINUTE (FOLLOWS GAME MINUTE ABOVE): {rune.at.map((at) => `${at.minute}:00 ${at.text}`).join(' · ')}
                    {rune.note ? `; ${rune.note.toUpperCase()}` : ''}
                  </p>
                ))}
                {counted.layer.listed.length > 0 ? (
                  <div data-build-rune-listed>
                    <p className="text-label text-ink">NOT ADDED TO A STAT (DAMAGE, HEALING AND THE LIKE), AT LEVEL {now.level}:</p>
                    <ul>
                      {counted.layer.listed.map((rune) => (
                        <li key={rune.id} className="text-label text-ink">
                          {rune.rune.toUpperCase()}: {rune.text}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {counted.layer.uncounted.length > 0 ? (
                  <p className="text-label text-ink" data-build-rune-uncounted>
                    NOT COUNTED: {counted.layer.uncounted.map((rune) => `${rune.rune.toUpperCase()} (${rune.why})`).join(' · ')}
                  </p>
                ) : null}
                <p className="text-label text-ink" data-build-rune-patch>
                  RUNE NUMBERS READ FROM RIOT&apos;S OWN TEXT FOR PATCH {RUNE_NUMBERS_PATCH}; SHARD NUMBERS FROM RIOT&apos;S PATCH NOTES UP TO THE SAME PATCH ({SHARD_NUMBERS_PATCH}).
                  {data.patch !== RUNE_NUMBERS_PATCH ? ` RIOT IS NOW ON ${data.patch}, SO A FEW MAY HAVE MOVED.` : ''}
                </p>
              </div>
            ) : null}
          </section>

          <section aria-labelledby="lb-build-keep" className="space-y-1" data-build-keep>
            <h4 id="lb-build-keep" className="text-label text-ink">
              KEEP THIS BUILD ({saved.length} OF {BUILDS_KEPT} SAVED IN THIS BROWSER)
            </h4>
            <div className="flex flex-wrap items-center gap-1">
              <label className="flex items-center gap-1 text-label text-ink">
                NAME:
                <input type="text" value={now.name} maxLength={BUILD_NAME_MAX} onChange={(event) => change({ ...now, name: event.target.value })} className={FIELD_TIGHT} data-build-name {...explain('The name this build is saved under.', 'Saving under a name already used replaces that build.')} />
              </label>
              <button type="button" className={PLATE} onClick={save} data-build-save {...explain('Saves this build under its name, in this browser only.', 'COPY AS TEXT carries one to another device.')}>
                [ SAVE ]
              </button>
              <button type="button" className={PLATE} onClick={copy} data-build-copy {...explain('Copies this build as plain text: the champion, the level, the items with their prices, and the stat panel.')}>
                [ COPY AS TEXT ]
              </button>
            </div>
            {text !== null ? <textarea readOnly rows={Math.min(10, text.split('\n').length + 1)} value={text} aria-label="This build as text" className={`${FIELD_TIGHT} w-full`} data-build-text /> : null}
            {saved.length > 0 ? (
              <ul className="space-y-1" data-build-saved>
                {kept.map((b) => (
                  <li key={b.name} className="flex flex-wrap items-center gap-2 text-label text-ink" data-build-saved-row>
                    <span className="min-w-0 flex-1">
                      {b.name.toUpperCase()} · {championName(data, b.championId).toUpperCase()} · LEVEL {b.level} · {b.items.length} {b.items.length === 1 ? 'ITEM' : 'ITEMS'} · {thousands(buildGold(b.items, data))}
                    </span>
                    <button type="button" className={PLATE} onClick={() => change(b, `Loaded ${b.name}.`)} data-build-load {...explain(`Puts the saved build ${b.name} on screen.`, 'What is on screen now is replaced; save it first to keep it.')}>
                      [ LOAD ]
                    </button>
                    {/* One key, two presses: the same key asks, then deletes, so the keyboard never loses its place. */}
                    <button
                      type="button"
                      className={PLATE}
                      onClick={() => (deleting === b.name ? remove(b.name) : setDeleting(b.name))}
                      data-build-delete={deleting === b.name ? 'sure' : 'ask'}
                      {...(deleting === b.name ? explain(`Deletes the saved build ${b.name} for good.`, undefined, NOTE.undo) : explain(`Asks before deleting the saved build ${b.name}.`, 'A second press deletes it.'))}
                    >
                      {deleting === b.name ? '[ YES, DELETE ]' : '[ DELETE ]'}
                    </button>
                    {deleting === b.name ? (
                      <button type="button" className={PLATE} onClick={() => setDeleting(null)} data-build-delete-keep {...explain(`Keeps the saved build ${b.name}.`)}>
                        [ KEEP ]
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        </div>
      </Chunk>

      <Chunk tab="build" id="spikes" title="SPIKES BY MINUTE" note="when each item would be finished" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="build-spikes">
          {myCurve ? spikesHeadline(finishes, myCurve.whose, data) : `Press the key below to lay this build against your usual gold on ${champText}.`}
        </p>
        <div className="space-y-2 px-2 py-2">
          <button type="button" className={PLATE} onClick={() => void readCurve()} disabled={asking !== ''} data-build-curve {...explain(`Reads your last games on ${champText} minute by minute and takes your usual gold at each minute.`, 'Up to ten games, the same ones TIME reads; kept a day after that.')}>
            {asking === 'curve' ? '[ READING... ]' : myCurve ? '[ READ AGAIN ]' : `[ YOUR USUAL GOLD ON ${champText.toUpperCase()} ]`}
          </button>
          {myCurve && finishes.length > 0 ? (
            <ol className="space-y-1" data-build-spikes>
              {finishes.map((f, at) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 text-label tabular-nums text-ink" data-build-spike>
                  <span>{at + 1}.</span>
                  <LeagueIcon src={data.items.get(f.id)?.icon} name={itemName(f.id)} size="sm" decorative />
                  <span className="min-w-0 flex-1">{itemName(f.id).toUpperCase()}</span>
                  <span>
                    <StatLabel label="GOLD" /> {thousands(f.total)} IN ALL
                  </span>
                  <span className="font-strong">{f.minute === null ? 'NOT BEFORE THE END' : `ABOUT ${f.minute}:00`}</span>
                </li>
              ))}
            </ol>
          ) : null}
          <p className="text-label text-ink-quiet">ABOUT: EVERY COIN GOES INTO THE BUILD, IN ORDER. WARDS, POTIONS AND A STARTING ITEM ARE NOT COUNTED, SO A REAL GAME RUNS A LITTLE LATER.</p>
        </div>
      </Chunk>
      </Area>

      <Area tab="build" id="compare" title="COMPARE" pair>
      <Chunk tab="build" id="versus" title="TWO BUILDS SIDE BY SIDE" count={saved.length} note="stat by stat" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="build-versus">
          {right && leftPanel && rightPanel
            ? compareHeadline(sideWords(left), buildGold(left.build.items, data), sideWords(right), buildGold(right.build.items, data), diffs)
            : 'Save a build in the planner first: then it can be set beside the one on screen.'}
        </p>
        {right ? (
          <div className="space-y-2 px-2 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1 text-label text-ink">
                A:
                <select value={left.name} onChange={(event) => setSideA(event.target.value)} className={FIELD_TIGHT} data-build-side="a" {...explain('The first build of the two.')}>
                  {sides.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1 text-label text-ink">
                B:
                <select value={right.name} onChange={(event) => setSideB(event.target.value)} className={FIELD_TIGHT} data-build-side="b" {...explain('The build set against A: every row reads B against A.')}>
                  {sides.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-label text-ink" data-build-versus>
                <caption className="sr-only">
                  {sideWords(left)} against {sideWords(right)}, stat by stat
                </caption>
                <thead>
                  <tr className="text-left">
                    <th scope="col" className="px-2 py-1 font-normal">
                      STAT
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      A
                    </th>
                    <th scope="col" className="px-2 py-1 text-right font-normal">
                      B
                    </th>
                    <th scope="col" className="px-2 py-1 font-normal">
                      B AGAINST A
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {diffs.map((d) => (
                    <tr key={d.key} data-build-versus-row={d.key}>
                      <th scope="row" className="px-2 py-1 text-left font-normal">
                        <StatLabel label={d.label} />
                      </th>
                      <td className="px-2 py-1 text-right tabular-nums">{d.a}</td>
                      <td className="px-2 py-1 text-right tabular-nums">{d.b}</td>
                      <td className="px-2 py-1 tabular-nums">{d.change}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Chunk>

      <Chunk tab="build" id="worth" title="WHAT AN ITEM IS WORTH" note="its stats priced in gold" chunks={chunks}>
        <p className="px-2 pt-1 text-prose text-ink" data-headline="build-worth">
          {worthItem && worth ? worthHeadline(worthItem.name, worth) : 'Press WORTH on any item in the planner to see what its stats are worth in gold.'}
        </p>
        {worthItem && worth ? (
          <div className="space-y-2 px-2 py-2" data-build-worth>
            <p className="flex items-center gap-2 text-label text-ink">
              <LeagueIcon src={worthItem.icon} name={worthItem.name} size="sm" decorative />
              {worthItem.name.toUpperCase()} · <StatLabel label="GOLD" /> {thousands(worth.price)}
            </p>
            {worth.parts.length > 0 ? (
              <ul className="space-y-1">
                {worth.parts.map((part) => (
                  <li key={part.key} className="text-label tabular-nums text-ink" data-build-worth-part={part.key}>
                    <StatLabel label={STAT_NAMES[part.key].label} /> {part.amount}
                    {STAT_NAMES[part.key].unit}: {thousands(part.gold)} GOLD, PRICED FROM {itemName(part.itemId).toUpperCase()}
                  </li>
                ))}
              </ul>
            ) : null}
            {worthItem.from.length > 0 ? (
              <p className="flex flex-wrap items-center gap-2 text-label text-ink" data-build-worth-from>
                BUILDS FROM:
                {worthItem.from.map((part, at) => (
                  <span key={`${part}-${at}`} className="flex items-center gap-1">
                    <LeagueIcon src={data.items.get(part)?.icon} name={itemName(part)} size="sm" decorative />
                    {itemName(part).toUpperCase()} ({thousands(data.items.get(part)?.gold ?? 0)})
                  </span>
                ))}
              </p>
            ) : null}
            <p className="text-label text-ink-quiet">RAW STATS ONLY. WHAT AN ITEM DOES (ITS PASSIVES AND ACTIVES), AND LIFE STEAL, REGENERATION AND TENACITY, ARE NOT PRICED.</p>
          </div>
        ) : null}
      </Chunk>
      </Area>

      <Area tab="build" id="keep" title="KEEP">
      <Chunk tab="build" id="runes" title="RUNE PAGES" note="made, named and saved like in the game, in this browser only" chunks={chunks}>
        <LeagueRunePages paths={data.runePaths} onPages={setRunePages} />
      </Chunk>

      <Chunk tab="build" id="sets" title="ITEM SETS" note="blocks like the game's, or six items; applied to the planner here or from LIVE" chunks={chunks}>
        <LeagueItemSets data={data} build={now} champion={champText} onApply={(next, words) => change(next, words)} />
      </Chunk>
      </Area>
    </div>
  );
}
