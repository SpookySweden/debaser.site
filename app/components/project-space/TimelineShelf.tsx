'use client';

import { useEffect, useRef, useState } from 'react';
import { fileByDate, inTime, placeEvent, stepEvent } from '../../lib/project-space/order';
import { LIMITS } from '../../lib/project-space/rules';
import type { ItemInput, ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import { faultWords, useMoves, useShelfItems } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

function EventForm({ initial, submit, onSubmit, onCancel }: { initial: ItemInput; submit: string; onSubmit: (input: ItemInput) => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [own, setOwn] = useState((initial.dateWords ?? '') !== '');
  const [date, setDate] = useState(initial.date ?? '');
  const [words, setWords] = useState(initial.dateWords ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const when = own ? words.trim() : date;
  const ready = title.trim() !== '' && when !== '';

  async function send(): Promise<void> {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ title, body, url: '', date: own ? null : date, dateWords: own ? words : '' });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE EVENT WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  const kind = (mine: boolean, label: string, what: string, why: string) => (
    <button type="button" aria-pressed={own === mine} onClick={() => setOwn(mine)} className={own === mine ? PLATE_PRESSED : PLATE} {...explain(what, why)}>
      [ {label} ]
    </button>
  );

  return (
    <form
      className="space-y-2 p-3"
      data-event-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label className={LABEL}>
        WHAT HAPPENS
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" autoFocus />
      </label>
      <fieldset>
        <legend className={LABEL}>WHEN</legend>
        <div className="flex flex-wrap gap-1">
          {kind(false, 'A REAL DATE', 'Gives the event a day on the calendar.', 'Real dates put themselves in order.')}
          {kind(true, 'MY OWN WORDS', 'Gives the event a time in your own words.', 'It stays where you put it.')}
        </div>
        {own ? (
          <input value={words} onChange={(event) => setWords(event.target.value)} maxLength={LIMITS.dateWords} className={FIELD} aria-label="WHEN, IN YOUR OWN WORDS" placeholder="YEAR 12, WINTER" autoComplete="off" />
        ) : (
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} min="0001-01-01" max="9999-12-31" className={FIELD} aria-label="THE DATE" />
        )}
      </fieldset>
      <label className={LABEL}>
        MORE WORDS (OPTIONAL)
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={LIMITS.body} rows={3} className={FIELD} />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !ready} className={PLATE_MAIN} {...explain('Keeps this event on the timeline.', 'Everyone who can see the project can read it.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without keeping it.', 'What you typed is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type TimelineShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's TIMELINE: its events in order, each on a real date or at a time in its maker's own words. */
export default function TimelineShelf({ repository, projectId, canEdit, onChanged }: TimelineShelfProps) {
  const { items, setItems, error, setError, changed, reread } = useShelfItems(repository, projectId, 'timeline', onChanged);
  const move = useMoves(repository, { setItems, setError, reread });
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  /** The key just pressed: the keyboard stays on the event that moved. */
  const pressed = useRef<{ id: string; step: 'up' | 'down' } | null>(null);

  useEffect(() => {
    const last = pressed.current;
    if (last === null) return;
    const row = list.current?.querySelector(`[data-event="${last.id}"]`);
    if (row === null || row === undefined) return;
    pressed.current = null;
    (row.querySelector<HTMLButtonElement>(`button[data-step="${last.step}"]:not(:disabled)`) ?? row.querySelector<HTMLButtonElement>('button[data-step]:not(:disabled)'))?.focus();
  }, [items]);

  const events = inTime(items ?? []);

  function step(id: string, way: 'up' | 'down'): void {
    const to = stepEvent(events, id, way);
    if (to === null) return;
    pressed.current = { id, step: way };
    move(events, placeEvent(events, id, to));
  }

  /** After an event is made or given a new date: files it where the date belongs. The event itself is kept already. */
  async function file(kept: ProjectItem): Promise<void> {
    try {
      const moves = fileByDate([...events.filter((row) => row.id !== kept.id), kept], kept.id);
      for (const one of moves) await repository.moveItem(one.id, one);
      changed();
    } catch (caught: unknown) {
      changed();
      setError(faultWords(caught, 'IT WAS KEPT, BUT NOT PUT IN ITS PLACE.'));
    }
  }

  async function remove(row: ProjectItem): Promise<void> {
    try {
      await repository.removeItem(row.id);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE EVENT WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-4" ref={list}>
      {canEdit ? (
        adding ? (
          <EventForm
            initial={{ title: '', body: '', url: '' }}
            submit="ADD EVENT"
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              const kept = await repository.addItem(projectId, 'timeline', input);
              setAdding(false);
              await file(kept);
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add an event.', 'A real date files itself in order; your own words go at the end, to move where you like.')}>
            [ + ADD AN EVENT ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      {items !== null && items.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      <ol>
        {events.map((row) => (
          <li key={row.id} data-event={row.id} className="rule-pixel p-2">
            {editing === row.id ? (
              <EventForm
                initial={row}
                submit="SAVE"
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => {
                  const kept = await repository.updateItem(row.id, input);
                  setEditing(null);
                  await file(kept);
                }}
              />
            ) : (
              <div className="space-y-1">
                <p className="text-label font-bold text-accent-ink" data-event-when="">{row.date ?? row.dateWords}</p>
                <p className="break-words text-prose font-bold text-ink" data-event-title="">{row.title}</p>
                {row.body === '' ? null : (
                  <details>
                    <summary className="cursor-pointer select-none text-label font-bold text-accent-ink hover:underline max-sm:min-h-tap">MORE</summary>
                    <p className="whitespace-pre-wrap break-words text-prose leading-normal text-ink">{row.body}</p>
                  </details>
                )}
                {canEdit ? (
                  <div className="flex flex-wrap items-center gap-1">
                    {(['up', 'down'] as const).map((way) => (
                      <button
                        key={way}
                        type="button"
                        data-step={way}
                        className={PLATE}
                        aria-label={`MOVE ${way.toUpperCase()}: ${row.title}`}
                        disabled={stepEvent(events, row.id, way) === null}
                        onClick={() => step(row.id, way)}
                        {...explain(`Moves this event one place ${way}.`, 'Two real dates never swap out of order.')}
                      >
                        [ {way === 'up' ? '▲' : '▼'} ]
                      </button>
                    ))}
                    <button type="button" className={PLATE} onClick={() => setEditing(row.id)} {...explain('Opens this event to change its words or its time.')}>
                      [ EDIT ]
                    </button>
                    <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(row)} className={PLATE} what="Takes this event off the timeline, after asking once more." askingWhat="Removes the event for good." />
                  </div>
                ) : null}
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
