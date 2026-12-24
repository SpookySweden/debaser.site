'use client';

import { useCallback, useEffect, useState } from 'react';
import { EDITABLE_SHELVES, LIMITS, ROLES, ROLE_WORDS, shelfInfo } from '../../lib/project-space/rules';
import type { PersonInput, ProjectCrew, ProjectRepository, ShelfId } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN, PLATE_PRESSED } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { useComms } from '../CommsProvider';
import ConfirmKey from '../ConfirmKey';
import ProfileLink from '../ProfileLink';
import { faultWords } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

/** Which shelves an editor works on, in words. */
export function shelfWords(shelves: ShelfId[] | null): string {
  if (shelves === null) return 'ALL SHELVES';
  return shelves.length === 0 ? 'NO SHELF YET' : shelves.map((id) => shelfInfo(id).label).join(', ');
}

type PersonFormProps = {
  initial: PersonInput;
  submit: string;
  /** The people who can be picked, for a new one; none when changing somebody already on it. */
  choices?: { id: string; name: string }[];
  onSubmit: (input: PersonInput, personId: string) => Promise<void>;
  onCancel: () => void;
};

function PersonForm({ initial, submit, choices, onSubmit, onCancel }: PersonFormProps) {
  const [input, setInput] = useState(initial);
  const [picked, setPicked] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = choices === undefined || picked !== '';
  const ticked = input.shelves ?? EDITABLE_SHELVES;
  const tick = (shelf: ShelfId) => setInput({ ...input, shelves: ticked.includes(shelf) ? ticked.filter((id) => id !== shelf) : [...ticked, shelf] });

  async function send(): Promise<void> {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(input, picked);
    } catch (caught: unknown) {
      setError(faultWords(caught, 'IT WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-person-form=""
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      {choices === undefined ? null : (
        <label className={LABEL}>
          WHO
          <select value={picked} onChange={(event) => setPicked(event.target.value)} className={FIELD}>
            <option value="">PICK SOMEONE</option>
            {choices.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <fieldset>
        <legend className={LABEL}>WHAT THEY MAY DO</legend>
        <div className="flex flex-wrap gap-1">
          {ROLES.map((role) => (
            <button key={role} type="button" aria-pressed={input.role === role} onClick={() => setInput({ ...input, role })} className={input.role === role ? PLATE_PRESSED : PLATE} {...explain(`Makes this person a ${ROLE_WORDS[role].label.toLowerCase()} of the project.`, ROLE_WORDS[role].says)}>
              [ {ROLE_WORDS[role].label} ]
            </button>
          ))}
        </div>
        <p className="text-label font-bold text-ink">{ROLE_WORDS[input.role].says}</p>
      </fieldset>
      {input.role === 'editor' ? (
        <fieldset>
          <legend className={LABEL}>SHELVES THEY WRITE ON</legend>
          <div className="flex flex-wrap gap-1">
            {EDITABLE_SHELVES.map((id) => (
              <button key={id} type="button" aria-pressed={ticked.includes(id)} onClick={() => tick(id)} className={ticked.includes(id) ? PLATE_PRESSED : PLATE} {...explain(`Ticks or unticks the ${shelfInfo(id).label} shelf for this editor.`, shelfInfo(id).summary)}>
                [ {ticked.includes(id) ? '✓ ' : ''}{shelfInfo(id).label} ]
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <label className={LABEL}>
        CREDIT (OPTIONAL: INKS, LETTERS...)
        <input value={input.credit} onChange={(event) => setInput({ ...input, credit: event.target.value })} maxLength={LIMITS.credit} className={FIELD} autoComplete="off" />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || !ready} className={PLATE_MAIN} {...explain('Keeps what you chose for this person.', 'It counts at once.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts this box away without changing anything.', 'What you chose is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type PeopleShelfProps = {
  repository: ProjectRepository;
  projectId: string;
  viewerId: string | null;
  /** Owner and managers. */
  manages: boolean;
  onChanged: () => void;
};

/** A project's PEOPLE: the owner, then everybody added, with what each may do and their credit. */
export default function PeopleShelf({ repository, projectId, viewerId, manages, onChanged }: PeopleShelfProps) {
  const { accounts } = useComms();
  const [crew, setCrew] = useState<ProjectCrew | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    repository
      .listPeople(projectId)
      .then((found) => {
        if (cancelled) return;
        setCrew(found);
        setError(null);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(faultWords(caught, 'THE PEOPLE DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [asked, projectId, repository]);

  const changed = useCallback(() => {
    setAsked((value) => value + 1);
    onChanged();
  }, [onChanged]);

  async function takeOff(personId: string): Promise<void> {
    try {
      await repository.removePerson(projectId, personId);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THEY WERE NOT TAKEN OFF.'));
    }
  }

  const on = new Set([crew?.owner.id, ...(crew?.people ?? []).map((person) => person.personId)]);
  const choices = accounts
    .filter((account) => account.id !== viewerId && !on.has(account.id))
    .map((account) => ({ id: account.id, name: account.displayName }))
    .sort((left, right) => left.name.localeCompare(right.name));

  return (
    <div className="space-y-4">
      {manages ? (
        adding ? (
          <PersonForm
            initial={{ role: 'editor', credit: '', shelves: null }}
            submit="ADD"
            choices={choices}
            onCancel={() => setAdding(false)}
            onSubmit={async (input, personId) => {
              const person = choices.find((choice) => choice.id === personId);
              if (person === undefined) return;
              await repository.addPerson(projectId, person, input);
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add somebody to the project.', 'They are on it at once and can leave whenever they like.')}>
            [ + ADD SOMEONE ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}

      {crew === null ? null : (
        <ul>
          <li className="rule-pixel flex flex-wrap items-baseline gap-x-2 p-2 text-label font-bold" data-person="">
            <ProfileLink author={{ id: crew.owner.id, displayName: crew.owner.name }} />
            <span className="border border-ink-plate px-1">OWNER</span>
          </li>
          {crew.people.map((person) => (
            <li key={person.personId ?? `${person.personName}-${person.credit}`} className="rule-pixel p-2 text-label font-bold" data-person="">
              {editing !== null && editing === person.personId ? (
                <PersonForm
                  initial={{ role: person.role, credit: person.credit, shelves: person.shelves }}
                  submit="SAVE"
                  onCancel={() => setEditing(null)}
                  onSubmit={async (input) => {
                    await repository.updatePerson(projectId, editing, input);
                    setEditing(null);
                    changed();
                  }}
                />
              ) : (
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <ProfileLink author={{ id: person.personId, displayName: person.personName }} />
                  <span className="border border-ink-plate px-1">{ROLE_WORDS[person.role].label}</span>
                  {person.role === 'editor' && manages ? <span className="text-ink">{shelfWords(person.shelves)}</span> : null}
                  {person.credit === '' ? null : <span className="text-ink">:: {person.credit}</span>}
                  {manages && person.personId !== null && person.personId !== viewerId ? (
                    <span className="ml-auto flex items-center gap-2">
                      <button type="button" className={PLATE} onClick={() => setEditing(person.personId)} {...explain('Opens what this person may do, to change it.')}>
                        [ EDIT ]
                      </button>
                      <ConfirmKey label="[ REMOVE ]" question="[ TAKE THEM OFF? ]" onConfirm={() => void takeOff(person.personId as string)} className={PLATE} what="Takes this person off the project, after asking once more." askingWhat="Takes them off at once." />
                    </span>
                  ) : null}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
