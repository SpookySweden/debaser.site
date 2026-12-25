'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import { pluralise } from '../../lib/forum/format';
import { LANES, applyMoves, inLane, laneOf, placeCard, stepFrom, type Step } from '../../lib/project-space/order';
import { LIMITS } from '../../lib/project-space/rules';
import type { ItemInput, Lane, ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN, TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { useComms } from '../CommsProvider';
import ConfirmKey from '../ConfirmKey';
import ProfileLink from '../ProfileLink';
import { faultWords, useShelfItems } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';
/** What a dragged card carries, so nothing else dropped on a column is taken for one. */
const CARD = 'application/x-project-card';

type Person = { id: string; name: string };

const STEPS: { step: Step; mark: string; word: string; what: string }[] = [
  { step: 'left', mark: '◄', word: 'LEFT', what: 'Moves this card one column to the left.' },
  { step: 'up', mark: '▲', word: 'UP', what: 'Moves this card one place up its column.' },
  { step: 'down', mark: '▼', word: 'DOWN', what: 'Moves this card one place down its column.' },
  { step: 'right', mark: '►', word: 'RIGHT', what: 'Moves this card one column to the right.' },
];

function CardForm({ initial, people, submit, onSubmit, onCancel }: { initial: ItemInput; people: Person[]; submit: string; onSubmit: (input: ItemInput) => Promise<void>; onCancel: () => void }) {
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [whom, setWhom] = useState(initial.assignee ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(): Promise<void> {
    if (busy || title.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ title, body, url: '', assignee: whom === '' ? null : whom });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE CARD WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-card-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label className={LABEL}>
        WHAT IS TO BE DONE
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" autoFocus />
      </label>
      <label className={LABEL}>
        MORE WORDS (OPTIONAL)
        <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={LIMITS.body} rows={3} className={FIELD} />
      </label>
      <label className={LABEL}>
        WHO IT IS FOR
        <select value={whom} onChange={(event) => setWhom(event.target.value)} className={FIELD}>
          <option value="">NOBODY YET</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || title.trim() === ''} className={PLATE_MAIN} {...explain('Keeps this card on the board.', 'Everyone who can see the project can read it.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without keeping it.', 'What you typed is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type BoardShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's BOARD: cards in TO DO, DOING and DONE, moved by dragging or by each card's own four keys. */
export default function BoardShelf({ repository, projectId, canEdit, onChanged }: BoardShelfProps) {
  const { items, setItems, error, setError, changed, reread } = useShelfItems(repository, projectId, 'board', onChanged);
  const { accounts } = useComms();
  const [crew, setCrew] = useState<Person[]>([]);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);
  /** The key just pressed: a card moved to another column is drawn afresh, and the keyboard stays on it. */
  const pressed = useRef<{ id: string; step: Step } | null>(null);
  /** Moves are saved one after another, and the rows read again once the last is in. */
  const saving = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);

  useEffect(() => {
    let cancelled = false;
    repository
      .listPeople(projectId)
      .then((found) => {
        if (cancelled) return;
        const all = [found.owner, ...found.people.map((person) => ({ id: person.personId, name: person.personName }))];
        setCrew(all.filter((person): person is Person => person.id !== null));
      })
      // Without the names the cards still read and move.
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [projectId, repository]);

  useEffect(() => {
    const last = pressed.current;
    if (last === null) return;
    const card = board.current?.querySelector(`[data-card="${last.id}"]`);
    if (card === null || card === undefined) return;
    pressed.current = null;
    (card.querySelector<HTMLButtonElement>(`button[data-step="${last.step}"]:not(:disabled)`) ?? card.querySelector<HTMLButtonElement>('button[data-step]:not(:disabled)'))?.focus();
  }, [items]);

  const cards = items ?? [];
  const nameOf = (id: string) => crew.find((person) => person.id === id)?.name ?? accounts.find((account) => account.id === id)?.displayName ?? 'SOMEBODY';

  function move(id: string, lane: Lane, index: number): void {
    const moves = placeCard(cards, id, lane, index);
    if (moves.length === 0) return;
    setItems(applyMoves(cards, moves));
    setError(null);
    waiting.current += 1;
    saving.current = saving.current.then(async () => {
      let fault: string | null = null;
      try {
        for (const one of moves) await repository.moveItem(one.id, { lane: one.lane, position: one.position });
      } catch (caught: unknown) {
        fault = faultWords(caught, 'IT WAS NOT MOVED.');
      }
      waiting.current -= 1;
      if (waiting.current === 0) reread();
      if (fault !== null) setError(fault);
    });
  }

  function step(id: string, way: Step): void {
    const to = stepFrom(cards, id, way);
    if (to === null) return;
    pressed.current = { id, step: way };
    move(id, to.lane, to.index);
  }

  /** A card dropped on another takes its place; dropped on the column, it goes to the bottom. */
  function drop(event: DragEvent, lane: Lane, onto?: string): void {
    const id = event.dataTransfer.getData(CARD);
    if (id === '') return;
    event.preventDefault();
    event.stopPropagation();
    const here = inLane(cards, lane);
    move(id, lane, onto === undefined ? here.length : here.findIndex((card) => card.id === onto));
  }

  const over = (event: DragEvent) => {
    if (canEdit && event.dataTransfer.types.includes(CARD)) event.preventDefault();
  };

  async function remove(card: ProjectItem): Promise<void> {
    try {
      await repository.removeItem(card.id);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE CARD WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-4" ref={board}>
      {canEdit ? (
        adding ? (
          <CardForm
            initial={{ title: '', body: '', url: '' }}
            people={crew}
            submit="ADD CARD"
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              await repository.addItem(projectId, 'board', { ...input, lane: 'todo' });
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to write a new card.', 'It goes to the bottom of TO DO.')}>
            [ + ADD A CARD ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {LANES.map((lane) => {
          const here = inLane(cards, lane.id);
          return (
            <section key={lane.id} data-lane={lane.id} className="min-w-0" aria-label={lane.label} onDragOver={over} onDrop={(event) => drop(event, lane.id)}>
              <div className={TITLE_BAR}>
                <span>{lane.label}</span>
                <span>
                  {here.length} {pluralise(here.length, 'CARD')}
                </span>
              </div>
              {items !== null && here.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING HERE.</p> : null}
              <ul className="space-y-2 py-2">
                {here.map((card, at) => (
                  <li
                    key={card.id}
                    data-card={card.id}
                    className={`frame p-2 ${canEdit && editing !== card.id ? 'cursor-grab' : ''}`}
                    draggable={canEdit && editing !== card.id}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(CARD, card.id);
                      event.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragOver={over}
                    onDrop={(event) => drop(event, lane.id, card.id)}
                  >
                    {editing === card.id ? (
                      <CardForm
                        initial={card}
                        // Whoever it is for stays on the list, on the project still or not.
                        people={card.assignee === null || crew.some((person) => person.id === card.assignee) ? crew : [...crew, { id: card.assignee, name: nameOf(card.assignee) }]}
                        submit="SAVE"
                        onCancel={() => setEditing(null)}
                        onSubmit={async ({ title, body, url, assignee }) => {
                          await repository.updateItem(card.id, { title, body, url, assignee });
                          setEditing(null);
                          changed();
                        }}
                      />
                    ) : (
                      <div className="space-y-1">
                        <p className="break-words text-prose font-bold text-ink" data-card-title="">{card.title}</p>
                        {card.body === '' ? null : (
                          <details>
                            <summary className="cursor-pointer select-none text-label font-bold text-accent-ink hover:underline max-sm:min-h-tap">MORE</summary>
                            <p className="whitespace-pre-wrap break-words text-prose leading-normal text-ink">{card.body}</p>
                          </details>
                        )}
                        {card.assignee === null ? null : (
                          <p className="text-label font-bold text-ink" data-card-for="">
                            FOR <ProfileLink author={{ id: card.assignee, displayName: nameOf(card.assignee) }} />
                          </p>
                        )}
                        {canEdit ? (
                          <div className="flex flex-wrap items-center gap-1">
                            {STEPS.map((way) => (
                              <button
                                key={way.step}
                                type="button"
                                data-step={way.step}
                                className={PLATE}
                                aria-label={`MOVE ${way.word}: ${card.title}`}
                                disabled={(way.step === 'left' && laneOf(card) === 'todo') || (way.step === 'right' && laneOf(card) === 'done') || (way.step === 'up' && at === 0) || (way.step === 'down' && at === here.length - 1)}
                                onClick={() => step(card.id, way.step)}
                                {...explain(way.what, 'Cards can also be dragged.')}
                              >
                                [ {way.mark} ]
                              </button>
                            ))}
                            <button type="button" className={PLATE} onClick={() => setEditing(card.id)} {...explain('Opens this card to change its words or whom it is for.')}>
                              [ EDIT ]
                            </button>
                            <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(card)} className={PLATE} what="Takes this card off the board, after asking once more." askingWhat="Removes the card for good." />
                          </div>
                        ) : null}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
