'use client';

import { useState } from 'react';
import { formatStamp } from '../../lib/forum/format';
import { LIMITS } from '../../lib/project-space/rules';
import type { ItemInput, ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import { faultWords, useShelfItems } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

function NoteForm({ initial, submit, onSubmit, onCancel }: { initial: ItemInput; submit: string; onSubmit: (input: ItemInput) => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(): Promise<void> {
    if (busy || title.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ title, body, url: '' });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE NOTE WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-note-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label className={LABEL}>
        TITLE
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" autoFocus />
      </label>
      <label className={LABEL}>
        THE NOTE
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={LIMITS.body} rows={6} className={FIELD} />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || title.trim() === ''} className={PLATE_MAIN} {...explain('Keeps this note on the shelf.', 'Everyone who can see the project can read it.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts the writing box away without keeping it.', 'What you typed is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type NotesShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's NOTES: a list of titles, each opening to its writing, newest first. */
export default function NotesShelf({ repository, projectId, canEdit, onChanged }: NotesShelfProps) {
  const { items, error, setError, changed } = useShelfItems(repository, projectId, 'notes', onChanged);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  async function remove(note: ProjectItem): Promise<void> {
    try {
      await repository.removeItem(note.id);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE NOTE WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <NoteForm
            initial={{ title: '', body: '', url: '' }}
            submit="ADD NOTE"
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              await repository.addItem(projectId, 'notes', input);
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to write a new note.', 'It goes on the top of this shelf.')}>
            [ + ADD A NOTE ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      {items !== null && items.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      {[...(items ?? [])].reverse().map((note) =>
        editing === note.id ? (
          <NoteForm
            key={note.id}
            initial={note}
            submit="SAVE"
            onCancel={() => setEditing(null)}
            onSubmit={async (input) => {
              await repository.updateItem(note.id, input);
              setEditing(null);
              changed();
            }}
          />
        ) : (
          <section key={note.id} data-note="">
            <details className="group">
              <summary className="title-line flex-wrap cursor-pointer select-none text-accent-ink hover:underline max-sm:min-h-tap">
                <span>
                  <span aria-hidden="true" className="group-open:hidden">[+] </span>
                  <span aria-hidden="true" className="hidden group-open:inline">[-] </span>
                  {note.title}
                </span>
                <span>FILED {formatStamp(note.createdAt)}</span>
              </summary>
              <div className="space-y-2 p-3">
                {note.body === '' ? null : <p className="whitespace-pre-wrap break-words text-prose leading-normal text-ink">{note.body}</p>}
                <p className="text-label font-bold text-ink">BY {note.addedByName}</p>
                {canEdit ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" className={PLATE} onClick={() => setEditing(note.id)} {...explain('Opens this note so its writing can be changed.')}>
                      [ EDIT ]
                    </button>
                    <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(note)} className={PLATE} what="Takes this note off the shelf, after asking once more." askingWhat="Removes the note for good." />
                  </div>
                ) : null}
              </div>
            </details>
          </section>
        ),
      )}
    </div>
  );
}
