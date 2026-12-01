'use client';

/**
 * LEAGUEBOT 20, MATCHUP NOTEBOOK (SPEC-leaguebot-20.md, push 4, feature 13): the whole notebook. One sentence first,
 * then: pick any champion to write a note against, every note kept (newest first, each with its CHANGE and DELETE keys),
 * and one key that copies them all as text. Kept in this browser only; the mock site has its own notebook. Where this
 * sits in the window is wiring.
 */

import { useMemo, useState } from 'react';
import { notesAsText, type Notebook } from '../lib/leaguebot/notebook/notes';
import { FIELD_TIGHT, PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import LeagueNotebookNote, { browserNotebook } from './LeagueNotebookNote';

export type NotebookChampion = { id: number; name: string; icon?: string | null };

export default function LeagueNotebook({ source, champions, notebook }: { source: 'mock' | 'supabase'; champions: readonly NotebookChampion[]; notebook?: Notebook | null }) {
  const book = useMemo(() => notebook ?? browserNotebook(source), [notebook, source]);
  const [turn, setTurn] = useState(0);
  const [adding, setAdding] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  // `turn` moves when a note is saved or deleted, so the list is read again.
  const notes = useMemo(() => (turn >= 0 ? (book?.list() ?? []) : []), [book, turn]);
  const byId = useMemo(() => new Map(champions.map((champion) => [champion.id, champion])), [champions]);
  const nameOf = (id: number) => byId.get(id)?.name ?? `Champion ${id}`;
  const sorted = useMemo(() => [...champions].sort((a, b) => a.name.localeCompare(b.name)), [champions]);
  const changed = () => setTurn((n) => n + 1);

  const copy = () => {
    navigator.clipboard.writeText(notesAsText(notes, nameOf)).then(
      () => setSaid(`${notes.length} ${notes.length === 1 ? 'NOTE' : 'NOTES'} COPIED AS TEXT.`),
      () => setSaid("THIS BROWSER WOULDN'T COPY THEM."),
    );
  };
  const headline =
    notes.length === 0
      ? 'No notes yet. Write one thing to remember against a champion, and it comes back when you meet them.'
      : `${notes.length} ${notes.length === 1 ? 'note' : 'notes'} in your notebook. The newest is against ${nameOf(notes[0].championId)}.`;
  const addingNow = adding !== null && !notes.some((note) => note.championId === adding) ? adding : null;

  return (
    <div className="space-y-2 p-2" data-notebook>
      <p className="text-heading text-ink" data-notebook-headline>
        {headline}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label htmlFor="lb-notebook-add" className="flex min-w-0 flex-col text-label text-ink sm:max-w-sm">
          WRITE A NOTE AGAINST
          <select id="lb-notebook-add" value={adding ?? ''} onChange={(event) => setAdding(event.target.value === '' ? null : Number(event.target.value))} className={`${FIELD_TIGHT} mt-1`} data-notebook-add>
            <option value="">PICK A CHAMPION</option>
            {sorted.map((champion) => (
              <option key={champion.id} value={champion.id}>
                {champion.name.toUpperCase()}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={PLATE} onClick={copy} aria-disabled={notes.length === 0} data-notebook-copy {...explain('Copies every note as plain text, one line a champion, to paste anywhere.')}>
          [ COPY ALL AS TEXT ]
        </button>
      </div>
      <p className="text-label text-ink" role="status" aria-live="polite" data-notebook-said>
        {said || ' '}
      </p>
      {addingNow !== null ? <LeagueNotebookNote key={`add-${addingNow}`} championId={addingNow} championName={nameOf(addingNow)} icon={byId.get(addingNow)?.icon} source={source} notebook={book} onChange={changed} /> : null}
      {notes.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2" data-notebook-list>
          {notes.map((note) => (
            <li key={note.championId} className="min-w-0">
              <LeagueNotebookNote championId={note.championId} championName={nameOf(note.championId)} icon={byId.get(note.championId)?.icon} source={source} notebook={book} onChange={changed} />
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-label text-ink">KEPT IN THIS BROWSER ONLY: NOT ON YOUR ACCOUNT, AND NOT ON ANOTHER DEVICE.</p>
    </div>
  );
}
