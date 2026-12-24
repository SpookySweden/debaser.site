'use client';

import { useState } from 'react';
import { LIMITS } from '../../lib/project-space/rules';
import type { ItemInput, ProjectItem, ProjectRepository } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import ConfirmKey from '../ConfirmKey';
import { faultWords, useShelfItems } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

function LinkForm({ initial, submit, onSubmit, onCancel }: { initial: ItemInput; submit: string; onSubmit: (input: ItemInput) => Promise<void>; onCancel: () => void }) {
  const [url, setUrl] = useState(initial.url);
  const [title, setTitle] = useState(initial.title);
  const [body, setBody] = useState(initial.body);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send(): Promise<void> {
    if (busy || url.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({ title, body, url });
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE LINK WAS NOT KEPT.'));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-2 p-3"
      data-link-form=""
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <label className={LABEL}>
        ADDRESS
        <input value={url} onChange={(event) => setUrl(event.target.value)} maxLength={LIMITS.url} className={FIELD} autoComplete="off" autoFocus inputMode="url" placeholder="https://" />
      </label>
      <label className={LABEL}>
        NAME (THE SITE&apos;S NAME IF LEFT EMPTY)
        <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={LIMITS.title} className={FIELD} autoComplete="off" />
      </label>
      <label className={LABEL}>
        A FEW WORDS (OPTIONAL)
        <input value={body} onChange={(event) => setBody(event.target.value)} maxLength={LIMITS.linkWords} className={FIELD} autoComplete="off" />
      </label>
      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy || url.trim() === ''} className={PLATE_MAIN} {...explain('Keeps this link on the shelf.', 'Everyone who can see the project can follow it.')}>
          [ {submit} ]
        </button>
        <button type="button" onClick={onCancel} className={PLATE} {...explain('Puts the link box away without keeping it.', 'What you typed is dropped.')}>
          [ CANCEL ]
        </button>
      </div>
    </form>
  );
}

type LinksShelfProps = { repository: ProjectRepository; projectId: string; canEdit: boolean; onChanged: () => void };

/** A project's LINKS, in the order they were added. A link opens in a new tab: it leaves the site. */
export default function LinksShelf({ repository, projectId, canEdit, onChanged }: LinksShelfProps) {
  const { items, error, setError, changed } = useShelfItems(repository, projectId, 'links', onChanged);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  async function remove(link: ProjectItem): Promise<void> {
    try {
      await repository.removeItem(link.id);
      changed();
    } catch (caught: unknown) {
      setError(faultWords(caught, 'THE LINK WAS NOT REMOVED.'));
    }
  }

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <LinkForm
            initial={{ title: '', body: '', url: '' }}
            submit="ADD LINK"
            onCancel={() => setAdding(false)}
            onSubmit={async (input) => {
              await repository.addItem(projectId, 'links', input);
              setAdding(false);
              changed();
            }}
          />
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain('Opens a box to add a web address.', 'It goes at the foot of this shelf.')}>
            [ + ADD A LINK ]
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      {items !== null && items.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      <ul>
        {(items ?? []).map((link) => (
          <li key={link.id} className="rule-pixel p-2 text-label font-bold" data-link="">
            {editing === link.id ? (
              <LinkForm
                initial={link}
                submit="SAVE"
                onCancel={() => setEditing(null)}
                onSubmit={async (input) => {
                  await repository.updateItem(link.id, input);
                  setEditing(null);
                  changed();
                }}
              />
            ) : (
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <a href={link.url} target="_blank" rel="noopener noreferrer nofollow ugc" title={link.url} className="break-all text-key underline hover:bg-pointed max-sm:inline-flex max-sm:min-h-tap max-sm:items-center" {...explain('Opens this address in a new tab.', 'It goes to another site, added by someone on this project.')}>
                  {link.title}
                </a>
                {link.body === '' ? null : <span className="text-ink">:: {link.body}</span>}
                {canEdit ? (
                  <span className="ml-auto flex items-center gap-2">
                    <button type="button" className={PLATE} onClick={() => setEditing(link.id)} {...explain('Opens this link so it can be changed.')}>
                      [ EDIT ]
                    </button>
                    <ConfirmKey label="[ REMOVE ]" question="[ REMOVE IT? ]" onConfirm={() => void remove(link)} className={PLATE} what="Takes this link off the shelf, after asking once more." askingWhat="Removes the link for good." />
                  </span>
                ) : null}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
