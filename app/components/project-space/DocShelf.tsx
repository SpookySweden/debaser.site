'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { DocShelfId } from '../../lib/docs/project-switch';
import { getDocsRepository } from '../../lib/docs/repository';
import { docPath } from '../../lib/docs/rules';
import type { DocSummary } from '../../lib/docs/types';
import { formatStamp } from '../../lib/forum/format';
import type { ProjectViewer } from '../../lib/project-space/types';
import { FIELD, PLATE, PLATE_MAIN } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { faultWords } from './use-project-space';

const LABEL = 'block text-label font-bold text-ink';
const FAULT = 'w-fit bg-bubble-pale px-2 py-1 text-label font-bold text-ink-bar';

const WORDS: Record<DocShelfId, { one: string; add: string }> = {
  lore: { one: 'PAGE', add: '[ + NEW PAGE ]' },
  docs: { one: 'DOCUMENT', add: '[ + NEW DOCUMENT ]' },
};

type DocShelfProps = { projectId: string; shelf: DocShelfId; viewer: ProjectViewer | null; canEdit: boolean };

/** A project's LORE or DOCS: live documents, written in the same editor as DOCS. */
export default function DocShelf({ projectId, shelf, viewer, canEdit }: DocShelfProps) {
  const router = useRouter();
  const viewerId = viewer?.id ?? null;
  const [docs, setDocs] = useState<DocSummary[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const words = WORDS[shelf];

  useEffect(() => {
    let cancelled = false;
    getDocsRepository(viewerId)
      .listProjectDocs(projectId, shelf)
      .then((found) => {
        if (!cancelled) setDocs(found);
      })
      .catch((caught: unknown) => {
        if (!cancelled) setError(faultWords(caught, 'THE SHELF DID NOT LOAD.'));
      });
    return () => {
      cancelled = true;
    };
  }, [projectId, shelf, viewerId]);

  async function make(): Promise<void> {
    if (busy || viewer === null || title.trim() === '') return;
    setBusy(true);
    setError(null);
    try {
      const repository = getDocsRepository(viewerId);
      const folderId = await repository.projectDocFolder(projectId, shelf);
      const made = await repository.createDoc({ title, summary, folderId, access: 'project', viewer: { id: viewer.id, name: viewer.name } });
      router.push(docPath(made));
    } catch (caught: unknown) {
      setError(faultWords(caught, `THE ${words.one} WAS NOT MADE.`));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {canEdit ? (
        adding ? (
          <form
            className="space-y-2 p-3"
            data-doc-form=""
            onSubmit={(event) => {
              event.preventDefault();
              void make();
            }}
          >
            <label className={LABEL}>
              TITLE
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} className={FIELD} autoComplete="off" autoFocus />
            </label>
            <label className={LABEL}>
              ONE LINE ABOUT IT (OPTIONAL)
              <input value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={300} className={FIELD} autoComplete="off" />
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={busy || title.trim() === ''} className={PLATE_MAIN} {...explain(`Makes the ${words.one.toLowerCase()} and opens it to write in.`, 'Everyone who can see the project can read it.')}>
                [ CREATE ]
              </button>
              <button type="button" onClick={() => setAdding(false)} className={PLATE} {...explain('Puts this box away without making anything.', 'What you typed is dropped.')}>
                [ CANCEL ]
              </button>
            </div>
          </form>
        ) : (
          <button type="button" className={PLATE_MAIN} onClick={() => setAdding(true)} {...explain(`Opens a box to start a new ${words.one.toLowerCase()}.`, 'It is written in the same editor as DOCS, together.')}>
            {words.add}
          </button>
        )
      ) : null}

      {error === null ? null : <p className={FAULT} role="alert">{error}</p>}
      {docs !== null && docs.length === 0 ? <p className="p-3 text-label font-bold text-ink">NOTHING YET.</p> : null}

      <ul>
        {(docs ?? []).map((doc) => (
          <li key={doc.id} className="rule-pixel p-2" data-project-doc="">
            <Link href={docPath(doc)} className="block text-prose font-bold text-accent-ink hover:underline" {...explain(`Opens this ${words.one.toLowerCase()}.`, doc.summary === '' ? undefined : doc.summary)}>
              {doc.title}
            </Link>
            {doc.summary === '' ? null : <p className="break-words text-prose text-ink">{doc.summary}</p>}
            <p className="text-label font-bold text-ink">
              BY {doc.ownerLabel} :: {formatStamp(doc.updatedAt)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
