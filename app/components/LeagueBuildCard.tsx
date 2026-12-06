'use client';

/**
 * FIND A BUILD's build card (SPEC-leaguebot-builds.md, "What Luke sees" 3, push 1): a champion's most played build for one
 * lane and rank, laid out in phases, Deadlock style: START, CORE, BOOTS, SITUATIONAL, RUNES, SPELLS, SKILLS. The header
 * says the patch, the games and the win rate. When this patch has too few games to trust (`THIN_GAMES`), the card says so
 * and opens on last patch, with one key to switch. Two keys: USE IN THE PLANNER (BUILD's planner takes the items) and
 * COPY AS ITEM SET (saved on BUILD's item-set shelf, in this browser). Champion-wide numbers from U.GG: nobody is named.
 */

import { useState } from 'react';
import { rankWord } from '../lib/leaguebot/champion-minutes';
import type { Build } from '../lib/leaguebot/build';
import { itemSetOf, plannerOf } from '../lib/leaguebot/builds/found-build';
import type { BuildTag } from '../lib/leaguebot/builds/tags';
import { THIN_GAMES, type BuildsAnswer, type FoundBuild, type PatchBuild } from '../lib/leaguebot/builds/ugg-overview';
import { compact, full } from '../lib/leaguebot/display/compact';
import { FAMILY_EDGE, FAMILY_WORD, itemFamily } from '../lib/leaguebot/display/families';
import { itemSetsKey, saveSet } from '../lib/leaguebot/items/item-sets';
import { browserStorage } from '../lib/leaguebot/review-store';
import { LEAGUEBOT_DATA_SOURCE } from '../lib/leaguebot/riot-id-store';
import { SHARD_ROWS } from '../lib/leaguebot/runes/rune-page';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { WhatChanged } from './LeagueChangeNotes';
import LeagueIcon from './LeagueIcon';
import LeagueItemCard, { percent } from './LeagueItemCard';
import LeaguePhaseRow from './LeaguePhaseRow';

type Found = Extract<BuildsAnswer, { kind: 'found' }>;

const SHELF = itemSetsKey(LEAGUEBOT_DATA_SOURCE);
const LANE_WORD: Record<string, string> = { TOP: 'TOP', JUNGLE: 'JUNGLE', MID: 'MID', BOTTOM: 'BOTTOM', SUPPORT: 'SUPPORT' };
const SITUATIONAL_SHOWN = 3;
const TAGS_SHOWN = 8;

function shardName(id: number): string {
  for (const row of SHARD_ROWS) for (const shard of row) if (shard.id === id) return shard.name.toUpperCase();
  return `SHARD ${id}`;
}

/** The same item twice in a row (two potions) is one card with ×2. */
function counted(ids: number[]): { id: number; count: number }[] {
  const out: { id: number; count: number }[] = [];
  for (const id of ids) {
    const last = out[out.length - 1];
    if (last && last.id === id) last.count += 1;
    else out.push({ id, count: 1 });
  }
  return out;
}

/** The card's one accent: the family most of its core's stat lines belong to. */
function cardFamily(build: FoundBuild, data: StaticData) {
  const stats: Record<string, number> = {};
  for (const id of build.core.items) for (const [key, value] of Object.entries(data.items.get(id)?.stats ?? {})) stats[key] = (stats[key] ?? 0) + (value ?? 0);
  return itemFamily(stats);
}

export function thinNote(answer: Found, shown: PatchBuild): string | null {
  const now = answer.current;
  const games = now.build?.games ?? 0;
  if (!answer.thin) return null;
  const prev = answer.previous;
  if (shown === prev && prev?.build) return `${now.riot} HAS ${full(games)} ${games === 1 ? 'GAME' : 'GAMES'}: TOO FEW TO TRUST. SHOWING ${prev.riot} (${full(prev.build.games)} GAMES).`;
  if (prev?.build && prev.build.games > games) return `${now.riot} HAS ${full(games)} ${games === 1 ? 'GAME' : 'GAMES'}: TOO FEW TO TRUST. ${prev.riot} HAD ${full(prev.build.games)}.`;
  return `${now.riot} HAS ${full(games)} ${games === 1 ? 'GAME' : 'GAMES'}: FEWER THAN ${full(THIN_GAMES)}, SO READ IT LOOSELY.`;
}

/**
 * TAGS (push 3): what this champion in this lane is like, at Emerald and up this patch: the model's words from the
 * reviewed tag list and the ones the numbers decide. The first few show; one key shows the rest. Pressing a tag lists
 * every build that carries it (`onTag`); left out, the tags are words only.
 */
function BuildTags({ tags, onTag }: { tags: BuildTag[]; onTag?: (tag: BuildTag) => void }) {
  const [all, setAll] = useState(false);
  if (tags.length === 0) return null;
  const shown = all ? tags : tags.slice(0, TAGS_SHOWN);
  return (
    <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Tags" data-fb-tags={tags.length}>
      <span className="text-label text-ink-quiet">TAGS</span>
      {shown.map((tag) =>
        onTag ? (
          <button key={tag.id} type="button" className={PLATE} onClick={() => onTag(tag)} data-fb-tag={tag.id} {...explain(`Lists every build tagged ${tag.word}.`, tag.means)}>
            {tag.word}
          </button>
        ) : (
          <span key={tag.id} className="border-thin border-line px-1 text-label text-ink" title={tag.means} data-fb-tag={tag.id}>
            {tag.word}
          </span>
        ),
      )}
      {tags.length > TAGS_SHOWN ? (
        <button type="button" className={PLATE} aria-expanded={all} onClick={() => setAll(!all)} data-fb-tags-more {...explain(all ? 'Shows only the first tags.' : 'Shows every tag this build has.')}>
          {all ? '[ FEWER ]' : `[ +${tags.length - TAGS_SHOWN} MORE ]`}
        </button>
      ) : null}
    </div>
  );
}

export default function LeagueBuildCard({ answer, data, base, onUse, onTag }: { answer: Found; data: StaticData; base: () => Build; onUse: (build: Build, what: string) => string; onTag?: (tag: BuildTag) => void }) {
  const [open, setOpen] = useState<'current' | 'previous'>(answer.open);
  const [said, setSaid] = useState('');
  const shown = open === 'previous' && answer.previous?.build ? answer.previous : answer.current;
  const other = shown === answer.current ? answer.previous : answer.current;
  const build = shown.build;
  const champ = championName(data, answer.championId);
  const lane = LANE_WORD[answer.lane] ?? answer.lane;
  const note = thinNote(answer, shown);

  if (!build) {
    return (
      <p className="text-label text-ink" role="status" data-fb-card="empty">
        NO {champ.toUpperCase()} {lane} GAMES IN {rankWord(answer.rank)} ON PATCH {shown.riot}.
      </p>
    );
  }

  const family = cardFamily(build, data);
  const edge = family ? FAMILY_EDGE[family] : 'border-line';
  const isBoots = (id: number) => data.items.get(id)?.boots === true;
  const coreItems = build.core.items.filter((id) => !isBoots(id));
  const boots = build.core.items.find(isBoots) ?? build.later.flat().find((choice) => isBoots(choice.item))?.item ?? null;
  const setName = `${champ} ${lane} ${shown.riot}`;
  const keystone = build.runes.perks[0];
  const pathName = (id: number) => data.runePaths.find((path) => path.id === id)?.name.toUpperCase() ?? `PATH ${id}`;
  const runeName = (id: number) => data.runes.get(id)?.name.toUpperCase() ?? `RUNE ${id}`;

  const use = () => {
    const done = plannerOf(build, answer.championId, base(), data);
    if (done.placed === 0) return setSaid("None of this build's items is in Riot's shop list, so the planner was left as it was.");
    setSaid(onUse(done.build, `${champ.toUpperCase()}'S ${lane} BUILD FROM PATCH ${shown.riot} (${done.placed} ${done.placed === 1 ? 'ITEM' : 'ITEMS'})`));
  };
  const copy = () => {
    const result = saveSet(browserStorage(), itemSetOf(build, setName, data), SHELF);
    setSaid(result.ok ? `SAVED AS THE ITEM SET "${result.set.name.toUpperCase()}" ON BUILD'S ITEM SETS.` : result.why.join(' '));
  };

  return (
    <article className={`space-y-2 border-l-thick bg-paper px-2 py-2 ${edge}`} aria-labelledby="lb-fb-card-title" data-fb-card={answer.championId} data-fb-patch={shown.riot}>
      <div className="flex flex-wrap items-center gap-2">
        <LeagueIcon src={data.champions.get(answer.championId)?.icon} name={champ} size="lg" decorative />
        <div className="min-w-0">
          <h3 id="lb-fb-card-title" className="text-heading text-ink">
            {champ.toUpperCase()} · {lane} · PATCH {shown.riot}
          </h3>
          <p className="text-label tabular-nums text-ink" data-fb-figures>
            <span title={`${full(build.games)} games`}>{compact(build.games)} GAMES</span> · {percent(build.wins, build.games)} WIN · {rankWord(answer.rank)}
            {family ? <span className="text-ink-quiet"> · MOSTLY {FAMILY_WORD[family]}</span> : null}
          </p>
        </div>
      </div>

      {note ? (
        <div className="flex flex-wrap items-center gap-2" data-fb-thin>
          <p className="text-label text-ink">{note}</p>
          {other?.build ? (
            <button type="button" className={PLATE} onClick={() => setOpen(other === answer.previous ? 'previous' : 'current')} data-fb-switch {...explain(`Shows the build from patch ${other.riot} instead.`, 'A new patch has few games for its first days; last patch has many more but is older.')}>
              [ SHOW {other.riot} ]
            </button>
          ) : null}
        </div>
      ) : null}

      <BuildTags tags={answer.tags ?? []} onTag={onTag} />

      <WhatChanged answer={answer} data={data} build={build} />

      <LeaguePhaseRow title="START" games={build.start.games} wins={build.start.wins}>
        <ul className="grid gap-1 sm:grid-cols-2">
          {counted(build.start.items).map((each) => (
            <LeagueItemCard key={each.id} id={each.id} count={each.count} data={data} />
          ))}
        </ul>
      </LeaguePhaseRow>
      <LeaguePhaseRow title="CORE" games={build.core.games} wins={build.core.wins} note="BOUGHT IN THIS ORDER">
        <ul className="grid gap-1 sm:grid-cols-2">
          {coreItems.map((id) => (
            <LeagueItemCard key={id} id={id} data={data} />
          ))}
        </ul>
      </LeaguePhaseRow>
      <LeaguePhaseRow title="BOOTS">
        {boots !== null ? (
          <ul className="grid gap-1 sm:grid-cols-2">
            <LeagueItemCard id={boots} data={data} />
          </ul>
        ) : (
          <p className="text-label text-ink-quiet">NO BOOTS IN THE MOST PLAYED BUILD.</p>
        )}
      </LeaguePhaseRow>
      <LeaguePhaseRow title="SITUATIONAL" note="EACH SLOT'S MOST PLAYED CHOICES">
        {build.later.map((options, slot) =>
          options.length > 0 ? (
            <div key={slot} className="space-y-1" data-fb-slot={slot + 4}>
              <p className="text-label text-ink-quiet">{['4TH', '5TH', '6TH'][slot] ?? `${slot + 4}TH`} ITEM</p>
              <ul className="grid gap-1 sm:grid-cols-3">
                {options.slice(0, SITUATIONAL_SHOWN).map((choice) => (
                  <LeagueItemCard key={choice.item} id={choice.item} data={data} games={choice.games} wins={choice.wins} />
                ))}
              </ul>
            </div>
          ) : null,
        )}
      </LeaguePhaseRow>
      <LeaguePhaseRow title="RUNES" games={build.runes.games} wins={build.runes.wins}>
        <div className="flex flex-wrap items-center gap-2 text-label text-ink" data-fb-runes>
          <LeagueIcon src={keystone ? data.runes.get(keystone)?.icon : null} name={keystone ? runeName(keystone) : 'KEYSTONE'} size="md" decorative />
          <p className="min-w-0">
            <span className="font-strong">{keystone ? runeName(keystone) : 'NO KEYSTONE'}</span> · {pathName(build.runes.primary)}: {build.runes.perks.slice(1, 4).map(runeName).join(', ')} · {pathName(build.runes.secondary)}: {build.runes.perks.slice(4, 6).map(runeName).join(', ')}
            <br />
            <span className="text-ink-quiet">SHARDS: {build.shards.ids.map(shardName).join(', ')}</span>
          </p>
        </div>
      </LeaguePhaseRow>
      <LeaguePhaseRow title="SPELLS" games={build.spells.games} wins={build.spells.wins}>
        <div className="flex flex-wrap items-center gap-2 text-label text-ink" data-fb-spells>
          {build.spells.ids.map((id) => {
            const spell = data.spells.get(id);
            return (
              <span key={id} className="inline-flex items-center gap-1">
                <LeagueIcon src={spell?.icon} name={spell?.name ?? `SPELL ${id}`} size="sm" decorative />
                {(spell?.name ?? `SPELL ${id}`).toUpperCase()}
              </span>
            );
          })}
        </div>
      </LeaguePhaseRow>
      <LeaguePhaseRow title="SKILLS" games={build.skills.games} wins={build.skills.wins}>
        <p className="text-label text-ink" data-fb-skills>
          <span className="font-strong">MAX {build.skills.max.join(' > ')}</span>
          <span className="text-ink-quiet"> · LEVELS 1 TO {build.skills.order.length}: </span>
          <span className="tabular-nums">{build.skills.order.join(' ')}</span>
        </p>
      </LeaguePhaseRow>

      <div className="flex flex-wrap gap-2 border-t border-line pt-2">
        <button type="button" className={PLATE} onClick={use} data-fb-use {...explain(`Puts this build's items into BUILD PLANNER for ${champ}.`, 'Its stat panel and power spikes then show what the build adds up to.', "Replaces the planner's items; its level stays.")}>
          [ USE IN THE PLANNER ]
        </button>
        <button type="button" className={PLATE} onClick={copy} data-fb-copy {...explain(`Saves this build as an item set called ${setName}.`, 'It joins the item sets on BUILD, ready to copy into the game.', 'Kept in this browser only.')}>
          [ COPY AS ITEM SET ]
        </button>
      </div>
      <div className="grid">
        <p className="col-start-1 row-start-1 text-label text-ink" role="status" aria-live="polite" data-fb-said>
          {said}
        </p>
        <p className="invisible col-start-1 row-start-1 text-label" aria-hidden="true">
          &nbsp;
          <br />
          &nbsp;
        </p>
      </div>
    </article>
  );
}
