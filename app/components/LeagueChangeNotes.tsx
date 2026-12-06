'use client';

/**
 * WHAT CHANGED and PATCH NOTES (SPEC-leaguebot-builds.md, push 2, "What Luke sees" 4 and 7). WHAT CHANGED is a fold under
 * the build card's header, open by itself only when this patch touched the champion or something in its build: RIOT
 * CHANGED (Riot's notes, one line a change, old → new, with ▲ BUFF / ▼ NERF / ◆ CHANGED in words), NOT IN THE NOTES
 * (found by comparing Data Dragon's files with last patch's) and THE BUILD SHIFTED (this patch's most played build
 * against last patch's). PATCH NOTES is a closed fold at the foot of FIND A BUILD with every change of the patch, each
 * champion a key that opens its build. No model writes anything here (the one plain sentence comes in push 3); Riot's
 * own words stay on Riot's page, linked.
 */

import { useId, useState } from 'react';
import { buildShift, changeLine, forBuild, touched, WAY_WORD, type Change, type PatchNotes } from '../lib/leaguebot/builds/patch-notes';
import type { BuildsAnswer, FoundBuild } from '../lib/leaguebot/builds/ugg-overview';
import { lookUpPatchNotes } from '../lib/leaguebot/client';
import { championName, type StaticData } from '../lib/leaguebot/static-data';
import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

type Found = Extract<BuildsAnswer, { kind: 'found' }>;

const FOLD_KEY = 'w-full cursor-pointer border border-line px-2 py-1 text-left text-label text-ink hover:bg-pointed focus-visible:outline-2 focus-visible:outline-focus-ring';
const GROUP = 'text-label font-strong text-ink';

function Lines({ changes, what }: { changes: Change[]; what: string }) {
  return (
    <ul className="space-y-1" aria-label={what}>
      {changes.map((c, i) => (
        <li key={i} className="text-label text-ink" data-change-way={c.way} data-change-from={c.from}>
          <span className="font-strong">{WAY_WORD[c.way]}</span> {changeLine(c)}
        </li>
      ))}
    </ul>
  );
}

/** One thing's lines with its name above them ("LICH BANE"), or nothing when it has none of this kind. */
function Thing({ name, changes }: { name: string; changes: Change[] }) {
  if (changes.length === 0) return null;
  return (
    <div className="space-y-1" data-change-thing={name}>
      <p className="text-label text-ink-quiet">{name.toUpperCase()}</p>
      <Lines changes={changes} what={`${name}: changes`} />
    </div>
  );
}

const itemName = (data: StaticData, id: number) => data.items.get(id)?.name ?? `ITEM ${id}`;
const runeName = (data: StaticData, id: number) => data.runes.get(id)?.name ?? `RUNE ${id}`;

/** WHAT CHANGED on a build card; `build` is the build the card shows (this patch's, or last's on a thin patch). */
export function WhatChanged({ answer, data, build }: { answer: Found; data: StaticData; build: FoundBuild | null }) {
  const card = forBuild(answer.notes ?? null, build);
  const [open, setOpen] = useState(() => touched(card));
  const body = useId();
  const riot = card?.riot ?? answer.current.riot;
  const champ = championName(data, answer.championId);
  const shift = answer.thin
    ? []
    : buildShift(answer.current.build, answer.previous?.build ?? null, {
        item: (id) => itemName(data, id),
        rune: (id) => runeName(data, id),
        path: (id) => data.runePaths.find((p) => p.id === id)?.name ?? `PATH ${id}`,
        spell: (id) => data.spells.get(id)?.name ?? `SPELL ${id}`,
      });
  const fromRiot = (list: Change[]) => list.filter((c) => c.from === 'riot');
  const fromFiles = (list: Change[]) => list.filter((c) => c.from === 'files');
  const riotItems = card ? card.items.filter((i) => fromRiot(i.changes).length > 0) : [];
  const riotRunes = card ? card.runes.filter((r) => fromRiot(r.changes).length > 0) : [];
  const fileThings = card ? [{ name: champ, changes: fromFiles(card.champion) }, ...card.items.map((i) => ({ name: itemName(data, i.id), changes: fromFiles(i.changes) })), ...card.runes.map((r) => ({ name: runeName(data, r.id), changes: fromFiles(r.changes) }))].filter((t) => t.changes.length > 0) : [];

  return (
    <div data-what-changed={touched(card) ? 'touched' : 'unchanged'}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={body}
        onClick={() => setOpen(!open)}
        className={FOLD_KEY}
        data-what-changed-key
        {...explain(open ? 'Folds the changes away.' : `Shows what patch ${riot} changed for ${champ} and this build, and how the build itself moved since last patch.`, answer.said ? "From Riot's patch notes, Riot's game files and U.GG's builds. Only the IN SHORT sentence is worded by an AI model." : "From Riot's patch notes, Riot's game files and U.GG's builds; no AI wrote it.")}
      >
        {open ? '[-]' : '[+]'} WHAT CHANGED IN {riot}
        {touched(card) ? null : <span className="text-ink-quiet"> · NOTHING FOR {champ.toUpperCase()} OR ITS BUILD</span>}
      </button>
      <div id={body} hidden={!open} className="space-y-2 px-2 pt-2" data-what-changed-body>
        {card === null ? (
          <p className="text-label text-ink" data-what-changed-none>
            THIS PATCH&apos;S NOTES HAVEN&apos;T BEEN READ YET: SERVER READS THEM ONCE A PATCH.
          </p>
        ) : (
          <>
            <section className="space-y-1" data-change-group="riot">
              <h4 className={GROUP}>RIOT CHANGED</h4>
              {card.page === 'missing' ? <p className="text-label text-ink">RIOT&apos;S NOTES FOR {riot} COULDN&apos;T BE READ: ONLY THE CHANGES FOUND IN THE FILES ARE BELOW.</p> : null}
              {answer.said && fromRiot(card.champion).length > 0 ? (
                <p className="text-label text-ink" data-change-said>
                  IN SHORT: {answer.said} <span className="text-ink-quiet">(WORDED BY AN AI MODEL FROM THE LINES BELOW; THE LINES ARE RIOT&apos;S.)</span>
                </p>
              ) : null}
              {fromRiot(card.champion).length > 0 ? <Thing name={champ} changes={fromRiot(card.champion)} /> : <p className="text-label text-ink" data-change-unchanged>{champ.toUpperCase()}: UNCHANGED THIS PATCH</p>}
              {riotItems.map((i) => (
                <Thing key={`i${i.id}`} name={itemName(data, i.id)} changes={fromRiot(i.changes)} />
              ))}
              {riotRunes.map((r) => (
                <Thing key={`r${r.id}`} name={runeName(data, r.id)} changes={fromRiot(r.changes)} />
              ))}
            </section>
            <section className="space-y-1" data-change-group="files">
              <h4 className={GROUP}>NOT IN THE NOTES</h4>
              <p className="text-label text-ink-quiet">FOUND BY COMPARING RIOT&apos;S GAME FILES (DATA DRAGON) WITH LAST PATCH&apos;S.</p>
              {fileThings.length > 0 ? fileThings.map((t, i) => <Thing key={`${i}:${t.name}`} name={t.name} changes={t.changes} />) : <p className="text-label text-ink">NOTHING ELSE FOUND IN THE FILES.</p>}
            </section>
          </>
        )}
        <section className="space-y-1" data-change-group="shift">
          <h4 className={GROUP}>THE BUILD SHIFTED</h4>
          {answer.thin ? (
            <p className="text-label text-ink">TOO FEW GAMES ON {answer.current.riot} YET TO SAY HOW THE BUILD SHIFTED.</p>
          ) : shift.length > 0 ? (
            <ul className="space-y-1">
              {shift.map((line) => (
                <li key={line} className="text-label tabular-nums text-ink" data-shift-line>
                  {line}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-label text-ink">NO BUILD LAST PATCH TO COMPARE WITH.</p>
          )}
        </section>
        {card?.url ? (
          <p className="text-label text-ink-quiet">
            RIOT&apos;S OWN WORDS:{' '}
            <a href={card.url} target="_blank" rel="noopener noreferrer" className="text-ink underline" data-riot-notes-link>
              PATCH {riot} NOTES ON LEAGUEOFLEGENDS.COM
            </a>
          </p>
        ) : null}
      </div>
    </div>
  );
}

type NotesState = { kind: 'closed' } | { kind: 'reading' } | { kind: 'failed' } | { kind: 'none' } | { kind: 'notes'; notes: PatchNotes };

/** PATCH NOTES at the foot of FIND A BUILD: every change this patch, grouped, each champion a key to its build. */
export function PatchNotesFold({ data, place, onChampion }: { data: StaticData; place: string; onChampion: (id: number) => void }) {
  const [state, setState] = useState<NotesState>({ kind: 'closed' });
  const open = state.kind !== 'closed';
  const body = `lb-fb-${place}-notes`;
  const read = () => {
    setState({ kind: 'reading' });
    lookUpPatchNotes().then(
      (answer) => setState((now) => (now.kind === 'closed' ? now : answer.kind === 'notes' ? { kind: 'notes', notes: answer.notes } : { kind: 'none' })),
      () => setState((now) => (now.kind === 'closed' ? now : { kind: 'failed' })),
    );
  };
  const notes = state.kind === 'notes' ? state.notes : null;
  const byName = <T,>(list: T[], name: (t: T) => string) => [...list].sort((a, b) => name(a).localeCompare(name(b)));
  const champions = notes ? byName(Object.entries(notes.champions).map(([id, changes]) => ({ id: Number(id), changes })), (c) => championName(data, c.id)) : [];
  const items = notes ? byName(Object.entries(notes.items).map(([id, changes]) => ({ id: Number(id), changes })), (i) => itemName(data, i.id)) : [];
  const runes = notes ? byName(Object.entries(notes.runes).map(([id, changes]) => ({ id: Number(id), changes })), (r) => runeName(data, r.id)) : [];
  const riotOnly = (list: Change[]) => list.filter((c) => c.from === 'riot');
  const filesOnly = (list: Change[]) => list.filter((c) => c.from === 'files');
  const files = [...champions.map((c) => ({ name: championName(data, c.id), changes: filesOnly(c.changes) })), ...items.map((i) => ({ name: itemName(data, i.id), changes: filesOnly(i.changes) })), ...runes.map((r) => ({ name: runeName(data, r.id), changes: filesOnly(r.changes) }))].filter((t) => t.changes.length > 0);

  return (
    <div className="border-t border-line pt-2" data-patch-notes>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={body}
        onClick={() => (open ? setState({ kind: 'closed' }) : read())}
        className={FOLD_KEY}
        data-patch-notes-key
        {...explain(open ? 'Folds the patch notes away.' : "Shows every change this patch: champions, items and runes, one line each, and what Riot's files changed without saying.", "From Riot's patch notes and Riot's game files, read once a patch on SERVER.")}
      >
        {open ? '[-]' : '[+]'} PATCH NOTES
      </button>
      <div id={body} hidden={!open} className="space-y-2 px-2 pt-2" role="status" aria-live="polite" data-patch-notes-body>
        {state.kind === 'reading' ? <p className="text-label text-ink">READING THIS PATCH&apos;S NOTES...</p> : null}
        {state.kind === 'failed' ? <p className="text-label text-ink">THE PATCH NOTES DIDN&apos;T LOAD. CLOSE THIS AND OPEN IT AGAIN TO TRY ONCE MORE.</p> : null}
        {state.kind === 'none' ? <p className="text-label text-ink">THIS PATCH&apos;S NOTES HAVEN&apos;T BEEN READ YET: SERVER READS THEM ONCE A PATCH.</p> : null}
        {notes ? (
          <>
            <p className="text-label text-ink" data-patch-notes-head>
              PATCH {notes.riot}: {champions.length} {champions.length === 1 ? 'CHAMPION' : 'CHAMPIONS'}, {items.length} {items.length === 1 ? 'ITEM' : 'ITEMS'}, {runes.length} {runes.length === 1 ? 'RUNE' : 'RUNES'}
              {notes.page === 'missing' ? ". RIOT'S NOTES COULDN'T BE READ: ONLY THE FILES' CHANGES." : '.'}
            </p>
            <section className="space-y-2" data-change-group="champions">
              <h4 className={GROUP}>CHAMPIONS</h4>
              {champions.filter((c) => riotOnly(c.changes).length > 0).map((c) => (
                <div key={c.id} className="space-y-1" data-change-thing={championName(data, c.id)}>
                  <button type="button" className={PLATE} onClick={() => onChampion(c.id)} data-patch-notes-open={c.id} {...explain(`Opens ${championName(data, c.id)}'s build above, with what changed for it.`)}>
                    [ {championName(data, c.id).toUpperCase()} ]
                  </button>
                  <Lines changes={riotOnly(c.changes)} what={`${championName(data, c.id)}: changes`} />
                </div>
              ))}
            </section>
            <section className="space-y-2" data-change-group="items">
              <h4 className={GROUP}>ITEMS</h4>
              {items.filter((i) => riotOnly(i.changes).length > 0).map((i) => (
                <Thing key={i.id} name={itemName(data, i.id)} changes={riotOnly(i.changes)} />
              ))}
            </section>
            <section className="space-y-2" data-change-group="runes">
              <h4 className={GROUP}>RUNES</h4>
              {runes.filter((r) => riotOnly(r.changes).length > 0).map((r) => (
                <Thing key={r.id} name={runeName(data, r.id)} changes={riotOnly(r.changes)} />
              ))}
            </section>
            {notes.unplaced.length > 0 ? (
              <section className="space-y-2" data-change-group="other">
                <h4 className={GROUP}>ALSO IN RIOT&apos;S NOTES</h4>
                {notes.unplaced.map((u, i) => (
                  <Thing key={`${i}:${u.name}`} name={u.name} changes={u.changes} />
                ))}
              </section>
            ) : null}
            <section className="space-y-2" data-change-group="files">
              <h4 className={GROUP}>NOT IN THE NOTES</h4>
              <p className="text-label text-ink-quiet">FOUND BY COMPARING RIOT&apos;S GAME FILES (DATA DRAGON) WITH LAST PATCH&apos;S.</p>
              {files.length > 0 ? files.map((t, i) => <Thing key={`${i}:${t.name}`} name={t.name} changes={t.changes} />) : <p className="text-label text-ink">NOTHING ELSE FOUND IN THE FILES.</p>}
            </section>
            {notes.url ? (
              <p className="text-label text-ink-quiet">
                RIOT&apos;S OWN WORDS:{' '}
                <a href={notes.url} target="_blank" rel="noopener noreferrer" className="text-ink underline">
                  PATCH {notes.riot} NOTES ON LEAGUEOFLEGENDS.COM
                </a>
              </p>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
